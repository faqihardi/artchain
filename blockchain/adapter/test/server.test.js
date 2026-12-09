import test from 'node:test';
import assert from 'node:assert/strict';

import { once } from 'node:events';
import { createAdapterApp, timingSafeBearerToken } from '../src/app.js';

const token = 'test-adapter-token-with-at-least-32-characters';
const contractAddress = `0x${'c'.repeat(40)}`;

async function startServer(overrides = {}) {
  const app = createAdapterApp({
    expectedChainId: 1337,
    contractAddress,
    adapterToken: token,
    bodyLimit: 1024,
    ...overrides,
  });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  return { server, url: `http://127.0.0.1:${address.port}` };
}

test('bearer token check rejects malformed and incorrect tokens', () => {
  assert.equal(timingSafeBearerToken(`Bearer ${token}`, token), true);
  assert.equal(timingSafeBearerToken(`Bearer ${'x'.repeat(token.length)}`, token), false);
  assert.equal(timingSafeBearerToken(`Basic ${token}`, token), false);
  assert.equal(timingSafeBearerToken(`Bearer ${token} extra`, token), false);
});

test('health and artwork endpoints require a valid bearer token', async (context) => {
  const fakeProvider = { getNetwork: async () => ({ chainId: 1337n }), getCode: async () => '0x01' };
  const fakeRegistry = {};
  const { server, url } = await startServer({ provider: fakeProvider, registry: fakeRegistry });
  context.after(() => server.close());

  const response = await fetch(`${url}/health`);
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { code: 'unauthorized' });
});

test('health returns the configured chain and contract after checking RPC and bytecode', async (context) => {
  const fakeProvider = { getNetwork: async () => ({ chainId: 1337n }), getCode: async () => '0x6000' };
  const { server, url } = await startServer({ provider: fakeProvider, registry: {} });
  context.after(() => server.close());

  const response = await fetch(`${url}/health`, { headers: { Authorization: `Bearer ${token}` } });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { chain_id: 1337, contract_address: contractAddress });
});

test('health rejects an RPC with an unexpected chain id', async (context) => {
  const fakeProvider = { getNetwork: async () => ({ chainId: 1n }), getCode: async () => '0x6000' };
  const { server, url } = await startServer({ provider: fakeProvider, registry: {} });
  context.after(() => server.close());

  const response = await fetch(`${url}/health`, { headers: { Authorization: `Bearer ${token}` } });
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { code: 'blockchain_unavailable' });
});

test('registration validates payload and submits the fixed contract call', async (context) => {
  let registered;
  const fakeProvider = { getNetwork: async () => ({ chainId: 1337n }) };
  const fakeRegistry = {
    authorizedRegistrars: async () => true,
    getArtwork: async () => ({ exists: false }),
    registerArtwork: async (...args) => {
      registered = args;
      return {
        wait: async () => ({ status: 1, hash: `0x${'a'.repeat(64)}`, blockNumber: 77 }),
      };
    },
  };
  const { server, url } = await startServer({
    provider: fakeProvider,
    registry: fakeRegistry,
    signer: { address: `0x${'b'.repeat(40)}` },
  });
  context.after(() => server.close());

  const response = await fetch(`${url}/artworks`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      artwork_id: 'ART-001',
      creator_address: `0x${'d'.repeat(40)}`,
      file_hash: `0x${'e'.repeat(64)}`,
    }),
  });

  assert.equal(response.status, 201);
  assert.deepEqual(registered, ['ART-001', `0x${'d'.repeat(40)}`, `0x${'e'.repeat(64)}`]);
  assert.deepEqual(await response.json(), { transaction_hash: `0x${'a'.repeat(64)}`, block_number: 77 });
});

test('registration rejects an unauthorized application signer without sending a transaction', async (context) => {
  let sent = false;
  const fakeProvider = { getNetwork: async () => ({ chainId: 1337n }) };
  const fakeRegistry = {
    authorizedRegistrars: async () => false,
    registerArtwork: async () => { sent = true; },
  };
  const { server, url } = await startServer({
    provider: fakeProvider,
    registry: fakeRegistry,
    signer: { address: `0x${'b'.repeat(40)}` },
  });
  context.after(() => server.close());

  const response = await fetch(`${url}/artworks`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      artwork_id: 'ART-UNAUTHORIZED',
      creator_address: `0x${'d'.repeat(40)}`,
      file_hash: `0x${'e'.repeat(64)}`,
    }),
  });

  assert.equal(response.status, 503);
  assert.equal(sent, false);
});

test('registration detects duplicate IDs before submitting another transaction', async (context) => {
  let sent = false;
  const fakeProvider = { getNetwork: async () => ({ chainId: 1337n }) };
  const fakeRegistry = {
    authorizedRegistrars: async () => true,
    getArtwork: async () => ({ exists: true }),
    registerArtwork: async () => { sent = true; },
  };
  const { server, url } = await startServer({
    provider: fakeProvider,
    registry: fakeRegistry,
    signer: { address: `0x${'b'.repeat(40)}` },
  });
  context.after(() => server.close());

  const response = await fetch(`${url}/artworks`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      artwork_id: 'ART-DUPLICATE',
      creator_address: `0x${'d'.repeat(40)}`,
      file_hash: `0x${'e'.repeat(64)}`,
    }),
  });

  assert.equal(response.status, 409);
  assert.deepEqual(await response.json(), { code: 'artwork_already_registered' });
  assert.equal(sent, false);
});

test('registration does not submit if duplicate preflight fails due to RPC error', async (context) => {
  let sent = false;
  const fakeProvider = { getNetwork: async () => ({ chainId: 1337n }) };
  const fakeRegistry = {
    authorizedRegistrars: async () => true,
    getArtwork: async () => { throw new Error('RPC connection failed'); },
    registerArtwork: async () => { sent = true; },
  };
  const { server, url } = await startServer({
    provider: fakeProvider,
    registry: fakeRegistry,
    signer: { address: `0x${'b'.repeat(40)}` },
  });
  context.after(() => server.close());

  const response = await fetch(`${url}/artworks`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      artwork_id: 'ART-RPC-ERROR',
      creator_address: `0x${'d'.repeat(40)}`,
      file_hash: `0x${'e'.repeat(64)}`,
    }),
  });

  assert.equal(response.status, 503);
  assert.equal(sent, false);
});

test('read maps missing contract record to 404', async (context) => {
  const fakeProvider = { getNetwork: async () => ({ chainId: 1337n }) };
  const fakeRegistry = {
    getArtwork: async () => {
      const error = new Error('execution reverted: Artwork not found');
      error.reason = 'Artwork not found';
      throw error;
    },
  };
  const { server, url } = await startServer({ provider: fakeProvider, registry: fakeRegistry });
  context.after(() => server.close());

  const response = await fetch(`${url}/artworks/MISSING`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { code: 'artwork_not_found' });
});

test('adapter does not expose an arbitrary RPC proxy route', async (context) => {
  const fakeProvider = { getNetwork: async () => ({ chainId: 1337n }), getCode: async () => '0x6000' };
  const { server, url } = await startServer({ provider: fakeProvider, registry: {} });
  context.after(() => server.close());

  const response = await fetch(`${url}/rpc`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ method: 'eth_sendTransaction', params: [] }),
  });
  assert.equal(response.status, 404);
});
