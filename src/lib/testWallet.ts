/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Keypair, Horizon, TransactionBuilder, Operation, Asset, Networks } from '@stellar/stellar-sdk';
import { TESTNET_HORIZON } from './stellar';

export interface MessyWalletSetupResult {
  publicKey: string;
  secretKey: string;
  setupTxHashes: string[];
  success: boolean;
  error?: string;
}

/**
 * Generate a testnet keypair, fund via Friendbot, and populate with:
 * - 2 empty trustlines (AQUA, USDC)
 * - 1 trustline with non-zero test balance (SAFE)
 * - 1 open sell offer
 * - 2 data entries (SweepDemoTag, ProjectScope)
 * Waits for Horizon to confirm subentries before reporting success.
 */
export async function createAndPopulateMessyWallet(onProgress?: (msg: string) => void): Promise<MessyWalletSetupResult> {
  const server = new Horizon.Server(TESTNET_HORIZON);
  const setupTxHashes: string[] = [];

  try {
    onProgress?.('Generating demo keypair...');
    const demoKp = Keypair.random();
    const demoPub = demoKp.publicKey();
    const demoSecret = demoKp.secret();

    // 1. Fund demo account via Friendbot
    onProgress?.('Funding demo account via Friendbot (10,000 XLM)...');
    const friendbotRes = await fetch(`https://friendbot.stellar.org/?addr=${encodeURIComponent(demoPub)}`);
    if (!friendbotRes.ok) {
      throw new Error('Friendbot funding failed.');
    }

    // Wait for account to be active on Horizon
    let account = await waitForAccount(server, demoPub);

    // 2. Generate Test Issuer keypair for assets
    onProgress?.('Creating test issuer account for trustlines & non-zero balance...');
    const issuerKp = Keypair.random();
    const issuerPub = issuerKp.publicKey();
    const issuerSecret = issuerKp.secret();

    const issuerFriendbot = await fetch(`https://friendbot.stellar.org/?addr=${encodeURIComponent(issuerPub)}`);
    if (!issuerFriendbot.ok) {
      throw new Error('Issuer Friendbot funding failed.');
    }
    await waitForAccount(server, issuerPub);

    // Assets to create
    const aquaAsset = new Asset('AQUA', issuerPub);
    const usdcAsset = new Asset('USDC', issuerPub);
    const protectAsset = new Asset('SAFE', issuerPub); // non-zero balance to test safety rule

    // --- TRANSACTION 1: Add Trustlines to Demo Account ---
    onProgress?.('Adding 3 trustlines (AQUA, USDC, SAFE) to demo account...');
    account = await server.loadAccount(demoPub);
    let builder = new TransactionBuilder(account, {
      fee: '100',
      networkPassphrase: Networks.TESTNET,
    })
      .addOperation(Operation.changeTrust({ asset: aquaAsset, limit: '1000000' }))
      .addOperation(Operation.changeTrust({ asset: usdcAsset, limit: '1000000' }))
      .addOperation(Operation.changeTrust({ asset: protectAsset, limit: '1000000' }))
      .setTimeout(30);

    let tx = builder.build();
    tx.sign(demoKp);
    let res = await server.submitTransaction(tx);
    setupTxHashes.push(res.hash);

    // --- TRANSACTION 2: Fund non-zero balance for SAFE asset from Issuer ---
    onProgress?.('Issuing non-zero balance (100 SAFE) to demo account to test safety rule...');
    let issuerAccount = await server.loadAccount(issuerPub);
    builder = new TransactionBuilder(issuerAccount, {
      fee: '100',
      networkPassphrase: Networks.TESTNET,
    })
      .addOperation(
        Operation.payment({
          destination: demoPub,
          asset: protectAsset,
          amount: '100.0',
        })
      )
      .setTimeout(30);

    tx = builder.build();
    tx.sign(issuerKp);
    res = await server.submitTransaction(tx);
    setupTxHashes.push(res.hash);

    // --- TRANSACTION 3: Add Open Sell Offer ---
    onProgress?.('Adding 1 open sell offer (selling AQUA for XLM)...');
    account = await server.loadAccount(demoPub);
    builder = new TransactionBuilder(account, {
      fee: '100',
      networkPassphrase: Networks.TESTNET,
    })
      .addOperation(
        Operation.manageSellOffer({
          selling: aquaAsset,
          buying: Asset.native(),
          amount: '50.0',
          price: '2.5',
        })
      )
      .setTimeout(30);

    tx = builder.build();
    tx.sign(demoKp);
    res = await server.submitTransaction(tx);
    setupTxHashes.push(res.hash);

    // --- TRANSACTION 4: Add 2 Custom Data Entries ---
    onProgress?.('Adding 2 custom data entries (SweepDemoTag, ProjectScope)...');
    account = await server.loadAccount(demoPub);
    builder = new TransactionBuilder(account, {
      fee: '100',
      networkPassphrase: Networks.TESTNET,
    })
      .addOperation(
        Operation.manageData({
          name: 'SweepDemoTag',
          value: 'ActiveTestnetWallet',
        })
      )
      .addOperation(
        Operation.manageData({
          name: 'ProjectScope',
          value: 'FullOrbitHackathon',
        })
      )
      .setTimeout(30);

    tx = builder.build();
    tx.sign(demoKp);
    res = await server.submitTransaction(tx);
    setupTxHashes.push(res.hash);

    // --- WAIT FOR HORIZON SUBENTRY CONFIRMATION ---
    onProgress?.('Confirming subentries on Horizon ledger...');
    await waitForSubentries(server, demoPub, 5);

    onProgress?.('Messy wallet successfully populated and confirmed on Horizon!');
    return {
      publicKey: demoPub,
      secretKey: demoSecret,
      setupTxHashes,
      success: true,
    };
  } catch (err: any) {
    console.error('Messy wallet setup error:', err);
    return {
      publicKey: '',
      secretKey: '',
      setupTxHashes,
      success: false,
      error: err.message || 'Failed to populate testnet messy wallet.',
    };
  }
}

async function waitForAccount(server: Horizon.Server, publicKey: string, retries = 10, delayMs = 1500) {
  for (let i = 0; i < retries; i++) {
    try {
      const acc = await server.loadAccount(publicKey);
      return acc;
    } catch (err) {
      if (i === retries - 1) throw err;
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw new Error(`Account ${publicKey} did not appear on Horizon in time.`);
}

async function waitForSubentries(server: Horizon.Server, publicKey: string, minSubentries: number, retries = 15, delayMs = 2000) {
  for (let i = 0; i < retries; i++) {
    try {
      const acc = await server.loadAccount(publicKey);
      if ((acc.subentry_count || 0) >= minSubentries) {
        return acc;
      }
    } catch (err) {
      // ignore transient errors while polling
    }
    await new Promise((r) => setTimeout(r, delayMs));
  }
  throw new Error(`Subentries did not confirm on Horizon in time.`);
}
