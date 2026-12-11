import { network } from "hardhat";

// Mengecek dan mengotorisasi application signer sebagai registrar pada
// ArtworkRegistry. Idempoten: bila address sudah authorized, tidak mengirim
// transaksi.
//
// Usage:
//   ARTWORK_REGISTRY_ADDRESS=0x... REGISTRAR_ADDRESS=0x... \
//   npx hardhat run scripts/set-registrar.ts --network besu
//
// REGISTRAR_ADDRESS adalah address dari BLOCKCHAIN_SIGNER_PRIVATE_KEY milik
// blockchain/adapter. Transaksi setRegistrar hanya bisa dikirim oleh owner
// kontrak (akun pertama dari hardhat keystore, sama dengan saat deploy).

async function main() {
  const { ethers } = await network.create();

  const address = process.env.ARTWORK_REGISTRY_ADDRESS;
  if (!address) throw new Error("Contract address tidak ditemukan (set ARTWORK_REGISTRY_ADDRESS)");

  const registrarAddress = process.env.REGISTRAR_ADDRESS;
  if (!registrarAddress) throw new Error("Registrar address tidak ditemukan (set REGISTRAR_ADDRESS)");

  const [owner] = await ethers.getSigners();
  const registry = await ethers.getContractAt("ArtworkRegistry", address);

  const contractOwner = await registry.owner();
  console.log("Contract:", address);
  console.log("Owner:", contractOwner);
  console.log("Akun pengirim:", owner.address);
  if (owner.address.toLowerCase() !== contractOwner.toLowerCase()) {
    console.log("PERINGATAN: akun pengirim bukan owner; setRegistrar akan ditolak (\"Only owner\").");
  }

  const authorized = await registry.authorizedRegistrars(registrarAddress);
  console.log("Registrar:", registrarAddress);
  console.log("Status saat ini:", authorized ? "authorized" : "NOT authorized");

  if (authorized) {
    console.log("Tidak ada perubahan yang diperlukan.");
    return;
  }

  const tx = await registry.setRegistrar(registrarAddress, true);
  await tx.wait();

  const finalState = await registry.authorizedRegistrars(registrarAddress);
  console.log("Transaksi:", tx.hash);
  console.log("Status akhir:", finalState ? "authorized" : "GAGAL");
  if (!finalState) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
