
import "./Admin.css";
import { useState } from "react";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "./firebase";
import { useNavigate } from "react-router-dom";

export default function AdminLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      const adminRef = doc(db, "admin", result.user.uid);
      const adminSnap = await getDoc(adminRef);

      // Diagnostic information
      console.log("Admin document exists:", adminSnap.exists());
      console.log("Admin data:", adminSnap.data());
      console.log("Logged-in UID:", result.user.uid);

      if (
        adminSnap.exists() &&
        adminSnap.data().role === "admin" &&
        adminSnap.data().active === true
      ) {
        navigate("/admin/dashboard", { replace: true });
      } else {
        await signOut(auth);
        setError("Admin details mismatch. Check browser console.");
      }
    } catch (err) {
      console.error("Admin login error:", err);

      if (
        err.code === "auth/invalid-credential" ||
        err.code === "auth/wrong-password" ||
        err.code === "auth/user-not-found"
      ) {
        setError("Incorrect email or password.");
      } else if (err.code === "auth/too-many-requests") {
        setError("Too many attempts. Please try again later.");
      } else {
        setError("Login failed. Please check your connection and try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">
        <div className="admin-login-logo">S&P</div>

        <h1>S&P Dairy</h1>
        <p className="admin-login-subtitle">Admin Control Panel</p>

        <form onSubmit={handleLogin}>
          <label>Email Address</label>
          <input
            type="email"
            placeholder="Enter admin email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="username"
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />

          {error && <div className="admin-login-error">{error}</div>}

          <button type="submit" disabled={loading}>
            {loading ? "Verifying..." : "Secure Admin Login"}
          </button>
        </form>

        <p className="admin-login-footer">
          Authorized access only
        </p>
      </div>
    </div>
  );
}
