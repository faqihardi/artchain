# ArtChain API (Laravel)

Backend MVP ArtChain: autentikasi Sanctum, pengelolaan karya, hashing SHA-256, storage file, dan integrasi blockchain via adapter. Spesifikasi lengkap ada di `docs/srs.md`, konfigurasi ada di `docs/day-2-api-setup.md`.

## Setup

```sh
composer install
cp .env.example .env   # lalu isi nilai di bawah
php artisan key:generate
php artisan migrate
php artisan serve      # http://127.0.0.1:8000
```

Variabel `.env` yang penting:

| Variabel | Catatan |
|---|---|
| `DB_*` | MySQL/MariaDB untuk dev/demo; test memakai SQLite `:memory:` otomatis |
| `BLOCKCHAIN_CHAIN_ID` | `1337` — divalidasi terhadap `/health` adapter |
| `ARTWORK_REGISTRY_ADDRESS` | Address deployment aktif; harus sama dengan adapter |
| `BLOCKCHAIN_ADAPTER_URL` | `http://127.0.0.1:3001` |
| `BLOCKCHAIN_ADAPTER_TOKEN` | Sama dengan adapter; jangan pernah di-commit/log |

## Endpoint (`/api`)

| Method | Path | Auth | Fungsi |
|---|---|---|---|
| POST | `/register` | – | Buat akun + `blockchain_address` platform + token |
| POST | `/login` | – | Login; address tetap sama di login berikutnya |
| POST | `/artworks/verify` | – | Verifikasi publik: `artwork_id` + `file` → `VERIFIED`/`TAMPERED`/`NOT_FOUND` |
| GET | `/artworks/{id}/file` | token (header atau `?token=`) | Stream file asli untuk pemilik (preview `<img>`/`<iframe>`) |
| GET | `/user` | Bearer | Identitas user aktif |
| POST | `/logout` | Bearer | Hapus token aktif |
| GET | `/artworks` | Bearer | Daftar karya milik creator (paginasi) |
| POST | `/artworks` | Bearer | Upload + registrasi (`title`, `description?`, `file` ≤10 MB; JPEG/PNG/GIF/WebP/PDF) |
| GET | `/artworks/{id}` | Bearer | Detail karya + transaksi (hanya pemilik) |
| POST | `/artworks/{id}/audit` | Bearer | Bandingkan DB ↔ storage ↔ chain (`MATCH`/`MISMATCH`, read-only) |

Kode error aman: `422` validasi, `409` `artwork_already_registered` / `artwork_registration_in_progress`, `503` `blockchain_unavailable` / `chain_id_mismatch`, `404` `artwork_not_found`.

## Testing

```sh
php artisan test
```

Feature test (Pest, SQLite `:memory:`, adapter di-mock via `Http::fake`) mencakup: auth persisten + penolakan password salah, upload valid/invalid, hashing, status `confirmed`/`failed` + larangan retry otomatis, otorisasi antar-user, verify VERIFIED/TAMPERED/NOT_FOUND + logging, dan audit MATCH/MISMATCH.

## Struktur kunci

- `app/Http/Controllers/Api/` — AuthController, ArtworkController.
- `app/Services/ArtworkRegistrationService.php` — hash stream → simpan `pending` → receipt → `confirmed`/`failed`.
- `app/Services/ArtworkVerificationService.php` — verify publik + audit tiga arah (DB/storage/chain).
- `app/Services/Blockchain/` — kontrak `ArtworkBlockchain`, implementasi HTTP, `BlockchainException` berkode aman.
- `config/blockchain.php` — sumber konfigurasi blockchain dari env.
