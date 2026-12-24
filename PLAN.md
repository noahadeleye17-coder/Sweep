# Sweep Frontend Redesign Implementation Plan

## Overview
Redesign the user interface of Sweep (Stellar wallet cleanup agent) according to the user's specific design direction, layout order, and safety/copy constraints, while preserving all underlying functional logic.

---

## Redesign Architecture & Layout Order

### 1. Visual & Aesthetic Direction
- **Atmosphere**: Calm, confident deep-sky-blue and slate gradients (`bg-slate-950` with subtle atmospheric glow).
- **Navigation**: Frosted-glass navigation bar (`backdrop-blur-xl bg-slate-950/80 sticky top-0`).
- **Signature Visual ("Locked XLM" Blocks)**: Interactive visual blocks representing reserved XLM that lift and clear as items are swept.
- **Terminology & Copy**: Plain language explaining "trustline" (permission to hold a token) and "offer" (open DEX order). Zero hackathon/solo references.

### 2. Home Page Section Order
1. Hero: One-sentence value proposition + address input & Scan button.
2. Example cleanup (clearly labelled as a demo).
3. How it works: Scan, Review, Sign.
4. Safety guarantees (no secret key storage, zero-balance protection, Freighter signing).
5. Short FAQ and footer.

### 3. Preserved Features
- Live scanner & Testnet / Mainnet read-only toggle.
- Messy Wallet Generator.
- Safety Audits panel.
