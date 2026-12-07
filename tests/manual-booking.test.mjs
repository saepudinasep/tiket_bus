import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import ts from "typescript";
const requireModule = createRequire(import.meta.url);
const { NextResponse } = requireModule("next/server");

function loadRoute(path, mocks) {
  const source = fs.readFileSync(path, "utf8");
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2017 },
  }).outputText;
  const loaded = { exports: {} };
  new Function("require", "exports", "module", code)(
    id => mocks[id] || requireModule(id), loaded.exports, loaded,
  );
  return loaded.exports;
}

test("printing a ticket does not depend on a QR image", () => {
  const { printTicket } = loadRoute(path.join("app", "components", "ui", "printTicket.ts"), {});
  const previousWindow = globalThis.window;
  let printCalls = 0;
  globalThis.window = { print: () => { printCalls++; } };
  try {
    assert.equal(printTicket(null), false);
    assert.equal(printTicket({ querySelector: () => ({ querySelector: () => null }) }), true);
    assert.equal(printCalls, 1);
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});

test("manual confirmation requires permission and rejects expired or already processed bookings", async () => {
  let allowed = true;
  let affectedRows = 1;
  let executions = 0;
  let expiryChecks = 0;
  const route = loadRoute(path.join("app", "api", "admin", "bookings", "[code]", "route.ts"), {
    "@/lib/db": { __esModule: true, default: { getConnection: async () => ({
      beginTransaction: async () => {},
      execute: async (sql, params) => {
        if (sql.startsWith("SELECT s.bus_id")) return [[{ bus_id: 1 }]];
        if (sql.includes("FOR UPDATE")) return [[]];
        executions++;
        assert.match(sql, /payment_status = 'pending'/);
        assert.match(sql, /UNIX_TIMESTAMP\(booked_at\) > UNIX_TIMESTAMP\(\) - 86400/);
        assert.deepEqual(params, ["BG-TEST1234"]);
        return [{ affectedRows }];
      },
      commit: async () => {}, rollback: async () => {}, release: () => {},
    }) } },
    "@/lib/admin-access": { authorizeAdmin: async (_req, permission) => {
      assert.equal(permission, "bookings.manage");
      return allowed ? { user: {} } : { error: NextResponse.json({}, { status: 403 }) };
    } },
    "@/lib/booking-expiry": { expirePendingBookings: async () => { expiryChecks++; } },
  });
  const req = { json: async () => ({ action: "confirm_payment" }) };
  const params = { params: Promise.resolve({ code: "BG-TEST1234" }) };
  assert.equal((await route.PATCH(req, params)).status, 200);
  affectedRows = 0;
  assert.equal((await route.PATCH(req, params)).status, 409);
  assert.equal(expiryChecks, 1);
  allowed = false;
  assert.equal((await route.PATCH(req, params)).status, 403);
  assert.equal(executions, 2);
});

test("cancellation only succeeds for an unexpired pending booking", async () => {
  let status = "pending";
  let expired = false;
  const route = loadRoute(path.join("app", "api", "bookings", "[code]", "route.ts"), {
    "@/lib/db": {
      __esModule: true,
      default: { execute: async (sql, params) => {
        assert.match(sql, /payment_status = 'pending'/);
        assert.match(sql, /UNIX_TIMESTAMP\(booked_at\) > UNIX_TIMESTAMP\(\) - 86400/);
        assert.deepEqual(params, ["BG-TEST1234"]);
        if (status !== "pending" || expired) return [{ affectedRows: 0 }];
        status = "cancelled";
        return [{ affectedRows: 1 }];
      } },
      query: async () => [],
      queryOne: async () => status === null ? null : { payment_status: status },
    },
    "@/lib/booking-expiry": { expirePendingBookings: async () => {} },
  });
  const req = { json: async () => ({ action: "cancel" }) };
  const params = { params: Promise.resolve({ code: "BG-TEST1234" }) };
  assert.equal((await route.PATCH(req, params)).status, 200);
  assert.equal(status, "cancelled");
  assert.equal((await route.PATCH(req, params)).status, 409);
  status = "paid";
  const paid = await route.PATCH(req, params);
  assert.equal(paid.status, 409);
  assert.match((await paid.json()).message, /lunas tidak dapat dibatalkan/);
  assert.equal(status, "paid");
  status = "pending";
  expired = true;
  assert.equal((await route.PATCH(req, params)).status, 409);
  assert.equal(status, "pending");
  status = null;
  assert.equal((await route.PATCH(req, params)).status, 404);
});

test("booking reserves seats atomically and rolls back if a seat is taken", async () => {
  let conflict = false;
  let committed = 0;
  let rolledBack = 0;
  let commitError = false;
  let destroyed = 0;
  const steps = [];
  const connection = {
    beginTransaction: async () => steps.push("begin"),
    execute: async sql => {
      if (sql.includes("FOR UPDATE")) { steps.push("lock"); return [[]]; }
      if (sql.startsWith("INSERT INTO bookings")) { steps.push("booking"); return [{ insertId: 1 }]; }
      if (sql.startsWith("INSERT INTO passengers")) { steps.push("passenger"); return [{}]; }
      if (sql.includes("expires_at_ms")) return [[{ expires_at_ms: 1893456000000 }]];
      throw new Error("Unexpected query");
    },
    query: async sql => {
      if (sql.includes("information_schema.TABLES")) {
        return [["buses", "schedules", "bookings", "passengers", "promo_codes"].map(table_name => ({ table_name, engine: "InnoDB" }))];
      }
      steps.push("check");
      return [conflict ? [{ seat_number: 1 }] : []];
    },
    commit: async () => {
      steps.push("commit");
      if (commitError) throw new Error("Simulated connection loss during commit");
      committed++;
    },
    rollback: async () => { rolledBack++; },
    release: () => {},
    destroy: () => { destroyed++; },
  };
  const route = loadRoute(path.join("app", "api", "bookings", "route.ts"), {
    "@/lib/db": {
      __esModule: true, default: { getConnection: async () => connection }, query: async () => [],
      queryOne: async () => ({ price: 100000, total_seats: 4, status: "active", bus_id: 1, departure_time: "08:00", depart_date: "2027-01-01" }),
    },
    "@/lib/booking-expiry": { expirePendingBookings: async () => {}, activeBookingCondition: () => "1=1" },
    "@/lib/admin-access": { authorizeAdmin: async () => ({}) },
  });
  const req = { json: async () => ({
    schedule_id: 1, contact: { name: "Test", phone: "0", email: "test@example.invalid" },
    passengers: [{ full_name: "Test", gender: "L", nik: "0000000000000000", seat_number: 1 }],
  }) };
  const created = await route.POST(req);
  assert.equal(created.status, 201);
  assert.equal((await created.json()).data.payment_status, "pending");
  assert.deepEqual(steps, ["begin", "lock", "check", "booking", "passenger", "commit"]);
  steps.length = 0;
  conflict = true;
  assert.equal((await route.POST(req)).status, 409);
  assert.deepEqual(steps, ["begin", "lock", "check"]);
  assert.equal(committed, 1);
  assert.equal(rolledBack, 1);
  conflict = false;
  commitError = true;
  const uncertain = await route.POST(req);
  assert.equal(uncertain.status, 503);
  const uncertainBody = await uncertain.json();
  assert.equal(uncertainBody.outcome_unknown, true);
  assert.match(uncertainBody.message, /Status pemesanan belum dapat dipastikan.*BG-[A-Z0-9]+/);
  assert.equal(rolledBack, 1);
  assert.equal(destroyed, 1);
});

test("a passenger insert failure rolls back the booking, seats and promo usage", async () => {
  const committed = { bookings: [], passengers: [], promoUses: 0 };
  let staged;
  let released = 0;
  const connection = {
    beginTransaction: async () => { staged = structuredClone(committed); },
    query: async sql => sql.includes("information_schema.TABLES")
      ? [["buses", "schedules", "bookings", "passengers", "promo_codes"].map(table_name => ({ table_name, engine: "InnoDB" }))]
      : [[]],
    execute: async sql => {
      if (sql.startsWith("SELECT id FROM buses")) return [[{ id: 1 }]];
      if (sql.startsWith("SELECT * FROM promo_codes")) return [[{ id: 1, code: "TEST", discount_pct: 10 }]];
      if (sql.startsWith("UPDATE promo_codes")) { staged.promoUses++; return [{}]; }
      if (sql.startsWith("INSERT INTO bookings")) { staged.bookings.push(1); return [{ insertId: 1 }]; }
      if (sql.startsWith("INSERT INTO passengers")) {
        if (staged.passengers.length) throw new Error("Simulated passenger insert failure");
        staged.passengers.push(1);
        return [{}];
      }
      throw new Error("Unexpected query");
    },
    commit: async () => { Object.assign(committed, staged); },
    rollback: async () => { staged = null; },
    release: () => { released++; },
  };
  const route = loadRoute(path.join("app", "api", "bookings", "route.ts"), {
    "@/lib/db": {
      __esModule: true, default: { getConnection: async () => connection }, query: async () => [],
      queryOne: async () => ({ price: 100000, total_seats: 4, status: "active", bus_id: 1, departure_time: "08:00", depart_date: "2027-01-01" }),
    },
    "@/lib/booking-expiry": { expirePendingBookings: async () => {}, activeBookingCondition: () => "1=1" },
    "@/lib/admin-access": { authorizeAdmin: async () => ({}) },
  });
  const req = { json: async () => ({
    schedule_id: 1, contact: { name: "Test", phone: "0", email: "test@example.invalid" },
    promo_code: "TEST", expected_discount_amount: 20000,
    passengers: [
      { full_name: "Test", gender: "Laki-laki", nik: "0000000000000000", seat_number: 1 },
      { full_name: "Test 2", gender: "Perempuan", nik: "0000000000000001", seat_number: 2 },
    ],
  }) };
  assert.equal((await route.POST(req)).status, 500);
  assert.deepEqual(committed, { bookings: [], passengers: [], promoUses: 0 });
  assert.equal(staged, null);
  assert.equal(released, 1);
});

test("booking rejects nontransactional tables before writing", async () => {
  let started = false;
  const connection = {
    query: async () => [["buses", "schedules", "bookings", "passengers", "promo_codes"].map(table_name => ({
      table_name, engine: table_name === "passengers" ? "MyISAM" : "InnoDB",
    }))],
    beginTransaction: async () => { started = true; },
    release: () => {},
  };
  const route = loadRoute(path.join("app", "api", "bookings", "route.ts"), {
    "@/lib/db": {
      __esModule: true, default: { getConnection: async () => connection }, query: async () => [],
      queryOne: async () => ({ price: 100000, total_seats: 4, status: "active", bus_id: 1, departure_time: "08:00", depart_date: "2027-01-01" }),
    },
    "@/lib/booking-expiry": { expirePendingBookings: async () => {}, activeBookingCondition: () => "1=1" },
    "@/lib/admin-access": { authorizeAdmin: async () => ({}) },
  });
  const req = { json: async () => ({
    schedule_id: 1, contact: { name: "Test", phone: "0", email: "test@example.invalid" },
    passengers: [{ full_name: "Test", gender: "Laki-laki", nik: "0000000000000000", seat_number: 1 }],
  }) };
  assert.equal((await route.POST(req)).status, 503);
  assert.equal(started, false);
});
