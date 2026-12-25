/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Keypair, Horizon, TransactionBuilder, Operation, Asset, Networks } from '@stellar/stellar-sdk';
import { TESTNET_HORIZON } from './stellar';

export interface HorizonResultCodes {
  transaction?: string;
  operations?: string[];
}

export interface MessyWalletSetupResult {
  publicKey: string;
  secretKey: string;
  setupTxHashes: string[];
  success: boolean;
  error?: string;
  failedStep?: string;
  horizonStatus?: number;
  resultCodes?: HorizonResultCodes;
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
  let currentStep = 'Initializing';

  const step = (msg: string) => {
    currentStep = msg;
    onProgress?.(msg);
  };

  try {
    step('Generating demo keypair...');
    const demoKp = Keypair.random();
    const demoPub = demoKp.publicKey();
    const demoSecret = demoKp.secret();

    // 1. Fund demo account via Friendbot
    step('Funding demo account via Friendbot (10,000 XLM)...');
    const friendbotRes = await fetch(`https://friendbot.stellar.org/?addr=${encodeURIComponent(demoPub)}`);
    if (!friendbotRes.ok) {
      throw new Error('Friendbot funding failed.');
    }

    // Wait for account to be active on Horizon
    let account = await waitForAccount(server, demoPub);

    // 2. Generate Test issuer keypair for assets
    step('Creating test issuer account for trustlines & non-zero balance...');
    const issuerKp = Keypair.random();
    const issuerPub = issuerKp.publicKey();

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
    step('Adding 3 trustlines (AQUA, USDC, SAFE) to demo account...');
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
    // Issuer must be funded and sign its own payment transaction. Demo's trustlines already exist.
    step('Issuing non-zero balance (100 SAFE) to demo account to test safety rule...');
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
    // Sell the funded SAFE asset so AQUA and USDC trustlines remain empty.
    // Reload demo for a fresh sequence number.
    step('Adding 1 open sell offer (selling SAFE for XLM)...');
    account = await server.loadAccount(demoPub);
    builder = new TransactionBuilder(account, {
      fee: '100',
      networkPassphrase: Networks.TESTNET,
    })
      .addOperation(
        Operation.manageSellOffer({
          selling: protectAsset,
          buying: Asset.native(),
          amount: '10.0',
          price: '2.5',
        })
      )
      .setTimeout(30);

    tx = builder.build();
    tx.sign(demoKp);
    res = await server.submitTransaction(tx);
    setupTxHashes.push(res.hash);

    // --- TRANSACTION 4: Add 2 Custom Data Entries ---
    step('Adding 2 custom data entries (SweepDemoTag, ProjectScope)...');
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
    step('Confirming subentries on Horizon ledger...');
    await waitForSubentries(server, demoPub, 5);

    onProgress?.('Messy wallet successfully populated and confirmed on Horizon!');
    return {
      publicKey: demoPub,
      secretKey: demoSecret,
      setupTxHashes,
      success: true,
    };
  } catch (err: any) {
    const horizonStatus: number | undefined = err?.response?.status;
    const errorData = err?.response?.data;
    const rawCodes = errorData?.extras?.result_codes;
    const resultCodes: HorizonResultCodes | undefined = rawCodes
      ? {
          transaction: rawCodes.transaction,
          operations: Array.isArray(rawCodes.operations) ? rawCodes.operations : undefined,
        }
      : undefined;

    // Log only sanitized Horizon diagnostics — never log secret keys or full signed envelopes.
    console.error('[MessyWallet] Setup failed:', {
      step: currentStep,
      horizonStatus,
      resultCodes,
      detail: errorData?.detail,
    });

    const codeSummary = resultCodes
      ? ` Horizon result_codes: transaction=${resultCodes.transaction ?? 'n/a'}, operations=[${(resultCodes.operations ?? []).join(', ')}].`
      : '';
    const statusSummary = horizonStatus ? ` (HTTP ${horizonStatus})` : '';

    return {
      publicKey: '',
      secretKey: '',
      setupTxHashes,
      success: false,
      failedStep: currentStep,
      horizonStatus,
      resultCodes,
      error: `Setup step "${currentStep}" failed${statusSummary}.${codeSummary} ${err?.message || 'Failed to populate testnet messy wallet.'}`,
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
