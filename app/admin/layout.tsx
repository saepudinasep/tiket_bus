"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import AdminSidebar from "./components/AdminSidebar";
import { AdminAccessContext } from "./components/AdminAccessContext";
import type { AdminAccess } from "@/lib/admin-access";
import { ADMIN_PAGES } from "@/lib/permissions";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin/login") return <>{children}</>;

  return <ProtectedAdminLayout key={pathname} pathname={pathname}>{children}</ProtectedAdminLayout>;
}

function ProtectedAdminLayout({ children, pathname }: { children: React.ReactNode; pathname: string }) {
  const [user, setUser] = useState<AdminAccess | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const router   = useRouter();

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/me", { signal: controller.signal })
      .then(async r => {
        const j = await r.json();
        if (r.status === 401) { router.replace("/admin/login"); return; }
        if (!r.ok || !j.success) throw new Error(j.message || "Gagal memuat hak akses");
        setUser(j.data);
        setLoading(false);
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Gagal memuat hak akses");
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [router]);

  if (loading) return (
    <div style={{ minHeight: "100vh", background: "#f5f8ff", display: "flex", alignItems: "center", justifyContent: "center", color: "#475569", fontFamily: "sans-serif" }}>
      ⏳ Memuat...
    </div>
  );

  if (error || !user) return (
    <div role="alert" style={{ minHeight: "100vh", background: "#f5f8ff", padding: "2rem", color: "#b91c1c" }}>
      {error || "Gagal memuat hak akses"} <button type="button" onClick={() => window.location.reload()}>Coba lagi</button>
    </div>
  );
  const page = ADMIN_PAGES.find(item => item.path === pathname);
  const allowed = !page || user.permissions.includes(page.permission);

  return (
    <AdminAccessContext.Provider value={user}>
    <div className="admin-shell" style={{ display: "flex", minHeight: "100vh", background: "#f5f8ff", fontFamily: "'Plus Jakarta Sans', sans-serif", color: "#14223b" }}>
      <AdminSidebar user={user} />
      <main className="admin-main" style={{ flex: 1, minWidth: 0, overflow: "auto" }}>
        {allowed ? children : <div role="alert" style={{ padding: "2rem", color: "#b91c1c" }}>Anda tidak memiliki akses ke halaman ini.</div>}
      </main>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Playfair+Display:wght@700&display=swap" rel="stylesheet" />
    </div>
    </AdminAccessContext.Provider>
  );
}
