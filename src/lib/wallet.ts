/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as freighter from '@stellar/freighter-api';
import { Networks } from '@stellar/stellar-sdk';

const WALLET_TIMEOUT_MS = 60_000;

function shortKey(key: string): string {
  if (key.length <= 12) return key;
  return `${key.slice(0, 4)}...${key.slice(-4)}`;
}

function describeWalletError(error: unknown, fallback: string): string {
  if (typeof error === 'string' && error.trim()) {
    return error.trim();
  }
  if (error && typeof error === 'object') {
    const record = error as { message?: unknown; code?: unknown; error?: unknown };
    if (typeof record.message === 'string' && record.message.trim()) {
      const hasCode = typeof record.code === 'number' || typeof record.code === 'string';
      return hasCode
        ? `${record.message.trim()} (code ${String(record.code)})`
        : record.message.trim();
    }
    if (typeof record.error === 'string' && record.error.trim()) {
      return record.error.trim();
    }
    if (record.error) {
      return describeWalletError(record.error, fallback);
    }
  }
  return fallback;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

async function getActiveAddress(timeoutMessage: string): Promise<string> {
  const raw = await withTimeout(
    Promise.resolve().then(() => freighter.getAddress()),
    WALLET_TIMEOUT_MS,
    timeoutMessage
  );

  if (typeof raw === 'string') {
    return raw;
  }

  const result = raw as { address?: unknown; error?: unknown };
  if (result?.error) {
    throw new Error(describeWalletError(result.error, 'Could not read the active account from Varial.'));
  }
  return typeof result?.address === 'string' ? result.address : '';
}

export async function connectFreighterWallet(): Promise<string | null> {
  try {
    const connected = await freighter.isConnected();
    if (!connected) {
      throw new Error('Freighter wallet extension not detected. Please install Freighter from https://freighter.app');
    }
    
    // Request access / get address
    if (typeof freighter.requestAccess === 'function') {
      await freighter.requestAccess();
    }
    
    let address: string | null = null;
    if (typeof freighter.getAddress === 'function') {
      const res = await freighter.getAddress();
      address = typeof res === 'string' ? res : (res as any)?.address;
    } else if (typeof (freighter as any).getPublicKey === 'function') {
      address = await (freighter as any).getPublicKey();
    }

    return address || null;
  } catch (err: any) {
    console.error('Freighter connection error:', err);
    throw err;
  }
}

export async function signWithFreighter(
  xdr: string,
  network: 'TESTNET' | 'MAINNET',
  expectedAddress: string
): Promise<string> {
  const networkPassphrase = network === 'TESTNET' ? Networks.TESTNET : Networks.PUBLIC;
  const timeoutMessage = `Varial did not respond within ${
    WALLET_TIMEOUT_MS / 1000
  } seconds. Open the Varial extension, make sure it is unlocked and set to Testnet, approve the request, and try again.`;

  try {
    const activeAddress = await getActiveAddress(timeoutMessage);
    if (!activeAddress) {
      throw new Error(
        'Varial is not connected or has no active account. Unlock the extension, select the scanned wallet, and try again.'
      );
    }
    if (activeAddress !== expectedAddress) {
      throw new Error(
        `The active Varial account (${shortKey(activeAddress)}) does not match the scanned wallet (${shortKey(
          expectedAddress
        )}). Switch Varial to the scanned account and try again.`
      );
    }

    const result = await withTimeout(
      Promise.resolve().then(() =>
        freighter.signTransaction(xdr, {
          networkPassphrase,
          address: expectedAddress,
        })
      ),
      WALLET_TIMEOUT_MS,
      timeoutMessage
    );

    if (typeof result === 'string') {
      return result;
    }

    const response = result as {
      signedTxXdr?: unknown;
      signerAddress?: unknown;
      error?: unknown;
    };

    if (response?.error) {
      throw new Error(describeWalletError(response.error, 'Varial rejected the signing request.'));
    }

    if (typeof response?.signedTxXdr !== 'string' || !response.signedTxXdr) {
      throw new Error('Varial returned no signed transaction. The request may have been cancelled.');
    }

    if (typeof response.signerAddress !== 'string' || !response.signerAddress) {
      throw new Error('Varial did not report which account signed the transaction.');
    }
    if (response.signerAddress !== expectedAddress) {
      throw new Error(
        `Varial signed with ${shortKey(response.signerAddress)} instead of the scanned wallet (${shortKey(
          expectedAddress
        )}). No transaction was submitted.`
      );
    }

    return response.signedTxXdr;
  } catch (err: any) {
    console.error('Freighter signing error:', err);
    throw err;
  }
}
