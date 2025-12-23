// src/pages/AfterLogin.tsx
import React from "react";
import { useNavigate } from "react-router-dom";

export default function AfterLogin() {
  const navigate = useNavigate();

  return (
    <div style={{ padding: 24 }}>
      <h1 style={{ fontSize: 20, marginBottom: 12 }}>OK, you are signed in</h1>
      <p style={{ marginBottom: 16 }}>
        This temporary page helps isolate freezes. If this page is responsive,
        the issue is in the Trade page or its children.
      </p>
      <div style={{ display: "flex", gap: 12 }}>
        <button
          onClick={() => navigate("/trade", { replace: true })}
          style={{
            padding: "8px 14px",
            borderRadius: 8,
            background: "#2563eb",
            color: "white",
            border: 0,
          }}
        >
          Go to Trade
        </button>
        <button
          onClick={() => {
            localStorage.removeItem("userToken");
            localStorage.removeItem("adminToken");
            localStorage.removeItem("masterAccessToken_user");
            navigate("/signin", { replace: true });
          }}
          style={{
            padding: "8px 14px",
            borderRadius: 8,
            background: "#334155",
            color: "white",
            border: 0,
          }}
        >
          Logout
        </button>
      </div>
    </div>
  );
}
