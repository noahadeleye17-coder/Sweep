/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Keypair } from '@stellar/stellar-sdk';

/**
 * Generate a new Testnet keypair for testing Sweep.
 */
export function generateTestnetKeypair() {
  const kp = Keypair.random();
  return {
    publicKey: kp.publicKey(),
    secretKey: kp.secret(),
  };
}

/**
 * Fund a testnet public key using Stellar's public Friendbot.
 */
export async function fundWithFriendbot(publicKey: string): Promise<boolean> {
  try {
    const res = await fetch(`https://friendbot.stellar.org/?addr=${encodeURIComponent(publicKey)}`);
    return res.ok;
  } catch (err) {
    console.error('Friendbot funding error:', err);
    return false;
  }
}
