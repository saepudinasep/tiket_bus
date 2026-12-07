import { getAdminBuses, getOperators, getAdminUser } from "@/lib/server-data";
import { redirect } from "next/navigation";
import BusesClient from "./BusesClient";
import { getAdminAccess } from "@/lib/admin-access";

export const instant = false;

export default async function AdminBusesPage() {
  const user = await getAdminUser();
  if (!user) redirect("/admin/login");
  const access = await getAdminAccess(user.id);
  if (!access) redirect("/admin/login");
  if (!access.permissions.includes("buses.manage")) return <div role="alert">Anda tidak memiliki akses ke halaman ini.</div>;

  const [buses, operators] = await Promise.all([
    getAdminBuses(),
    getOperators(),
  ]);

  return <BusesClient initialBuses={buses} operators={operators} />;
}
