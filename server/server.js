import inventoryRouter from "./inventory.js";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { randomUUID } from "node:crypto";
import { pool } from "./db.js";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
}));
app.use(express.json({ limit: "1mb" }));
app.use("/api/inventory", inventoryRouter);

const PEOPLE = {
  employees: {
    table: "employees",
    fields: ["name", "phone", "address", "designation", "department", "salary"],
  },
  riders: {
    table: "riders",
    fields: ["name", "phone", "address", "vehicleType", "vehicleNumber", "licenseNumber"],
  },
};

const toDb = (data, fields) => {
  const result = {};
  for (const field of fields) {
    if (data[field] !== undefined) {
      const column = field.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
      result[column] = data[field];
    }
  }
  return result;
};

const asyncRoute = handler => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

const makeOrderNumber = () =>
  `DLY-${Date.now()}-${randomUUID().slice(0, 6).toUpperCase()}`;

function variantToBaseQuantity(size, unit) {
  const value = String(size || "").trim().toLowerCase();
  const normalizedUnit = String(unit || "").trim().toUpperCase();

  const weight = value.match(/^(\d+(?:\.\d+)?)\s*(kg|g|gram|grams)$/);
  if (weight) {
    const amount = Number(weight[1]);
    const grams = ["g", "gram", "grams"].includes(weight[2]);
    if (normalizedUnit === "KG") return grams ? amount / 1000 : amount;
    if (normalizedUnit === "GRAM") return grams ? amount : amount * 1000;
    return null;
  }

  const pieces = value.match(/^(\d+(?:\.\d+)?)\s*(piece|pieces|pcs)$/);
  if (pieces && ["PCS", "PIECE", "PIECES"].includes(normalizedUnit)) {
    return Number(pieces[1]);
  }

  return null;
}

function publicProduct(row) {
  const stock = Number(row.available_stock || 0);
  return {
    id: row.marketplace_id,
    name: row.name,
    category: row.category,
    unit: row.unit,
    price: Number(row.selling_price || 0),
    availableStock: stock,
    inStock: stock > 0,
  };
}

// Health
app.get("/api/health", asyncRoute(async (req, res) => {
  const result = await pool.query(
    "SELECT current_database() AS database, NOW() AS server_time"
  );

  res.json({
    success: true,
    message: "DAILYORA PostgreSQL connected successfully",
    database: result.rows[0].database,
    serverTime: result.rows[0].server_time,
  });
}));

// Employees and riders
app.get("/api/people/:type", asyncRoute(async (req, res) => {
  const config = PEOPLE[req.params.type];
  if (!config) return res.status(404).json({ message: "Invalid people type" });

  const result = await pool.query(
    `SELECT * FROM ${config.table} ORDER BY created_at DESC`
  );
  res.json(result.rows);
}));

app.post("/api/people/:type", asyncRoute(async (req, res) => {
  const config = PEOPLE[req.params.type];
  if (!config) return res.status(404).json({ message: "Invalid people type" });

  const { name, phone } = req.body;
  if (!name?.trim() || !/^[6-9]\d{9}$/.test(String(phone || ""))) {
    return res.status(400).json({
      message: "Valid name and 10-digit mobile are required",
    });
  }

  const data = toDb(req.body, config.fields);
  data.name = name.trim();
  data.phone = String(phone).trim();
  data.status = "active";

  if (req.params.type === "employees") {
    data.employee_code = `EMP-${randomUUID().slice(0, 8).toUpperCase()}`;
  }

  const columns = Object.keys(data);
  const values = Object.values(data);
  const placeholders = values.map((_, index) => `$${index + 1}`);

  try {
    const result = await pool.query(
      `INSERT INTO ${config.table} (${columns.join(", ")})
       VALUES (${placeholders.join(", ")}) RETURNING *`,
      values
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "This mobile number or employee code already exists",
      });
    }
    throw error;
  }
}));

app.put("/api/people/:type/:id", asyncRoute(async (req, res) => {
  const config = PEOPLE[req.params.type];
  if (!config) return res.status(404).json({ message: "Invalid people type" });

  const data = toDb(req.body, [...config.fields, "status"]);
  if (data.name !== undefined) data.name = String(data.name).trim();
  if (data.phone !== undefined) {
    data.phone = String(data.phone).trim();
    if (!/^[6-9]\d{9}$/.test(data.phone)) {
      return res.status(400).json({ message: "Invalid mobile number" });
    }
  }

  const columns = Object.keys(data);
  if (!columns.length) {
    return res.status(400).json({ message: "No fields to update" });
  }

  const values = Object.values(data);
  const assignments = columns.map((column, index) => `${column} = $${index + 1}`);

  try {
    const result = await pool.query(
      `UPDATE ${config.table}
       SET ${assignments.join(", ")}
       WHERE id = $${values.length + 1}
       RETURNING *`,
      [...values, req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ message: "Record not found" });
    }
    res.json(result.rows[0]);
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ message: "This mobile number already exists" });
    }
    throw error;
  }
}));

// Customer-facing marketplace products and live stock
app.get("/api/products", asyncRoute(async (req, res) => {
  const result = await pool.query(`
    SELECT
      p.id,
      p.marketplace_id,
      p.item_code,
      p.name,
      p.category,
      p.unit,
      p.selling_price,
      COALESCE(
        SUM(GREATEST(b.available_quantity - b.reserved_quantity, 0)),
        0
      ) AS available_stock
    FROM products p
    LEFT JOIN inventory_batches b ON b.product_id = p.id
    WHERE p.status = 'active'
      AND p.marketplace_id IS NOT NULL
    GROUP BY p.id
    ORDER BY p.name
  `);

  res.json(result.rows.map(publicProduct));
}));

// Place an order and reserve stock atomically
app.post("/api/orders", asyncRoute(async (req, res) => {
  const {
    clientOrderId,
    customerName,
    phone,
    address,
    city,
    pincode,
    items,
  } = req.body;

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(clientOrderId || "")) ||
    !String(customerName || "").trim() ||
    !/^[6-9]\d{9}$/.test(String(phone || "")) ||
    !String(address || "").trim() ||
    !/^\d{6}$/.test(String(pincode || "")) ||
    !Array.isArray(items) ||
    items.length === 0 ||
    items.length > 50
  ) {
    return res.status(400).json({ message: "Invalid order or customer details" });
  }

  for (const item of items) {
    if (
      !String(item.productId || "").trim() ||
      !String(item.size || "").trim() ||
      !Number.isInteger(Number(item.quantity)) ||
      Number(item.quantity) < 1 ||
      Number(item.quantity) > 100
    ) {
      return res.status(400).json({ message: "Invalid order item or quantity" });
    }
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Idempotency: repeated submission cannot create another order.
    const existing = await client.query(
      `SELECT id, order_number, total_amount, order_status
       FROM orders WHERE client_order_id = $1`,
      [clientOrderId]
    );

    if (existing.rowCount) {
      await client.query("COMMIT");
      return res.status(200).json({
        success: true,
        duplicate: true,
        order: existing.rows[0],
      });
    }

    const customerResult = await client.query(
      `INSERT INTO customers (name, phone, address, city, pincode)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (phone) DO UPDATE SET
         name = EXCLUDED.name,
         address = EXCLUDED.address,
         city = EXCLUDED.city,
         pincode = EXCLUDED.pincode
       RETURNING id`,
      [
        String(customerName).trim(),
        String(phone).trim(),
        String(address).trim(),
        String(city || "").trim(),
        String(pincode).trim(),
      ]
    );

    const customerId = customerResult.rows[0].id;
    const orderNumber = makeOrderNumber();

    const orderResult = await client.query(
      `INSERT INTO orders
       (order_number, client_order_id, customer_id, total_amount,
        payment_method, payment_status, order_status, delivery_address)
       VALUES ($1, $2, $3, 0, 'pending', 'pending', 'pending', $4)
       RETURNING id, order_number`,
      [
        orderNumber,
        clientOrderId,
        customerId,
        [address, city, pincode].filter(Boolean).join(", "),
      ]
    );

    const order = orderResult.rows[0];
    let totalAmount = 0;

    for (const item of items) {
      // Lock the linked product to prevent concurrent price/status changes.
      const productResult = await client.query(
        `SELECT id, item_code, name, unit, selling_price
         FROM products
         WHERE marketplace_id = $1 AND status = 'active'
         FOR UPDATE`,
        [String(item.productId)]
      );

      if (!productResult.rowCount) {
        throw Object.assign(new Error(`Product unavailable: ${item.productId}`), {
          statusCode: 409,
        });
      }

      const product = productResult.rows[0];
      const baseQuantity = variantToBaseQuantity(item.size, product.unit);
      if (!baseQuantity || !Number.isFinite(baseQuantity) || baseQuantity <= 0) {
        throw Object.assign(
          new Error(`Quantity ${item.size} does not match inventory unit ${product.unit} for ${product.name}`),
          { statusCode: 400 }
        );
      }

      const quantity = baseQuantity * Number(item.quantity);
      const unitPrice = Number(product.selling_price || 0);

      if (unitPrice <= 0) {
        throw Object.assign(new Error(`Price not configured for ${product.name}`), {
          statusCode: 409,
        });
      }

      const subtotal = Math.round(quantity * unitPrice * 100) / 100;

      const itemResult = await client.query(
        `INSERT INTO order_items
         (order_id, product_id, item_code, item_name, quantity,
          unit_price, subtotal, variant_size)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id`,
        [
          order.id,
          product.id,
          product.item_code,
          product.name,
          quantity,
          unitPrice,
          subtotal,
          String(item.size),
        ]
      );

      const orderItemId = itemResult.rows[0].id;
      let remaining = quantity;

      // FEFO: reserve earliest-expiring batches first.
      const batches = await client.query(
        `SELECT id, available_quantity, reserved_quantity
         FROM inventory_batches
         WHERE product_id = $1
           AND available_quantity > reserved_quantity
         ORDER BY expiry_date ASC NULLS LAST, purchase_date ASC, created_at ASC
         FOR UPDATE`,
        [product.id]
      );

      for (const batch of batches.rows) {
        if (remaining <= 0) break;

        const sellable =
          Number(batch.available_quantity) - Number(batch.reserved_quantity);
        const take = Math.min(sellable, remaining);

        if (take <= 0) continue;

        await client.query(
          `UPDATE inventory_batches
           SET reserved_quantity = reserved_quantity + $1
           WHERE id = $2`,
          [take, batch.id]
        );

        await client.query(
          `INSERT INTO stock_reservations
           (order_id, order_item_id, product_id, batch_id, quantity, status)
           VALUES ($1, $2, $3, $4, $5, 'reserved')`,
          [order.id, orderItemId, product.id, batch.id, take]
        );

        await client.query(
          `INSERT INTO stock_movements
           (product_id, movement_type, quantity, reference_type, reference_id, notes)
           VALUES ($1, 'reserved', $2, 'order', $3, $4)`,
          [product.id, take, order.id, `Reserved for ${orderNumber}`]
        );

        remaining -= take;
      }

      if (remaining > 0.000001) {
        throw Object.assign(
          new Error(`Insufficient stock for ${product.name}. Please update your cart.`),
          { statusCode: 409 }
        );
      }

      totalAmount += subtotal;
    }

    totalAmount = Math.round(totalAmount * 100) / 100;

    await client.query(
      `UPDATE orders SET total_amount = $1, updated_at = NOW() WHERE id = $2`,
      [totalAmount, order.id]
    );

    await client.query("COMMIT");

    res.status(201).json({
      success: true,
      order: {
        id: order.id,
        orderNumber: order.order_number,
        totalAmount,
        status: "pending",
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");
    if (error.code === "23505") {
      const duplicate = await pool.query(
        `SELECT id, order_number, total_amount, order_status
         FROM orders WHERE client_order_id = $1`,
        [clientOrderId]
      );
      if (duplicate.rowCount) {
        return res.json({ success: true, duplicate: true, order: duplicate.rows[0] });
      }
    }

    res.status(error.statusCode || 500).json({
      message: error.statusCode ? error.message : "Could not place order",
    });
  } finally {
    client.release();
  }
}));

// Cancel pending order and release its reserved stock
app.post("/api/orders/:id/cancel", asyncRoute(async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const orderResult = await client.query(
      `SELECT id, order_number, order_status
       FROM orders WHERE id = $1 FOR UPDATE`,
      [req.params.id]
    );

    if (!orderResult.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Order not found" });
    }

    const order = orderResult.rows[0];

    if (!["pending", "confirmed"].includes(String(order.order_status).toLowerCase())) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        message: "Only pending or confirmed orders can be cancelled",
      });
    }

    const reservations = await client.query(
      `SELECT id, batch_id, product_id, quantity
       FROM stock_reservations
       WHERE order_id = $1 AND status = 'reserved'
       FOR UPDATE`,
      [order.id]
    );

    for (const reservation of reservations.rows) {
      await client.query(
        `UPDATE inventory_batches
         SET reserved_quantity = GREATEST(0, reserved_quantity - $1)
         WHERE id = $2`,
        [reservation.quantity, reservation.batch_id]
      );

      await client.query(
        `UPDATE stock_reservations
         SET status = 'released', updated_at = NOW()
         WHERE id = $1`,
        [reservation.id]
      );

      await client.query(
        `INSERT INTO stock_movements
         (product_id, movement_type, quantity, reference_type, reference_id, notes)
         VALUES ($1, 'reservation_released', $2, 'order', $3, $4)`,
        [reservation.product_id, reservation.quantity, order.id, `Cancelled ${order.order_number}`]
      );
    }

    await client.query(
      `UPDATE orders SET order_status = 'cancelled', updated_at = NOW()
       WHERE id = $1`,
      [order.id]
    );

    await client.query("COMMIT");
    res.json({ success: true, message: "Order cancelled and stock released" });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}));

// Central error handler
app.use((error, req, res, next) => {
  console.error("DAILYORA API error:", error);
  if (res.headersSent) return next(error);
  res.status(500).json({ message: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`DAILYORA API running at http://localhost:${PORT}`);
});
