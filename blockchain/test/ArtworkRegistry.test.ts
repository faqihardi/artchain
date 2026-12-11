import { expect } from "chai";
import { describe, it } from "mocha";
import { network } from "hardhat";

// Test suite untuk ArtworkRegistry pada jaringan simulasi lokal (tanpa Besu).
// Mencakup TC-012, TC-013, dan TC-015 dari SRS 10.2 di level kontrak:
// - TC-012: membaca data karya dari smart contract
// - TC-013: transaksi dari signer yang tidak sah ditolak
// - TC-015: registrasi karya yang sama ditolak (anti-duplikasi)

const FILE_HASH = "0x" + "ab".repeat(32);
const OTHER_HASH = "0x" + "cd".repeat(32);

async function deployRegistry() {
  const { ethers } = await network.create();
  const [owner, registrar, other] = await ethers.getSigners();
  const registry = await ethers.deployContract("ArtworkRegistry");
  await registry.waitForDeployment();
  return { registry, owner, registrar, other };
}

async function expectRevertWith(action: () => Promise<unknown>, message: string): Promise<void> {
  try {
    await action();
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    expect(reason, `Revert reason berbeda dari harapan: ${reason}`).to.include(message);
    return;
  }
  throw new Error(`Transaksi seharusnya revert dengan "${message}", tetapi berhasil.`);
}

describe("ArtworkRegistry", () => {
  it("registrar (deployer) dapat mendaftarkan karya dan data tersimpan lengkap", async () => {
    const { registry, owner, registrar } = await deployRegistry();

    await (await registry.connect(owner).registerArtwork("ART-001", registrar.address, FILE_HASH)).wait();

    const artwork = await registry.getArtwork("ART-001");
    expect(artwork.artworkId).to.equal("ART-001");
    expect(artwork.creator).to.equal(registrar.address);
    expect(artwork.fileHash).to.equal(FILE_HASH);
    expect(artwork.exists).to.equal(true);
    expect(artwork.registeredAt).to.be.gt(0);
  });

  it("TC-012: verifyArtwork true untuk hash sama, false untuk hash berbeda", async () => {
    const { registry, owner, registrar } = await deployRegistry();

    await (await registry.connect(owner).registerArtwork("ART-001", registrar.address, FILE_HASH)).wait();

    expect(await registry.verifyArtwork("ART-001", FILE_HASH)).to.equal(true);
    expect(await registry.verifyArtwork("ART-001", OTHER_HASH)).to.equal(false);
  });

  it("TC-015: registrasi ulang artwork ID yang sama ditolak", async () => {
    const { registry, owner, registrar } = await deployRegistry();

    await (await registry.connect(owner).registerArtwork("ART-001", registrar.address, FILE_HASH)).wait();

    await expectRevertWith(
      () => registry.connect(owner).registerArtwork("ART-001", registrar.address, OTHER_HASH),
      "Artwork already registered",
    );
  });

  it("TC-013: registrasi dari akun tanpa otorisasi registrar ditolak", async () => {
    const { registry, other, registrar } = await deployRegistry();

    await expectRevertWith(
      () => registry.connect(other).registerArtwork("ART-UNAUTHORIZED-001", registrar.address, FILE_HASH),
      "Not authorized registrar",
    );

    // Data memang tidak boleh tercipta.
    await expectRevertWith(() => registry.getArtwork("ART-UNAUTHORIZED-001"), "Artwork not found");
  });

  it("getArtwork revert untuk ID yang belum terdaftar", async () => {
    const { registry } = await deployRegistry();

    await expectRevertWith(() => registry.getArtwork("ART-UNKNOWN"), "Artwork not found");
  });

  it("menolak input tidak valid: ID kosong, hash nol, creator nol", async () => {
    const { registry, owner } = await deployRegistry();
    const zeroHash = "0x" + "00".repeat(32);
    const zeroAddress = "0x0000000000000000000000000000000000000000";

    await expectRevertWith(() => registry.connect(owner).registerArtwork("", owner.address, FILE_HASH), "Empty artwork ID");
    await expectRevertWith(() => registry.connect(owner).registerArtwork("ART-002", owner.address, zeroHash), "Empty file hash");
    await expectRevertWith(() => registry.connect(owner).registerArtwork("ART-003", zeroAddress, FILE_HASH), "Invalid creator");
  });

  it("setRegistrar oleh owner menambah dan mencabut otorisasi", async () => {
    const { registry, owner, other, registrar } = await deployRegistry();

    await (await registry.connect(owner).setRegistrar(other.address, true)).wait();
    await (await registry.connect(other).registerArtwork("ART-101", registrar.address, FILE_HASH)).wait();

    await (await registry.connect(owner).setRegistrar(other.address, false)).wait();
    await expectRevertWith(
      () => registry.connect(other).registerArtwork("ART-102", registrar.address, FILE_HASH),
      "Not authorized registrar",
    );
  });

  it("setRegistrar dari non-owner ditolak", async () => {
    const { registry, other, registrar } = await deployRegistry();

    await expectRevertWith(
      () => registry.connect(other).setRegistrar(registrar.address, true),
      "Only owner",
    );
  });
});
