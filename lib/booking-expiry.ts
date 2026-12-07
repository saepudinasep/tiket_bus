import { query } from "@/lib/db";

export async function expirePendingBookings(): Promise<void> {
  await query(
    "UPDATE bookings SET payment_status = 'expired' WHERE payment_status = 'pending' AND UNIX_TIMESTAMP(booked_at) <= UNIX_TIMESTAMP() - 86400"
  );
}

export function activeBookingCondition(alias: "bk" | "bk2" | "bk3"): string {
  return `(${alias}.payment_status = 'paid' OR (${alias}.payment_status = 'pending' AND UNIX_TIMESTAMP(${alias}.booked_at) > UNIX_TIMESTAMP() - 86400))`;
}
