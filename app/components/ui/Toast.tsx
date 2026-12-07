"use client";
import { useEffect } from "react";

interface ToastProps {
  message: string;
  type?: "success" | "error" | "info";
  onClose: () => void;
}

export default function Toast({ message, type = "success", onClose }: ToastProps) {
  useEffect(() => {
    const t = setTimeout(onClose, 3000);
    return () => clearTimeout(t);
  }, [onClose]);

  const colors: Record<string, string> = {
    success: "#15803d",
    error: "#b91c1c",
    info: "#2563eb",
  };

  return (
    <div role={type === "error" ? "alert" : "status"} style={{
      position: "fixed", bottom: "2rem", right: "2rem",
      background: colors[type], color: "#fff",
      padding: "0.8rem 1.4rem", borderRadius: 14,
      fontWeight: 600, fontSize: "0.9rem",
      boxShadow: "0 8px 30px rgba(0,0,0,0.3)",
      zIndex: 9999, animation: "toastIn 0.3s ease",
      display: "flex", alignItems: "center", gap: "0.5rem",
      maxWidth: 360,
    }}>
      {type === "success" && "✅"}
      {type === "error"   && "❌"}
      {type === "info"    && "ℹ️"}
      {message}
      <style>{`@keyframes toastIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>
  );
}
