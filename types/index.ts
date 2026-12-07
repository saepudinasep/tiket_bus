// -------------------------------------------------------
// Shared TypeScript types
// -------------------------------------------------------

export interface Operator {
  id: number;
  name: string;
  icon: string;
  color: string;
  bg_color: string;
}

export interface Bus {
  id: number;
  operator_id: number;
  bus_class: string;
  total_seats: number;
  plate_number: string;
  facilities: string[];
}

export interface Route {
  id: number;
  from_city: string;
  to_city: string;
  distance_km: number;
}

export interface Schedule {
  id: number;
  bus_id: number;
  route_id: number;
  departure_time: string;
  arrival_time: string;
  duration_text: string;
  price: number;
  depart_date: string;
  status: string;
  // joined fields
  operator_name: string;
  operator_icon: string;
  operator_color: string;
  operator_bg: string;
  bus_class: string;
  total_seats: number;
  facilities: string;
  from_city: string;
  to_city: string;
}

export interface SeatStatus {
  seat_number: number;
  is_taken: boolean;
}

export interface Booking {
  id: number;
  booking_code: string;
  schedule_id: number;
  contact_name: string;
  contact_phone: string;
  contact_email: string;
  total_price: number;
  promo_code: string | null;
  discount_amount: number;
  payment_status: string;
  booked_at: string;
}

export interface Passenger {
  id: number;
  booking_id: number;
  full_name: string;
  gender: string;
  nik: string;
  seat_number: number;
}

export interface BookingDetail extends Booking {
  passengers: Passenger[];
  schedule: Schedule;
}

export interface PromoCode {
  id: number;
  code: string;
  discount_pct: number;
  max_uses: number;
  used_count: number;
  valid_from: string;
  valid_until: string;
  is_active: number;
}
