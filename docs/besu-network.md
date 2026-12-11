# ArtChain Jaringan Besu Lokal

Quickstart Besu QBFT empat validator untuk demo ArtChain. Catatan: folder `besu-test-network/` adalah output generator quickstart dan di-ignore Git karena berisi kunci privat validator — dokumen inilah sumber dokumentasinya, sehingga cara menjalankan jaringan tetap ter-version.

## Topologi

| Service | Port host | Fungsi |
|---|---|---|
| rpcnode | 8545 (HTTP JSON-RPC), 8546 (WS) | Titik masuk aplikasi (adapter) |
| validator1–4 | 21001–21004 | Penandatangan blok QBFT (block period 5s) |
| Besu explorer | 25000 | Lihat blok/tx/validators (buka `http://localhost:25000`) |
| Chainlens | 8081 | Explorer alternatif |
| Grafana / Prometheus / Loki / Alloy | 3000 / 9090 / 3100 / 12345 | Metrics & log (opsional) |

Konfigurasi inti ada di `config/besu/`: `genesis.json` (**Chain ID 1337**, QBFT, `zeroBaseFee: true` → transaksi tidak memotong saldo), `config.toml` (`min-gas-price=0`, API ETH/QBFT/ADMIN dsb.), `static-nodes.json`, dan kunci node per-validator di `config/nodes/<nama>/`.

## Menjalankan

```sh
docker compose up -d          # start semua
docker compose ps             # cek healthy
docker compose logs -f rpcnode
```

Verifikasi cepat:

```sh
curl -s -X POST -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","method":"eth_chainId","params":[],"id":1}' \
  http://localhost:8545     # → 0x539 (1337)
```

## Peringatan

- **Jangan `docker compose down -v`** sebelum data demo tidak dibutuhkan lagi: volume chain akan terhapus, kontrak `ArtworkRegistry` yang sudah deploy ikut hilang, dan `ARTWORK_REGISTRY_ADDRESS` di `blockchain/adapter/.env` + `apps/api/.env` tidak berlaku lagi (harus deploy ulang).
- `down` tanpa `-v` aman untuk stop/start harian; state chain tetap di volume.
- Genesis berisi akun pre-funded beserta `privateKey` milik quickstart — kunci dev publik khusus jaringan ini, jangan dipakai di jaringan lain.
