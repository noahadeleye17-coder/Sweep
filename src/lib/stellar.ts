/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Horizon, TransactionBuilder, Operation, Asset, Networks } from '@stellar/stellar-sdk';

export const TESTNET_HORIZON = 'https://horizon-testnet.stellar.org';
export const MAINNET_HORIZON = 'https://horizon.stellar.org';

export interface SweepItem {
  id: string;
  type: 'TRUSTLINE' | 'OFFER' | 'DATA_ENTRY' | 'SIGNER' | 'CLAIMABLE_BALANCE';
  title: string;
  subtitle: string;
  xlmLocked: number; // typically 0.5 XLM per subentry
  isEligible: boolean;
  ineligibilityReason?: string;
  assetCode?: string;
  assetIssuer?: string;
  offerId?: string;
  dataName?: string;
  balance?: string;
  aiClassification?: {
    recommendation: 'REMOVE' | 'KEEP' | 'ASK_ME';
    confidence: number;
    reason: string;
  };
}

export interface AccountScanResult {
  publicKey: string;
  nativeBalance: string;
  subentryCount: number;
  numSponsoring: number;
  numSponsored: number;
  sellingLiabilities: number;
  reserveXlm: number; // (2 + subentry_count + num_sponsoring - num_sponsored) * 0.5
  totalLockedBySubentries: number;
  items: SweepItem[];
  claimableBalancesCount: number;
}

export function getHorizonServer(network: 'TESTNET' | 'MAINNET') {
  const url = network === 'TESTNET' ? TESTNET_HORIZON : MAINNET_HORIZON;
  return new Horizon.Server(url);
}

/**
 * Scan a Stellar account via Horizon for locked XLM subentries and claimable balances.
 */
export async function scanStellarAccount(publicKey: string, network: 'TESTNET' | 'MAINNET'): Promise<AccountScanResult> {
  const server = getHorizonServer(network);

  try {
    // 1. Fetch account details from Horizon
    const account = await server.loadAccount(publicKey);
    const nativeBalanceObj = account.balances.find((b: any) => b.asset_type === 'native');
    const nativeBalance = nativeBalanceObj ? nativeBalanceObj.balance : '0';
    const sellingLiabilities = parseFloat((nativeBalanceObj as any)?.selling_liabilities || '0') || 0;
    const subentryCount = account.subentry_count || 0;
    const numSponsoring = (account as any).num_sponsoring || 0;
    const numSponsored = (account as any).num_sponsored || 0;

    // Stellar reserve rules: 1 XLM (2 base reserves) base minimum + 0.5 XLM per subentry,
    // plus 0.5 XLM for each sponsored entry minus 0.5 XLM for each entry sponsored by another account
    const reserveXlm = (2 + subentryCount + numSponsoring - numSponsored) * 0.5;
    const totalLockedBySubentries = subentryCount * 0.5;

    const items: SweepItem[] = [];

    // 2. Analyze balances / trustlines
    for (const bal of account.balances) {
      const balance: any = bal;
      if (balance.asset_type === 'native') continue;

      const assetCode = balance.asset_code || (balance.asset_type === 'liquidity_pool_shares' ? 'LP_SHARE' : 'UNKNOWN');
      const assetIssuer = balance.asset_issuer || '';
      const assetBalance = balance.balance || '0';
      const numBalance = parseFloat(assetBalance);

      // Trustlines lock 0.5 XLM (or 1.0 XLM for liquidity pools)
      const xlmCost = balance.asset_type === 'liquidity_pool_shares' ? 1.0 : 0.5;
      const isZero = numBalance === 0;

      items.push({
        id: `trustline-${assetCode}-${assetIssuer || 'native'}`,
        type: 'TRUSTLINE',
        title: `Trustline: ${assetCode}`,
        subtitle: assetIssuer ? `Issuer: ${assetIssuer.substring(0, 6)}...${assetIssuer.substring(assetIssuer.length - 4)}` : 'Custom Asset',
        xlmLocked: xlmCost,
        isEligible: isZero,
        ineligibilityReason: isZero ? undefined : `Non-zero balance (${assetBalance}). Must empty balance before removing trustline.`,
        assetCode,
        assetIssuer,
        balance: assetBalance,
      });
    }

    // 3. Fetch open offers
    try {
      const offersResponse = await server.offers().forAccount(publicKey).call();
      for (const off of offersResponse.records) {
        const offer: any = off;
        const offerIdStr = String(offer.id);
        const sellingCode = offer.selling?.asset_code || 'native';
        const buyingCode = offer.buying?.asset_code || 'native';

        items.push({
          id: `offer-${offerIdStr}`,
          type: 'OFFER',
          title: `Stale DEX Offer #${offerIdStr}`,
          subtitle: `Selling ${sellingCode} for ${buyingCode}`,
          xlmLocked: 0.5,
          isEligible: true,
          offerId: offerIdStr,
        });
      }
    } catch (err) {
      console.warn('Could not fetch offers:', err);
    }

    // 4. Fetch data entries
    // Horizon's account resource exposes data entries via the SDK as `data_attr`
    // (the raw response field is `data`). Support both shapes.
    const dataEntries = (account as any).data_attr ?? (account as any).data;
    if (dataEntries && typeof dataEntries === 'object') {
      const dataKeys = Object.keys(dataEntries);
      for (const key of dataKeys) {
        items.push({
          id: `data-${key}`,
          type: 'DATA_ENTRY',
          title: `Data Entry: ${key}`,
          subtitle: `Custom on-chain metadata entry`,
          xlmLocked: 0.5,
          isEligible: true,
          dataName: key,
        });
      }
    }

    // 5. Fetch claimable balances for account
    let claimableBalancesCount = 0;
    try {
      const cbResponse = await server.claimableBalances().sponsor(publicKey).call();
      const claimantResponse = await server.claimableBalances().claimant(publicKey).call();
      
      const allCb = [...cbResponse.records, ...claimantResponse.records];
      const uniqueCbMap = new Map();
      allCb.forEach((cb: any) => uniqueCbMap.set(cb.id, cb));

      claimableBalancesCount = uniqueCbMap.size;
      for (const c of uniqueCbMap.values()) {
        const cb: any = c;
        const amount = cb.amount;
        const asset = cb.asset;
        items.push({
          id: `cb-${cb.id}`,
          type: 'CLAIMABLE_BALANCE',
          title: `Claimable Balance: ${amount} ${asset.split(':')[0] || 'XLM'}`,
          subtitle: `Waiting to be claimed into account`,
          xlmLocked: 0,
          isEligible: true,
        });
      }
    } catch (err) {
      console.warn('Could not fetch claimable balances:', err);
    }

    return {
      publicKey,
      nativeBalance,
      subentryCount,
      numSponsoring,
      numSponsored,
      sellingLiabilities,
      reserveXlm,
      totalLockedBySubentries,
      items,
      claimableBalancesCount,
    };
  } catch (error: any) {
    if (error && error.response && error.response.status === 404) {
      throw new Error(`Account ${publicKey} not found on ${network}. Make sure the account is funded on Testnet.`);
    }
    throw error;
  }
}

/**
 * Build batch XDR transaction for selected items to sweep.
 */
export async function buildSweepXdr(
  publicKey: string,
  selectedItems: SweepItem[],
  network: 'TESTNET' | 'MAINNET'
): Promise<string> {
  const server = getHorizonServer(network);
  const account = await server.loadAccount(publicKey);
  const networkPassphrase = network === 'TESTNET' ? Networks.TESTNET : Networks.PUBLIC;

  const builder = new TransactionBuilder(account, {
    fee: '100',
    networkPassphrase,
  });

  for (const item of selectedItems) {
    if (!item.isEligible) {
      throw new Error(`Item ${item.title} is ineligible for removal: ${item.ineligibilityReason}`);
    }

    if (item.type === 'TRUSTLINE') {
      if (!item.assetCode) continue;
      const asset = item.assetCode === 'XLM' 
        ? Asset.native() 
        : new Asset(item.assetCode, item.assetIssuer || publicKey);
      
      builder.addOperation(
        Operation.changeTrust({
          asset,
          limit: '0',
        })
      );
    } else if (item.type === 'OFFER') {
      if (!item.offerId) continue;
      builder.addOperation(
        Operation.manageSellOffer({
          selling: Asset.native(),
          buying: new Asset('USDC', publicKey),
          amount: '0',
          price: '1',
          offerId: item.offerId,
        })
      );
    } else if (item.type === 'DATA_ENTRY') {
      if (!item.dataName) continue;
      builder.addOperation(
        Operation.manageData({
          name: item.dataName,
          value: null as any,
        })
      );
    }
  }

  const transaction = builder.setTimeout(30).build();
  return transaction.toXDR();
}
