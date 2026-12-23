
import { useCallback, useEffect, useMemo, useState } from "react";

const API = "http://localhost:5000/api/inventory";

const EMPTY = {
  name: "",
  itemCode: "",
  marketplaceId: "",
  category: "Vegetables",
  unit: "PCS",
  purchasePrice: "0",
  sellingPrice: "0",
  openingStock: "0",
  minStock: "10",
  purchaseDate: new Date().toISOString().slice(0, 10),
  expiryDate: "",
  supplier: "Market/Supplier",
};

const EMPTY_MOVEMENT = {
  productId: "",
  type: "IN",
  quantity: "",
  batchNumber: "",
  purchaseDate: new Date().toISOString().slice(0, 10),
  expiryDate: "",
  supplier: "Market/Supplier",
  note: "",
};

async function apiRequest(path = "", options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "API request failed");
  }

  return data;
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "-"
    : date.toLocaleDateString("en-IN");
}

function formatDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "-"
    : date.toLocaleString("en-IN");
}

export default function AdminInventory() {
  const [items, setItems] = useState([]);
  const [movements, setMovements] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [movement, setMovement] = useState(EMPTY_MOVEMENT);

  const [showForm, setShowForm] = useState(false);
  const [tab, setTab] = useState("stock");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const codeLength = ["Vegetables", "Fruits"].includes(form.category)
    ? 7
    : 11;

  const loadInventory = useCallback(async () => {
    try {
      setError("");

      const [inventoryData, movementData] = await Promise.all([
        apiRequest(""),
        apiRequest("/movements"),
      ]);

      setItems(inventoryData.items || []);
      setMovements(movementData.movements || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const updateForm = (key, value) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const updateMovement = (key, value) => {
    setMovement((previous) => ({ ...previous, [key]: value }));
  };

  const saveItem = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!new RegExp(`^\\d{${codeLength}}$`).test(form.itemCode)) {
      setError(
        `Is category ke liye ${codeLength} digit numeric item code zaroori hai.`
      );
      return;
    }

    if (
      form.marketplaceId.trim() &&
      items.some(
        (item) =>
          item.marketplace_id === form.marketplaceId.trim()
      )
    ) {
      setError("Ye Marketplace Product ID pehle se linked hai.");
      return;
    }

    setBusy(true);

    try {
      const result = await apiRequest("/products", {
        method: "POST",
        body: JSON.stringify({
          name: form.name.trim(),
          itemCode: form.itemCode,
          marketplaceId: form.marketplaceId.trim(),
          category: form.category,
          unit: form.unit,
          purchasePrice: Number(form.purchasePrice),
          sellingPrice: Number(form.sellingPrice),
          openingStock: Number(form.openingStock),
          minStock: Number(form.minStock),
          purchaseDate: form.purchaseDate || null,
          expiryDate: form.expiryDate || null,
          supplier: form.supplier,
        }),
      });

      setSuccess(result.message || "Product registered successfully.");
      setForm(EMPTY);
      setShowForm(false);
      await loadInventory();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const saveMovement = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const qty = Number(movement.quantity);

    if (!movement.productId || !Number.isFinite(qty) || qty <= 0) {
      setError("Item aur valid quantity select karein.");
      return;
    }

    const selectedItem = items.find(
      (item) => item.id === movement.productId
    );

    if (!selectedItem) {
      setError("Selected product nahi mila.");
      return;
    }

    setBusy(true);

    try {
      const result = await apiRequest("/stock", {
        method: "POST",
        body: JSON.stringify({
          productId: movement.productId,
          type: movement.type,
          quantity: qty,
          batchNumber: movement.batchNumber || null,
          purchaseDate: movement.purchaseDate || null,
          expiryDate: movement.expiryDate || null,
          supplier: movement.supplier,
          note: movement.note,
        }),
      });

      setSuccess(result.message || "Stock movement saved.");
      setMovement(EMPTY_MOVEMENT);
      await loadInventory();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const deleteItem = async (item) => {
    const confirmed = window.confirm(
      `Permanently delete ${item.name} (${item.item_code})?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setBusy(true);

    try {
      const result = await apiRequest(
        `/products/${item.id}`,
        { method: "DELETE" }
      );

      setSuccess(result.message);
      await loadInventory();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const filtered = useMemo(() => {
    const query = search.toLowerCase();

    return items.filter((item) =>
      [
        item.name,
        item.item_code,
        item.category,
        item.marketplace_id,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [items, search]);

  const totalUnits = items.reduce(
    (total, item) => total + Number(item.available_stock || 0),
    0
  );

  const totalReserved = items.reduce(
    (total, item) => total + Number(item.reserved_stock || 0),
    0
  );

  const low = items.filter(
    (item) =>
      Number(item.available_stock || 0) <= Number(item.min_stock || 0)
  );

  const expired = items.filter((item) => {
    if (!item.nearest_expiry) return false;
    return new Date(item.nearest_expiry) < new Date(new Date().toDateString());
  });

  return (
    <section className="daily-module">
      <div className="daily-module-head">
        <div>
          <h2>Inventory Management</h2>
          <p>PostgreSQL Stock, Item Codes, Batches and Movement History</p>
        </div>

        <div>
          <button onClick={loadInventory} disabled={loading}>
            Refresh
          </button>{" "}
          <button onClick={() => setShowForm(!showForm)}>
            {showForm ? "Close Form" : "+ Add Item"}
          </button>
        </div>
      </div>

      <div className="daily-kpis">
        <div>
          <small>Total Items</small>
          <strong>{items.length}</strong>
        </div>
        <div>
          <small>Available Stock Units</small>
          <strong>{totalUnits.toFixed(3)}</strong>
        </div>
        <div>
          <small>Reserved Stock</small>
          <strong>{totalReserved.toFixed(3)}</strong>
        </div>
        <div>
          <small>Low Stock Items</small>
          <strong>{low.length}</strong>
        </div>
        <div>
          <small>Expired Items</small>
          <strong>{expired.length}</strong>
        </div>
      </div>

      {error && <p className="daily-error">{error}</p>}
      {success && <p className="daily-success">{success}</p>}

      {showForm && (
        <form className="daily-panel" onSubmit={saveItem}>
          <h3>Register Inventory Product</h3>

          <div className="daily-form-grid">
            <label>
              Item Name
              <input
                required
                value={form.name}
                onChange={(e) => updateForm("name", e.target.value)}
                placeholder="Example: Tomato"
              />
            </label>

            <label>
              Category
              <select
                value={form.category}
                onChange={(e) => {
                  setForm((previous) => ({
                    ...previous,
                    category: e.target.value,
                    itemCode: "",
                  }));
                }}
              >
                {[
                  "Vegetables",
                  "Fruits",
                  "Rice",
                  "Wheat",
                  "Pulses",
                  "Grocery",
                  "Dairy",
                  "Other",
                ].map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>

            <label>
              Unique Item Code ({codeLength} digits)
              <input
                required
                inputMode="numeric"
                maxLength={codeLength}
                value={form.itemCode}
                onChange={(e) =>
                  updateForm(
                    "itemCode",
                    e.target.value.replace(/\D/g, "")
                  )
                }
                placeholder={`${codeLength} digit code`}
              />
            </label>

            <label>
              Marketplace Product ID
              <input
                value={form.marketplaceId}
                onChange={(e) =>
                  updateForm("marketplaceId", e.target.value)
                }
                placeholder="Example: veg-01"
              />
            </label>

            <label>
              Unit
              <select
                value={form.unit}
                onChange={(e) => updateForm("unit", e.target.value)}
              >
                {[
                  "PCS",
                  "KG",
                  "GRAM",
                  "PACKET",
                  "BOX",
                  "CARTON",
                  "LITRE",
                  "ML",
                  "BAG",
                ].map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>

            <label>
              Purchase Price
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.purchasePrice}
                onChange={(e) =>
                  updateForm("purchasePrice", e.target.value)
                }
              />
            </label>

            <label>
              Selling Price
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.sellingPrice}
                onChange={(e) =>
                  updateForm("sellingPrice", e.target.value)
                }
              />
            </label>

            <label>
              Opening Stock
              <input
                type="number"
                min="0"
                step="0.001"
                required
                value={form.openingStock}
                onChange={(e) =>
                  updateForm("openingStock", e.target.value)
                }
              />
            </label>

            <label>
              Low Stock Alert At
              <input
                type="number"
                min="0"
                step="0.001"
                value={form.minStock}
                onChange={(e) => updateForm("minStock", e.target.value)}
              />
            </label>

            <label>
              Purchase Date
              <input
                type="date"
                value={form.purchaseDate}
                onChange={(e) =>
                  updateForm("purchaseDate", e.target.value)
                }
              />
            </label>

            <label>
              Expiry Date
              <input
                type="date"
                value={form.expiryDate}
                onChange={(e) =>
                  updateForm("expiryDate", e.target.value)
                }
              />
            </label>

            <label>
              Stock Source / Supplier
              <select
                value={form.supplier}
                onChange={(e) => updateForm("supplier", e.target.value)}
              >
                <option>Market/Supplier</option>
                <option>Own Farm</option>
              </select>
            </label>
          </div>

          <button disabled={busy}>
            {busy ? "Saving..." : "Save Product"}
          </button>
        </form>
      )}

      <div className="daily-tabs">
        <button
          className={tab === "stock" ? "selected" : ""}
          onClick={() => setTab("stock")}
        >
          Current Stock
        </button>

        <button
          className={tab === "movement" ? "selected" : ""}
          onClick={() => setTab("movement")}
        >
          Stock In / Out
        </button>

        <button
          className={tab === "history" ? "selected" : ""}
          onClick={() => setTab("history")}
        >
          Stock History
        </button>
      </div>

      {loading && <p>Loading inventory from PostgreSQL...</p>}

      {tab === "stock" && (
        <>
          <input
            className="daily-search"
            placeholder="Search item name, item code or marketplace ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="daily-table-wrap">
            <table className="daily-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Item Code</th>
                  <th>Marketplace ID</th>
                  <th>Category</th>
                  <th>Available</th>
                  <th>Reserved</th>
                  <th>Expiry</th>
                  <th>Status</th>
                  <th>Action</th>
                  </tr>
              </thead>

              <tbody>
                {filtered.map((item) => {
                  const available = Number(item.available_stock || 0);
                  const minimum = Number(item.min_stock || 0);
                  const isExpired =
                    item.nearest_expiry &&
                    new Date(item.nearest_expiry) <
                      new Date(new Date().toDateString());

                  return (
                    <tr key={item.id}>
                      <td>{item.name}</td>
                      <td>{item.item_code}</td>
                      <td>{item.marketplace_id || "-"}</td>
                      <td>{item.category}</td>
                      <td>
                        {available.toFixed(3)} {item.unit}
                      </td>
                      <td>
                        {Number(item.reserved_stock || 0).toFixed(3)}{" "}
                        {item.unit}
                      </td>
                      <td>{formatDate(item.nearest_expiry)}</td>
                      <td>
                        {isExpired
                          ? "Expired"
                          : available <= minimum
                            ? "Low Stock"
                            : "Available"}
                      </td>
                      <td>
                        <button
                        type="button"
                        disabled={busy}
                        onClick={() => deleteItem(item)}
                        >
                        Delete
                        </button>
                        </td>
                    </tr>
                  );
                })}

                {!loading && filtered.length === 0 && (
                  <tr>
                    <td colSpan="8">No inventory products found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "movement" && (
        <form className="daily-panel" onSubmit={saveMovement}>
          <h3>Record Stock Movement</h3>

          <div className="daily-form-grid">
            <label>
              Item
              <select
                required
                value={movement.productId}
                onChange={(e) =>
                  updateMovement("productId", e.target.value)
                }
              >
                <option value="">Select item</option>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.item_code}) —{" "}
                    {Number(item.available_stock || 0)} {item.unit}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Movement
              <select
                value={movement.type}
                onChange={(e) => updateMovement("type", e.target.value)}
              >
                <option value="IN">Stock In</option>
                <option value="OUT">Stock Out</option>
              </select>
            </label>

            <label>
              Quantity
              <input
                type="number"
                min="0.001"
                step="any"
                required
                value={movement.quantity}
                onChange={(e) =>
                  updateMovement("quantity", e.target.value)
                }
              />
            </label>

            <label>
              Batch Number (Stock In)
              <input
                value={movement.batchNumber}
                onChange={(e) =>
                  updateMovement("batchNumber", e.target.value)
                }
                placeholder="Optional batch number"
              />
            </label>

            <label>
              Purchase Date
              <input
                type="date"
                value={movement.purchaseDate}
                onChange={(e) =>
                  updateMovement("purchaseDate", e.target.value)
                }
              />
            </label>

            <label>
              Expiry Date
              <input
                type="date"
                value={movement.expiryDate}
                onChange={(e) =>
                  updateMovement("expiryDate", e.target.value)
                }
              />
            </label>

            <label>
              Supplier / Source
              <select
                value={movement.supplier}
                onChange={(e) =>
                  updateMovement("supplier", e.target.value)
                }
              >
                <option>Market/Supplier</option>
                <option>Own Farm</option>
              </select>
            </label>

            <label>
              Note / Reference
              <input
                value={movement.note}
                onChange={(e) => updateMovement("note", e.target.value)}
                placeholder="Purchase, damage, adjustment..."
              />
            </label>
          </div>

          <button disabled={busy || items.length === 0}>
            {busy ? "Saving..." : "Save Movement"}
          </button>
        </form>
      )}

      {tab === "history" && (
        <div className="daily-table-wrap">
          <table className="daily-table">
            <thead>
              <tr>
                <th>Date & Time</th>
                <th>Item</th>
                <th>Code</th>
                <th>Movement</th>
                <th>Quantity</th>
                <th>Reference</th>
                <th>Note</th>
              </tr>
            </thead>

            <tbody>
              {movements.map((entry) => (
                <tr key={entry.id}>
                  <td>{formatDateTime(entry.created_at)}</td>
                  <td>{entry.item_name}</td>
                  <td>{entry.item_code}</td>
                  <td>{entry.movement_type}</td>
                  <td>
                    {Number(entry.quantity).toFixed(3)} {entry.unit}
                  </td>
                  <td>{entry.reference_type || "-"}</td>
                  <td>{entry.notes || "-"}</td>
                </tr>
              ))}

              {!loading && movements.length === 0 && (
                <tr>
                  <td colSpan="7">No stock movement history found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <p className="daily-note">
        Inventory data is stored in PostgreSQL. Stock OUT cannot consume
        reserved stock. Website orders use the separate order reservation
        workflow.
      </p>
    </section>
  );
}
