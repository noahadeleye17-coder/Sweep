# Sweep: Stellar Account & Trustline Optimizer
## Stellar Hacks: Full Orbit (Deadline: 29 Dec 2026, 20:00 UTC)

### Research Findings Summary

1. **Hackathon Rules & Submission Requirements (Stellar Hacks: Full Orbit on DoraHacks)**
   - **Theme**: Open innovation on Stellar ($10,000 prize pool in XLM).
   - **Submission Deliverables**: Public GitHub repository, running deployment, testnet transaction hashes, run instructions, and demo video / walkthrough.
   - **Evaluation**: Working product (30%), innovation, technical execution, and usefulness. Only work done during the hackathon counts.

2. **Stellar Reserve Rules & Subentry Economics**
   - **Base Reserve**: 0.5 XLM.
   - **Account Minimum Balance**: 1 XLM (2 base reserves) required for an active account.
   - **Subentries**: Each trustline, open DEX offer, extra signer, data entry (`manageData`), and sponsorship locks **0.5 XLM** (1 base reserve). An account can have up to 1,000 subentries.
   - **Removal Constraints**: Trustlines cannot be removed unless asset balance is exactly `0` and all open offers for that asset are cancelled.

3. **Existing Ecosystem Tools**
   - **StellarTerm / LOBSTR / Scopuly**: Allow manual review and removal of trustlines and offers.
   - **Sweep's Differentiator**: Automated multi-item scanning + Gemini AI plain-English risk/value classification (ranking what to prune first) + single batch transaction builder + before/after XLM recovered counter + Testnet messy wallet generator + safety tests.

---

## Day-by-Day Implementation Plan (to 29 Dec 2026)

### Day 1 (Dec 23): Architecture & Foundation Setup
- Initialize project structure, Tailwind CSS / ObsidianUI design tokens, and layout shells.
- Build Stellar Horizon API client wrapper (Testnet/Mainnet toggle, account detail fetcher, trustline analyzer, offer checker, data entry scanner, signer parser).
- Implement deterministic rules engine for safe XLM recovery calculation (ensuring zero-balance check before trustline drop).

### Day 2 (Dec 24): Gemini AI Agent & Safety Guardrails
- Integrate `@google/genai` to analyze scanned account subentries and provide plain-English explanations and risk ratings (Remove, Keep, Ask Me).
- Enforce strict safety guardrails: LLM output is strictly read-only classification/ranking and cannot add or modify transaction operations. Deterministic code builds transaction XDR.
- Testnet signing flow integration with Freighter wallet / manual public key testnet inspection.

### Day 3 (Dec 25): Transaction Builder & XDR Signer
- Build transaction builder for `change_trust` (limit 0), `manage_sell_offer` (cancel), `manage_data` (remove), and claimable balances.
- Single transaction batching & Freighter signing workflow with testnet submission and explorer links.
- Before & After XLM breakdown visualizer.

### Day 4 (Dec 26): Demo Messy Wallet Generator & Safety Test Suite
- Create automated testnet script (`scripts/create-messy-wallet.ts`) that funds a testnet account and populates it with empty trustlines, stale offers, data entries, and claimable balances for live demo recordings.
- Implement comprehensive safety test suite (verifying zero-balance protection, secret key non-storage, and LLM restriction checks).

### Day 5 (Dec 27): ObsidianUI Polish & Dashboard UX
- Apply ObsidianUI design system (sleek dark mode, crisp typography, glassmorphism cards, interactive tabs, progress steps).
- Add live testnet transaction history, recovery history, and interactive tooltips.

### Day 6 (Dec 28): End-to-End Testing & Deployment Verification
- Run complete test suite and verify build (`compile_applet`, `lint_applet`).
- Test full user journey: Connect wallet -> Scan Horizon -> AI Classification -> Review batch transaction -> Sign in Freighter -> Verify XLM recovered.

### Day 7 (Dec 29): Submission Preparation (Deadline: 20:00 UTC)
- Write comprehensive `README.md`, run instructions, and deployment guide.
- Record demo video walkthrough and gather testnet transaction hashes.
- Final review against hackathon submission criteria.
