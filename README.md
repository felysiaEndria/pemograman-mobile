# Aplikasi Android Inventory (React Native + Express.js + MySQL)

Aplikasi manajemen inventory Android berbasis **React Native (JavaScript)** yang terhubung ke REST API **Express.js** dan database **MySQL** (`mysql2`).

## Struktur Project

- `App.js`, `Home.js`, `Gallery.js`, `About.js` — Layar utama aplikasi mobile (Dashboard/Daftar Inventory, Kelola Barang & Riwayat Stok, Pengaturan Server).
- `src/services/api.js` — Helper request HTTP ke backend Express.
- `backend/` — Server REST API Express.js + skema database MySQL (`schema.sql`).

## 1. Setup Database & Backend (`backend/`)

1. Pastikan MySQL server sudah berjalan, lalu jalankan skema database dari `backend/schema.sql`.
2. Salin `backend/.env.example` menjadi `backend/.env` dan sesuaikan kredensial MySQL Anda.
3. Install dependensi dan jalankan server:

```sh
cd backend
npm install
npm start
```

Server akan berjalan di `http://localhost:3000`.

## 2. Menjalankan Aplikasi Android (React Native)

1. Install dependensi di root project (jika belum):

```sh
npm install
```

2. Jalankan Metro dan aplikasi Android:

```sh
npm start
npm run android
```

> **Catatan Koneksi:** Secara default, aplikasi mengarah ke `http://10.0.2.2:3000/api` (untuk Android Emulator). Jika menggunakan perangkat fisik Android, buka tab **Pengaturan** di aplikasi dan ubah URL ke IP LAN komputer Anda (misal `http://192.168.1.10:3000/api`).
