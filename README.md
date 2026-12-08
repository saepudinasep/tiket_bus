# WarBus (1.0.0)

![Next.js](https://img.shields.io/badge/Next.js-16.5.0-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Database](https://img.shields.io/badge/database-MySQL-4479A1?logo=mysql)

WarBus (1.0.0) adalah aplikasi pemesanan tiket bus antarkota yang menghubungkan pelanggan dengan admin dan petugas dalam satu alur. Aplikasi ini dibuat untuk memudahkan pencarian jadwal dan pemilihan kursi sekaligus membantu petugas mengelola pemesanan dan mencatat pembayaran secara manual.

## Preview

### Desktop

![Preview desktop halaman pencarian tiket WarBus](public/preview-desktop.png)

<details>
<summary>Lihat tampilan panel admin</summary>

<p>
  <img src="public/preview-desktop-2.png" alt="Daftar jadwal bus di panel admin" width="49%">
  <img src="public/preview-desktop-4.png" alt="Daftar armada bus di panel admin" width="49%">
</p>
<p>
  <img src="public/preview-desktop-3.png" alt="Formulir pengubahan armada bus" width="49%">
  <img src="public/preview-desktop-5.png" alt="Pengelolaan kode promo di panel admin" width="49%">
</p>
</details>

### Mobile

<img src="public/preview-mobile-1.png" alt="Pencarian tiket pada tampilan mobile" width="220">

<details>
<summary>Lihat alur pemesanan mobile</summary>

<p>
  <img src="public/preview-mobile-2.png" alt="Hasil pencarian bus" width="30%">
  <img src="public/preview-mobile-3.png" alt="Pemilihan kursi" width="30%">
  <img src="public/preview-mobile-4.png" alt="Ringkasan kursi yang dipilih" width="30%">
</p>
<p>
  <img src="public/preview-mobile-5.png" alt="Formulir kontak pemesan" width="30%">
  <img src="public/preview-mobile-6.png" alt="Formulir data penumpang" width="30%">
  <img src="public/preview-mobile-7.png" alt="Ringkasan pemesanan dan promo" width="30%">
</p>
</details>

_Cuplikan tampilan pelanggan dan panel admin pada desktop dan mobile._

Demo lokal tersedia di [http://localhost:3000](http://localhost:3000) setelah aplikasi dijalankan. URL live demo belum dicantumkan.

## Fitur utama

**Pelanggan**

- Pencarian jadwal berdasarkan kota asal, tujuan, tanggal, dan jumlah penumpang.
- Pemilihan kursi berdasarkan ketersediaan dan pengisian data penumpang.
- Kode promo, pengecekan status booking, serta cetak tiket atau simpan sebagai PDF melalui browser.
- Pembayaran kepada petugas atau admin dengan batas waktu 24 jam.

**Admin dan petugas**

- Dashboard serta pengelolaan jadwal, booking, armada, rute, dan promo sesuai hak akses.
- Konfirmasi pembayaran manual dan pengelolaan pengguna serta hak akses oleh superadmin.
- Pilihan satu promo untuk ditampilkan pada halaman pemesanan.

## Halaman dan route

| Route                  | Fitur                                                          | Akses                |
| ---------------------- | -------------------------------------------------------------- | -------------------- |
| `/`                    | Pencarian jadwal, pemilihan kursi, pemesanan, dan Cek Booking. | Publik               |
| `/admin/login`         | Login panel administrasi.                                      | Publik               |
| `/admin`               | Dashboard operasional.                                         | `dashboard.view`     |
| `/admin/schedules`     | Daftar dan pengelolaan jadwal.                                 | `schedules.view`     |
| `/admin/bookings`      | Pencarian booking dan konfirmasi pembayaran.                   | `bookings.view`      |
| `/admin/buses`         | Pengelolaan armada.                                            | `buses.manage`       |
| `/admin/routes-manage` | Pengelolaan rute antarkota.                                    | `routes.manage`      |
| `/admin/promos`        | Pengelolaan promo dan banner.                                  | `promos.manage`      |
| `/admin/users`         | Pengelolaan pengguna.                                          | `users.manage`       |
| `/admin/permissions`   | Pengaturan hak admin dan petugas.                              | `permissions.manage` |

Cek Booking merupakan tampilan di `/`, bukan route terpisah. Hak akses mengelola atau mengonfirmasi data dapat berbeda dari hak melihat halaman.

## Teknologi

| Lapisan     | Teknologi                                                                                                                             |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend    | React, TypeScript, Tailwind CSS, CSS; tema diadaptasi dari [tweakcn Modern Minimal](https://tweakcn.com/r/themes/modern-minimal.json) |
| Backend     | Node.js, Next.js App Router dan Route Handlers                                                                                        |
| Database    | MySQL, mysql2, InnoDB                                                                                                                 |
| Autentikasi | JWT dan bcrypt untuk admin                                                                                                            |
| Pengujian   | Node.js test runner                                                                                                                   |

## Persyaratan

- Node.js **20.9 atau lebih baru** dan npm.
- MySQL yang mendukung InnoDB, JSON, dan `utf8mb4`.
- Akun database dengan akses ke tabel aplikasi dan metadata tabel untuk validasi engine.

## Instalasi dan menjalankan aplikasi

### 1. Dapatkan proyek dan instal dependensi

Jika proyek belum ada di komputer, salin URL repositori yang benar dari tempat proyek ini disimpan, lalu jalankan:

```bash
git clone <URL_REPOSITORI>
cd tiket_bus
```

Ganti `<URL_REPOSITORI>` dengan URL repositori; sesuaikan nama direktori jika berbeda. Dari direktori proyek, instal dependensi sesuai lockfile:

```bash
npm ci
```

### 2. Konfigurasi environment

Salin [`.env.example`](.env.example) menjadi `.env.local` jika belum ada. Jika sudah ada, tambahkan variabel yang belum tersedia tanpa menimpa konfigurasi yang ada.

Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

macOS/Linux:

```bash
cp .env.example .env.local
```

| Variabel      | Keterangan                                          |
| ------------- | --------------------------------------------------- |
| `DB_HOST`     | Host MySQL.                                         |
| `DB_PORT`     | Port MySQL.                                         |
| `DB_USER`     | Pengguna MySQL.                                     |
| `DB_PASSWORD` | Password MySQL.                                     |
| `DB_NAME`     | Nama database aplikasi.                             |
| `JWT_SECRET`  | Kunci untuk menandatangani sesi admin; wajib diisi. |

Buat `JWT_SECRET` yang acak dan kuat, misalnya:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Simpan hasilnya secara rahasia. `.env.local` memiliki prioritas atas `.env` untuk variabel yang sama pada development. Jangan commit kedua file tersebut atau memberi prefiks `NEXT_PUBLIC_` pada rahasia. Atur variabel yang sesuai pada environment hosting dan mulai ulang server setelah mengubah konfigurasi lokal. Mengganti `JWT_SECRET` membatalkan sesi admin sebelumnya.

### 3. Siapkan database

Untuk **database baru**, tinjau lalu impor [`database/schema.sql`](database/schema.sql) menggunakan klien MySQL. File tersebut membuat dan memilih database bernama `tiket_bus`, membuat tabel, serta mengisi data contoh. Sesuaikan `DB_NAME` dengan database yang digunakan.

> **Penting:** Jangan jalankan seluruh file pada database yang sudah berisi data. File ini menyertakan seed dan dapat menyebabkan duplikasi atau konflik. Buat cadangan dan terapkan hanya perubahan yang diperlukan setelah meninjau skema yang ada.

Tabel `buses`, `schedules`, `bookings`, `passengers`, dan `promo_codes` harus menggunakan InnoDB agar transaksi dan penguncian berfungsi. Schema untuk instalasi baru menetapkan engine tersebut; `CREATE TABLE IF NOT EXISTS` tidak mengubah engine tabel yang sudah ada.

Seed mencakup akun demonstrasi dan data contoh. Sebelum deployment, buat akun superadmin pengganti dengan kredensial yang aman, lalu hapus atau nonaktifkan akun demonstrasi.

### 4. Jalankan aplikasi

```bash
npm run dev
```

- Pelanggan: [http://localhost:3000](http://localhost:3000)
- Login admin: [http://localhost:3000/admin/login](http://localhost:3000/admin/login)

## Alur pemesanan

1. Pelanggan mencari jadwal, memilih bus dan kursi, lalu mengisi data kontak dan penumpang.
2. Sistem membuat booking berstatus **pending** dan menampilkan kode booking beserta batas pembayaran.
3. Pelanggan membayar kepada petugas atau admin. Petugas yang berwenang mencari kode booking dan memilih **Tandai Lunas** setelah menerima pembayaran.
4. Pelanggan dapat membuka **Cek Booking** dan menunjukkan kode booking kepada petugas saat keberangkatan.

Booking yang belum lunas kedaluwarsa setelah 24 jam sejak dibuat; kursinya kemudian dapat dipesan kembali. Status kedaluwarsa disimpan saat data booking atau ketersediaan berikutnya diperiksa, tanpa scheduler. Batas waktu ditampilkan menurut zona waktu perangkat pemesan. Booking lunas tidak kedaluwarsa dan tidak dapat dibatalkan; pembatalan hanya tersedia untuk booking pending yang belum kedaluwarsa.

Ketersediaan kursi ditentukan berdasarkan bus, tanggal, dan jam keberangkatan. Booking lunas tetap tercatat pada jadwal asal. Untuk keberangkatan pada tanggal lain, buat jadwal baru; formulir jadwal mendukung pembuatan hingga 30 hari berturut-turut.

Data booking, penumpang, dan penggunaan promo disimpan dalam satu transaksi. Jika hasil transaksi atau koneksi tidak dapat dipastikan, periksa kode booking atau hubungi petugas sebelum memesan ulang.

Pada halaman konfirmasi atau **Cek Booking**, pilih **Cetak / Simpan PDF**, lalu pilih printer atau **Save as PDF / Simpan sebagai PDF** pada dialog browser.

## Panel admin dan hak akses

Superadmin memiliki seluruh hak akses, termasuk pengelolaan pengguna dan pengaturan hak admin serta petugas di `/admin/permissions`. Akses admin dan petugas dapat disesuaikan; konfirmasi pembayaran memerlukan izin **Data booking** dan **Konfirmasi pembayaran booking**.

Untuk database yang sudah ada:

- Tinjau dan jalankan hanya blok `role_permissions` di [`database/schema.sql`](database/schema.sql) jika tabel tersebut belum tersedia. Superadmin kemudian dapat mengatur izin, termasuk konfirmasi pembayaran.
- Untuk banner promo, tinjau dan jalankan hanya blok `promo_banner` jika tabel tersebut belum tersedia. Pilih promo di `/admin/promos`; banner hanya tampil jika promo aktif, masih berlaku, dan memiliki kuota.

Pengelolaan rute tersedia di `/admin/routes-manage`. Mengubah kota pada rute juga mengubah informasi yang ditampilkan pada jadwal dan riwayat terkait; rute dengan jadwal tidak dapat dihapus. Promo yang telah digunakan tidak dapat dihapus, tetapi dapat dinonaktifkan.

## Struktur proyek

```text
app/          Halaman pelanggan, panel admin, komponen, dan API
database/     Skema MySQL dan data contoh
lib/          Koneksi database, autentikasi, izin, dan logika server
tests/        Tes alur booking
types/        Tipe data aplikasi
public/       Aset statis dan preview aplikasi
```

Token tema berada di [`app/globals.css`](app/globals.css).

## API Endpoints

Base URL lokal: `http://localhost:3000`. Endpoint admin selain login memerlukan token; akses ke data dan tindakan tertentu bergantung pada hak pengguna. `:id` dan `:code` adalah parameter path.

### Publik

| Metode HTTP | Endpoint                    | Deskripsi                                                   |
| ----------- | --------------------------- | ----------------------------------------------------------- |
| GET         | `/api/cities`               | Mendapatkan daftar kota asal dan tujuan.                    |
| GET         | `/api/buses`                | Mencari jadwal bus dan ketersediaan kursi.                  |
| GET         | `/api/seats`                | Melihat ketersediaan kursi untuk jadwal.                    |
| GET         | `/api/promo`                | Melihat promo yang dipilih untuk banner.                    |
| POST        | `/api/promo`                | Memvalidasi kode promo dan menghitung diskon.               |
| POST        | `/api/bookings`             | Membuat pemesanan baru.                                     |
| GET         | `/api/bookings/:code`       | Melihat detail pemesanan berdasarkan kode booking.          |
| PATCH       | `/api/bookings/:code`       | Membatalkan pemesanan pending yang belum kedaluwarsa.       |
| GET         | `/api/payment/status`       | Melihat status pembayaran pemesanan.                        |
| POST        | `/api/payment/notification` | Endpoint lama yang dinonaktifkan; mengembalikan status 410. |

### Admin dan petugas

| Metode HTTP | Endpoint                     | Deskripsi                                       |
| ----------- | ---------------------------- | ----------------------------------------------- |
| POST        | `/api/admin/login`           | Login dan membuat sesi admin.                   |
| POST        | `/api/admin/logout`          | Menghapus cookie sesi admin.                    |
| GET         | `/api/admin/me`              | Melihat profil dan hak akses pengguna saat ini. |
| GET         | `/api/admin/stats`           | Melihat statistik dashboard.                    |
| GET         | `/api/bookings`              | Mencari dan melihat daftar pemesanan.           |
| GET         | `/api/admin/bookings`        | Alias untuk daftar pemesanan admin.             |
| PATCH       | `/api/admin/bookings/:code`  | Mengonfirmasi pembayaran manual.                |
| GET         | `/api/admin/schedules`       | Melihat daftar jadwal.                          |
| POST        | `/api/admin/schedules`       | Menambahkan satu atau beberapa jadwal.          |
| GET         | `/api/admin/schedules/:id`   | Melihat detail jadwal.                          |
| PATCH       | `/api/admin/schedules/:id`   | Memperbarui jadwal.                             |
| DELETE      | `/api/admin/schedules/:id`   | Menghapus jadwal jika memenuhi syarat.          |
| GET         | `/api/admin/buses`           | Melihat daftar bus aktif.                       |
| GET         | `/api/admin/buses/:id`       | Melihat detail bus.                             |
| PATCH       | `/api/admin/buses/:id`       | Memperbarui data bus.                           |
| DELETE      | `/api/admin/buses/:id`       | Menonaktifkan bus jika memenuhi syarat.         |
| GET         | `/api/admin/operators`       | Melihat daftar operator bus.                    |
| POST        | `/api/admin/operators`       | Menambahkan operator bus.                       |
| GET         | `/api/admin/routes`          | Melihat daftar rute.                            |
| POST        | `/api/admin/routes`          | Menambahkan rute.                               |
| PATCH       | `/api/admin/routes/:id`      | Memperbarui rute.                               |
| DELETE      | `/api/admin/routes/:id`      | Menghapus rute tanpa jadwal terkait.            |
| GET         | `/api/admin/promos`          | Melihat daftar promo.                           |
| POST        | `/api/admin/promos`          | Menambahkan promo.                              |
| PATCH       | `/api/admin/promos/:id`      | Memperbarui data atau status promo.             |
| DELETE      | `/api/admin/promos/:id`      | Menghapus promo yang belum digunakan.           |
| PUT         | `/api/admin/promos/featured` | Memilih atau menghapus promo banner.            |
| GET         | `/api/admin/users`           | Melihat daftar pengguna admin dan petugas.      |
| POST        | `/api/admin/users`           | Menambahkan pengguna.                           |
| PATCH       | `/api/admin/users/:id`       | Memperbarui akun pengguna.                      |
| DELETE      | `/api/admin/users/:id`       | Menghapus pengguna lain.                        |
| GET         | `/api/admin/permissions`     | Melihat hak akses admin dan petugas.            |
| PUT         | `/api/admin/permissions`     | Memperbarui hak akses suatu role.               |

Kode booking memberikan akses ke detail penumpang dan kontak; perlakukan sebagai informasi sensitif.

## Detail API Endpoints

Bagian ini menjelaskan parameter, body, dan respons setiap endpoint di atas. Body dikirim sebagai JSON dengan `Content-Type: application/json`. `?` berarti opsional, sedangkan `| null` berarti nilai dapat kosong. Tipe berikut adalah notasi dokumentasi, bukan body JSON yang dapat dikirim secara langsung.

Contoh JSON menggunakan data ilustrasi, bukan kredensial atau data asli. Endpoint `GET` dan `DELETE`, serta logout dan notifikasi lama, tidak memerlukan request body. Contoh respons menunjukkan satu kemungkinan; status dan variasi lain dijelaskan pada masing-masing endpoint.

Respons sukses umumnya `Ok<T>` atau `Aksi`; respons kesalahan yang ditangani umumnya `ErrorAPI`. Beberapa exception yang tidak ditangani dapat menghasilkan respons framework yang berbeda. Endpoint berizin dapat mengembalikan `401` untuk sesi tidak valid dan `403` jika izin tidak mencukupi. Endpoint admin menerima cookie `busgo_admin_token` atau header `Authorization: Bearer <token>`.

**Contoh respons kesalahan — 401 Unauthorized**

```json
{ "success": false, "message": "Unauthorized" }
```

```ts
type Ok<T> = { success: true; data: T; message?: string };
type Aksi = { success: true; message: string };
type ErrorAPI = { success: false; message: string };
type Decimal = string | number;
type Tanggal = string;
type Role = 'superadmin' | 'admin' | 'petugas';
type StatusBooking = 'pending' | 'paid' | 'cancelled' | 'refunded' | 'expired';
type StatusJadwal = 'active' | 'cancelled' | 'full';
type KelasBus = 'Ekonomi' | 'Ekonomi AC' | 'Eksekutif' | 'VIP' | 'VIP Sleeper';
```

Nilai `DECIMAL` dari database dapat berupa string, sementara beberapa endpoint secara eksplisit mengubahnya menjadi number. Tanggal dan waktu mentah dari database diserialisasi sebagai string; field yang diformat oleh query dapat memiliki format berbeda. `expires_at` dikembalikan sebagai ISO 8601 UTC.

### Objek respons dan body bersama

```ts
type Penumpang = {
  id: number;
  booking_id: number;
  full_name: string;
  gender: 'Laki-laki' | 'Perempuan';
  nik: string;
  seat_number: number;
  created_at: Tanggal | null;
};
type Booking = {
  id: number;
  booking_code: string;
  schedule_id: number;
  contact_name: string;
  contact_phone: string;
  contact_email: string;
  total_price: Decimal;
  promo_code: string | null;
  discount_amount: Decimal | null;
  midtrans_order_id: string | null;
  midtrans_token: string | null;
  midtrans_url: string | null;
  payment_method: string | null;
  payment_status: StatusBooking | null;
  paid_at: Tanggal | null;
  booked_at: Tanggal | null;
};
type DetailBooking = {
  id: number;
  booking_code: string;
  contact_name: string;
  contact_phone: string;
  contact_email: string;
  total_price: Decimal;
  discount_amount: Decimal | null;
  payment_status: StatusBooking | null;
  promo_code: string | null;
  booked_at: Tanggal | null;
  expires_at: string;
  operator_name: string;
  operator_icon: string;
  operator_color: string;
  bus_class: KelasBus;
  departure_time: string;
  arrival_time: string;
  duration_text: string;
  depart_date: string;
  from_city: string;
  to_city: string;
  passengers: Penumpang[];
};
type HasilBus = {
  id: number;
  bus_id: number;
  route_id: number;
  departure_time: string;
  arrival_time: string;
  duration_text: string;
  price: number;
  depart_date: string;
  status: StatusJadwal | null;
  operator_name: string;
  operator_icon: string;
  operator_color: string;
  operator_bg: string;
  bus_class: KelasBus;
  total_seats: number;
  facilities: string[] | null;
  from_city: string;
  to_city: string;
  available_seats: number;
};
type JadwalAdmin = {
  id: number;
  depart_date: string;
  departure_time: string;
  arrival_time: string;
  duration_text: string;
  price: Decimal;
  status: StatusJadwal | null;
  operator_name: string;
  operator_icon: string;
  bus_class: KelasBus;
  total_seats: number;
  plate_number: string | null;
  from_city: string;
  to_city: string;
  booked_seats: number;
  total_bookings: number;
};
type DetailJadwal = {
  id: number;
  bus_id: number;
  route_id: number;
  departure_time: string;
  arrival_time: string;
  duration_text: string;
  price: Decimal;
  depart_date: Tanggal;
  status: StatusJadwal | null;
  created_at: Tanggal | null;
  dep_fmt: string;
  arr_fmt: string;
  date_fmt: string;
  operator_name: string;
  bus_class: KelasBus;
  total_seats: number;
  from_city: string;
  to_city: string;
};
type Armada = {
  id: number;
  bus_class: KelasBus;
  total_seats: number;
  plate_number: string | null;
  facilities: string[] | null;
  is_active: number | null;
  operator_name: string;
  operator_icon: string;
  operator_color: string;
};
type DetailArmada = {
  id: number;
  operator_id: number;
  bus_class: KelasBus;
  total_seats: number;
  plate_number: string | null;
  facilities: string[] | string | null;
  is_active: number | null;
  created_at: Tanggal | null;
  operator_name: string;
  operator_icon: string;
};
type Operator = {
  id: number;
  name: string;
  icon: string;
  color: string;
  bg_color: string;
  created_at: Tanggal | null;
};
type RuteInput = { from_city: string; to_city: string; distance_km: number | null };
type Rute = RuteInput & { id: number };
type PromoInput = {
  code: string;
  discount_pct: number;
  max_uses: number;
  valid_from: string;
  valid_until: string;
  is_active: 0 | 1;
};
type PromoAdmin = Omit<PromoInput, 'max_uses' | 'is_active'> & {
  id: number;
  max_uses: number | null;
  used_count: number | null;
  is_active: number | null;
  is_featured: number;
  status: 'inactive' | 'upcoming' | 'expired' | 'exhausted' | 'active';
};
type Pengguna = {
  id: number;
  name: string;
  email: string;
  role: Role;
  is_active: number | null;
  last_login: Tanggal | null;
  created_at: Tanggal | null;
};
```

Nama field pada objek yang menggunakan `SELECT *` mengikuti skema database yang terpasang.

### Detail endpoint publik

#### `GET /api/cities`

- Parameter/body: tidak ada.
- Respons: `200 Ok<{ from: string[]; to: string[] }>`; kesalahan server `500 ErrorAPI`.

**Respons — 200 OK**

```json
{
  "success": true,
  "data": { "from": ["Jakarta"], "to": ["Bandung"] }
}
```

#### `GET /api/buses`

- Query opsional: `from`, `to`, `date` (`YYYY-MM-DD`). Tanggal default adalah tanggal UTC saat ini; kota dicocokkan sebagian. Parameter `pax` tidak digunakan untuk penyaringan.
- Respons: `200 Ok<HasilBus[]>`; kesalahan server `500 ErrorAPI`.

**Respons — 200 OK**

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "bus_id": 1,
      "route_id": 1,
      "departure_time": "07:00",
      "arrival_time": "10:30",
      "duration_text": "3j 30m",
      "price": 150000,
      "depart_date": "2027-01-01",
      "status": "active",
      "operator_name": "Operator Contoh",
      "operator_icon": "bus",
      "operator_color": "#1d4ed8",
      "operator_bg": "rgba(29,78,216,0.15)",
      "bus_class": "Eksekutif",
      "total_seats": 32,
      "facilities": ["AC"],
      "from_city": "Jakarta",
      "to_city": "Bandung",
      "available_seats": 31
    }
  ]
}
```

#### `GET /api/seats`

- Query wajib: `schedule_id`.
- Respons: `200 Ok<{ total: number; taken: number[]; seats: { seat_number: number; is_taken: boolean }[]; bus_id: number; departure_time: string; depart_date: Tanggal }>`; `400` jika ID kosong, `404` jika jadwal tidak ditemukan, `500` untuk kesalahan server.

**Respons — 200 OK**

```json
{
  "success": true,
  "data": {
    "total": 2,
    "taken": [1],
    "seats": [
      { "seat_number": 1, "is_taken": true },
      { "seat_number": 2, "is_taken": false }
    ],
    "bus_id": 1,
    "departure_time": "07:00:00",
    "depart_date": "2027-01-01T00:00:00.000Z"
  }
}
```

#### `GET /api/promo`

- Parameter/body: tidak ada.
- Respons: `200 Ok<{ code: string; discount_pct: number } | null>`; `null` bila promo banner tidak tersedia atau tidak memenuhi syarat. Kesalahan server: `500 ErrorAPI`.

**Respons — 200 OK**

```json
{
  "success": true,
  "data": { "code": "HEMAT10", "discount_pct": 10 }
}
```

#### `POST /api/promo`

- Body: `{ code: string; total_price: number }`; kode wajib, subtotal digunakan untuk perhitungan diskon.
- Respons: `200 Ok<{ code: string; discount_pct: number; discount_amount: number | null; final_price: number | null }>` dengan `message`. Kode tidak valid menghasilkan `200 ErrorAPI`, kode kosong `400`, dan kesalahan server `500`. Handler tidak memvalidasi subtotal; hasil perhitungan non-finite diserialisasi sebagai `null`.

**Request body**

```json
{ "code": "HEMAT10", "total_price": 150000 }
```

**Respons — 200 OK**

```json
{
  "success": true,
  "data": {
    "code": "HEMAT10",
    "discount_pct": 10,
    "discount_amount": 15000,
    "final_price": 135000
  },
  "message": "Promo berhasil! Hemat 10%"
}
```

**Respons — 200 OK, kode tidak valid**

```json
{ "success": false, "message": "Kode promo tidak valid atau sudah habis" }
```

#### `POST /api/bookings`

- Body:
  ```ts
  {
    schedule_id: number;
    contact: { name: string; email: string; phone: string };
    passengers: { full_name: string; gender: "Laki-laki" | "Perempuan"; nik: string; seat_number: number }[];
    promo_code?: string | null;
    expected_discount_amount?: number;
  }
  ```
- Kontak dan sedikitnya satu penumpang wajib. Nomor kursi harus berupa bilangan bulat unik dalam kapasitas bus. Server menghitung ulang harga dan promo; `expected_discount_amount` diperiksa jika promo digunakan. Validasi format kontak dan identitas tidak dilakukan secara terperinci oleh handler.
- Respons: `201 Ok<{ booking_code: string; total_price: number; discount_amount: number; payment_status: "pending"; expires_at: string }>` dengan `message`. `400` untuk data atau jadwal tidak valid, `404` jadwal tidak ditemukan, `409` konflik kursi atau promo, `500` kesalahan server, dan `503` bila transaksi tidak siap atau hasil commit tidak diketahui. Pada hasil commit tidak diketahui, respons `ErrorAPI` juga memuat `outcome_unknown: true` dan kode booking di `message`.

**Request body**

```json
{
  "schedule_id": 1,
  "contact": {
    "name": "Pemesan Contoh",
    "email": "pemesan@example.invalid",
    "phone": "0800000000"
  },
  "passengers": [
    {
      "full_name": "Penumpang Contoh",
      "gender": "Laki-laki",
      "nik": "0000000000000000",
      "seat_number": 1
    }
  ],
  "promo_code": "HEMAT10",
  "expected_discount_amount": 15000
}
```

**Respons — 201 Created**

```json
{
  "success": true,
  "data": {
    "booking_code": "BG-ABC12345",
    "total_price": 135000,
    "discount_amount": 15000,
    "payment_status": "pending",
    "expires_at": "2027-01-02T03:00:00.000Z"
  },
  "message": "Booking dibuat. Selesaikan pembayaran kepada petugas dalam 24 jam."
}
```

**Respons — 503, hasil commit tidak diketahui**

```json
{
  "success": false,
  "outcome_unknown": true,
  "message": "Status pemesanan belum dapat dipastikan. Periksa kode BG-ABC12345 melalui Cek Booking atau hubungi petugas sebelum memesan ulang."
}
```

#### `GET /api/bookings/:code`

- Path: `code`, kode booking.
- Respons: `200 Ok<DetailBooking>`; `404` jika tidak ditemukan, `500` untuk kesalahan server.

**Respons — 200 OK**

```json
{
  "success": true,
  "data": {
    "id": 1,
    "booking_code": "BG-ABC12345",
    "contact_name": "Pemesan Contoh",
    "contact_phone": "0800000000",
    "contact_email": "pemesan@example.invalid",
    "total_price": "135000",
    "discount_amount": "15000",
    "payment_status": "pending",
    "promo_code": "HEMAT10",
    "booked_at": "2027-01-01T03:00:00.000Z",
    "expires_at": "2027-01-02T03:00:00.000Z",
    "operator_name": "Operator Contoh",
    "operator_icon": "bus",
    "operator_color": "#1d4ed8",
    "bus_class": "Eksekutif",
    "departure_time": "07:00",
    "arrival_time": "10:30",
    "duration_text": "3j 30m",
    "depart_date": "2027-01-03",
    "from_city": "Jakarta",
    "to_city": "Bandung",
    "passengers": [
      {
        "id": 1,
        "booking_id": 1,
        "full_name": "Penumpang Contoh",
        "gender": "Laki-laki",
        "nik": "0000000000000000",
        "seat_number": 1,
        "created_at": "2027-01-01T03:00:00.000Z"
      }
    ]
  }
}
```

#### `PATCH /api/bookings/:code`

- Path: `code`; body: `{ action: "cancel" }`.
- Respons: `200 Aksi`; `400` action tidak dikenal, `404` booking tidak ada, `409` bukan booking pending yang masih berlaku, `500` kesalahan server. Booking lunas tidak dapat dibatalkan.

**Request body**

```json
{ "action": "cancel" }
```

**Respons — 200 OK**

```json
{ "success": true, "message": "Booking dibatalkan" }
```

#### `GET /api/payment/status`

- Query wajib: `booking_code`.
- Respons: `200 Ok<{ booking_code: string; payment_status: StatusBooking | null; payment_method: string | null; paid_at: Tanggal | null; total_price: Decimal }>`; `400` kode kosong, `404` booking tidak ada, `500` kesalahan server.

**Respons — 200 OK**

```json
{
  "success": true,
  "data": {
    "booking_code": "BG-ABC12345",
    "payment_status": "pending",
    "payment_method": null,
    "paid_at": null,
    "total_price": "135000"
  }
}
```

#### `POST /api/payment/notification`

- Parameter/body: tidak diproses.
- Respons: `410 { message: string }`. Endpoint pembayaran online lama dinonaktifkan dan tidak mengubah status booking.

**Respons — 410 Gone**

```json
{ "message": "Notifikasi pembayaran online tidak lagi digunakan." }
```

### Detail sesi dan dashboard admin

#### `POST /api/admin/login`

- Body: `{ email: string; password: string }`; keduanya wajib.
- Respons: `200 Ok<{ user: { id: number; name: string; email: string; role: Role; is_active: number } }>` dengan `message` dan cookie `busgo_admin_token` (`HttpOnly`, `SameSite=Lax`, berlaku 24 jam, `Secure` di produksi). Token tidak ada di body; `400` field kosong, `401` kredensial salah, `500` kesalahan server.

**Request body**

```json
{ "email": "admin@example.invalid", "password": "password-contoh" }
```

**Respons — 200 OK**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "name": "Admin Contoh",
      "email": "admin@example.invalid",
      "role": "admin",
      "is_active": 1
    }
  },
  "message": "Login berhasil"
}
```

#### `POST /api/admin/logout`

- Parameter/body: tidak ada. Proxy memerlukan token.
- Respons: `200 Aksi` dan cookie dihapus. Handler tidak mencabut token bearer yang sudah diterbitkan.

**Respons — 200 OK**

```json
{ "success": true, "message": "Logout berhasil" }
```

#### `GET /api/admin/me`

- Parameter/body: tidak ada; memerlukan sesi valid.
- Respons: `200 Ok<{ id: number; name: string; email: string; role: Role; permissions: string[] }>`; `401` sesi tidak valid, `500` kesalahan server.

**Respons — 200 OK**

```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Admin Contoh",
    "email": "admin@example.invalid",
    "role": "admin",
    "permissions": ["dashboard.view", "bookings.view"]
  }
}
```

#### `GET /api/admin/stats`

- Izin: `dashboard.view`. Parameter/body: tidak ada.
- Respons: `200 Ok<Statistik>`; `500` kesalahan server.

  ```ts
  type Statistik = {
    totalBookings: number;
    todayBookings: number;
    totalPassengers: number;
    totalRevenue?: Decimal;
    recentBookings: { date: string; count: number; revenue?: Decimal }[];
    topRoutes: { from_city: string; to_city: string; total: number }[];
    latestBookings: {
      booking_code: string;
      contact_name: string;
      total_price?: Decimal;
      payment_status: StatusBooking | null;
      booked_at: Tanggal | null;
      from_city: string;
      to_city: string;
      depart_date: string;
      departure_time: string;
    }[];
  };
  ```

- `totalRevenue`, `recentBookings[].revenue`, dan `latestBookings[].total_price` hanya disertakan dengan izin `dashboard.revenue`.

**Respons — 200 OK, dengan izin pendapatan**

```json
{
  "success": true,
  "data": {
    "totalBookings": 1,
    "totalRevenue": "135000",
    "todayBookings": 1,
    "totalPassengers": 1,
    "recentBookings": [{ "date": "01 Jan", "count": 1, "revenue": "135000" }],
    "topRoutes": [{ "from_city": "Jakarta", "to_city": "Bandung", "total": 1 }],
    "latestBookings": [
      {
        "booking_code": "BG-ABC12345",
        "contact_name": "Pemesan Contoh",
        "total_price": "135000",
        "payment_status": "paid",
        "booked_at": "2027-01-01T03:00:00.000Z",
        "from_city": "Jakarta",
        "to_city": "Bandung",
        "depart_date": "2027-01-03",
        "departure_time": "07:00"
      }
    ]
  }
}
```

#### `GET /api/bookings`

- Izin: `bookings.view`. Query opsional: `search`, untuk kode booking, nama kontak, kota asal, atau tujuan. Hasil dibatasi hingga 100 baris.
- Respons: `200 Ok<(Booking & { operator_name: string; from_city: string; to_city: string; departure_time: string; depart_date: string })[]>`; `500` kesalahan server.

**Respons — 200 OK**

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "booking_code": "BG-ABC12345",
      "schedule_id": 1,
      "contact_name": "Pemesan Contoh",
      "contact_phone": "0800000000",
      "contact_email": "pemesan@example.invalid",
      "total_price": "135000",
      "promo_code": "HEMAT10",
      "discount_amount": "15000",
      "midtrans_order_id": null,
      "midtrans_token": null,
      "midtrans_url": null,
      "payment_method": null,
      "payment_status": "pending",
      "paid_at": null,
      "booked_at": "2027-01-01T03:00:00.000Z",
      "operator_name": "Operator Contoh",
      "from_city": "Jakarta",
      "to_city": "Bandung",
      "departure_time": "07:00",
      "depart_date": "2027-01-03"
    }
  ]
}
```

#### `GET /api/admin/bookings`

- Izin, query, dan respons sama dengan `GET /api/bookings`; endpoint ini adalah alias handler tersebut.

**Respons — 200 OK**

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "booking_code": "BG-ABC12345",
      "schedule_id": 1,
      "contact_name": "Pemesan Contoh",
      "contact_phone": "0800000000",
      "contact_email": "pemesan@example.invalid",
      "total_price": "135000",
      "promo_code": "HEMAT10",
      "discount_amount": "15000",
      "midtrans_order_id": null,
      "midtrans_token": null,
      "midtrans_url": null,
      "payment_method": null,
      "payment_status": "pending",
      "paid_at": null,
      "booked_at": "2027-01-01T03:00:00.000Z",
      "operator_name": "Operator Contoh",
      "from_city": "Jakarta",
      "to_city": "Bandung",
      "departure_time": "07:00",
      "depart_date": "2027-01-03"
    }
  ]
}
```

#### `PATCH /api/admin/bookings/:code`

- Izin: `bookings.manage`. Path: `code`; body: `{ action: "confirm_payment" }`.
- Respons: `200 Aksi`; `400` action salah, `409` booking tidak ditemukan, telah diproses, atau kedaluwarsa, `500` kesalahan server. Konfirmasi mengubah status menjadi `paid` dan metode menjadi `manual`.

**Request body**

```json
{ "action": "confirm_payment" }
```

**Respons — 200 OK**

```json
{ "success": true, "message": "Pembayaran manual berhasil dikonfirmasi." }
```

### Detail jadwal, armada, operator, dan rute

#### `GET /api/admin/schedules`

- Izin: `schedules.view`. Query opsional: `date` (`YYYY-MM-DD`) dan `page` (default `1`).
- Respons: `200 Ok<JadwalAdmin[]> & { pagination: { page: number; limit: number; total: number; pages: number } }`; limit 20 baris; `500` kesalahan server. `booked_seats` menghitung kursi booking aktif pada jadwal tersebut, sedangkan `total_bookings` menghitung booking lunas.

**Respons — 200 OK**

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "depart_date": "2027-01-03",
      "departure_time": "07:00",
      "arrival_time": "10:30",
      "duration_text": "3j 30m",
      "price": "150000",
      "status": "active",
      "operator_name": "Operator Contoh",
      "operator_icon": "bus",
      "bus_class": "Eksekutif",
      "total_seats": 32,
      "plate_number": "B 1234 XX",
      "from_city": "Jakarta",
      "to_city": "Bandung",
      "booked_seats": 1,
      "total_bookings": 0
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 1, "pages": 1 }
}
```

#### `POST /api/admin/schedules`

- Izin: `schedules.manage`. Body: `{ bus_id: number; route_id: number; departure_time: string; arrival_time: string; price: number; depart_date: string; duration_text?: string; repeat_days?: number | string }`. `repeat_days` default 1 dan dibatasi maksimal 30; tanggal duplikat dalam pengulangan dilewati.
- Respons: `201 Ok<{ inserted: number; ids: number[] }>` dengan `message`; `400` data tidak lengkap, `409` jadwal awal duplikat, `500` kesalahan server.

**Request body**

```json
{
  "bus_id": 1,
  "route_id": 1,
  "departure_time": "07:00",
  "arrival_time": "10:30",
  "price": 150000,
  "depart_date": "2027-01-03",
  "duration_text": "3j 30m",
  "repeat_days": 2
}
```

**Respons — 201 Created**

```json
{
  "success": true,
  "data": { "inserted": 2, "ids": [1, 2] },
  "message": "2 jadwal berhasil ditambahkan"
}
```

#### `GET /api/admin/schedules/:id`

- Izin: `schedules.view`. Path: `id`.
- Respons: `200 Ok<DetailJadwal>`; `404` jadwal tidak ditemukan.

**Respons — 200 OK**

```json
{
  "success": true,
  "data": {
    "id": 1,
    "bus_id": 1,
    "route_id": 1,
    "departure_time": "07:00:00",
    "arrival_time": "10:30:00",
    "duration_text": "3j 30m",
    "price": "150000",
    "depart_date": "2027-01-03T00:00:00.000Z",
    "status": "active",
    "created_at": "2027-01-01T03:00:00.000Z",
    "dep_fmt": "07:00",
    "arr_fmt": "10:30",
    "date_fmt": "2027-01-03",
    "operator_name": "Operator Contoh",
    "bus_class": "Eksekutif",
    "total_seats": 32,
    "from_city": "Jakarta",
    "to_city": "Bandung"
  }
}
```

#### `PATCH /api/admin/schedules/:id`

- Izin: `schedules.manage`. Path: `id`; body: `{ departure_time?: string; arrival_time?: string; duration_text?: string; price?: number; status?: StatusJadwal }`. Nilai kosong atau falsy diabaikan.
- Respons: `200 Aksi`. Handler tidak memeriksa apakah ID ada.

**Request body**

```json
{ "departure_time": "08:00", "price": 160000, "status": "active" }
```

**Respons — 200 OK**

```json
{ "success": true, "message": "Jadwal berhasil diupdate" }
```

#### `DELETE /api/admin/schedules/:id`

- Izin: `schedules.manage`. Path: `id`; tanpa body.
- Respons: `200 Aksi`; `409` jika memiliki booking aktif. Database dapat menolak penghapusan jika masih ada histori booking terkait.

**Respons — 200 OK**

```json
{ "success": true, "message": "Jadwal berhasil dihapus" }
```

#### `GET /api/admin/buses`

- Izin: `buses.manage` atau `schedules.manage`. Parameter/body: tidak ada.
- Respons: `200 Ok<Armada[]>` untuk bus aktif.

**Respons — 200 OK**

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "bus_class": "Eksekutif",
      "total_seats": 32,
      "plate_number": "B 1234 XX",
      "facilities": ["AC"],
      "is_active": 1,
      "operator_name": "Operator Contoh",
      "operator_icon": "bus",
      "operator_color": "#1d4ed8"
    }
  ]
}
```

#### `GET /api/admin/buses/:id`

- Izin: `buses.manage`. Path: `id`.
- Respons: `200 Ok<DetailArmada>`; `404` bus tidak ditemukan.

**Respons — 200 OK**

```json
{
  "success": true,
  "data": {
    "id": 1,
    "operator_id": 1,
    "bus_class": "Eksekutif",
    "total_seats": 32,
    "plate_number": "B 1234 XX",
    "facilities": ["AC"],
    "is_active": 1,
    "created_at": "2027-01-01T03:00:00.000Z",
    "operator_name": "Operator Contoh",
    "operator_icon": "bus"
  }
}
```

#### `PATCH /api/admin/buses/:id`

- Izin: `buses.manage`. Path: `id`; body: `{ operator_id?: number; bus_class?: KelasBus; total_seats?: number; plate_number?: string; facilities?: string[] | string; is_active?: 0 | 1 }`. String fasilitas dipisahkan dengan koma.
- Respons: `200 Aksi`; `400` tidak ada perubahan, `404` bus tidak ada, `409` pelat duplikat, `500` kesalahan server.

**Request body**

```json
{
  "bus_class": "Eksekutif",
  "total_seats": 32,
  "plate_number": "B 1234 XX",
  "facilities": ["AC", "WiFi"]
}
```

**Respons — 200 OK**

```json
{ "success": true, "message": "Bus berhasil diperbarui" }
```

#### `DELETE /api/admin/buses/:id`

- Izin: `buses.manage`. Path: `id`; tanpa body.
- Respons: `200 Aksi` setelah menonaktifkan bus; `409` jika masih ada jadwal aktif hari ini atau berikutnya, `500` kesalahan server. Handler tidak memeriksa apakah ID ada.

**Respons — 200 OK**

```json
{ "success": true, "message": "Bus berhasil dinonaktifkan" }
```

#### `GET /api/admin/operators`

- Izin: `buses.manage`. Parameter/body: tidak ada.
- Respons: `200 Ok<Operator[]>`.

**Respons — 200 OK**

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Operator Contoh",
      "icon": "bus",
      "color": "#1d4ed8",
      "bg_color": "rgba(29,78,216,0.15)",
      "created_at": "2027-01-01T03:00:00.000Z"
    }
  ]
}
```

#### `POST /api/admin/operators`

- Izin: `buses.manage`. Body: `{ name: string; icon?: string; color?: string; bg_color?: string }`; `name` wajib.
- Respons: `201 Ok<{ id: number }>` dengan `message`; `400` nama kosong.

**Request body**

```json
{ "name": "Operator Contoh", "icon": "bus", "color": "#1d4ed8", "bg_color": "rgba(29,78,216,0.15)" }
```

**Respons — 201 Created**

```json
{ "success": true, "data": { "id": 1 }, "message": "Operator ditambahkan" }
```

#### `GET /api/admin/routes`

- Izin: `routes.manage` atau `schedules.manage`. Parameter/body: tidak ada.
- Respons: `200 Ok<Rute[]>`.

**Respons — 200 OK**

```json
{
  "success": true,
  "data": [{ "id": 1, "from_city": "Jakarta", "to_city": "Bandung", "distance_km": 160 }]
}
```

#### `POST /api/admin/routes`

- Izin: `routes.manage`. Body: `RuteInput`; nama kota wajib, berbeda, dan maksimal 100 karakter. `distance_km` wajib berupa integer positif maksimal 2147483647 atau `null`.
- Respons: `201 Ok<Rute>` dengan `message`; `400` input tidak valid, `500` kesalahan server.

**Request body**

```json
{ "from_city": "Jakarta", "to_city": "Bandung", "distance_km": 160 }
```

**Respons — 201 Created**

```json
{
  "success": true,
  "data": { "id": 1, "from_city": "Jakarta", "to_city": "Bandung", "distance_km": 160 },
  "message": "Rute berhasil ditambahkan"
}
```

#### `PATCH /api/admin/routes/:id`

- Izin: `routes.manage`. Path: `id`, integer positif maksimal 2147483647; body: `RuteInput` lengkap dengan aturan yang sama seperti penambahan rute.
- Respons: `200 Ok<Rute>` dengan `message`; `400` ID atau input tidak valid, `404` rute tidak ada, `500` kesalahan server.

**Request body**

```json
{ "from_city": "Jakarta", "to_city": "Bandung", "distance_km": 165 }
```

**Respons — 200 OK**

```json
{
  "success": true,
  "data": { "id": 1, "from_city": "Jakarta", "to_city": "Bandung", "distance_km": 165 },
  "message": "Rute berhasil diperbarui"
}
```

#### `DELETE /api/admin/routes/:id`

- Izin: `routes.manage`. Path: `id`, integer positif maksimal 2147483647; tanpa body.
- Respons: `200 Aksi`; `400` ID tidak valid, `404` rute tidak ada, `409` masih memiliki jadwal terkait, `500` kesalahan server.

**Respons — 200 OK**

```json
{ "success": true, "message": "Rute berhasil dihapus" }
```

### Detail promo, pengguna, dan hak akses

`PromoInput` memerlukan kode tanpa spasi maksimal 30 karakter, `discount_pct` integer 1–100, `max_uses` integer 1–2147483647, tanggal valid `YYYY-MM-DD` dengan awal tidak melebihi akhir, dan `is_active` bernilai `0` atau `1`. ID promo harus berupa integer positif maksimal 2147483647.

#### `GET /api/admin/promos`

- Izin: `promos.manage`. Parameter/body: tidak ada.
- Respons: `200 Ok<PromoAdmin[]>`; `500` kesalahan server.

**Respons — 200 OK**

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "code": "HEMAT10",
      "discount_pct": 10,
      "max_uses": 100,
      "used_count": 1,
      "is_active": 1,
      "is_featured": 1,
      "valid_from": "2027-01-01",
      "valid_until": "2027-01-31",
      "status": "active"
    }
  ]
}
```

#### `POST /api/admin/promos`

- Izin: `promos.manage`. Body: `PromoInput`.
- Respons: `201 Ok<{ id: number }>` dengan `message`; `400` input tidak valid, `409` kode sudah digunakan, `500` kesalahan server.

**Request body**

```json
{
  "code": "HEMAT10",
  "discount_pct": 10,
  "max_uses": 100,
  "valid_from": "2027-01-01",
  "valid_until": "2027-01-31",
  "is_active": 1
}
```

**Respons — 201 Created**

```json
{ "success": true, "data": { "id": 1 }, "message": "Promo berhasil ditambahkan" }
```

#### `PATCH /api/admin/promos/:id`

- Izin: `promos.manage`. Path: `id`; body: `PromoInput` lengkap atau `{ is_active: 0 | 1 }` saja.
- Respons: `200 Aksi`; `400` ID atau input tidak valid, `404` promo tidak ada, `409` kode duplikat atau kuota lebih kecil dari penggunaan, `500` kesalahan server.

**Request body — ubah status**

```json
{ "is_active": 0 }
```

**Request body — ubah seluruh data promo**

```json
{
  "code": "HEMAT10",
  "discount_pct": 10,
  "max_uses": 150,
  "valid_from": "2027-01-01",
  "valid_until": "2027-01-31",
  "is_active": 1
}
```

**Respons — 200 OK**

```json
{ "success": true, "message": "Promo berhasil diperbarui" }
```

#### `DELETE /api/admin/promos/:id`

- Izin: `promos.manage`. Path: `id`; tanpa body.
- Respons: `200 Aksi`; `400` ID tidak valid, `404` promo tidak ada, `409` promo sudah digunakan atau data penggunaan tidak tersedia, `500` kesalahan server.

**Respons — 200 OK**

```json
{ "success": true, "message": "Promo berhasil dihapus" }
```

#### `PUT /api/admin/promos/featured`

- Izin: `promos.manage`. Body: `{ promo_id: number | null }`; ID positif memilih promo, `null` menghapus pilihan banner.
- Respons: `200 Aksi`; `400` input tidak valid, `404` promo tidak ada, `500` kesalahan server.

**Request body**

```json
{ "promo_id": 1 }
```

**Respons — 200 OK**

```json
{ "success": true, "message": "Promo banner diperbarui" }
```

#### `GET /api/admin/users`

- Izin: `users.manage`. Parameter/body: tidak ada.
- Respons: `200 Ok<Pengguna[]>`; password tidak disertakan.

**Respons — 200 OK**

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Petugas Contoh",
      "email": "petugas@example.invalid",
      "role": "petugas",
      "is_active": 1,
      "last_login": null,
      "created_at": "2027-01-01T03:00:00.000Z"
    }
  ]
}
```

#### `POST /api/admin/users`

- Izin: `users.manage`. Body: `{ name: string; email: string; password: string; role: Role }`; semua field wajib.
- Respons: `201 Ok<{ id: number }>` dengan `message`; `400` field kosong, `409` email sudah terdaftar.

**Request body**

```json
{
  "name": "Petugas Contoh",
  "email": "petugas@example.invalid",
  "password": "password-contoh",
  "role": "petugas"
}
```

**Respons — 201 Created**

```json
{ "success": true, "data": { "id": 1 }, "message": "User berhasil ditambahkan" }
```

#### `PATCH /api/admin/users/:id`

- Izin: `users.manage`. Path: `id`; body: `{ password?: string; is_active?: boolean; role?: Role }`.
- Respons: `200 Aksi`. Handler tidak memeriksa apakah ID ada.

**Request body**

```json
{ "password": "password-baru-contoh", "is_active": true, "role": "petugas" }
```

**Respons — 200 OK**

```json
{ "success": true, "message": "User diperbarui" }
```

#### `DELETE /api/admin/users/:id`

- Izin: `users.manage`. Path: `id`; tanpa body.
- Respons: `200 Aksi`; `400` jika menghapus akun sendiri. Handler tidak memeriksa apakah ID ada.

**Respons — 200 OK**

```json
{ "success": true, "message": "User dihapus" }
```

#### `GET /api/admin/permissions`

- Izin: `permissions.manage`. Parameter/body: tidak ada.
- Respons: `200 Ok<{ role: "admin" | "petugas"; permission: string; allowed: number }[]>`; `500` kesalahan server.

**Respons — 200 OK**

```json
{
  "success": true,
  "data": [
    { "role": "petugas", "permission": "bookings.view", "allowed": 1 },
    { "role": "petugas", "permission": "bookings.manage", "allowed": 1 }
  ]
}
```

#### `PUT /api/admin/permissions`

- Izin: `permissions.manage`. Body: `{ role: "admin" | "petugas"; permissions: string[] }`; daftar menggantikan seluruh izin yang dapat diatur untuk role tersebut.
- Izin yang dapat diatur: `dashboard.view`, `dashboard.revenue`, `schedules.view`, `schedules.manage`, `bookings.view`, `bookings.manage`, `buses.manage`, `routes.manage`, dan `promos.manage`. `dashboard.revenue`, `schedules.manage`, dan `bookings.manage` masing-masing memerlukan izin `.view` yang sesuai. `users.manage` dan `permissions.manage` hanya dimiliki superadmin.
- Respons: `200 Aksi`; `400` role, izin, duplikasi, atau ketergantungan tidak valid; `500` kesalahan server.

**Request body**

```json
{ "role": "petugas", "permissions": ["bookings.view", "bookings.manage"] }
```

**Respons — 200 OK**

```json
{ "success": true, "message": "Permission berhasil diperbarui" }
```

## Perintah pengembangan

| Perintah                                    | Kegunaan                                             |
| ------------------------------------------- | ---------------------------------------------------- |
| `npm run dev`                               | Menjalankan server development.                      |
| `npm run build`                             | Membuat build produksi.                              |
| `npm run start`                             | Menjalankan build produksi.                          |
| `npm run lint`                              | Menjalankan ESLint.                                  |
| `node --test tests\manual-booking.test.mjs` | Menjalankan tes booking dan transaksi berbasis mock. |

## Catatan deployment

- Konfigurasikan variabel environment secara terpisah untuk setiap environment dan jangan masukkan rahasia ke repositori.
- Pastikan server aplikasi dapat mengakses MySQL, engine tabel sesuai persyaratan, dan akun demonstrasi tidak digunakan di produksi.
- Integrasi Midtrans tidak lagi digunakan. Transaksi lama yang masih berjalan perlu ditangani secara manual melalui dashboard Midtrans; notifikasinya tidak lagi mengubah status booking.

## Kontribusi

Laporan bug dan usulan perbaikan dapat disampaikan melalui fitur issue pada repositori proyek. Sertakan langkah reproduksi, hasil yang diharapkan, dan informasi lingkungan tanpa menyertakan kredensial atau data pribadi.

Untuk mengusulkan perubahan, buat branch dari versi terbaru, lakukan perubahan yang terfokus, jalankan pemeriksaan yang relevan, lalu ajukan pull request dengan penjelasan dan hasil pengujian.
