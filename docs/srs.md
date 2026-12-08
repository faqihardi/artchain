# SOFTWARE REQUIREMENTS SPECIFICATION (SRS)
# ARTCHAIN — Digital Creative Asset Registration and Verification

**Versi:** 2.0 — MVP  
**Status:** Dokumen acuan implementasi  
**Tanggal:** 7 Desember 2026  
**Platform:** Web Application  
**Target implementasi:** 4 hari kerja  
**Teknologi utama:** Laravel, React, MySQL, Solidity, Hyperledger Besu

---

# 1. PENDAHULUAN

## 1.1 Tujuan Dokumen

Dokumen Software Requirements Specification (SRS) ini menjelaskan kebutuhan perangkat lunak ArtChain versi Minimum Viable Product (MVP). Dokumen menjadi pedoman dalam proses perancangan, implementasi, pengujian, dan demonstrasi aplikasi.

ArtChain merupakan aplikasi berbasis web yang memungkinkan pengguna mendaftarkan karya digital dan memverifikasi integritas file menggunakan teknologi blockchain.

## 1.2 Latar Belakang

Karya digital mudah disalin dan dimodifikasi tanpa meninggalkan perubahan fisik yang terlihat. Hal ini menimbulkan kebutuhan terhadap mekanisme pencatatan dan verifikasi integritas file.

ArtChain menggunakan fungsi hash SHA-256 untuk menghasilkan identitas digital suatu file. Hash tersebut kemudian dicatat pada smart contract di jaringan blockchain Hyperledger Besu.

Ketika pengguna melakukan verifikasi, sistem menghitung kembali hash file dan membandingkannya dengan hash yang tersimpan pada blockchain. Perbedaan nilai hash menunjukkan bahwa file yang diperiksa tidak identik dengan file yang sebelumnya didaftarkan.

Dengan demikian, blockchain digunakan sebagai media pencatatan bukti registrasi dan integritas karya digital yang dapat diverifikasi.

## 1.3 Tujuan Sistem

ArtChain MVP memiliki tujuan:

1. Menyediakan fasilitas registrasi dan autentikasi pengguna.
2. Memungkinkan pengguna mengunggah dan mendaftarkan karya digital.
3. Menghasilkan hash SHA-256 dari file karya.
4. Mencatat bukti registrasi karya pada blockchain.
5. Memungkinkan pengguna memverifikasi integritas file.
6. Mendeteksi perubahan file melalui perbandingan hash.
7. Menampilkan informasi transaksi blockchain sebagai bukti pencatatan.

## 1.4 Ruang Lingkup

ArtChain MVP berfokus pada tiga fungsi utama:

- **Digital Asset Registration:** pendaftaran karya digital.
- **Blockchain Record:** pencatatan hash karya melalui smart contract.
- **Integrity Verification:** verifikasi dan deteksi perubahan file.

MVP tidak ditujukan untuk membuktikan kepemilikan hak cipta secara hukum. Blockchain hanya menyediakan bukti bahwa data tertentu telah direkam pada jaringan pada suatu waktu.

---

# 2. DESKRIPSI UMUM SISTEM

## 2.1 Gambaran Sistem

ArtChain merupakan aplikasi web dengan arsitektur frontend dan backend terpisah secara tanggung jawab.

Frontend menyediakan antarmuka pengguna. Backend menangani autentikasi, pengelolaan karya, penyimpanan file, dan komunikasi dengan layanan blockchain.

Blockchain menyimpan informasi penting berupa identitas karya, address creator, hash file, dan waktu registrasi.

## 2.2 Aktor Sistem

### A. Creator

Pengguna yang memiliki akun ArtChain dan dapat:

- Login ke aplikasi.
- Mengunggah karya digital.
- Mendaftarkan karya ke blockchain.
- Melihat daftar karya miliknya.
- Melakukan verifikasi file.

### B. Public Verifier

Pengguna yang dapat melakukan verifikasi karya berdasarkan identitas karya dan file yang diberikan. Untuk MVP, fungsi ini dapat disediakan tanpa mekanisme akun terpisah.

### C. Blockchain Network

Jaringan blockchain yang memproses transaksi dan menjalankan smart contract ArtChain.

**Catatan:** Blockchain Network merupakan komponen eksternal sistem, bukan aktor manusia.

## 2.3 Batasan Sistem

1. Aplikasi hanya mendukung file gambar atau dokumen dengan ukuran maksimal 10 MB.
2. Sistem menggunakan SHA-256 sebagai algoritma hashing.
3. Blockchain menggunakan Hyperledger Besu.
4. Jaringan pengembangan menggunakan Hyperledger Besu dengan konsensus QBFT dan empat validator; RPC aplikasi dilayani oleh node RPC jaringan lokal. Chain ID jaringan adalah 1337.
5. Smart contract dikembangkan menggunakan Solidity.
6. Pengguna tidak diwajibkan menggunakan MetaMask.
7. Penyimpanan file menggunakan local storage.
8. Database operasional menggunakan MySQL.
9. Sistem membutuhkan koneksi antara backend dan jaringan blockchain lokal.
10. Sistem tidak menjamin bahwa pihak yang mendaftarkan karya merupakan pencipta sebenarnya.

## 2.4 Definisi dan Istilah

| Istilah | Pengertian |
|---|---|
| Blockchain | Buku besar digital terdistribusi yang mencatat transaksi secara berurutan |
| Smart Contract | Program yang dijalankan pada jaringan blockchain |
| SHA-256 | Algoritma kriptografi untuk menghasilkan digest berukuran 256 bit |
| Hash | Nilai hasil fungsi hashing suatu data |
| Transaction Hash | Identitas unik transaksi blockchain |
| Creator Address | Address yang ditetapkan sistem sebagai identitas blockchain creator |
| Application Signer | Akun yang digunakan aplikasi untuk menandatangani transaksi |
| EVM | Ethereum Virtual Machine |
| Besu | Klien blockchain Ethereum yang mendukung jaringan permissioned |
| Tampering | Perubahan data secara tidak sah |
| Integrity Verification | Pemeriksaan kesesuaian integritas data |

---

# 3. KEBUTUHAN FUNGSIONAL

## 3.1 Autentikasi Pengguna

| ID | Kebutuhan |
|---|---|
| FR-001 | Sistem harus menyediakan fitur registrasi pengguna. |
| FR-002 | Sistem harus menyediakan fitur login menggunakan email dan password. |
| FR-003 | Sistem harus memvalidasi kredensial pengguna sebelum memberikan akses. |
| FR-004 | Sistem harus membatasi akses pengguna terhadap karya miliknya. |

## 3.2 Identitas Blockchain Creator

| ID | Kebutuhan |
|---|---|
| FR-005 | Sistem harus menetapkan blockchain address unik untuk setiap creator. |
| FR-006 | Sistem harus menyimpan hubungan antara akun creator dan blockchain address. |
| FR-007 | Sistem harus mempertahankan address yang sama ketika creator melakukan login kembali. |
| FR-008 | Sistem tidak mewajibkan pengguna menginstal atau menghubungkan MetaMask. |

Address creator pada MVP merupakan identitas yang ditetapkan platform. Address tersebut tidak membuktikan bahwa creator memiliki atau mengendalikan private key terkait.

Transaksi blockchain ditandatangani oleh application signer yang dikelola sistem. Smart contract membedakan address application signer dan address creator.

## 3.3 Pengelolaan Karya Digital

| ID | Kebutuhan |
|---|---|
| FR-009 | Sistem harus menyediakan formulir unggah karya digital. |
| FR-010 | Sistem harus menerima file dengan format yang ditentukan. |
| FR-011 | Sistem harus membatasi ukuran file maksimal 10 MB. |
| FR-012 | Sistem harus menyimpan file karya pada local storage. |
| FR-013 | Sistem harus menghasilkan identitas unik untuk setiap karya. |
| FR-014 | Sistem harus menyimpan metadata karya pada MySQL. |
| FR-015 | Sistem harus menampilkan daftar karya yang terdaftar milik creator. |

Metadata minimal meliputi:

- Artwork ID.
- Judul karya.
- Deskripsi.
- Creator ID.
- Creator Address.
- Nama file.
- SHA-256 hash.
- Tanggal registrasi.
- Status registrasi.
- Transaction Hash.

## 3.4 Registrasi Blockchain

| ID | Kebutuhan |
|---|---|
| FR-016 | Sistem harus menghitung SHA-256 file sebelum registrasi blockchain. |
| FR-017 | Sistem harus mengirim Artwork ID, Creator Address, dan file hash ke smart contract. |
| FR-018 | Transaksi harus ditandatangani menggunakan application signer. |
| FR-019 | Sistem harus menerima transaction hash dari jaringan blockchain. |
| FR-020 | Sistem harus memeriksa receipt transaksi sebelum menyatakan registrasi berhasil. |
| FR-021 | Sistem harus menyimpan transaction hash dan status transaksi pada MySQL. |
| FR-022 | Sistem tidak boleh menyatakan registrasi berhasil apabila transaksi gagal. |
| FR-023 | Sistem harus mencegah registrasi ganda untuk Artwork ID yang sama. |

Status registrasi minimal:

- Pending.
- Confirmed.
- Failed.

## 3.5 Verifikasi Integritas Karya

| ID | Kebutuhan |
|---|---|
| FR-024 | Sistem harus menyediakan fitur verifikasi menggunakan file yang diunggah. |
| FR-025 | Sistem harus menghitung SHA-256 file yang diperiksa. |
| FR-026 | Sistem harus mengambil hash referensi dari smart contract. |
| FR-027 | Sistem harus membandingkan hash file dengan hash blockchain. |
| FR-028 | Sistem harus menampilkan hasil verifikasi. |
| FR-029 | Sistem harus menampilkan informasi karya yang berhasil ditemukan. |
| FR-030 | Sistem harus mencatat aktivitas verifikasi. |

Interpretasi hasil:

- **VERIFIED:** hash file sama dengan hash yang tercatat pada blockchain.
- **TAMPERED:** hash file berbeda dengan hash yang tercatat pada blockchain.
- **NOT FOUND:** identitas karya tidak ditemukan pada blockchain.

Status VERIFIED hanya menunjukkan kesamaan isi file dengan bukti hash yang didaftarkan, bukan jaminan hak cipta atau identitas hukum pencipta.

## 3.6 Deteksi Perubahan Data

| ID | Kebutuhan |
|---|---|
| FR-031 | Sistem harus dapat mendeteksi perubahan isi file melalui perbedaan hash. |
| FR-032 | Sistem harus menyediakan informasi hash aktual dan hash referensi. |
| FR-033 | Sistem harus dapat membandingkan metadata database dengan data yang tercatat pada blockchain. |
| FR-034 | Sistem harus menampilkan perbedaan apabila metadata yang dibandingkan tidak sesuai. |

## 3.7 Informasi Blockchain

| ID | Kebutuhan |
|---|---|
| FR-035 | Sistem harus menampilkan transaction hash karya. |
| FR-036 | Sistem harus menampilkan status transaksi. |
| FR-037 | Sistem harus menampilkan address creator yang dicatat. |
| FR-038 | Sistem harus menampilkan hash file yang tercatat pada blockchain. |

---

# 4. KEBUTUHAN NONFUNGSIONAL

## 4.1 Keamanan

1. Password harus disimpan menggunakan hashing yang aman.
2. Endpoint pengelolaan karya harus menerapkan autentikasi dan otorisasi.
3. File yang diunggah harus divalidasi berdasarkan MIME type, ekstensi, dan ukuran.
4. Private key application signer tidak boleh ditempatkan pada frontend.
5. Private key tidak boleh dimasukkan ke repository Git.
6. Smart contract harus membatasi fungsi registrasi kepada application signer yang diotorisasi.
7. Sistem harus menggunakan parameterisasi query untuk mencegah SQL Injection.
8. File unggahan harus disimpan dengan nama yang tidak dapat dikontrol langsung oleh pengguna.

## 4.2 Kinerja

1. Sistem harus dapat memproses file maksimal 10 MB.
2. Perhitungan SHA-256 harus diselesaikan sebelum transaksi registrasi dikirim.
3. Sistem harus menampilkan status transaksi selama menunggu konfirmasi blockchain.
4. Sistem harus menangani kegagalan koneksi ke jaringan blockchain.

## 4.3 Keandalan

1. Kegagalan transaksi tidak boleh menghasilkan status registrasi Confirmed.
2. Sistem harus mempertahankan data transaksi yang telah berhasil dikonfirmasi.
3. Sistem harus memisahkan status penyimpanan database dan status konfirmasi blockchain.
4. Sistem harus memberikan informasi kegagalan yang dapat dipahami pengguna.

## 4.4 Kompatibilitas

1. Aplikasi harus dapat digunakan melalui browser modern.
2. Backend harus dapat berkomunikasi dengan jaringan Besu melalui JSON-RPC.
3. Sistem harus dapat dijalankan pada lingkungan pengembangan Linux.

---

# 5. ARSITEKTUR SISTEM

## 5.1 Teknologi yang Digunakan

| Komponen | Teknologi |
|---|---|
| Frontend | React + TypeScript |
| Backend | Laravel |
| Database | MySQL |
| File Storage | Local Storage |
| Blockchain Client | Hyperledger Besu |
| Smart Contract | Solidity |
| Contract Development | Hardhat |
| Blockchain Integration | ethers.js melalui adapter Node.js minimal |
| Interface Blockchain | JSON-RPC |

## 5.2 Diagram Arsitektur

```text
+----------------------------------+
|          USER / CREATOR          |
+----------------+-----------------+
                 |
                 v
+----------------------------------+
|       REACT + TYPESCRIPT         |
|                                  |
| - Login                          |
| - Upload Artwork                 |
| - Artwork List                   |
| - Verification                   |
+----------------+-----------------+
                 |
                 v
+----------------------------------+
|            LARAVEL               |
|                                  |
| - Authentication                 |
| - Artwork Management             |
| - SHA-256 Processing             |
| - File Storage                   |
| - Verification Logic             |
+----------+-----------------------+
           |
           +----------------------+
           |                      |
           v                      v
+----------------------+  +----------------------+
|       MYSQL          |  |  BLOCKCHAIN ADAPTER   |
|                      |  |  Node.js + ethers.js  |
| - Users              |  +----------+-----------+
| - Artworks           |             |
| - Transactions       |             v
| - Verification Logs  |  +----------------------+
+----------------------+  | HYPERLEDGER BESU      |
                          | Local Network         |
                          +----------+-----------+
                                     |
                                     v
                          +----------------------+
                          | ArtworkRegistry.sol  |
                          |                      |
                          | - Artwork ID         |
                          | - Creator Address     |
                          | - SHA-256 Hash        |
                          | - Timestamp           |
                          +----------------------+
```

Node.js hanya berfungsi sebagai adapter blockchain untuk menjalankan ethers.js. Pengelolaan akun, karya, autentikasi, dan logika bisnis tetap berada pada Laravel.

Jika integrasi langsung dari Laravel dapat dilakukan dengan stabil, adapter terpisah boleh disederhanakan. Namun, satu mekanisme pengiriman transaksi harus dipilih dan digunakan secara konsisten.

## 5.3 Lingkungan Blockchain

MVP menggunakan jaringan Hyperledger Besu lokal dengan konsensus QBFT dan empat validator. Aplikasi mengakses jaringan melalui RPC node yang tersedia pada `http://localhost:8545`; Chain ID jaringan adalah 1337.

Tujuan konfigurasi ini:

- Menjalankan jaringan blockchain privat untuk demonstrasi.
- Menyediakan JSON-RPC bagi aplikasi.
- Mengirim transaksi ke smart contract.
- Memperoleh transaction hash dan transaction receipt.
- Membaca data karya yang telah dicatat.

Konfigurasi QBFT empat validator menyediakan jaringan konsensus untuk demonstrasi lokal. Pengujian ketahanan terhadap kegagalan atau perilaku Byzantine validator memerlukan skenario pengujian tersendiri dan tidak otomatis dibuktikan hanya dengan menjalankan empat validator.

---

# 6. DESAIN SMART CONTRACT

## 6.1 Nama Smart Contract

`ArtworkRegistry.sol`

## 6.2 Struktur Data

Smart contract menyimpan struktur data berikut:

```solidity
struct Artwork {
    string artworkId;
    address creator;
    bytes32 fileHash;
    uint256 registeredAt;
    bool exists;
}
```

## 6.3 Fungsi Utama

### A. registerArtwork()

Digunakan untuk mencatat karya digital ke blockchain.

Parameter:

- `artworkId`: identitas unik karya.
- `creator`: address identitas creator.
- `fileHash`: hash SHA-256 dalam format bytes32.

Ketentuan:

- Hanya application signer yang diotorisasi dapat melakukan registrasi.
- Artwork ID tidak boleh didaftarkan lebih dari satu kali.
- Timestamp diperoleh dari blockchain.
- Registrasi menghasilkan event `ArtworkRegistered`.

### B. getArtwork()

Digunakan untuk mengambil informasi karya berdasarkan Artwork ID.

Informasi yang dikembalikan:

- Artwork ID.
- Creator Address.
- File Hash.
- Timestamp.
- Status keberadaan data.

### C. verifyArtwork()

Digunakan untuk membandingkan hash file dengan hash yang tersimpan pada blockchain.

Hasil:

- True apabila hash sesuai.
- False apabila hash berbeda atau data tidak ditemukan, dengan penanganan data tidak ditemukan yang jelas pada aplikasi.

## 6.4 Event

Smart contract harus menyediakan event:

`ArtworkRegistered`

Event minimal memuat:

- Artwork ID.
- Creator Address.
- File Hash.
- Timestamp.

## 6.5 Prinsip Penyimpanan Blockchain

Data yang disimpan pada blockchain dibatasi pada informasi yang diperlukan untuk pembuktian integritas:

1. Artwork ID.
2. Creator Address.
3. SHA-256 Hash.
4. Timestamp.

File karya, password, email, deskripsi pribadi, dan data sensitif lainnya tidak disimpan pada blockchain.

---

# 7. DESAIN DATABASE

MVP menggunakan empat tabel utama.

## 7.1 users

| Kolom | Fungsi |
|---|---|
| id | Primary key |
| name | Nama pengguna |
| email | Email pengguna |
| password | Password hash |
| blockchain_address | Address identitas creator |
| created_at | Waktu pembuatan |
| updated_at | Waktu perubahan |

Blockchain address pada MVP merupakan identitas yang ditetapkan sistem. Private key application signer disimpan terpisah dan tidak ditempatkan dalam tabel users.

## 7.2 artworks

| Kolom | Fungsi |
|---|---|
| id | Primary key |
| artwork_id | Identitas unik karya |
| user_id | Pemilik akun ArtChain |
| title | Judul karya |
| description | Deskripsi |
| file_path | Lokasi file |
| original_filename | Nama file asli |
| file_hash | SHA-256 file |
| registration_status | Status registrasi |
| created_at | Waktu pembuatan |
| updated_at | Waktu perubahan |

## 7.3 blockchain_transactions

| Kolom | Fungsi |
|---|---|
| id | Primary key |
| artwork_id | Relasi karya |
| transaction_hash | Hash transaksi |
| block_number | Nomor blok |
| status | Status transaksi |
| created_at | Waktu transaksi |

## 7.4 verification_logs

| Kolom | Fungsi |
|---|---|
| id | Primary key |
| artwork_id | Identitas karya |
| submitted_hash | Hash hasil pemeriksaan |
| blockchain_hash | Hash referensi |
| result | VERIFIED / TAMPERED / NOT FOUND |
| verified_at | Waktu verifikasi |

---

# 8. ALUR SISTEM

## 8.1 Registrasi Karya

1. Creator login.
2. Creator mengisi judul dan deskripsi karya.
3. Creator mengunggah file.
4. Laravel memvalidasi file.
5. Laravel menghitung SHA-256.
6. Laravel menyimpan file dan metadata dengan status Pending.
7. Laravel meminta blockchain adapter mengirim transaksi.
8. Adapter mengirim transaksi kepada Besu.
9. Smart contract memvalidasi hak application signer dan data karya.
10. Besu memproses transaksi.
11. Adapter menerima transaction receipt.
12. Laravel memperbarui status menjadi Confirmed atau Failed.

## 8.2 Verifikasi Karya

1. Pengguna memasukkan Artwork ID dan mengunggah file.
2. Sistem mencari data karya pada blockchain.
3. Sistem menghitung SHA-256 file yang diberikan.
4. Sistem mengambil hash referensi dari smart contract.
5. Sistem membandingkan kedua nilai hash.
6. Sistem menampilkan hasil verifikasi.
7. Sistem mencatat aktivitas verifikasi.

## 8.3 Deteksi Perubahan Metadata

1. Sistem mengambil metadata karya dari MySQL.
2. Sistem mengambil hash referensi dari blockchain.
3. Sistem membandingkan nilai hash yang tersimpan di database dengan hash blockchain.
4. Sistem menampilkan apabila terdapat perbedaan.

---

# 9. ANTARMUKA SISTEM

MVP hanya memerlukan halaman berikut:

| Halaman | Fungsi |
|---|---|
| Register | Membuat akun creator |
| Login | Autentikasi pengguna |
| Dashboard | Menampilkan ringkasan dan daftar karya |
| Upload Artwork | Mengunggah karya dan mendaftarkannya |
| Artwork Detail | Menampilkan metadata, hash, dan transaksi |
| Verify Artwork | Memeriksa integritas file |
| Verification Result | Menampilkan hasil verifikasi |

Tidak diperlukan dashboard administrator kompleks, blockchain explorer khusus, atau halaman manajemen validator.

Informasi transaksi dapat ditampilkan langsung pada halaman detail karya.

---

# 10. PENGUJIAN SISTEM

## 10.1 Pengujian Fungsional

| ID | Skenario | Hasil yang diharapkan |
|---|---|---|
| TC-001 | Registrasi akun | Akun berhasil dibuat |
| TC-002 | Login menggunakan akun valid | Pengguna berhasil login |
| TC-003 | Login menggunakan password salah | Login ditolak |
| TC-004 | Upload file valid | File berhasil disimpan |
| TC-005 | Upload file melebihi batas | Sistem menolak file |
| TC-006 | Registrasi karya | Karya tercatat pada blockchain |
| TC-007 | Registrasi Artwork ID duplikat | Transaksi ditolak |
| TC-008 | Verifikasi file asli | Hasil VERIFIED |
| TC-009 | Verifikasi file yang diubah | Hasil TAMPERED |
| TC-010 | Verifikasi Artwork ID tidak ditemukan | Hasil NOT FOUND |

## 10.2 Pengujian Blockchain

| ID | Skenario | Hasil yang diharapkan |
|---|---|---|
| TC-011 | Mengirim transaksi registrasi | Transaction hash diperoleh |
| TC-012 | Membaca data smart contract | Data karya sesuai |
| TC-013 | Transaksi dari signer tidak sah | Transaksi ditolak |
| TC-014 | Memeriksa transaction receipt | Status transaksi sesuai |
| TC-015 | Mencoba registrasi karya yang sama | Smart contract menolak duplikasi |

## 10.3 Pengujian Deteksi Manipulasi

### A. Manipulasi File

1. Daftarkan file asli.
2. Simpan salinan file.
3. Ubah satu bagian dari file.
4. Unggah file hasil perubahan untuk verifikasi.
5. Amati hasil perbandingan hash.

Hasil yang diharapkan: hash berbeda dan sistem menampilkan TAMPERED.

### B. Manipulasi Metadata Database

1. Daftarkan karya secara normal.
2. Catat hash yang tersimpan di blockchain.
3. Ubah nilai `file_hash` pada database secara langsung.
4. Jalankan pemeriksaan konsistensi.
5. Bandingkan hash database dengan hash blockchain.

Hasil yang diharapkan: sistem mendeteksi ketidaksesuaian metadata.

### C. Percobaan Perubahan Data Blockchain

1. Daftarkan karya.
2. Coba mengubah data karya melalui fungsi smart contract yang tidak diotorisasi.
3. Amati hasil transaksi.
4. Periksa kembali data karya.

Hasil yang diharapkan: smart contract menolak operasi yang tidak diizinkan dan data awal tetap tercatat.

Pengujian ini tidak mengklaim bahwa seluruh kemungkinan serangan terhadap jaringan blockchain telah diuji.

---

# 11. KRITERIA KEBERHASILAN (ACCEPTANCE CRITERIA)

ArtChain MVP dinyatakan memenuhi kebutuhan apabila:

1. Pengguna dapat membuat akun dan login.
2. Pengguna dapat mengunggah file karya.
3. Sistem menghasilkan SHA-256 dari file.
4. Sistem berhasil mengirim transaksi registrasi ke Besu.
5. Smart contract menyimpan informasi karya.
6. Transaction hash dapat ditampilkan.
7. File asli dapat diverifikasi.
8. File yang diubah menghasilkan status TAMPERED.
9. Perubahan metadata database dapat dideteksi melalui perbandingan dengan blockchain.
10. Smart contract menolak registrasi ganda dan transaksi yang tidak diotorisasi.
11. Sistem dapat menampilkan hasil verifikasi dengan jelas.

---

# 12. BATASAN DAN PENGEMBANGAN LANJUTAN

Fitur berikut tidak termasuk implementasi MVP:

| Fitur | Status |
|---|---|
| MetaMask Integration | Pengembangan berikutnya |
| IPFS Decentralized Storage | Pengembangan berikutnya |
| Pengujian toleransi kegagalan/Byzantine validator | Pengembangan berikutnya |
| Blockchain Explorer khusus | Pengembangan berikutnya |
| CreatorVault | Pengembangan berikutnya |
| DesignTrace | Pengembangan berikutnya |
| Ownership Transfer | Pengembangan berikutnya |
| Flutter Mobile Application | Pengembangan berikutnya |

MVP menggunakan jaringan Besu QBFT empat validator pada lingkungan lokal dengan Chain ID 1337. Demonstrasi transaksi membuktikan integrasi aplikasi dengan jaringan tersebut; klaim ketahanan terhadap kegagalan atau perilaku Byzantine validator tetap memerlukan pengujian khusus.

---

# 13. RENCANA IMPLEMENTASI

Target implementasi adalah empat hari dengan alokasi sekitar 6–8 jam per hari.

| Hari | Aktivitas | Target |
|---|---|---|
| Hari 1 | Menyiapkan Besu, Hardhat, dan smart contract | Smart contract berhasil di-deploy dan diuji |
| Hari 2 | Implementasi Laravel, MySQL, upload, hashing, dan integrasi blockchain | API berhasil mendaftarkan karya |
| Hari 3 | Implementasi React dan alur verifikasi | Aplikasi dapat digunakan melalui browser |
| Hari 4 | Pengujian, perbaikan, dokumentasi, dan persiapan demonstrasi | MVP siap diuji dan dipresentasikan |

Prioritas utama adalah menyelesaikan satu alur registrasi dan verifikasi secara utuh. Fitur tambahan tidak boleh menghambat penyelesaian alur tersebut.

---

# 14. KESIMPULAN

ArtChain MVP merupakan aplikasi pengelolaan dan verifikasi karya digital yang memanfaatkan blockchain untuk mencatat bukti integritas file.

Sistem menggabungkan Laravel dan React untuk aplikasi web, MySQL untuk penyimpanan metadata, SHA-256 untuk identifikasi konten, serta Hyperledger Besu dan Solidity Smart Contract untuk pencatatan bukti registrasi.

Fokus implementasi MVP adalah memastikan proses registrasi karya, pencatatan blockchain, verifikasi file, dan deteksi perubahan data dapat berjalan serta didemonstrasikan secara nyata.

ArtChain tidak mengklaim membuktikan kepemilikan hak cipta secara hukum. Sistem menyediakan mekanisme pembuktian integritas dan pencatatan waktu registrasi karya digital yang dapat diperiksa kembali.
