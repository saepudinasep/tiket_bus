"use client";

import { createContext, useContext } from "react";
import type { AdminAccess } from "@/lib/admin-access";

export const AdminAccessContext = createContext<AdminAccess | null>(null);

export function useAdminAccess() {
  return useContext(AdminAccessContext);
}
