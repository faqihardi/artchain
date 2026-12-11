# ArtChain — Digital Creative Asset Registration and Verification

MVP registrasi dan verifikasi karya digital: creator mengunggah karya, sistem menghitung SHA-256, mendaftarkannya ke smart contract `ArtworkRegistry` di jaringan Hyperledger Besu QBFT lokal (4 validator, Chain ID 1337), lalu siapa pun dapat memverifikasi integritas file memakai Artwork ID + file. Detail kebutuhan ada di `docs/srs.md`.

## Arsitektur

```text
Browser (React) → Laravel API → MySQL (metadata) + Blockchain Adapter (Node.js/ethers) → Besu → ArtworkRegistry.sol
```

- Browser tidak pernah memegang private key dan tidak berbicara langsung ke Besu; hash hanya dihitung di server.
- `ArtworkRegistry` bersifat append-only: tidak ada fungsi ubah/hapus data; hanya registrar terdaftar yang bisa menulis.

## Layanan dan port

| Layanan | Lokasi | Port | Catatan |
|---|---|---|---|
| Besu QBFT (4 validator + rpcnode) | `besu-test-network/` | 8545 (RPC) | Chain ID 1337, `zeroBaseFee`; explorer :25000, Chainlens :8081, Grafana :3000 |
| Blockchain adapter | `blockchain/adapter/` | 3001 | Private, wajib bearer token (`BLOCKCHAIN_ADAPTER_TOKEN`) |
| Laravel API | `apps/api/` | 8000 | `php artisan serve`, prefix `/api` |
| Web (Vite dev) | `apps/web/` | 5173 | Proxy `/api` → `http://127.0.0.1:8000` |

## Menjalankan dari nol

1. **Jaringan:** `cd besu-test-network && docker compose up -d` (jangan `down -v`; lihat README di folder itu).
2. **Deploy kontrak (sekali per jaringan):** `cd blockchain && npx hardhat compile && npx hardhat run scripts/deploy.ts --network besu`; catat address.
3. **Adapter:** salin `blockchain/adapter/.env.example` → `.env`, isi RPC/Chain ID/address/signer/token, lalu `npm start`.
4. **API:** `cd apps/api`, isi `.env` (database + `ARTWORK_REGISTRY_ADDRESS` + `BLOCKCHAIN_ADAPTER_*`), `php artisan migrate`, `php artisan serve`.
5. **Web:** `cd apps/web && npm install && npm run dev` → `http://localhost:5173`.

Jika address kontrak sudah ada di `.env` dan jaringan belum pernah di-reset, langkah 2 bisa dilewati setelah verifikasi `eth_getCode` mengembalikan bytecode.

## Struktur

```text
artchain/
├── apps/
│   ├── api/          # Laravel 12 + Sanctum: auth, upload, hashing, audit, verify
│   └── web/          # React + TS + Vite + Tailwind: UI MVP
├── blockchain/
│   ├── contracts/    # ArtworkRegistry.sol
│   ├── scripts/      # deploy, set-registrar, test live network
│   ├── test/         # test mocha di jaringan simulasi lokal
│   └── adapter/      # service Node.js/ethers (satu-satunya signer)
├── besu-test-network/ # quickstart QBFT 4 validator (docker compose, di-ignore Git — kunci validator; dokumentasi: docs/besu-network.md)
└── docs/             # SRS, handoff harian, testing report, demo script
```

## Testing

| Suite | Perintah | Lokasi |
|---|---|---|
| Smart contract | `npx hardhat test mocha` | `blockchain/` |
| Adapter | `npm test` | `blockchain/adapter/` |
| API | `php artisan test` | `apps/api/` |
| Web | `npm test` dan `npm run build` | `apps/web/` |

Hasil eksekusi dan pemetaan ke TC SRS ada di `docs/testing-report.md`.

## Keamanan singkat

- Private key hanya ada di `.env` adapter/keystore Hardhat — tidak pernah dikirim ke Laravel, browser, atau log.
- Adapter hanya mengekspos operasi ArtChain (bukan proxy RPC arbitrer) dan menolak request tanpa bearer token.
- Creator address adalah identitas platform yang ditetapkan server, bukan wallet user.
- Verifikasi publik hanya membuktikan integritas file terhadap catatan blockchain, bukan hak cipta.

## Dokumen

- `docs/srs.md` — spesifikasi kebutuhan.
- `docs/day-2-api-setup.md`, `docs/day-3-frontend-setup.md`, `docs/day-4-testing-and-demo.md` — handoff implementasi.
- `docs/testing-report.md` — hasil pengujian TC-001..015 + acceptance criteria.
- `docs/demo-script.md` — runbook demonstrasi.
