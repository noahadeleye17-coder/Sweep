<p align="center">
  <img src="public/favicon.svg" width="80" height="80" alt="Sweep logo: three rounded blocks, the top one lifting away" />
</p>

<h1 align="center">Sweep</h1>

**Sweep finds empty trustlines, open offers and data entries that lock XLM on your Stellar account, then helps you clear them in one signed transaction — while funded entries and your secret key stay safe.**

- **Live demo:** **TODO** — not deployed yet. Add the hosted URL here once it exists.
- **Demo video:** **TODO** — not recorded yet. Add the video link here once it is uploaded.

![Sweep scan results for a real Testnet demo wallet: 6 items, 2.50 XLM unlockable, funded SAFE trustline kept](docs/screenshots/review.png)

*Real scan of a Testnet demo account: six entries, five of them safe to clear for **+2.50 XLM**, and the funded SAFE trustline left alone because it still holds 100 SAFE.*

---

## 1. What Sweep is, in one breath

Paste a Stellar public key. Sweep reads the account from Horizon, lists every extra entry that is holding XLM in reserve, explains in plain English which ones are safe to remove, and lets you clear them in a single transaction that you approve in Varial (formerly Freighter).

Sweep never asks for your wallet's secret key, never hides what it will do, and never removes an entry that still holds a balance.

## 2. The problem: a bottle deposit on your Stellar account

Think of a Stellar account like a fridge with a bottle-deposit scheme.

- The account itself keeps a small deposit that never goes away: **1 XLM** (Stellar calls these two "base reserves" of 0.50 XLM each).
- Every **extra item** the account owns — a **trustline** (permission to hold a token), an **open offer** (an order on the Stellar exchange), a **data entry** (a small key/value note stored on-chain), a signer — adds another deposit of **0.50 XLM**.
- You pay that deposit when you add the item. Stellar holds it in reserve: it still belongs to you, but you cannot spend it while the item exists.
- The deposit only comes back when the item is actually removed.

Here is the catch. Adding things is easy, but removing them usually means finding a block explorer or building a transaction by hand. So accounts end up holding **empty bottles**: a trustline for a token you sold or moved away, an old offer you forgot about, a data entry from a project that ended. Each empty bottle still has 0.50 XLM stuck behind it.

Sweep walks through the fridge and finds the empties. It helps you return them and get the deposits back — **but it never takes a bottle that still has a drink in it.** A trustline that still holds a token balance, or a deposit that belongs to something active, stays right where it is. Sweep only offers an item for removal when the code marks it eligible, and it re-checks that rule again when building the transaction.

## 3. Who it's for and why it matters

Sweep is for anyone with a Stellar account that has collected extra entries over time:

1. **People who claimed tokens and later moved on.** You claimed a token, sold it or sent it elsewhere, and the trustline is now empty. That trustline still pins 0.50 XLM. Ten empty token trustlines means 5 XLM you cannot spend — a simple multiplication, not a survey.
2. **Traders with forgotten open offers.** Every open sell offer on the Stellar exchange locks 0.50 XLM until it is filled or cancelled. If you placed orders months ago and stopped watching them, those deposits are still sitting there.
3. **Builders and tinkerers with leftover data entries.** Apps and experiments store small notes on-chain as data entries. Each key locks 0.50 XLM. An account with 40 leftover entries has 20 XLM in reserve behind them — again, just arithmetic, not a statistic.

It also matters for people learning Stellar (reserves are invisible in most wallet screens) and for wallet or tool developers who want a small, readable example of a safe cleanup flow: scan, explain, review, sign — with the risky parts kept out of the transaction.

## 4. What it does, step by step

The home page, top to bottom: scan form, an animated example reserve bar, how it works, the safety section, and short questions.

![Full home page of Sweep](docs/screenshots/home-full.png)

### Step 1 — Scan

![Sweep home page with a Stellar public key pasted into the scan form](docs/screenshots/scan.png)

Paste any Stellar **public** key (it starts with `G`). Sweep does a read-only lookup on Horizon and collects:

- **Trustlines** from the account's token balances (an empty trustline holds `0` of its token).
- **Open offers** for the account.
- **Data entries** stored on the account.
- **Claimable balances** where the account is a sponsor or claimant (listed for information only; see [Limitations](#10-limitations-and-whats-next)).

The network switch in the top bar selects **Testnet** or **Mainnet**. Mainnet is read-only: you can scan it freely, but Sweep will not build a transaction there. Signing only happens on Testnet.

No key is needed for this step, and nothing is changed on-chain.

### Step 2 — Review

![Scan results list with a reserve bar and per-item explanations](docs/screenshots/review.png)

Sweep shows a **reserve bar** and one row per item:

- The bar splits your balance into **Locked** (what stays reserved after the ticked items are cleared), **Unlocks** (how much the ticked items free — shown in sky blue) and **Spendable** (what you can spend once they are cleared).
- Every row shows what the item is, its issuer or offer details, how much XLM it holds (0.50 XLM for a trustline, offer or data entry), and a short note explaining whether it is safe to remove.
- The note comes from **Gemini** when an API key is configured ("Gemini suggests removing…"), or from the built-in **rule-based check** when Gemini is unavailable. A small fallback note says why.
- Eligible items of the types Sweep can clear — trustlines, offers and data entries — are ticked by default. You can untick any of them and the **Unlocks** amount updates immediately.
- **Funded trustlines cannot be ticked.** Their checkbox is disabled and they show an amber note, for example: *"Non-zero balance (100.0000000). Must empty balance before removing trustline."*

Before your first scan, the page shows an **animated sample** of the same idea:

![Example reserve bar: 12 XLM balance, 4 XLM locked, 3 XLM freed](docs/screenshots/example.png)

This is a fixed illustration, not your data: an account with 12.00 XLM and 4.00 XLM reserved (1.00 base + six 0.50 entries). As the six empty entries lift off, spendable XLM counts up from 8.00 to 11.00, the freed amount reaches +3.00, and **1.00 XLM stays locked** as the base reserve. A Replay button runs it again; with reduced-motion enabled it opens on the final numbers.

### Step 3 — Sign

![Review transaction dialog with 5 operations, 2.50 XLM freed, the transaction XDR and a Sign in Varial button](docs/screenshots/sign.png)

Click **Sweep 5 items** (the number follows your ticked rows). Sweep builds **one** Stellar transaction containing one operation per selected item and opens the review dialog, which shows:

- how many operations are in the batch and how much XLM it frees once confirmed,
- the transaction envelope (XDR) for Testnet,
- a reminder that signing happens inside Varial (formerly Freighter) and that Sweep never asks for, stores or logs your secret key.

**Sign in Varial** hands the transaction to the browser wallet extension. The extension shows its own approval pop-up; you approve there. Sweep then submits the signed transaction to Testnet Horizon, shows a success message with the start of the transaction hash, and re-scans the account automatically.

> **Not captured here:** the Varial (formerly Freighter) approval pop-up and the success banner that follows it. Both need the real browser extension, so they cannot be photographed in a plain automated browser. Everything up to the hand-off is shown above.

### Before and after

This is the real Testnet demo account from the [proof section](#8-proof-on-testnet), before and after the sweep.

| Before the sweep | After the sweep |
| --- | --- |
| ![Reserve bar before: 1.50 XLM locked, 9,998.50 XLM spendable, +2.50 XLM unlocks](docs/screenshots/before.png) | ![Reserve bar after: 1.50 XLM locked, 9,998.50 XLM spendable, nothing left to unlock](docs/screenshots/after.png) |

The **before** bar includes the sky-blue *Unlocks +2.50 XLM* part because five items are ticked; the dark part already shows the 1.50 XLM that will remain locked afterwards. The **after** bar has no unlock left — the same 1.50 XLM is still locked, now made up only of the 1.00 XLM base reserve and the 0.50 XLM deposit behind the funded SAFE trustline.

![After the real sweep: re-scan shows 1 item, the funded SAFE trustline, kept](docs/screenshots/after-results.png)

After the sweep confirmed and the account was scanned again:

- **6 items → 1 item.** The two empty trustlines (AQUA, USDC), the open offer, and the two data entries are gone.
- **Subentries 6 → 1**, so the reserve fell from **4.00 XLM to 1.50 XLM** (1.00 base + 0.50 for the remaining SAFE trustline).
- The **SAFE trustline stayed**: it still holds 100 SAFE, so Sweep kept it and the Sweep button is disabled because nothing eligible is left.
- The native balance is shown as 10,000.00 XLM (the raw balance is 9,999.99989 XLM; the small 0.00011 XLM difference from 10,000 is network fees paid during setup and the sweep).

## 5. How it uses Stellar and Gemini

### Stellar and Horizon

**Horizon** is Stellar's API server. Sweep talks to `https://horizon-testnet.stellar.org` on Testnet and `https://horizon.stellar.org` on Mainnet (both defined in `src/lib/stellar.ts`).

- **Reserve math.** Sweep reads `subentry_count` from the account and computes the reserve as `(2 + subentry_count) × 0.50 XLM`: 1 XLM base reserve plus 0.50 XLM per extra entry. Claimable balances are shown separately and do not count toward the reserve.
- **What is scanned.** Non-native balances become trustline items; `offers().forAccount()` supplies open offers; the account's `data` / `data_attr` field supplies data entries; claimable balances are fetched by sponsor and by claimant.
- **The operations.** `buildSweepXdr()` loads a fresh account (so the sequence number is current) and adds one operation per selected item to a single `TransactionBuilder` transaction:
  - **Trustline** → `changeTrust` with limit `0`.
  - **Offer** → `manageSellOffer` with amount `0` and the offer's ID (cancel).
  - **Data entry** → `manageData` with value `null` (delete).
- **One atomic transaction.** All selected operations are in the same Stellar transaction. Stellar applies every operation or none of them: if one fails, the whole batch fails and the reserves stay where they are. The fee is set to the base fee of 100 stroops per operation (500 stroops for the five-operation proof transaction). The transaction times out after 30 seconds.
- **Wallet signing.** `src/lib/wallet.ts` wraps `@stellar/freighter-api` (v6) to connect to Varial (formerly Freighter), read the public key, and call `signTransaction(xdr, { networkPassphrase })`. Sweep never sees the secret key; the extension signs inside its own sandbox. After signing, the app submits the signed envelope to Horizon and re-scans the account.
- **Mainnet is read-only.** Scanning Mainnet is allowed; preparing a sweep on Mainnet is blocked in the interface with a message to switch to Testnet. Mainnet signing is not offered.

### Gemini: explanations only

The Gemini integration lives in `src/lib/aiAgent.ts` (browser side) and `server/gemini.ts` (server side).

- After a scan, the browser sends each item's **id, type, title, subtitle, XLM amount and eligibility flag** to `POST /api/classify-subentries`. No public key, no secret key, no seed phrase and no full transaction leaves the browser.
- The route is served by a Vite middleware in `server/gemini.ts` (wired into both `npm run dev` and `npm run preview`), so there is no separate backend process. It calls the Google GenAI SDK with the model `gemini-3.5-flash-lite` and asks for a plain-English `REMOVE`, `KEEP` or `ASK_ME` recommendation, a confidence number, and a short reason for each item.
- The reply is validated and attached to each item as a label and a sentence. **It cannot change what Sweep does.** Which items are eligible, how much each holds, which operations are built, and the transaction XDR are all decided in ordinary code in `src/lib/stellar.ts`. An ineligible item has its checkbox disabled and `buildSweepXdr()` throws if it is ever handed one anyway.
- **Fallback.** If `GEMINI_API_KEY` is missing, Gemini is unreachable, or its answer cannot be parsed, the app uses a built-in rule-based classifier and labels the note "Rule-based check" with the reason for the fallback. The scan and sweep flow still works without Gemini.
- The Gemini API key stays on the server. Error logging in `server/gemini.ts` records only sanitised fields (status, code, name), never the key, request body or raw provider payload.

**Plain-English glossary:** a *trustline* is an account's permission to hold a particular token; *reserve* is XLM the network requires an account to keep; *Horizon* is Stellar's API server; *XDR* is the encoded transaction envelope; *stroop* is one ten-millionth of an XLM; *atomic* means all operations in a transaction succeed or none do.

## 6. Safety rules and how they're tested

### The rules, and where they live in the code

| Rule | Where it is enforced |
| --- | --- |
| **Funded trustlines stay.** Only trustlines with a token balance of exactly zero are eligible for removal. | `scanStellarAccount()` in `src/lib/stellar.ts` marks funded trustlines ineligible with a reason; the checkbox is disabled in `Dashboard.tsx`; `buildSweepXdr()` throws before adding any operation if an item is not eligible. |
| **Sweep never asks for your wallet's secret key.** Sweep only ever asks for a public key. Signing happens inside the wallet extension. | Connect and sign flow in `src/lib/wallet.ts`; the UI only has a public-key field; no code sends secret keys to the server or keeps them in localStorage. Gemini receives item summaries only. |
| **Mainnet is read-only.** You can scan Mainnet, but not sweep it. | The "Sweep" action in `Dashboard.tsx` refuses when the selected network is Mainnet and tells you to switch to Testnet. |
| **AI explains, it does not act.** Gemini suggestions are text only. | Recommendations and reasons come from `src/lib/aiAgent.ts`; eligibility, amounts and operations are hard-coded in `src/lib/stellar.ts`; the review dialog shows the actual XDR before anything is signed. |
| **One atomic batch, reviewed before signing.** All operations are in a single transaction and the dialog shows the count, the amount freed and the XDR. | `buildSweepXdr()` in `src/lib/stellar.ts`; review dialog in `Dashboard.tsx`. |
| **Diagnostics never leak secrets.** | `src/lib/testWallet.ts` logs only the step name, HTTP status, result codes and Horizon's short `detail` field on failure — never the secret key, signed envelope or raw response. |

The demo wallet is the one place a secret key appears on screen: it **generates a brand-new throwaway Testnet key in your browser**, shows it once so you can use it in a Testnet wallet, and never sends or stores it on a server. Never use that key on Mainnet, and never paste a real wallet's secret key anywhere.

### The in-app Safety checks page

![Safety checks page showing 3 of 3 checks passed](docs/screenshots/safety-checks.png)

The **Safety checks** tab runs `runSafetyTests()` from `src/lib/safetyTests.ts`. It runs three lightweight checks in the browser and shows pass/fail with a note:

1. **Zero-Balance Trustline Protection.** Passes a fake item that represents a trustline with a non-zero balance (`isEligible: false`, 100 USDC) to `buildSweepXdr()` and reports a pass when the builder rejects it instead of producing a transaction. In `buildSweepXdr()`, the eligibility guard throws before any operation is added. (Honest caveat: the test passes a placeholder account key, so the rejection can also come from the account lookup failing first — see Limitations.)
2. **Secret Key Non-Storage Rule.** Looks at the names of all keys in `localStorage` and fails if any key name contains `secret` or `seed`. It does not inspect values or server-side storage.
3. **Deterministic Operation Boundary.** Currently reports a fixed pass stating the design rule: Gemini responses are restricted to explanations and recommendations, and XDR is built with hard-coded Stellar SDK operation builders. It documents the boundary rather than exercising it dynamically.

These checks are helpful smoke tests and a visible statement of intent, not a full security audit. The repository has no automated unit or end-to-end test suite yet; `npm run lint` (TypeScript type-check) and `npm run build` both pass, and the flow in section 8 was exercised end to end on Testnet.

## 7. Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser — React 19 + Vite + Tailwind"]
    UI["UI screens<br/>Dashboard · Demo wallet · Safety checks"]
    SCAN["src/lib/stellar.ts<br/>scan account · buildSweepXdr"]
    AI["src/lib/aiAgent.ts<br/>request explanations · fallback"]
    WALLET["src/lib/wallet.ts<br/>connect · sign"]
    DEMO["src/lib/testWallet.ts<br/>create demo account"]
    TESTS["src/lib/safetyTests.ts<br/>in-app checks"]
  end

  subgraph LocalServer["Vite dev / preview server (same process)"]
    API["server/gemini.ts<br/>POST /api/classify-subentries"]
  end

  subgraph External["External services"]
    HORIZON["Stellar Horizon<br/>Testnet · Mainnet"]
    FRIENDBOT["Friendbot<br/>Testnet only"]
    GEMINI["Google Gemini API<br/>gemini-3.5-flash-lite"]
    EXT["Varial (formerly Freighter)<br/>browser extension"]
  end

  UI --> SCAN
  UI --> AI
  UI --> WALLET
  UI --> DEMO
  UI --> TESTS
  TESTS --> SCAN
  SCAN -->|"read account, trustlines, offers, data"| HORIZON
  UI -->|"submit signed transaction"| HORIZON
  AI -->|"item summaries (no keys)"| API
  API -->|"recommendations + reasons"| GEMINI
  AI -.->|"rule-based fallback"| UI
  WALLET -->|"public key · XDR to sign"| EXT
  DEMO -->|"fund new account"| FRIENDBOT
  DEMO -->|"set up trustlines, offer, data"| HORIZON
```

**Where things live**

- `src/components/` — the interface: `Dashboard.tsx` (scan, review, sign), `MessyWalletView.tsx` (demo wallet), `SafetyTestsView.tsx` (checks), `ReserveBar.tsx`, `ReserveBarDemo.tsx`, `StepVisuals.tsx`, `Navbar.tsx`, `Footer.tsx`, and small shared pieces plus restyled `ui/` primitives.
- `src/lib/stellar.ts` — the Stellar core: scanning and building the sweep XDR.
- `src/lib/aiAgent.ts` — talks to the local Gemini route; builds the fallback classifier.
- `src/lib/wallet.ts` — Varial (formerly Freighter) connection and signing calls.
- `src/lib/testWallet.ts` — creates the Testnet demo account through Friendbot and Horizon.
- `src/lib/safetyTests.ts` — the three in-app checks.
- `server/gemini.ts` — the Gemini middleware used by `npm run dev` and `npm run preview`.
- `docs/screenshots/` — every image in this README.

## 8. Proof on Testnet

All of the following are real Testnet transactions, confirmed on Horizon. The review, sign, before and after screenshots above are from this same demo account.

**Demo account:** [`GDDXQ5TH37G3RTNX5Z6B2BSWXTVJVSIAZI62SDDP5HMYMIEZ33T2PJ7Q`](https://stellar.expert/explorer/testnet/account/GDDXQ5TH37G3RTNX5Z6B2BSWXTVJVSIAZI62SDDP5HMYMIEZ33T2PJ7Q) (generated fresh for this run; its secret key was kept only in a temporary local file outside the repository and is not published).

**The sweep transaction:** [`a1c9a6ee3bacfbc1d208e2b4b8f70915e1cd604a16ee2b15c7a9857424248e37`](https://stellar.expert/explorer/testnet/tx/a1c9a6ee3bacfbc1d208e2b4b8f70915e1cd604a16ee2b15c7a9857424248e37)

| Field | Value |
| --- | --- |
| Status | Successful (`successful: true`) |
| Ledger | `6453012` |
| Created | 2026-12-26T12:38:40Z |
| Fee charged | 500 stroops (5 operations × 100 stroops) |
| Operations | 2 × `change_trust` (empty AQUA and USDC trustlines), 1 × `manage_sell_offer` (cancel open offer), 2 × `manage_data` (delete `ProjectScope` and `SweepDemoTag`) |
| Account after | `subentry_count` 1 (only the funded SAFE trustline remains), balance 9,999.99989 XLM |

**How this transaction was signed (full disclosure):** in the normal app, Sweep hands the XDR to Varial (formerly Freighter) and the extension asks you to approve. No extension was available in the automated test browser used for this proof, so the transaction built by Sweep's own `buildSweepXdr()` was signed with the demo wallet's Testnet key by a one-off script and submitted to Testnet Horizon. The transaction is genuine and successful; the browser approval pop-up is the one part of the flow that is not represented by a real signed transaction in this repository.

**Setup transactions for the same demo wallet** (made by `testWallet.ts` when the account was created):

| Step | What it did | Transaction |
| --- | --- | --- |
| 1 | Added AQUA, USDC and SAFE trustlines (3 operations) | [`91749dda…0c1f`](https://stellar.expert/explorer/testnet/tx/91749dda4f7cda684db2d6311bf23d530500e426988fd7cd5bf364b05eae0c1f) |
| 2 | Issued 100 SAFE to the demo account so the SAFE trustline is funded | [`21659847…3abe`](https://stellar.expert/explorer/testnet/tx/21659847bf48e347730a8c921da8c34212c587ba3ffff3550048361d9a713abe) |
| 3 | Placed an open sell offer (10 SAFE for XLM) | [`c6ac151c…df6c`](https://stellar.expert/explorer/testnet/tx/c6ac151c76086dc43fda966a7de25527312fd406b6e082f32359dcf8aa57df6c) |
| 4 | Added two data entries (`SweepDemoTag`, `ProjectScope`) | [`457aa1b7…edea`](https://stellar.expert/explorer/testnet/tx/457aa1b72d29a31019a8f1f7a4f75eda96cd7022b3bedc54d149926cc36fedea) |

The demo wallet's four setup transactions and the sweep are the only proofs claimed here. To produce your own, follow the walkthrough in section 9.

## 9. Run it locally

### Prerequisites

- **Node.js 20.19 or newer** (the project was run on Node 24) and **npm**.
- Internet access to reach Horizon, Friendbot and (optionally) Gemini.
- For connecting a wallet and signing: the **Varial (formerly Freighter)** browser extension installed in Chrome, Firefox or Brave, set to **Testnet**.
- No database, Docker or separate server process is needed.

### Install

```bash
npm install --legacy-peer-deps
```

`--legacy-peer-deps` is needed because of an existing peer-dependency mismatch between the pinned `esbuild` version and Vite 8; without the flag npm refuses the install.

### Environment file

```bash
cp .env.example .env    # PowerShell: Copy-Item .env.example .env
```

Then edit `.env`:

```dotenv
GEMINI_API_KEY="your-key-here"
```

- **`GEMINI_API_KEY`** is only needed for Gemini's plain-English explanations. If it is missing, wrong or out of quota, the app still scans, reviews and sweeps normally and shows **rule-based** explanations instead.
- `APP_URL` in `.env.example` is an AI Studio hosting leftover and is not required locally.
- `.env` is git-ignored. Never commit real keys. Restart the dev server after editing `.env`.

### Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts Vite with the Gemini middleware at **http://localhost:3000**. |
| `npm run build` | Production build into `dist/`. |
| `npm run preview` | Serves the production build (with the Gemini middleware) at **http://localhost:4173**. |
| `npm run lint` | TypeScript type-check (`tsc --noEmit`). |

### 2-minute judge walkthrough (with the demo wallet)

The demo wallet creates a brand-new Testnet account for you, so you never touch a real key. Timing is approximate; Friendbot and Gemini can take a few extra seconds.

1. **Start.** Run `npm run dev` and open **http://localhost:3000**. Leave the network pill in the top bar on **Testnet**. *(~0:00)*
2. **Create the messy wallet.** Open **Demo wallet** and click **Create demo wallet**. Sweep generates a keypair in your browser, funds it through Friendbot, and submits four setup transactions: two empty trustlines (AQUA, USDC), one funded trustline (SAFE, 100 SAFE), one open sell offer, and two data entries. Wait for **Wallet ready** and the list of four setup transactions. *(~0:30)*

   ![Demo wallet page before creating an account](docs/screenshots/demo-wallet.png)
   ![Demo wallet created: public key, setup transactions, and the Scan this wallet button. The secret key field is masked in this screenshot.](docs/screenshots/demo-wallet-ready.png)

   > The page shows the new secret key once. It is a throwaway Testnet key, generated in your browser and never sent to a server. Do not screenshot it, share it, or use it on Mainnet — this README masks it on purpose.
3. **Scan it.** Click **Scan this wallet**. The Scan tab opens with the public key already filled in — click **Scan wallet**. *(~0:45)*
4. **Review.** You should see **6 items**, with **5 ticked** by default: the two empty trustlines, the open offer and the two data entries. The funded **SAFE** trustline is unticked and shows the non-zero balance warning. The reserve bar reads **Unlocks +2.50 XLM** and **Locked 1.50 XLM**. Untick one item and watch the unlock amount drop; tick it again. *(~1:00)*
5. **Prepare the sweep.** Click **Sweep 5 items**. The review dialog shows 5 operations, "frees about 2.50 XLM", the XDR and the reminder about Varial. *(~1:20)*
6. **Sign and submit.** Click **Sign in Varial** and approve in the extension pop-up (the extension must be set to Testnet). Sweep submits the transaction, shows `XLM recovered. Transaction hash: …` and rescans automatically. You should now see **1 item** (the funded SAFE trustline, kept), **Locked 1.50 XLM** (1.00 base + 0.50 for SAFE), **Spendable ≈ 9,998.50 XLM**, and no "Unlocks" line. *(~1:45)*

   *No extension?* You can still do everything up to the dialog; the real proof in section 8 shows the result of a completed sweep. Scanning the public key from [section 8](#8-proof-on-testnet) will show the already-swept state.
7. **Safety checks.** Open **Safety checks** and click **Run checks**. You should see **3 of 3 checks passed** with three short notes. *(~2:00)*

To try it on your own account, fund it on Testnet (Friendbot, or the demo wallet) and switch the network pill only to **Mainnet** if you want a read-only scan. Sweeping on Mainnet is disabled.

## 10. Limitations and what's next

### Limitations (current, honestly)

- **Testnet transactions only.** Mainnet works for scanning but Sweep will not build or sign a Mainnet sweep. Mainnet support would need an explicit risk and fee design.
- **One wallet integration.** Connect and sign use Varial (formerly Freighter) through `@stellar/freighter-api` v6. That package prints a deprecation notice pointing to `@stellar/varial-sdk`. There is no WalletConnect, mobile-wallet or hardware-wallet support. If the extension is missing, **Connect wallet currently fails without a visible message** because the connection result is not inspected — a small bug to fix.
- **What can be swept.** Only trustlines, open offers and data entries are built into operations. **Claimable balances are listed but not swept**: ticking one adds no operation. Signer entries are not scanned. Sponsored reserves and liquidity-pool-share reserves are not modelled specially — total reserve is always `(2 + subentry_count) × 0.50 XLM`, and each standard entry is shown as 0.50 XLM.
- **Default selections are generous.** Every eligible trustline, offer and data entry is ticked at first, including data entries whose contents might still matter. The labels call every open offer a "Stale DEX Offer" without actually checking its age; the user should untick anything they are unsure about. Gemini may suggest `ASK_ME` for data entries, but the default selection still includes them.
- **No transaction simulation.** Sweep only discovers a failing operation when the network rejects the submission; the error is shown in the UI. Fees are the base fee only (100 stroops per operation), with no fee bumping. Very large selections (above Stellar's 100-operations-per-transaction limit) are not split into multiple transactions.
- **Gemini is optional and explanatory.** Its answers can be wrong or make no sense; they never change eligibility, amounts or operations. The `/api/classify-subentries` route runs inside the Vite middleware with no authentication or rate limiting — put it behind your own server before exposing it publicly, and do not ship the key in client code.
- **Safety checks are thin.** They are three in-app smoke checks, not a test suite. The zero-balance check passes a placeholder account key, so the "rejected" result can come from the account lookup failing rather than the eligibility guard; the secret check only looks at localStorage key names; the third check is a fixed assertion rather than a running test. There are no automated unit or end-to-end tests in the repository yet (only `npm run lint` and `npm run build`).
- **Demo wallet quirks.** It needs Friendbot and a sequence of four transactions, so it can be slow or rate-limited. The generated secret key is displayed once in the page and is intended for Testnet only. The separate **Testnet/Mainnet** toggle does not automatically follow the extension's own network setting; make sure both are set to Testnet for the walkthrough.
- **Single-user, stateless web app.** There is no account system, database, saved history or analytics. A page refresh forgets the scan.

### What's next

1. **A hosted live demo and a recorded walkthrough** (filling the two TODO links at the top), including the extension approval in the video.
2. **A clearer transaction review:** decode the XDR into a human-readable list of operations in the dialog, and run a simulation or dry-run before asking for a signature.
3. **More complete coverage:** support claimable balances (claim and remove), signer entries, sponsored reserves and liquidity-pool shares, plus an age/staleness check for offers and explicit warnings before clearing data entries.
4. **Better wallet handling:** move to `@stellar/varial-sdk`, surface clear connect/sign errors, and support mobile and hardware wallets.
5. **Real automated tests and CI:** unit tests for reserve math, the eligibility guard and the XDR builder; component tests for selection logic; mocked-Horizon end-to-end tests; and a scripted Testnet smoke test like the proof in section 8.
6. **Mainnet readiness (later):** explicit opt-in, fee handling, batch splitting above 100 operations, and a review flow appropriate for real funds.
