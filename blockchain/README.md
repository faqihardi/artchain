# ArtChain Blockchain

Pengembangan smart contract `ArtworkRegistry` (Solidity 0.8.39, Hardhat 3 + ethers v6) dan adapter Node.js yang menjadi satu-satunya penanda tangan transaksi.

## ArtworkRegistry

- `registerArtwork(string artworkId, address creator, bytes32 fileHash)` — hanya registrar terdaftar (`onlyRegistrar`); menolak ID kosong, creator nol, hash nol, dan ID duplikat.
- `getArtwork(string artworkId)` — baca data; revert `Artwork not found` bila belum terdaftar.
- `verifyArtwork(string artworkId, bytes32 currentFileHash)` — `true` bila hash sama, `false` bila beda atau ID tidak ada.
- `setRegistrar(address, bool)` — hanya owner; mengatur otorisasi registrar (event `RegistrarUpdated`).
- Tidak ada fungsi ubah/hapus: data bersifat append-only.

`fileHash` adalah SHA-256 file dalam format `bytes32` (`0x` + 64 hex) — dihitung oleh Laravel, bukan di sini.

## Perintah

```sh
npx hardhat compile                      # kompilasi
npx hardhat test mocha                   # test di jaringan simulasi lokal (tanpa Besu)
npx hardhat run scripts/deploy.ts --network besu   # deploy ke Besu lokal
```

Akun deploy diambil dari configuration variable `BESU_PRIVATE_KEY`:

```sh
npx hardhat keystore set BESU_PRIVATE_KEY
```

Jaringan `besu` di `hardhat.config.ts` mengarah ke `http://localhost:8545` (Chain ID 1337) — network quickstart di `besu-test-network/` harus hidup dulu. **Address kontrak berubah setiap deploy ulang**: perbarui `ARTWORK_REGISTRY_ADDRESS` di `blockchain/adapter/.env` dan `apps/api/.env`.

## Scripts

| Script | Fungsi |
|---|---|
| `scripts/deploy.ts` | Deploy + tampilkan address, tx hash, dan owner |
| `scripts/set-registrar.ts` | Cek/otorisasi application signer sebagai registrar (idempoten). `ARTWORK_REGISTRY_ADDRESS=0x… REGISTRAR_ADDRESS=0x… npx hardhat run scripts/set-registrar.ts --network besu` |
| `scripts/test-contract.ts` | Uji registrasi + verifikasi di network aktif |
| `scripts/test-authorization.ts` | TC-013: pastikan akun tanpa otorisasi ditolak di network aktif |

## Test

`npx hardhat test mocha` menjalankan `test/ArtworkRegistry.test.ts` di jaringan simulasi (EDR), mencakup TC-012/013/015 pada level kontrak: penyimpanan data, verify hash sama/beda, penolakan duplikat, penolakan non-registrar, validasi input, dan aturan `setRegistrar`. Test live network (`scripts/test-*.ts`) dijalankan terpisah saat Besu hidup.

## Adapter

Lihat `adapter/README.md`. Ringkas: HTTP service di `127.0.0.1:3001` dengan `/health`, `POST /artworks`, `GET /artworks/:artworkId`; semua endpoint wajib bearer token; konfigurasi lengkap di `adapter/.env.example`. Adapter tidak pernah menerima contract address, ABI, atau method arbitrer dari request.
