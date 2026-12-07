export const PERMISSIONS = [
  { key: "dashboard.view", label: "Dashboard" },
  { key: "dashboard.revenue", label: "Pendapatan dashboard" },
  { key: "schedules.view", label: "Lihat jadwal" },
  { key: "schedules.manage", label: "Kelola jadwal" },
  { key: "bookings.view", label: "Data booking" },
  { key: "bookings.manage", label: "Konfirmasi pembayaran booking" },
  { key: "buses.manage", label: "Kelola armada" },
  { key: "routes.manage", label: "Kelola rute" },
  { key: "promos.manage", label: "Kelola promo" },
  { key: "users.manage", label: "Kelola pengguna" },
  { key: "permissions.manage", label: "Kelola permission" },
] as const;

export type Permission = typeof PERMISSIONS[number]["key"];
export type EditableRole = "admin" | "petugas";

export const EDITABLE_PERMISSIONS = PERMISSIONS.filter(
  (item) => item.key !== "users.manage" && item.key !== "permissions.manage",
);

export const ADMIN_PAGES: { path: string; permission: Permission }[] = [
  { path: "/admin", permission: "dashboard.view" },
  { path: "/admin/schedules", permission: "schedules.view" },
  { path: "/admin/bookings", permission: "bookings.view" },
  { path: "/admin/buses", permission: "buses.manage" },
  { path: "/admin/routes-manage", permission: "routes.manage" },
  { path: "/admin/promos", permission: "promos.manage" },
  { path: "/admin/users", permission: "users.manage" },
  { path: "/admin/permissions", permission: "permissions.manage" },
];
