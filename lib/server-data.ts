// Fungsi ini HANYA dipakai di Server Components (tidak ada "use client")
// Data diambil langsung dari DB, bukan lewat fetch /api/*
// Hasilnya: tidak ada waterfall, data siap saat HTML dikirim ke browser

import { query, queryOne } from './db';
import { io } from 'next/cache';
import { cookies } from 'next/headers';
import { verifyToken, JWTPayload } from './auth';
import { activeBookingCondition, expirePendingBookings } from './booking-expiry';

// Ambil user dari cookie (server side)
export async function getAdminUser(): Promise<JWTPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('busgo_admin_token')?.value;
  if (!token) return null;
  await io();
  return verifyToken(token);
}

// Dashboard stats — semua query parallel
export async function getDashboardStats() {
  await expirePendingBookings();
  const [
    totalBookingsRow,
    totalRevenueRow,
    todayBookingsRow,
    totalPassengersRow,
    topRoutes,
    latestBookings,
  ] = await Promise.all([
    queryOne<{ count: number }>(
      "SELECT COUNT(*) AS count FROM bookings WHERE payment_status='paid'",
    ),
    queryOne<{ total: number }>(
      "SELECT COALESCE(SUM(total_price),0) AS total FROM bookings WHERE payment_status='paid'",
    ),
    queryOne<{ count: number }>(
      'SELECT COUNT(*) AS count FROM bookings WHERE DATE(booked_at)=CURDATE()',
    ),
    queryOne<{ count: number }>(
      "SELECT COUNT(*) AS count FROM passengers p JOIN bookings b ON b.id=p.booking_id WHERE b.payment_status='paid'",
    ),
    query<{ from_city: string; to_city: string; total: number }>(
      `SELECT r.from_city, r.to_city, COUNT(*) AS total
       FROM bookings bk JOIN schedules s ON s.id=bk.schedule_id
       JOIN routes r ON r.id=s.route_id
       WHERE bk.payment_status='paid'
       GROUP BY r.id ORDER BY total DESC LIMIT 5`,
    ),
    query<{
      booking_code: string;
      contact_name: string;
      total_price: number;
      payment_status: string;
      booked_at: string;
      from_city: string;
      to_city: string;
      depart_date: string;
      departure_time: string;
    }>(
      `SELECT bk.booking_code, bk.contact_name, bk.total_price, bk.payment_status,
              bk.booked_at, r.from_city, r.to_city,
              DATE_FORMAT(s.depart_date,'%Y-%m-%d') AS depart_date,
              TIME_FORMAT(s.departure_time,'%H:%i') AS departure_time
       FROM bookings bk
       JOIN schedules s ON s.id=bk.schedule_id
       JOIN routes r    ON r.id=s.route_id
       ORDER BY bk.booked_at DESC LIMIT 8`,
    ),
  ]);

  return {
    totalBookings: Number(totalBookingsRow?.count ?? 0),
    totalRevenue: Number(totalRevenueRow?.total ?? 0),
    todayBookings: Number(todayBookingsRow?.count ?? 0),
    totalPassengers: Number(totalPassengersRow?.count ?? 0),
    topRoutes,
    latestBookings: latestBookings.map((b) => ({ ...b, total_price: Number(b.total_price) })),
  };
}

// List jadwal untuk admin
export async function getAdminSchedules(date?: string) {
  await expirePendingBookings();
  const where = date ? 'AND s.depart_date = ?' : '';
  const params = date ? [date] : [];

  const rows = await query<{
    id: number;
    depart_date: string;
    departure_time: string;
    arrival_time: string;
    duration_text: string;
    price: number;
    status: string;
    operator_name: string;
    operator_icon: string;
    bus_class: string;
    total_seats: number;
    plate_number: string;
    from_city: string;
    to_city: string;
    booked_seats: number;
    total_bookings: number;
  }>(
    `SELECT
       s.id,
       DATE_FORMAT(s.depart_date,'%Y-%m-%d')   AS depart_date,
       TIME_FORMAT(s.departure_time,'%H:%i')   AS departure_time,
       TIME_FORMAT(s.arrival_time,  '%H:%i')   AS arrival_time,
       s.duration_text, s.price, s.status,
       o.name  AS operator_name,
       o.icon  AS operator_icon,
       b.bus_class, b.total_seats, b.plate_number,
       r.from_city, r.to_city,
       COALESCE((
         SELECT COUNT(DISTINCT p2.seat_number)
         FROM passengers p2 JOIN bookings bk2 ON bk2.id=p2.booking_id
         WHERE bk2.schedule_id=s.id AND ${activeBookingCondition("bk2")}
       ),0) AS booked_seats,
       COALESCE((
         SELECT COUNT(*) FROM bookings bk3
         WHERE bk3.schedule_id=s.id AND ${activeBookingCondition("bk3")}
       ),0) AS total_bookings
     FROM schedules s
     JOIN buses     b ON b.id=s.bus_id
     JOIN operators o ON o.id=b.operator_id
     JOIN routes    r ON r.id=s.route_id
     WHERE 1=1 ${where}
     ORDER BY s.depart_date DESC, s.departure_time ASC
     LIMIT 50`,
    params,
  );
  return rows.map((r) => ({ ...r, price: Number(r.price) }));
}

// Buses + routes untuk form
export async function getBusesAndRoutes() {
  const [buses, routes] = await Promise.all([
    query<{
      id: number;
      operator_name: string;
      operator_icon: string;
      bus_class: string;
      total_seats: number;
      plate_number: string;
    }>(
      `SELECT b.id, o.name AS operator_name, o.icon AS operator_icon,
              b.bus_class, b.total_seats, b.plate_number
       FROM buses b JOIN operators o ON o.id=b.operator_id
       WHERE b.is_active=1 ORDER BY o.name, b.bus_class`,
    ),
    query<{ id: number; from_city: string; to_city: string; distance_km: number }>(
      'SELECT id, from_city, to_city, distance_km FROM routes ORDER BY from_city, to_city',
    ),
  ]);
  return { buses, routes };
}

// List booking untuk admin
export async function getAdminBookings(status?: string, search?: string, page = 1) {
  await expirePendingBookings();
  const limit = 20;
  const offset = (page - 1) * limit;
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (status) {
    conditions.push('bk.payment_status = ?');
    params.push(status);
  }
  if (search) {
    conditions.push(
      '(bk.booking_code LIKE ? OR bk.contact_name LIKE ? OR bk.contact_email LIKE ?)',
    );
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

  const [rows, countRow] = await Promise.all([
    query<{
      id: number;
      booking_code: string;
      contact_name: string;
      contact_phone: string;
      contact_email: string;
      total_price: number;
      payment_status: string;
      payment_method: string;
      booked_at: string;
      paid_at: string | null;
      from_city: string;
      to_city: string;
      depart_date: string;
      departure_time: string;
      operator_name: string;
      bus_class: string;
      total_passengers: number;
    }>(
      `SELECT bk.id, bk.booking_code, bk.contact_name, bk.contact_phone, bk.contact_email,
              bk.total_price, bk.payment_status, bk.payment_method, bk.booked_at, bk.paid_at,
              r.from_city, r.to_city,
              DATE_FORMAT(s.depart_date,'%Y-%m-%d') AS depart_date,
              TIME_FORMAT(s.departure_time,'%H:%i') AS departure_time,
              o.name AS operator_name, b.bus_class,
              (SELECT COUNT(*) FROM passengers p WHERE p.booking_id=bk.id) AS total_passengers
       FROM bookings bk
       JOIN schedules s ON s.id=bk.schedule_id
       JOIN buses b     ON b.id=s.bus_id
       JOIN operators o ON o.id=b.operator_id
       JOIN routes r    ON r.id=s.route_id
       ${where}
       ORDER BY bk.booked_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    ),
    queryOne<{ total: number }>(`SELECT COUNT(*) AS total FROM bookings bk ${where}`, params),
  ]);

  return {
    bookings: rows.map((r) => ({ ...r, total_price: Number(r.total_price) })),
    total: Number(countRow?.total ?? 0),
    page,
    totalPages: Math.ceil(Number(countRow?.total ?? 0) / limit),
  };
}

// List admin users
export async function getAdminUsers() {
  return query<{
    id: number;
    name: string;
    email: string;
    role: string;
    is_active: number;
    last_login: string | null;
    created_at: string;
  }>(
    'SELECT id, name, email, role, is_active, last_login, created_at FROM admin_users ORDER BY created_at DESC',
  );
}

// List buses untuk admin (semua termasuk nonaktif)
export async function getAdminBuses() {
  const rows = await query<{
    id: number;
    operator_id: number;
    bus_class: string;
    total_seats: number;
    plate_number: string;
    facilities: string;
    is_active: number;
    created_at: string;
    operator_name: string;
    operator_icon: string;
    operator_color: string;
    operator_bg: string;
    total_schedules: number;
    total_bookings: number;
  }>(
    `SELECT b.id, b.operator_id, b.bus_class, b.total_seats, b.plate_number,
             b.facilities, b.is_active, b.created_at,
             o.name AS operator_name, o.icon AS operator_icon,
             o.color AS operator_color, o.bg_color AS operator_bg,
             (SELECT COUNT(*) FROM schedules s WHERE s.bus_id = b.id) AS total_schedules,
             (SELECT COUNT(DISTINCT bk.id)
              FROM bookings bk JOIN schedules s2 ON s2.id = bk.schedule_id
              WHERE s2.bus_id = b.id AND bk.payment_status = 'paid') AS total_bookings
     FROM buses b
     JOIN operators o ON o.id = b.operator_id
     ORDER BY b.is_active DESC, o.name, b.bus_class`,
  );
  return rows.map((r) => ({
    ...r,
    facilities: typeof r.facilities === 'string' ? JSON.parse(r.facilities) : r.facilities,
    total_seats: Number(r.total_seats),
    total_schedules: Number(r.total_schedules),
    total_bookings: Number(r.total_bookings),
    is_active: Number(r.is_active),
  }));
}

// List operators untuk form dropdown
export async function getOperators() {
  return query<{ id: number; name: string; icon: string; color: string; bg_color: string }>(
    'SELECT id, name, icon, color, bg_color FROM operators ORDER BY name',
  );
}
