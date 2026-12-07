import { NextRequest } from "next/server";
import { GET as getBookings } from "../../bookings/route";

export async function GET(req: NextRequest) {
  return getBookings(req);
}
