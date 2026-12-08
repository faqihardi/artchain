import { network } from "hardhat";
import { Wallet, sha256, toUtf8Bytes } from "ethers";

async function main() {
  const { ethers } = await network.connect();

  const address = process.env.ARTWORK_REGISTRY_ADDRESS;

  if (!address) {
    throw new Error("ARTWORK_REGISTRY_ADDRESS belum diatur");
  }

  const [owner] = await ethers.getSigners();

  const registry = await ethers.getContractAt(
    "ArtworkRegistry",
    address
  );

  console.log("===== INFORMASI KONTRAK =====");
  console.log("Contract:", address);
  console.log("Owner:", await registry.owner());
  console.log(
    "Owner authorized:",
    await registry.authorizedRegistrars(owner.address)
  );

  // Data simulasi karya
  const artworkId = "ARTCHAIN-TEST-001";
  const creator = Wallet.createRandom().address;
  const fileHash = sha256(
    toUtf8Bytes("contoh-file-karya-artchain")
  );

  // Registrasi karya
  console.log("\n===== REGISTRASI KARYA =====");

  const tx = await registry.registerArtwork(
    artworkId,
    creator,
    fileHash
  );

  const receipt = await tx.wait();

  console.log("Transaction:", receipt?.hash);
  console.log("Artwork ID:", artworkId);
  console.log("Creator:", creator);
  console.log("File Hash:", fileHash);

  // Membaca data blockchain
  console.log("\n===== MEMBACA DATA BLOCKCHAIN =====");

  const artwork = await registry.getArtwork(artworkId);

  console.log("Artwork ID:", artwork.artworkId);
  console.log("Creator:", artwork.creator);
  console.log("File Hash:", artwork.fileHash);
  console.log("Registered At:", artwork.registeredAt.toString());

  // Verifikasi file asli
  console.log("\n===== VERIFIKASI FILE =====");

  const originalResult = await registry.verifyArtwork(
    artworkId,
    fileHash
  );

  console.log("File asli:", originalResult ? "VERIFIED" : "TAMPERED");

  // Verifikasi file yang sudah dimodifikasi
  const modifiedHash = sha256(
    toUtf8Bytes("contoh-file-karya-yang-dimodifikasi")
  );

  const modifiedResult = await registry.verifyArtwork(
    artworkId,
    modifiedHash
  );

  console.log(
    "File dimodifikasi:",
    modifiedResult ? "VERIFIED" : "TAMPERED"
  );

  // Verifikasi ID yang belum terdaftar
  const missingResult = await registry.verifyArtwork(
    "ARTCHAIN-NOT-FOUND",
    fileHash
  );

  console.log(
    "ID tidak terdaftar:",
    missingResult ? "VERIFIED" : "NOT FOUND"
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
