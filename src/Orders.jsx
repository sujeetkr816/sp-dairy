
import { useEffect, useState } from "react";
import {
  collection,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc,
  query,
  orderBy
} from "firebase/firestore";
import { db } from "./firebase";
import { useNavigate } from "react-router-dom";
import "./Admin.css";

const STATUSES = [
  "Pending",
  "Confirmed",
  "Processing",
  "Out for Delivery",
  "Delivered",
  "Cancelled"
];

export default function Orders() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const ordersQuery = query(
      collection(db, "orders"),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      ordersQuery,
      (snapshot) => {
        setOrders(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data()
          }))
        );
        setLoading(false);
      },
      (error) => {
        console.error("Orders loading error:", error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const updateStatus = async (orderId, status) => {
    try {
      setUpdatingId(orderId);

      await updateDoc(doc(db, "orders", orderId), {
        status,
        updatedAt: new Date()
      });

      alert("Order status updated successfully!");
    } catch (error) {
      console.error(error);
      alert("Unable to update order status. Please try again.");
    } finally {
      setUpdatingId("");
    }
  };

  const deleteOrder = async (orderId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this order?"
    );

    if (!confirmDelete) return;

    try {
      await deleteDoc(doc(db, "orders", orderId));
      alert("Order deleted successfully!");
    } catch (error) {
      console.error(error);
      alert("Unable to delete order.");
    }
  };

  const getCustomerName = (order) =>
    order.customerName ||
    order.name ||
    order.customer?.name ||
    "Customer";

  const getPhone = (order) =>
    order.phone ||
    order.mobile ||
    order.customerPhone ||
    order.customer?.phone ||
    "Not available";

  const getAddress = (order) =>
    order.address ||
    order.deliveryAddress ||
    order.customer?.address ||
    "Not available";

  const getTotal = (order) =>
    Number(order.totalAmount ?? order.total ?? order.grandTotal ?? 0);

  const getItems = (order) =>
    Array.isArray(order.items)
      ? order.items
      : Array.isArray(order.products)
        ? order.products
        : [];

  const filteredOrders = orders.filter((order) => {
    const text = [
      getCustomerName(order),
      getPhone(order),
      order.id,
      order.status
    ].join(" ").toLowerCase();

    return text.includes(search.toLowerCase());
  });

  const formatDate = (value) => {
    if (!value) return "Date unavailable";

    const date = value?.toDate
      ? value.toDate()
      : new Date(value);

    if (Number.isNaN(date.getTime())) return "Date unavailable";

    return date.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short"
    });
  };

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div>
          <h1>Orders Management</h1>
          <p>Manage all S&P Dairy customer orders.</p>
        </div>

        <button
          className="admin-secondary-btn"
          onClick={() => navigate("/admin/dashboard")}
        >
          Back to Dashboard
        </button>
      </div>

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <h3>Total Orders</h3>
          <strong>{orders.length}</strong>
        </div>

        <div className="admin-stat-card">
          <h3>Pending</h3>
          <strong>
            {orders.filter((o) => (o.status || "Pending") === "Pending").length}
          </strong>
        </div>

        <div className="admin-stat-card">
          <h3>Confirmed</h3>
          <strong>
            {orders.filter((o) => o.status === "Confirmed").length}
          </strong>
        </div>

        <div className="admin-stat-card">
          <h3>Delivered</h3>
          <strong>
            {orders.filter((o) => o.status === "Delivered").length}
          </strong>
        </div>
      </div>

      <div className="admin-content-card">
        <div className="admin-section-heading">
          <div>
            <h2>All Orders</h2>
            <p>View and manage customer orders.</p>
          </div>

          <input
            type="text"
            placeholder="Search name, phone or order ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <p className="admin-empty-state">Loading orders...</p>
        ) : filteredOrders.length === 0 ? (
          <div className="admin-empty-state">
            <h3>No orders found</h3>
            <p>Customer orders will appear here when they are saved in Firebase.</p>
          </div>
        ) : (
          <div className="orders-list">
            {filteredOrders.map((order) => (
              <div className="order-card" key={order.id}>
                <div className="order-card-header">
                  <div>
                    <h3>{getCustomerName(order)}</h3>
                    <small>Order ID: {order.id}</small>
                  </div>

                  <span className="order-status-label">
                    {order.status || "Pending"}
                  </span>
                </div>

                <div className="order-details-grid">
                  <div>
                    <strong>Mobile</strong>
                    <p>{getPhone(order)}</p>
                  </div>

                  <div>
                    <strong>Order Date</strong>
                    <p>{formatDate(order.createdAt)}</p>
                  </div>

                  <div>
                    <strong>Total Amount</strong>
                    <p>₹{getTotal(order).toFixed(2)}</p>
                  </div>

                  <div>
                    <strong>Payment</strong>
                    <p>{order.paymentMethod || order.paymentStatus || "Not specified"}</p>
                  </div>
                </div>

                <div className="order-address">
                  <strong>Delivery Address</strong>
                  <p>{getAddress(order)}</p>
                </div>

                <div className="order-products">
                  <strong>Ordered Products</strong>

                  {getItems(order).length > 0 ? (
                    getItems(order).map((item, index) => (
                      <div className="order-product-row" key={index}>
                        <span>
                          {item.name || item.productName || "Product"}
                          {" × "}
                          {item.quantity || item.qty || 1}
                          {item.size ? ` (${item.size})` : ""}
                        </span>

                        <strong>
                          ₹{Number(
                            item.subtotal ??
                            item.total ??
                            (Number(item.price || 0) * Number(item.quantity || item.qty || 1))
                          ).toFixed(2)}
                        </strong>
                      </div>
                    ))
                  ) : (
                    <p>Product details not available.</p>
                  )}
                </div>

                {order.notes && (
                  <div className="order-address">
                    <strong>Customer Note</strong>
                    <p>{order.notes}</p>
                  </div>
                )}

                <div className="order-actions">
                  <div>
                    <label>Update Order Status</label>
                    <select
                      value={order.status || "Pending"}
                      disabled={updatingId === order.id}
                      onChange={(e) => updateStatus(order.id, e.target.value)}
                    >
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    className="admin-delete-btn"
                    onClick={() => deleteOrder(order.id)}
                  >
                    Delete Order
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <footer className="admin-footer">
        Proudly Built & Developed by Sujeet Kumar
      </footer>
    </div>
  );
}
