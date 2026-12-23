import express from "express";
import { pool } from "./db.js";

const router = express.Router();

const asyncRoute = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

const produceCategories = ["vegetables", "fruits"];

function validateCode(itemCode, category) {
  const type = produceCategories.includes(String(category).toLowerCase())
    ? "produce"
    : "bulk";

  const length = type === "produce" ? 7 : 11;

  if (!new RegExp(`^\\d{${length}}$`).test(String(itemCode || ""))) {
    throw Object.assign(
      new Error(`This category requires a ${length}-digit item code`),
      { status: 400 }
    );
  }

  return type;
}

// Inventory list with batch-wise stock
router.get("/", asyncRoute(async (req, res) => {
  const result = await pool.query(`
    SELECT
      p.id,
      p.item_code,
      p.marketplace_id,
      p.name,
      p.category,
      p.code_type,
      p.unit,
      p.purchase_price,
      p.selling_price,
      p.min_stock,
      p.status,
      COALESCE(SUM(ib.available_quantity - ib.reserved_quantity), 0) AS available_stock,
      COALESCE(SUM(ib.reserved_quantity), 0) AS reserved_stock,
      MIN(ib.expiry_date) FILTER (
        WHERE ib.available_quantity > ib.reserved_quantity
      ) AS nearest_expiry
    FROM products p
    LEFT JOIN inventory_batches ib ON ib.product_id = p.id
    GROUP BY p.id
    ORDER BY p.created_at DESC
  `);

  res.json({ success: true, items: result.rows });
}));

// Register a product and optional opening stock batch
router.post("/products", asyncRoute(async (req, res) => {
  const {
    name,
    itemCode,
    marketplaceId,
    category,
    unit,
    purchasePrice = 0,
    sellingPrice = 0,
    minStock = 0,
    openingStock = 0,
    purchaseDate,
    expiryDate,
    supplier,
  } = req.body;

  if (!String(name || "").trim() || !String(itemCode || "").trim() ||
      !String(category || "").trim() || !String(unit || "").trim()) {
    return res.status(400).json({
      success: false,
      message: "Name, item code, category and unit are required",
    });
  }

  const codeType = validateCode(itemCode, category);
  const stock = Number(openingStock);
  const purchase = Number(purchasePrice);
  const selling = Number(sellingPrice);
  const minimum = Number(minStock);

  if (![stock, purchase, selling, minimum].every(Number.isFinite) ||
      stock < 0 || purchase < 0 || selling < 0 || minimum < 0) {
    return res.status(400).json({
      success: false,
      message: "Stock and prices must be valid non-negative numbers",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const inserted = await client.query(`
      INSERT INTO products
        (item_code, marketplace_id, name, category, code_type, unit,
         purchase_price, selling_price, min_stock, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'active')
      RETURNING *
    `, [
      String(itemCode).trim(),
      String(marketplaceId || "").trim() || null,
      String(name).trim(),
      String(category).trim(),
      codeType,
      String(unit).trim().toUpperCase(),
      purchase,
      selling,
      minimum,
    ]);

    const product = inserted.rows[0];

    if (stock > 0) {
      const batch = await client.query(`
        INSERT INTO inventory_batches
          (product_id, batch_number, quantity_received, available_quantity,
           purchase_date, expiry_date, supplier)
        VALUES ($1, $2, $3, $3, COALESCE($4::date, CURRENT_DATE), $5, $6)
        RETURNING id
      `, [
        product.id,
        `OPEN-${Date.now()}`,
        stock,
        purchaseDate || null,
        expiryDate || null,
        supplier || "Opening Stock",
      ]);

      await client.query(`
        INSERT INTO stock_movements
          (product_id, movement_type, quantity, reference_type, reference_id, notes)
        VALUES ($1, 'opening_stock', $2, 'batch', $3, 'Opening stock entry')
      `, [product.id, stock, batch.rows[0].id]);
    }

    await client.query("COMMIT");

    res.status(201).json({
      success: true,
      message: "Product registered successfully",
      product,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Item code or marketplace ID already exists",
      });
    }

    throw error;
  } finally {
    client.release();
  }
}));

// Record stock IN or OUT against a batch
router.post("/stock", asyncRoute(async (req, res) => {
  const {
    productId,
    type,
    quantity,
    batchNumber,
    purchaseDate,
    expiryDate,
    supplier,
    note,
  } = req.body;

  const qty = Number(quantity);
  const movementType = String(type || "").toUpperCase();

  if (!productId || !Number.isFinite(qty) || qty <= 0 ||
      !["IN", "OUT"].includes(movementType)) {
    return res.status(400).json({
      success: false,
      message: "Valid product, movement type and quantity are required",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const productResult = await client.query(
      "SELECT id, name FROM products WHERE id = $1 AND status = 'active' FOR UPDATE",
      [productId]
    );

    if (!productResult.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Product not found" });
    }

    let batchId;

    if (movementType === "IN") {
      const batchResult = await client.query(`
        INSERT INTO inventory_batches
          (product_id, batch_number, quantity_received, available_quantity,
           purchase_date, expiry_date, supplier)
        VALUES ($1, $2, $3, $3, COALESCE($4::date, CURRENT_DATE), $5, $6)
        RETURNING id
      `, [
        productId,
        batchNumber || `BATCH-${Date.now()}`,
        qty,
        purchaseDate || null,
        expiryDate || null,
        supplier || "Market/Supplier",
      ]);

      batchId = batchResult.rows[0].id;
    } else {
      let remaining = qty;

      const batches = await client.query(`
        SELECT id, available_quantity, reserved_quantity
        FROM inventory_batches
        WHERE product_id = $1
          AND available_quantity > reserved_quantity
        ORDER BY expiry_date ASC NULLS LAST, purchase_date ASC, created_at ASC
        FOR UPDATE
      `, [productId]);

      for (const batch of batches.rows) {
        if (remaining <= 0) break;

        const available =
          Number(batch.available_quantity) - Number(batch.reserved_quantity);

        const take = Math.min(available, remaining);

        await client.query(`
          UPDATE inventory_batches
          SET available_quantity = available_quantity - $1
          WHERE id = $2
        `, [take, batch.id]);

        await client.query(`
          INSERT INTO stock_movements
            (product_id, movement_type, quantity, reference_type, reference_id, notes)
          VALUES ($1, 'manual_out', $2, 'batch', $3, $4)
        `, [productId, take, batch.id, note || "Manual stock OUT"]);

        batchId = batch.id;
        remaining -= take;
      }

      if (remaining > 0) {
        throw Object.assign(new Error("Insufficient available stock"), {
          status: 409,
        });
      }
    }

    if (movementType === "IN") {
      await client.query(`
        INSERT INTO stock_movements
          (product_id, movement_type, quantity, reference_type, reference_id, notes)
        VALUES ($1, 'purchase_in', $2, 'batch', $3, $4)
      `, [productId, qty, batchId, note || "Manual stock IN"]);
    }

    await client.query("COMMIT");

    res.json({
      success: true,
      message: `Stock ${movementType} recorded successfully`,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}));

// Stock movement history
router.get("/movements", asyncRoute(async (req, res) => {
  const result = await pool.query(`
    SELECT
      sm.id,
      sm.product_id,
      p.name AS item_name,
      p.item_code,
      p.unit,
      sm.movement_type,
      sm.quantity,
      sm.reference_type,
      sm.reference_id,
      sm.notes,
      sm.created_at
    FROM stock_movements sm
    JOIN products p ON p.id = sm.product_id
    ORDER BY sm.created_at DESC
    LIMIT 500
  `);

  res.json({ success: true, movements: result.rows });
}));


// Permanently delete a product only when no history or stock batches exist
router.delete("/products/:id", asyncRoute(async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const product = await client.query(
      "SELECT id, name FROM products WHERE id = $1 FOR UPDATE",
      [req.params.id]
    );

    if (!product.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Product not found" });
    }

    const references = await client.query(`
      SELECT
        (SELECT COUNT(*) FROM inventory_batches WHERE product_id = $1) AS batches,
        (SELECT COUNT(*) FROM stock_movements WHERE product_id = $1) AS movements,
        (SELECT COUNT(*) FROM order_items WHERE product_id = $1) AS orders,
        (SELECT COUNT(*) FROM stock_reservations WHERE product_id = $1) AS reservations
    `, [req.params.id]);

    const counts = references.rows[0];
    const hasHistory = Object.values(counts).some(
      value => Number(value) > 0
    );

    if (hasHistory) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        message: "Product cannot be permanently deleted because stock batches or transaction history exist. Deactivate it instead."
      });
    }

    await client.query("DELETE FROM products WHERE id = $1", [req.params.id]);
    await client.query("COMMIT");

    res.json({
      success: true,
      message: "Product permanently deleted"
    });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}));
export default router;

