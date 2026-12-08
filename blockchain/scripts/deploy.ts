
import { network } from "hardhat";

async function main() {
  // Membuat koneksi ke jaringan yang dipilih melalui --network.
  const { ethers } = await network.connect();

  // Mengambil akun pertama dari konfigurasi Hardhat.
  const [deployer] = await ethers.getSigners();

  console.log("Deployment menggunakan akun:", deployer.address);

  // Membuat instance dan mengirim transaksi deployment kontrak.
  const artworkRegistry = await ethers.deployContract("ArtworkRegistry");

  // Menunggu transaksi deployment masuk ke blockchain.
  await artworkRegistry.waitForDeployment();

  // Mengambil alamat kontrak yang sudah terpasang.
  const contractAddress = await artworkRegistry.getAddress();

  // Mengambil bukti transaksi deployment.
  const deploymentTx = artworkRegistry.deploymentTransaction();

  console.log("===== ARTCHAIN DEPLOYMENT =====");
  console.log("Contract:", "ArtworkRegistry");
  console.log("Address:", contractAddress);
  console.log("Transaction:", deploymentTx?.hash);
  console.log("Owner:", await artworkRegistry.owner());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
