

import { useEffect, useState } from "react";
import { signOut } from "firebase/auth";
import {
  collection,
  getDocs,
  query,
  orderBy,
  limit,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp
} from "firebase/firestore";
import { auth, db } from "./firebase";
import { useNavigate } from "react-router-dom";
import Orders from "./Orders";
import AdminPeople from "./AdminPeople";
import AdminInventory from "./AdminInventory";
import AdminCash from "./AdminCash";
import * as LucideIcons from "lucide-react";
import "./Admin.css";

const CLOUDINARY_CLOUD_NAME = "ckpwfs70";
const CLOUDINARY_UPLOAD_PRESET = "sp_dairy_products";

const DEFAULT_VARIANTS = [
  { size: "250 ml", price: "" },
  { size: "500 ml", price: "" },
  { size: "1 Litre", price: "" }
];

const EMPTY_PRODUCT = {
  name: "",
  stock: "",
  variants: DEFAULT_VARIANTS.map((item) => ({ ...item })),
  image: ""
};

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState("Dashboard");

  const [stats, setStats] = useState({
    orders: 0,
    products: 0,
    bookings: 0,
    customers: 0,
    feedback: 0
  });

  const [recentOrders, setRecentOrders] = useState([]);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [productLoading, setProductLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  const menuGroups = [
    {
      title: "OVERVIEW",
      items: [
        ["Dashboard", "LayoutDashboard"]
      ]
    },
    {
      title: "ORDERS & CUSTOMERS",
      items: [
        ["Orders", "ShoppingBag"],
        ["Advance Bookings", "CalendarDays"],
        ["Customers", "Users"]
      ]
    },
    {
      title: "CATALOGUE",
      items: [
        ["Products", "Package"],
        ["Categories", "Layers"]
      ]
    },
    {
      title: "INVENTORY MANAGEMENT",
      items: [
        ["Inventory", "Warehouse"],
        ["Stock Movement", "ArrowLeftRight"],
        ["EAN Management", "Barcode"],
        ["Expiry Management", "CalendarClock"]
      ]
    },
    {
      title: "OPERATIONS",
      items: [
        ["Riders", "Truck"],
        ["Employees", "UserRound"],
        ["Delivery & POD", "MapPin"],
        ["Live Tracking", "Navigation"]
      ]
    },
    {
      title: "FINANCE",
      items: [
        ["Cash Management", "Wallet"],
        ["Online Payments", "CreditCard"],
        ["Reports", "ChartNoAxesCombined"]
      ]
    },
    {
      title: "SUPPORT",
      items: [
        ["Feedback", "MessageSquare"]
      ]
    }
  ];

  useEffect(() => {
    if (!selectedImage) {
      setImagePreview("");
      return;
    }

    const previewUrl = URL.createObjectURL(selectedImage);
    setImagePreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [selectedImage]);

  const loadDashboard = async () => {
    setLoading(true);
    setError("");

    try {
      const names = [
        "orders",
        "products",
        "bookings",
        "customers",
        "feedback"
      ];

      const results = await Promise.all(
        names.map((name) => getDocs(collection(db, name)))
      );

      setStats({
        orders: results[0].size,
        products: results[1].size,
        bookings: results[2].size,
        customers: results[3].size,
        feedback: results[4].size
      });

      const orderQuery = query(
        collection(db, "orders"),
        orderBy("createdAt", "desc"),
        limit(5)
      );

      const orderSnapshot = await getDocs(orderQuery);

      setRecentOrders(
        orderSnapshot.docs.map((item) => ({
          id: item.id,
          ...item.data()
        }))
      );
    } catch (err) {
      console.error("Dashboard error:", err);
      setError(
        "Dashboard data could not be loaded. Check Firestore security rules."
      );
    } finally {
      setLoading(false);
    }
  };

  const loadProducts = async () => {
    setProductLoading(true);
    setError("");

     try {
      const snapshot = await getDocs(collection(db, "products"));

      const productList = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data()
      }));

      setProducts(productList);

      setStats((previous) => ({
        ...previous,
        products: productList.length
      }));
    } catch (err) {
      console.error("Products loading error:", err);
      setError("Products load nahi ho paaye. Firestore Rules check karo.");
    } finally {
      setProductLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    loadProducts();
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/admin", { replace: true });
    } catch (err) {
      console.error("Logout error:", err);
      setError("Logout failed. Please try again.");
    }
  };

  const openAddProduct = () => {
    setEditingProductId(null);
    setProductForm({
      ...EMPTY_PRODUCT,
      variants: DEFAULT_VARIANTS.map((item) => ({ ...item }))
    });
    setSelectedImage(null);
    setSuccess("");
    setError("");
    setShowProductForm(true);
  };

  const openEditProduct = (product) => {
    // Purane products ke liye legacy price/unit ko variant mein convert karna.
    const existingVariants =
      Array.isArray(product.variants) && product.variants.length > 0
        ? product.variants.map((variant) => ({
            size: variant.size || "",
            price: variant.price ?? ""
          }))
        : [
            {
              size: product.unit || "500 ml",
              price: product.price ?? ""
            }
          ];

          setEditingProductId(product.id);

          setProductForm({
      name: product.name || "",
      stock: product.stock ?? "",
      variants: existingVariants,
      image: product.image || ""
    });

    setSelectedImage(null);
    setSuccess("");
    setError("");
    setShowProductForm(true);
  };

  const handleProductFormChange = (e) => {
    const { name, value } = e.target;

    setProductForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

   const handleVariantChange = (index, field, value) => {
    setProductForm((previous) => ({
      ...previous,
      variants: previous.variants.map((variant, variantIndex) =>
        variantIndex === index
          ? { ...variant, [field]: value }
          : variant
      )
    }));
  };

  const addVariant = () => {
    setProductForm((previous) => ({
      ...previous,
      variants: [
        ...previous.variants,
        { size: "", price: "" }
      ]
    }));
  };

  const removeVariant = (index) => {
    setProductForm((previous) => ({
      ...previous,
      variants: previous.variants.filter(
        (_, variantIndex) => variantIndex !== index
      )
    }));
  };

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

     if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size 5 MB se kam honi chahiye.");
      e.target.value = "";
      return;
    }

    setError("");
    setSuccess("");
    setSelectedImage(file);
  };

  const uploadImageToCloudinary = async (file) => {
    const formData = new FormData();

    formData.append("file", file);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
      {
        method: "POST",
        body: formData
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error("Cloudinary error:", result);
      throw new Error(
        result.error?.message || "Image upload failed."
      );
    }

     if (!result.secure_url) {
      throw new Error("Cloudinary image URL nahi mila.");
    }

    return result.secure_url;
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();

     setSaving(true);
    setError("");
    setSuccess("");

    try {
      const name = productForm.name.trim();
      const stock = Number(productForm.stock);

      if (
        !name ||
        productForm.stock === "" ||
        !Number.isFinite(stock) ||
        stock < 0
      ) {
        setError("Please enter a valid product name and stock quantity.");
        return;
      }

      if (
        !Array.isArray(productForm.variants) ||
        productForm.variants.length === 0
      ) {
        setError("Please add at least one quantity and price option.");
        return;
      }

      const variants = productForm.variants.map((variant) => ({
        size: String(variant.size || "").trim(),
        price: Number(variant.price)
      }));

      const invalidVariant = variants.some(
        (variant) =>
          !variant.size ||
          variant.price === "" ||
          !Number.isFinite(variant.price) ||
          variant.price < 0
      );

      if (invalidVariant) {
        setError("Har quantity ka naam aur valid price enter karo.");
        return;
      }

      const normalizedSizes = variants.map((variant) =>
        variant.size.toLowerCase()
      );

      if (new Set(normalizedSizes).size !== normalizedSizes.length) {
        setError("Same quantity option do baar add nahi kar sakte.");
        return;
      }

      let imageUrl = productForm.image.trim();

      if (selectedImage) {
        setImageUploading(true);
        imageUrl = await uploadImageToCloudinary(selectedImage);
        setImageUploading(false);
      }

      // Legacy price/unit fields bhi save honge, taaki purana data
      // aur purane website code ke saath compatibility bani rahe.
      const firstVariant = variants[0];

       const productData = {
        name,
        price: firstVariant.price,
        unit: firstVariant.size,
        variants,
        stock,
        image: imageUrl,
        updatedAt: serverTimestamp()
      };

      if (editingProductId) {
        await updateDoc(
          doc(db, "products", editingProductId),
          productData
        );

        setSuccess("Product updated successfully!");
      } else {
        await addDoc(collection(db, "products"), {
          ...productData,
          createdAt: serverTimestamp()
        });


         setSuccess("New product added successfully!");
      }

       setShowProductForm(false);
      setProductForm({
        ...EMPTY_PRODUCT,
        variants: DEFAULT_VARIANTS.map((item) => ({ ...item }))
      });
      setSelectedImage(null);
      setEditingProductId(null);

      await loadProducts();
      await loadDashboard();
    } catch (err) {
      console.error("Product save error:", err);

      setError(
        err.message || "Product save nahi hua. Please try again."
      );
    } finally {
      setSaving(false);
      setImageUploading(false);
    }
  };

  const handleDeleteProduct = async (product) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await deleteDoc(doc(db, "products", product.id));

      setSuccess("Product deleted successfully!");

      await loadProducts();
      await loadDashboard();
    } catch (err) {
      console.error("Product delete error:", err);
      setError("Product delete nahi hua. Please try again.");
    }
  };

  const renderDashboard = () => (
    <>
      <section className="admin-welcome">
        <div>
          <h2>Welcome to S&P Dairy!</h2>
          <p>Manage your dairy business from one place.</p>
        </div>
        <button onClick={loadDashboard}>Refresh Data â†»</button>
      </section>

      <section className="admin-stat-grid">
        {[
          ["Total Orders", stats.orders, "shopping-bag"],
          ["Total Products", stats.products, "package"],
          ["Advance Bookings", stats.bookings, "calendar"],
          ["Customers", stats.customers, "users"],
          ["Customer Feedback", stats.feedback, "message"]
        ].map(([label, value, icon]) => (
          <div className="admin-stat-card" key={label}>
            <div className="admin-stat-icon">{icon}</div>
            <p>{label}</p>
            <h2>{loading ? "..." : value}</h2>
          </div>
        ))}
      </section>

      <section className="admin-table-card">
        <div className="admin-table-heading">
          <div>
            <h2>Recent Orders</h2>
            <p>Latest customer orders from Firestore</p>
          </div>
          <button onClick={loadDashboard}>Refresh</button>
        </div>

        {loading ? (
          <p className="admin-empty">Loading orders...</p>
        ) : recentOrders.length === 0 ? (
          <p className="admin-empty">No orders found yet.</p>
        ) : (
          <div className="admin-table-scroll">
            <table className="admin-orders-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td>{order.id.slice(0, 8)}</td>
                    <td>
                      {order.customerName || order.name || "Customer"}
                    </td>
                    <td>â‚¹{order.total || order.totalAmount || 0}</td>
                    <td>
                      <span className="admin-order-status">
                        {order.status || "Pending"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );

  const renderProducts = () => (
    <section className="admin-products-section">
      <div className="admin-products-heading">
        <div>
          <h2>Products Management</h2>
          <p>Add, update and manage your dairy products.</p>
        </div>

        <button
          className="admin-add-product-btn"
          onClick={openAddProduct}
        >
          + Add New Product
        </button>
      </div>

      {success && <div className="admin-product-success">{success}</div>}
      {error && <div className="admin-dashboard-error">{error}</div>}

{showProductForm && (
        <div className="admin-product-form-card">
          <div className="admin-product-form-heading">
            <h3>
              {editingProductId ? "Edit Product" : "Add New Product"}
            </h3>

            <button
              type="button"
              onClick={() => {
                setShowProductForm(false);
                setSelectedImage(null);
              }}
              className="admin-close-form"
            >
              âœ•
            </button>
          </div>

          <form onSubmit={handleProductSubmit}>
            <div className="admin-product-form-grid">
              <div className="admin-form-group">
                <label>Product Name *</label>
                <input
                  name="name"
                  value={productForm.name}
                  onChange={handleProductFormChange}
                  placeholder="Example: Fresh Cow Milk"
                  required
                />
              </div>

              <div className="admin-form-group">
                <label>Stock Quantity *</label>
                <input
                  name="stock"
                  type="number"
                  min="0"
                  value={productForm.stock}
                  onChange={handleProductFormChange}
                  placeholder="Enter stock"
                  required
                />
                <small>Stock is shared across all quantity options.</small>
              </div>
            </div>

<div className="admin-variants-section">
              <div className="admin-variants-heading">
                <div>
                  <h3>Quantity & Price Options</h3>
                  <p>Har quantity ke liye alag price enter karo.</p>
                </div>

                 <button
                  type="button"
                  className="admin-add-variant-btn"
                  onClick={addVariant}
                >
                  + Add Quantity
                </button>
              </div>

              {productForm.variants.map((variant, index) => (
                <div className="admin-variant-row" key={index}>
                  <div className="admin-form-group">
                    <label>Quantity / Unit *</label>
                    <input
                      value={variant.size}
                      onChange={(e) =>
                        handleVariantChange(index, "size", e.target.value)
                      }
                      placeholder="Example: 250 ml"
                      required
                    />
                  </div>

                  <div className="admin-form-group">
                    <label>Price (â‚¹) *</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={variant.price}
                      onChange={(e) =>
                        handleVariantChange(index, "price", e.target.value)
                      }
                      placeholder="Enter price"
                      required
                    />
                  </div>

                  <button
                    type="button"
                    className="admin-remove-variant-btn"
                    onClick={() => removeVariant(index)}
                    disabled={productForm.variants.length === 1}
                    title="Remove quantity"
                  >
                    âœ•
                  </button>
                </div>
              ))}

              <div className="admin-variant-help">
                Example: 250 ml â€“ â‚¹15 | 500 ml â€“ â‚¹30 | 1 Litre â€“ â‚¹58.
                You can change these values according to your product.
              </div>
            </div>

            <div className="admin-product-form-grid">
              <div className="admin-form-group admin-form-full">
                <label>Upload Product Image From Computer</label>

                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                />

                <small>
                  JPG, PNG, WEBP supported. Maximum size: 5 MB.
                </small>
              </div>

               <div className="admin-form-group admin-form-full">
                <label>Or Enter Product Image URL</label>

                <input
                  name="image"
                  type="url"
                  value={productForm.image}
                  onChange={handleProductFormChange}
                  placeholder="https://example.com/product-image.jpg"
                />
              </div>
            </div>

            {(imagePreview || productForm.image) && (
              <div className="admin-product-image-preview">
                <p>
                  <strong>Image Preview</strong>
                </p>

                <img
                  src={imagePreview || productForm.image}
                  alt="Product preview"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>
            )}

             {imageUploading && (
              <div className="admin-product-success">
                Uploading image to Cloudinary... Please wait.
              </div>
            )}

<div className="admin-product-form-actions">
              <button
                type="button"
                className="admin-cancel-btn"
                onClick={() => {
                  setShowProductForm(false);
                  setSelectedImage(null);
                }}
                disabled={saving}
              >
                Cancel
              </button>

<button
                type="submit"
                className="admin-save-product-btn"
                disabled={saving}
              >
                {imageUploading
                  ? "Uploading Image..."
                  : saving
                  ? "Saving..."
                  : editingProductId
                  ? "Update Product"
                  : "Save Product"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="admin-products-table-card">
        <div className="admin-products-table-heading">
          <div>
            <h3>All Products</h3>
            <p>{products.length} products available</p>
          </div>

          <button
            className="admin-refresh-products"
            onClick={loadProducts}
          >
            Refresh â†»
          </button>
        </div>

{productLoading ? (
          <p className="admin-empty">Loading products...</p>
        ) : products.length === 0 ? (
          <div className="admin-no-products">
            <div>ðŸ“¦</div>
            <h3>No Products Found</h3>
            <p>Start by adding your first dairy product.</p>
            <button onClick={openAddProduct}>+ Add First Product</button>
          </div>
        ) : (
          <div className="admin-table-scroll">
            <table className="admin-products-table">
              <thead>
                <tr>
                  <th>Image</th>
                  <th>Product Name</th>
                  <th>Quantity & Prices</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {products.map((product) => {
                  const productVariants =
                    Array.isArray(product.variants) &&
                    product.variants.length > 0
                      ? product.variants
                      : [
                          {
                            size: product.unit || "1 unit",
                            price: product.price ?? 0
                          }
                        ];

                         return (
                    <tr key={product.id}>
                      <td>
                        {product.image ? (
                          <img
                            className="admin-product-thumbnail"
                            src={product.image}
                            alt={product.name}
                          />
                        ) : (
                          <div className="admin-product-no-image">ðŸ¥›</div>
                        )}
                      </td>

                      <td className="admin-product-name">
                        {product.name}
                      </td>

                      <td>
                        <div className="admin-variant-list">
                          {productVariants.map((variant, index) => (
                            <div key={index}>
                              <strong>{variant.size}</strong>
                              <span>â‚¹{variant.price}</span>
                            </div>
                          ))}
                        </div>
                      </td>

                      <td>{product.stock ?? 0}</td>

                      <td>
                        <span
                          className={
                            Number(product.stock) > 0
                              ? "admin-stock-available"
                              : "admin-stock-out"
                          }
                        >
                          {Number(product.stock) > 0
                            ? "In Stock"
                            : "Out of Stock"}
                        </span>
                      </td>

                      <td>
                        <div className="admin-product-actions">
                          <button
                            className="admin-edit-btn"
                            onClick={() => openEditProduct(product)}
                          >
                            Edit
                          </button>

                          <button
                            className="admin-delete-btn"
                            onClick={() => handleDeleteProduct(product)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );

   const renderPlaceholder = () => (
    <section className="admin-module-placeholder">
      <div>ðŸš§</div>
      <h2>{activeSection}</h2>
      <p>
        This module will be connected to Firebase in the next development step.
      </p>
      <button onClick={() => setActiveSection("Dashboard")}>
        Back to Dashboard
      </button>
    </section>
  );

  return (
    <div className="admin-dashboard">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-logo">DAILYORA</div>
          <div>
            <h2>DAILYORA</h2>
            <span className="admin-tagline">Everyday Needs. One Destination.</span>
            <span>ADMIN PANEL</span>
          </div>
        </div>

        <nav className="admin-navigation">
          {menuGroups.map((group) => (
            <div className="admin-nav-group" key={group.title}>
              <div className="admin-nav-heading">{group.title}</div>
              {group.items.map(([label, icon]) => {
                const Icon = LucideIcons[icon];
                return (
                  <button
                    key={label}
                    className={`admin-nav-item ${activeSection === label ? "active" : ""}`}
                    onClick={() => {
                      setActiveSection(label);
                      setError("");
                      setSuccess("");
                      if (label === "Products") loadProducts();
                    }}
                  >
                    {Icon && <Icon size={18} strokeWidth={1.8} />}
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <button className="admin-logout" onClick={handleLogout}>
          Logout
        </button>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <h1>
              {activeSection === "Dashboard"
                ? "Dashboard Overview"
                : activeSection}
            </h1>
            <p>Welcome to your S&P Dairy business control center.</p>
          </div>

          <div className="admin-profile">
            <span>Admin</span>
            <div className="admin-avatar">A</div>
          </div>
        </header>

        {error && activeSection !== "Products" && (
          <div className="admin-dashboard-error">{error}</div>
        )}

        {activeSection === "Dashboard" && renderDashboard()}
        {activeSection === "Orders" && <Orders />}
        {activeSection === "Products" && renderProducts()}
{activeSection === "Inventory" && <AdminInventory />}
{activeSection === "Cash Management" && <AdminCash />}
{["Riders", "Employees"].includes(activeSection) && <AdminPeople section={activeSection} />}

        {!["Dashboard", "Orders", "Products", "Riders", "Employees", "Inventory", "Cash Management"].includes(activeSection) &&
          renderPlaceholder()}

          <footer className="admin-dashboard-footer">
          Proudly Built &amp; Developed by Sujeet Kumar
        </footer>
      </main>
    </div>
  );
}

