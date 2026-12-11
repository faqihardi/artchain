# ArtChain — Skrip Video Presentasi

Target durasi rekaman: **12–15 menit**. Format: narasi (yang diucapkan) + aksi layar + command terminal. Tanda `[UI]` = aksi di browser, `[TERM]` = aksi di terminal, `[SLIDE]` = tampilkan slide/diagram. File pendukung: `docs/demo-script.md` (runbook teknis), `docs/testing-report.md` (bukti pengujian).

## Persiapan rekaman

- Rekam layar (OBS) 1080p; font terminal 16–18pt; zoom browser 110–125%.
- Siapkan 3 terminal tab: (1) jaringan/chain, (2) adapter+API, (3) skrip SQL.
- Pre-flight (jalankan sebelum rekam, sesuai `docs/demo-script.md` bagian 0): Besu hidup, `eth_chainId` → `0x539`, `eth_getCode` kontrak berisi bytecode, adapter `/health` OK, API + web jalan.
- Siapkan file: `karya-asli.png`, salinannya untuk dimodifikasi saat demo, dan teks narasi ini (boleh dibaca mengalir, jangan dibaca kaku).
- Rekam segmen per segmen agar mudah edit ulang; tiap segmen berdiri sendiri.

---

## SEGMENT 1 — Pembukaan & Latar Belakang (1–1,5 menit) `[SLIDE]`

**Narasi:**

> "Assalamualaikum / selamat pagi, saya [nama]. Pada tugas ini saya membangun **ArtChain** — sebuah sistem registrasi dan verifikasi karya digital yang diamankan menggunakan blockchain. Masalahnya sederhana: file digital mudah diduplikasi dan diubah tanpa jejak. Jika seorang creator mengunggah karyanya ke platform biasa, ia sulit membuktikan bahwa file yang beredar adalah file aslinya.
>
> Solusi ArtChain: saat karya didaftarkan, sistem menghitung sidik jari kriptografi file — **SHA-256** — dan mencatatnya ke smart contract di jaringan blockchain privat **Hyperledger Besu**. Catatan ini bersifat *append-only*: tidak bisa diubah atau dihapus oleh siapa pun, termasuk admin aplikasinya. Setelah itu, **siapa pun** dapat memverifikasi keaslian file hanya dengan Artwork ID dan file-nya — tanpa login — dan setiap manipulasi data, baik pada file, database, maupun percobaan langsung ke blockchain, dapat terdeteksi."

**Poin penilaian yang sudah disentuh:** aplikasi ber-theme ✔, diamankan blockchain ✔.

---

## SEGMENT 2 — Arsitektur (1,5–2 menit) `[SLIDE]`

**Narasi (sambil menunjuk diagram):**

> "Arsitekturnya empat lapis. **Pertama**, frontend React + TypeScript — browser tidak pernah memegang private key dan tidak pernah berbicara langsung ke blockchain. **Kedua**, API Laravel: menangani autentikasi, validasi upload, penyimpanan file, dan menghitung SHA-256 — hash selalu dihitung di server, bukan di client, supaya tidak bisa dimanipulasi. **Ketiga**, sebuah *blockchain adapter* — service Node.js kecil dengan ethers.js yang menjadi **satu-satunya** akun yang berhak menulis ke blockchain. **Keempat**, jaringan **Besu QBFT empat validator** dengan Chain ID 1337, menjalankan smart contract `ArtworkRegistry` yang menyimpan tiga hal: Artwork ID, address creator, dan hash file.
>
> Desain keamanannya: smart contract hanya menerima penulisan dari registrar terdaftar; tidak ada fungsi update atau delete — datanya immutable; dan adapter menolak perintah arbitrer dari luar. Alurnya: upload → server hitung SHA-256 → transaksi ke Besu → menunggu receipt → status karya menjadi *confirmed*, dan transaction hash ditampilkan ke creator."

---

## SEGMENT 3 — Lingkungan hidup (45 detik) `[TERM]`

**Narasi:**

> "Sebelum demo, saya tunjukkan dulu lingkungannya benar-benar hidup dan konsisten."

```sh
# 1. Jaringan Besu QBFT 4 validator + rpcnode berjalan
docker compose -f ~/Development/artchain/besu-test-network/docker-compose.yml ps

# 2. Chain ID benar (0x539 = 1337)
curl -s -X POST -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","method":"eth_chainId","params":[],"id":1}' http://localhost:8545

# 3. Smart contract masih terpasang di chain (bytecode panjang, bukan 0x)
ADDR=$(grep '^ARTWORK_REGISTRY_ADDRESS=' ~/Development/artchain/blockchain/adapter/.env | tr -d '\r"' | cut -d= -f2)
curl -s -X POST -H 'Content-Type: application/json' \
  -d "{\"jsonrpc\":\"2.0\",\"method\":\"eth_getCode\",\"params\":[\"$ADDR\",\"latest\"],\"id\":1}" \
  http://localhost:8545 | wc -c

# 4. Adapter sehat dan terhubung ke jaringan yang benar
TOKEN=$(grep '^BLOCKCHAIN_ADAPTER_TOKEN=' ~/Development/artchain/blockchain/adapter/.env | tr -d '\r"' | cut -d= -f2)
curl -s -H "Authorization: Bearer $TOKEN" http://127.0.0.1:3001/health
```

**Ekspektasi di layar:** service healthy; `{"jsonrpc":"2.0","id":1,"result":"0x539"}`; angka ±10 ribuan byte; `{"chain_id":1337,"contract_address":"0xbc93…"}`.

**Narasi penutup segmen:**

> "Chain ID 1337 terkonfirmasi, contract terpasang, dan adapter terhubung ke contract yang sama dengan yang dikonfigurasi di API."

---

## SEGMENT 4 — Demo: Registrasi karya (2–3 menit) `[UI]`

**Narasi sambil beraksi:**

> "Sekarang alur utama. Pertama, creator mendaftar…"

1. `[UI]` Buka `http://localhost:5173` → `/register` → isi nama, email, password → submit → masuk dashboard.
   > "Sistem otomatis membuat **identity blockchain** untuk creator — address ini diterbitkan platform, bukan wallet yang harus diurus user. Ini keputusan desain supaya MVP ramah pengguna non-kripto."
2. `[UI]` `/upload` → pilih `karya-asli.png`, isi judul → submit.
   > "Saat file diunggah, server menghitung SHA-256 dari byte file, menyimpan karya dengan status *pending*, lalu adapter mengirim transaksi `registerArtwork` ke smart contract, dan menunggu **transaction receipt**."
3. `[UI]` Tunjukkan hasil: status **confirmed**, transaction hash, block number → buka Artwork Detail → tunjukkan Artwork ID, **SHA-256 hash**, creator address, tx hash (gunakan tombol copy).
   > "Perhatikan — status baru menjadi *confirmed* setelah receipt sukses diterima dari blockchain. Jika receipt gagal, sistem menandai *failed* dan tidak pernah mengklaim sukses."
4. `[UI]` Buka tab explorer `http://localhost:25000` → cari/copy tx hash.
   > "Sebagai bukti independen di sisi blockchain — transaksi yang sama terlihat di explorer jaringan Besu: blok, timestamp, dan event ArtworkRegistered yang memuat hash file."

---

## SEGMENT 5 — PROSES VALIDASI (2–3 menit) `[UI + TERM]`

**Narasi — ini bagian wajib tugas, tekankan perlahan:**

> "Sekarang **proses validasinya**. ArtChain punya dua jalur validasi. **Jalur pertama: validasi publik tanpa login** — inilah gunanya blockchain: siapa pun bisa memeriksa tanpa percaya kepada platform."

5. `[UI]` **Logout** (buktikan tanpa sesi) → `/verify` → masukkan Artwork ID + pilih `karya-asli.png` → submit → hasil **VERIFIED**, dengan dua hash: `submitted_hash` (dihitung dari file yang baru diunggah) dan `blockchain_hash` (dibaca langsung dari smart contract).
   > "Yang terjadi di belakang: server menghitung ulang SHA-256 file, memanggil fungsi `getArtwork` di contract untuk membaca hash yang pernah dicatat, lalu **membandingkan keduanya**. Identik → VERIFIED. Hasil ini tidak bergantung pada database platform — referensinya adalah blockchain."

6. `[TERM]` (opsional, menunjukkan API level) verifikasi sama lewat HTTP mentah:

```sh
curl -s -X POST -F artwork_id=<ARTWORK_ID> -F file=@karya-asli.png \
  http://127.0.0.1:8000/api/artworks/verify
# → {"data":{"result":"VERIFIED","submitted_hash":"<hash>","blockchain_hash":"<hash sama>", ...}}
```

7. `[UI]` **Jalur kedua: audit integritas oleh creator** → login kembali → detail karya → audit → hasil **MATCH**.
   > "Audit membandingkan **tiga sumber sekaligus**: hash di database, hash dari file yang benar-benar tersimpan di storage — dihitung ulang dari byte file, bukan sekadar membaca kolom — dan hash di blockchain. Plus address creator dibandingkan antara database dan chain. Hasil MATCH berarti ketiga lapis konsisten. Audit ini read-only — tidak mengubah data apa pun."

---

## SEGMENT 6 — DETEKSI PERUBAHAN DATA (3–4 menit) `[UI + TERM]` — bagian wajib tugas

**Narasi pembuka:**

> "Sekarang bagian terpenting: **bagaimana sistem mendeteksi perubahan data**. Saya tunjukkan tiga vektor manipulasi: manipulasi **file**, manipulasi **database**, dan percobaan manipulasi **langsung ke blockchain**."

### 6a. Manipulasi file → TAMPERED `[UI]`

1. Modifikasi `karya-asli-copy.png` (ubah satu piksel / tambah satu byte).
2. `[UI]` `/verify` dengan Artwork ID yang sama + file hasil modifikasi → **TAMPERED**.
   > "Satu perubahan byte saja mengubah seluruh SHA-256. Hash yang dihitung dari file ini tidak lagi cocok dengan yang tercatat di blockchain — sistem langsung menandai TAMPERED. Inilah deteksi manipulasi konten."

### 6b. Manipulasi metadata database → MISMATCH `[TERM + UI]`

> "Vektor kedua — dan ini yang membedakan arsitektur kami dari aplikasi biasa: **bahkan manipulasi database oleh pihak dalam pun terdeteksi**. Mari saya berperan sebagai admin nakal yang mengubah hash di database langsung."

```sh
# 0. Catat hash asli karya id 1 (untuk pemulihan) — contoh output di bawah
sqlite3 ~/Development/artchain/apps/api/database/database.sqlite \
  'SELECT id, file_hash FROM artworks WHERE id = 1;'
# → 1|8587b388215c...  (simpan nilai lengkapnya)

# 1. Berperan sebagai admin nakal: ubah hash di database langsung
sqlite3 ~/Development/artchain/apps/api/database/database.sqlite \
  "UPDATE artworks SET file_hash = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' WHERE id = 1;"
```

3. `[UI]` Jalankan audit karya itu lagi → hasil **MISMATCH**, dengan field `file_hash` masuk daftar ketidaksesuaian; perbandingan ditampilkan: database ≠ blockchain.
   > "Audit menemukan bahwa hash di database berbeda dari yang tercatat di blockchain. **Blockchain menjadi sumber kebenaran yang tidak bisa ditalangi** — perubahan pada database operasional hanya menghasilkan alarm, bukan pemalsuan."
4. `[TERM]` **Pulihkan** nilai asli dari langkah 0, audit ulang → **MATCH** kembali. (Selalu tutup bersih.)

```sh
sqlite3 ~/Development/artchain/apps/api/database/database.sqlite \
  "UPDATE artworks SET file_hash = '<HASH_ASLI_DARI_LANGKAH_0>' WHERE id = 1;"

# verifikasi pulih
sqlite3 ~/Development/artchain/apps/api/database/database.sqlite \
  'SELECT id, file_hash FROM artworks WHERE id = 1;'
```

### 6c. Percobaan perubahan langsung di blockchain → DITOLAK `[TERM]`

> "Vektor ketiga: bagaimana jika seseorang menyerang langsung ke blockchain — mencoba menulis data palsu dari akun yang tidak berhak? Kontrak tidak menyediakan fungsi ubah data sama sekali, jadi satu-satunya serangan yang mungkin adalah registrasi dari akun tak berwenang — dan itu wajib ditolak."

```sh
# (sekali saja sebelum rekam) isi keystore dengan kunci owner —
# kunci yang sama dengan BLOCKCHAIN_SIGNER_PRIVATE_KEY di blockchain/adapter/.env
# (owner kontrak = signer adapter, terverifikasi di Hari 4)
cd ~/Development/artchain/blockchain
npx hardhat keystore set BESU_PRIVATE_KEY   # paste kunci saat diminta

# TC-013 live: registrasi dari akun tak berwenang
ADDR=$(grep '^ARTWORK_REGISTRY_ADDRESS=' adapter/.env | tr -d '\r"' | cut -d= -f2)
ARTWORK_REGISTRY_ADDRESS=$ADDR npx hardhat run scripts/test-authorization.ts --network besu
# → "BERHASIL: transaksi ditolak oleh smart contract"
```

   > "Transaksi dari akun tanpa otorisasi registrar **ditolak oleh smart contract** dengan pesan 'Not authorized registrar'. Dan karena tidak ada fungsi update/delete di contract, data karya yang sudah final **mustahil diubah** — siapa pun tidak bisa, termasuk owner sekalipun. Ini yang kita maksud dengan integritas berbasis blockchain: bukan hanya tersimpan aman, tapi *tidak bisa direvisi*."

### 6d. Bonus — toleransi kegagalan validator (opsional, 1 menit) `[TERM]`

> "Karena QBFT adalah algoritma Byzantine Fault Tolerant dengan aturan 3f+1, empat validator mentolerir **satu** validator bermasalah. Buktinya dengan mematikan satu validator — chain harus tetap berjalan."

```sh
# T0 — catat tinggi blok sekarang (hasil hex, mis. 0x1a2)
curl -s -X POST -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}' http://localhost:8545

# T1 — matikan SATU validator lalu cek dua kali
docker stop besu-test-network-validator1-1
sleep 12
curl -s -X POST -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}' http://localhost:8545   # cek 1: mungkin masih tahan (round change)
sleep 15
curl -s -X POST -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}' http://localhost:8545   # cek 2: HARUS lebih besar dari T0

# T2 — hidupkan kembali
docker start besu-test-network-validator1-1
```

> "Blok terus diproduksi dengan tiga validator — quorum 3 dari 4. Catatan teknis: setelah satu validator mati, bisa ada jeda ±10 detik (round change QBFT) sebelum blok berikutnya — itulah kenapa cek dilakukan dua kali. Dua validator mati akan menghentikan produksi blok, tetapi **tidak pernah** menghasilkan blok palsu: safety QBFT dijaga tanda tangan kriptografis. Batasannya jujur kami catat: validator berjalan di satu mesin, jadi ini membuktikan toleransi di level protokol; penyebaran lintas host adalah pekerjaan lanjutan."

Peringatan praktis: jangan pernah stop dua validator sekaligus dalam demo ini — produksi blok berhenti total (f=1) dan proses rekaman jadi berantakan. Bila sampai terjadi, hidupkan kembali dengan `docker start` dan tunggu blok lanjut — tidak ada data yang hilang.

---

## SEGMENT 7 — Pengujian otomatis (1–1,5 menit) `[TERM]`

**Narasi:**

> "Semua perilaku yang baru Anda lihat juga dijaga oleh test otomatis."

```sh
cd ~/Development/artchain
(cd blockchain && npx hardhat test mocha)      # 8 test kontrak: duplikat, non-registrar, baca data
(cd blockchain/adapter && npm test)            # 10 test adapter
(cd apps/api && php artisan test)              # 19 test API: auth, upload, verify, audit
(cd apps/web && npm test)                      # 11 test UI
```

> "Total **48 test** lulus — mencakup seluruh 15 skenario pengujian fungsional dan blockchain pada dokumen SRS, termasuk tiga skenario deteksi manipulasi yang barusan didemokan. Hasil lengkapnya terdokumentasi di testing report."

---

## SEGMENT 8 — Penutup (1 menit) `[SLIDE]`

**Narasi:**

> "Ringkas: ArtChain membuktikan bahwa aplikasi bisa diamankan blockchain secara **end-to-end** — karya didaftarkan dengan SHA-256 ke smart contract di Besu QBFT, **proses validasi** dapat dilakukan siapa pun tanpa percaya kepada platform, dan **perubahan data di titik mana pun** — file, database, maupun percobaan langsung ke chain — **terdeteksi dan ditolak**.
>
> Keterbatasan kami nyatakan juga: creator address masih identitas platform (integrasi MetaMask menyusul), storage masih lokal (IPFS menyusul), dan validator berjalan di satu mesin — toleransi Byzantine penuh memerlukan pengujian lintas host tersendiri. Detail arsitektur, desain smart contract, dan seluruh hasil pengujian ada di laporan yang menyertai video ini. Terima kasih."

---

## Lampiran A — Pemetaan ke laporan (min. 35 halaman)

| Bab laporan (saran) | Sumber bahan di repo |
|---|---|
| 1. Pendahuluan, latar belakang, rumusan masalah | `docs/srs.md` Bab 1–2 |
| 2. Landasan teori (blockchain, hash SHA-256, QBFT/BFT, ERC-style registry) | sumber eksternal + SRS 5.3 |
| 3. Analisis kebutuhan (aktor, FR, non-FR) | `docs/srs.md` Bab 2–4 |
| 4. Arsitektur & desain sistem | SRS Bab 5, `README.md`, diagram `docs/srs.md` 5.2 |
| 5. Desain smart contract | SRS Bab 6 + `blockchain/contracts/ArtworkRegistry.sol` + `blockchain/test/` |
| 6. Desain database & API | SRS Bab 7 + `apps/api/README.md` |
| 7. Implementasi (per komponen + cuplikan kode) | `apps/api`, `apps/web`, `blockchain/adapter`, handoff `docs/day-2/3/4` |
| 8. Pengujian (TC-001..015, manipulasi A/B/C, hasil suite) | `docs/testing-report.md` + screenshot demo |
| 9. Pembahasan keamanan (threat model: file/DB/chain, batasan) | testing-report bagian 4 & 6 |
| 10. Kesimpulan & pengembangan lanjutan | SRS Bab 12–14 |

Tips mencapai 35 halaman tanpa padding: sertakan cuplikan kode utuh (contract ±120 baris, controller, service, adapter server), screenshot setiap langkah demo di atas (register, upload receipt, detail, audit MATCH, 3 status verify, MISMATCH, TC-013, explorer), diagram arsitektur + alur registrasi + alur verifikasi, dan tabel pengujian lengkap.

## Lampiran B — Jika demo live gagal saat direkam

- Upload 503 → cek `/health` adapter dan `eth_getCode`; jangan retry outcome yang belum jelas.
- Potong rekaman, perbaiki, ulangi segmen itu — video boleh diedit per segmen.
- Cadangan absolut: screenshot + hasil JSON yang terekam di `docs/testing-report.md` bagian 7 bisa ditampilkan sebagai bukti sambil narasi tetap dibaca.
