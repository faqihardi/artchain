import 'dotenv/config';

import { Contract, JsonRpcProvider, Wallet, isAddress } from 'ethers';
import { createAdapterApp } from './app.js';
import { artworkRegistryAbi } from './artwork-registry-abi.js';

const required = [
  'BLOCKCHAIN_RPC_URL',
  'BLOCKCHAIN_CHAIN_ID',
  'ARTWORK_REGISTRY_ADDRESS',
  'BLOCKCHAIN_SIGNER_PRIVATE_KEY',
  'BLOCKCHAIN_ADAPTER_TOKEN',
];

for (const name of required) {
  if (!process.env[name]) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
}

const expectedChainId = Number(process.env.BLOCKCHAIN_CHAIN_ID);
const contractAddress = process.env.ARTWORK_REGISTRY_ADDRESS;
const adapterToken = process.env.BLOCKCHAIN_ADAPTER_TOKEN;
const bodyLimit = Number(process.env.BLOCKCHAIN_ADAPTER_MAX_BODY_BYTES ?? 16384);
const port = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? '127.0.0.1';

if (!Number.isSafeInteger(expectedChainId) || expectedChainId < 1) {
  throw new Error('BLOCKCHAIN_CHAIN_ID must be a positive integer.');
}
if (!isAddress(contractAddress)) {
  throw new Error('ARTWORK_REGISTRY_ADDRESS must be a valid EVM address.');
}
if (adapterToken.length < 32) {
  throw new Error('BLOCKCHAIN_ADAPTER_TOKEN must be at least 32 characters.');
}
if (!Number.isSafeInteger(bodyLimit) || bodyLimit < 1024) {
  throw new Error('BLOCKCHAIN_ADAPTER_MAX_BODY_BYTES must be at least 1024.');
}
if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a valid TCP port.');
}

const provider = new JsonRpcProvider(process.env.BLOCKCHAIN_RPC_URL, expectedChainId, {
  staticNetwork: true,
});
const signer = new Wallet(process.env.BLOCKCHAIN_SIGNER_PRIVATE_KEY, provider);
const registry = new Contract(contractAddress, artworkRegistryAbi, signer);
const app = createAdapterApp({
  expectedChainId,
  contractAddress,
  adapterToken,
  bodyLimit,
  provider,
  signer,
  registry,
});
const server = app.listen(port, host, () => {
  console.log(`ArtChain blockchain adapter listening on ${host}:${port}`);
});

async function shutdown() {
  server.close();
  await provider.destroy();
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
