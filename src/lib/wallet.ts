/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as freighter from '@stellar/freighter-api';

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

export async function signWithFreighter(xdr: string, network: 'TESTNET' | 'MAINNET'): Promise<string> {
  try {
    const networkPassphrase = network === 'TESTNET' ? 'Test SDF Network ; September 2015' : 'Public Global Stellar Network ; September 2015';
    
    const result = await freighter.signTransaction(xdr, {
      networkPassphrase,
    });

    if (typeof result === 'string') {
      return result;
    } else if (result && (result as any).signedTxXdr) {
      return (result as any).signedTxXdr;
    } else if (result && (result as any).error) {
      throw new Error((result as any).error);
    }
    
    throw new Error('Signing returned invalid result from Freighter.');
  } catch (err: any) {
    console.error('Freighter signing error:', err);
    throw err;
  }
}
