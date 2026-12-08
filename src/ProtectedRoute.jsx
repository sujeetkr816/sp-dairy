
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "./firebase";

export default function ProtectedRoute({ children }) {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setStatus("unauthorized");
        return;
      }

      try {
        const adminRef = doc(db, "admin", user.uid);
        const adminSnap = await getDoc(adminRef);

        if (
          adminSnap.exists() &&
          adminSnap.data().role === "admin" &&
          adminSnap.data().active === true
        ) {
          setStatus("authorized");
        } else {
          await auth.signOut();
          setStatus("unauthorized");
        }
      } catch (error) {
        console.error("Admin verification failed:", error);
        setStatus("error");
      }
    });

    return () => unsubscribe();
  }, []);

  if (status === "checking") {
    return <div style={{ padding: 40, textAlign: "center" }}>Verifying admin access...</div>;
  }

  if (status === "error") {
    return <div style={{ padding: 40, textAlign: "center" }}>Unable to verify admin access. Please check your Firebase security rules and try again.</div>;
  }

  if (status !== "authorized") {
    return <Navigate to="/admin" replace />;
  }

  return children;
}
