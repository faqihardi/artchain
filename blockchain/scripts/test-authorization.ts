import { network } from "hardhat";
import { Wallet } from "ethers";

async function main() {
  const { ethers } = await network.connect();

  const address = process.env.ARTWORK_REGISTRY_ADDRESS;
  if (!address) throw new Error("Contract address tidak ditemukan");

  const [owner] = await ethers.getSigners();

  const registry = await ethers.getContractAt(
    "ArtworkRegistry",
    address
  );

  // Membuat akun yang bukan registrar
  const unauthorized = Wallet.createRandom().connect(owner.provider!);

  // Memberikan saldo agar akun bisa mengirim transaksi
  const fundingTx = await owner.sendTransaction({
    to: unauthorized.address,
    value: ethers.parseEther("0.01"),
  });

  await fundingTx.wait();

  console.log("Owner:", owner.address);
  console.log("Unauthorized:", unauthorized.address);

  // Mencoba registrasi menggunakan akun tanpa izin
  const unauthorizedRegistry = registry.connect(unauthorized);

  try {
    const tx = await unauthorizedRegistry.registerArtwork(
      "ARTCHAIN-UNAUTHORIZED-001",
      unauthorized.address,
      "0x" + "1".repeat(64)
    );

    await tx.wait();

    console.log("GAGAL: akun tanpa izin berhasil mendaftarkan karya");
  } catch {
    console.log("BERHASIL: transaksi ditolak oleh smart contract");
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
