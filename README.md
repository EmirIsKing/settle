# Settle — Invoicing for Freelancers Without Crypto Friction

> **Crypto invoicing designed for accountants and international freelancers.**  
> Built for the **NEAR Hackathon (Track 08: Real-World Money)**.

---

## 1. What is Settle?

**Settle** is an invoicing application for independent contractors and freelancers (designers, software engineers, consultants) who bill international clients in USD, want fast low-fee settlement, and don't want either side to struggle with crypto mechanics.

- **The Freelancer** bills in standard USD, sends a shareable payment link, and receives USDC on NEAR. They never need to buy or hold NEAR tokens for gas fees—sponsored via gasless NEP-366 meta transactions.
- **The Client** clicks the link and pays using whatever token and chain they already hold (e.g. USDC on Base, USDC on Arbitrum, ETH, or SOL) powered by the NEAR Intents 1Click API.
- **The Accountant / Bookkeeper** downloads a clean CSV ledger mapping invoice numbers, dates, client names, USD face values, exchange transaction hashes, and final settlement receipts—with zero missing audit links.

---

## 2. Who It's For & Why It Matters

- **Primary Persona**: Independent contractors and freelance agencies in emerging markets (e.g., Africa, Latin America, Southeast Asia) invoicing clients in North America and Europe.
- **Problem Solved**: International wire transfers (SWIFT, traditional payment processors) suffer from correspondent banking delays, fixed transfer fees, and high currency conversion spreads. Meanwhile, traditional Web3 payments force non-crypto clients to bridge tokens manually and force freelancers to purchase and manage volatile gas tokens (NEAR) just to access their earnings.

---

## 3. Targeted Hackathon Track

| Track | ID | Role in Settle |
|---|---|---|
| **Real-World Money** (Track 08) | `realworld` | Stablecoin invoicing rails, cross-chain merchant payments, and gasless contractor settlement. |

---

## 4. Key Architectural Mechanisms & Execution Ledger

### 4.1 Execution Ledger: Real vs. Simulated

| Step | Status | Technical Implementation |
|---|---|---|
| **tUSDC Storage Sponsorship** | **REAL** | Relayer calls `storage_deposit` on `tusdc.settle-relayer.testnet` with 0.00125 NEAR |
| **Invoice Terms Registration** | **REAL (Demo Key)** | Signed via NEP-366 delegate action relayed to `settle-contract.testnet` (server-assisted demo key in testnet demo; client-held browser key in production) |
| **1Click Cross-Chain Swap** | **IMPLEMENTED & UNIT-TESTED (Not run on mainnet)** | Production 1Click routing with client refund address, recipient account, and appFees is fully implemented and unit-tested (`tests/oneclick.test.js`); testnet demonstration mode uses labeled simulation (`SIMULATED`) as NEAR Intents 1Click operates exclusively on mainnet liquidity |
| **Client Cross-Chain Deposit** | **SIMULATED** | Simulated deposit in testnet demo (deposit address & tx are labeled `SIMULATED` in UI and CSV) |
| **NEP-141 Token Receipt Check** | **REAL** | RPC lookup verifying on-chain `ft_transfer` success, receiver match, memo match, and exact amount match |
| **Oracle Settle Attestation** | **REAL** | Oracle key calls `settle_invoice` on `settle-contract.testnet` |
| **Bookkeeper Ledger & Links** | **REAL** | Explorer links point to live transactions on `testnet.nearblocks.io` |

### 4.2 Proof of Real Testnet Run (Live Explorer Verification)

Every on-chain step in Settle has been deployed, executed, and verified on NEAR Testnet:

| Role / Operation | Account / Transaction | Live Explorer Link |
|---|---|---|
| **Settle Contract** | `settle-contract.testnet` | [View Contract on Explorer](https://testnet.nearblocks.io/address/settle-contract.testnet) |
| **Contract Deployment (v1 Initial)** | Tx `EPs5mvkeEd3mgPmG1exv...` | [View Deploy Tx](https://testnet.nearblocks.io/txns/EPs5mvkeEd3mgPmG1exvRbSkLsD5jSegqQkQBn8v6t9K) |
| **Contract Initialization** | Tx `91Fr9eiAffP5YW9te83t...` | [View Init Tx](https://testnet.nearblocks.io/txns/91Fr9eiAffP5YW9te83t4PakKASbAN3NuqKpsRyMFU25) |
| **Contract Upgrade (v2 Receipt Binding)** | Tx `BhiXBubvUzv6Nmwu63CS...` | [View v2 Upgrade Deploy Tx](https://testnet.nearblocks.io/txns/BhiXBubvUzv6Nmwu63CS3p1FLKdC5AWVJQ3YjVq2NKKF) |
| **Contract Upgrade (v3 Readable Panics)** | Tx `gAbi1em1VVvzxNxxqLGc...` | [View v3 Deploy Tx](https://testnet.nearblocks.io/txns/gAbi1em1VVvzxNxxqLGc9fBYzRF3LUjtx3GpRVWP94i) |
| **Contract State Migration** | Tx `A2opaqCcUiuHaADpqko4...` | [View Migration Tx](https://testnet.nearblocks.io/txns/A2opaqCcUiuHaADpqko4KVFuzEFMrcssnRCG8rXRQsMP) |
| **tUSDC Token Contract** | `tusdc.settle-relayer.testnet` | [View Token Contract](https://testnet.nearblocks.io/address/tusdc.settle-relayer.testnet) |
| **Token Deployment & Init** | Tx `H93ha8Vm6ezkegn4tpGm...` | [View Token Deploy Tx](https://testnet.nearblocks.io/txns/H93ha8Vm6ezkegn4tpGmWyKi6cWKWawJoCAxyRGsioVB) |
| **Gas Relayer Account (Key 1)** | `settle-relayer.testnet` | [View Relayer Account](https://testnet.nearblocks.io/address/settle-relayer.testnet) |
| **Settlement Oracle (Key 2)** | `settle-oracle.testnet` | [View Oracle Account](https://testnet.nearblocks.io/address/settle-oracle.testnet) |
| **Dedicated Bridge Account** | `bridge.settle-relayer.testnet` | [View Bridge Account](https://testnet.nearblocks.io/address/bridge.settle-relayer.testnet) |
| **Bridge Account Creation & Fund** | Tx `9BAfAQ5DX8mBu4nGo5rc...` | [View Bridge Create Tx](https://testnet.nearblocks.io/txns/9BAfAQ5DX8mBu4nGo5rcHuupgC4zgQnHLVUn48Qqrzzt) |
| **Freelancer Account** | `settle-freelancer.testnet` | [View Freelancer Account](https://testnet.nearblocks.io/address/settle-freelancer.testnet) |
| **Storage Sponsorship** | Tx `A8DKmNF9MLouGoKyZDRu...` | [View Storage Deposit Tx](https://testnet.nearblocks.io/txns/A8DKmNF9MLouGoKyZDRuYwwEYrrJsc9Jw4VHo8sr9RxN) |
| **Real Token Transfer (Exact $150.00)** | Tx `4t4oyy2BwRbsMYbYfXso...` | [View ft_transfer Tx](https://testnet.nearblocks.io/txns/4t4oyy2BwRbsMYbYfXso8PZRTcxH1hjzq7jf5y1XaKE2) |
| **NEP-366 Invoice Recording** | Tx `7h6M1H878RMrupQGiast...` | [View record_invoice Tx](https://testnet.nearblocks.io/txns/7h6M1H878RMrupQGiastvL8d6brN6brUxrJhQbwBiKXk) |
| **Oracle Settlement Attestation** | Tx `8xbjf3cmNuLJaWrSNkSy...` | [View settle_invoice Tx](https://testnet.nearblocks.io/txns/8xbjf3cmNuLJaWrSNkSyhTqpYchTThotHfGVakfHgALy) |
| **Duplicate Receipt Rejected On-Chain** | Tx `GxF15yq3UrhsGNxuwEgH...` | [View Rejected Duplicate Receipt Tx](https://testnet.nearblocks.io/txns/GxF15yq3UrhsGNxuwEgHRiytfxMjZgHDVrCEsV1AN2MJ) *(Panic: "Receipt hash has already been used by another invoice")* |
| **Unauthorized Settle Rejected On-Chain** | Tx `FJNnQBcF6WXweap2JogE...` | [View Rejected Unauthorized Caller Tx](https://testnet.nearblocks.io/txns/FJNnQBcF6WXweap2JogETs52XQJ587S3BBXyrcu3GAAw) *(Panic: "Unauthorized: Only the designated settlement oracle can attest settlement")* |
| **Control Invoice Settled Successfully** | Tx `FnYW2myeYNE4TxKCCBmz...` | [View Settle Control Tx](https://testnet.nearblocks.io/txns/FnYW2myeYNE4TxKCCBmzDdLkyQxMkuh6Mg6wbFJfH39S) |

### 4.3 Key Separation & NEP-366 Signing Lifecycle
Signing responsibilities and keys are strictly segregated:

1. **Freelancer Key (Demo vs. Production Signing)**:
   - **Demo Mode**: For frictionless evaluation without requiring judges or reviewers to set up testnet keychains, invoice terms in this testnet demo are signed using the server-assisted testnet key (`settle-freelancer.testnet`).
   - **Production Architecture**: The freelancer's browser holds a **function-call access key limited strictly to our contract** (`record_invoice`). It has zero permission to transfer NEAR tokens or modify keys, ensuring zero server custody.
   - When creating an invoice, an off-chain NEP-366 Delegate Action is signed containing the invoice terms (id, amount, freelancer account, description).
   - **On-chain Guarantee**: Invoice terms are **tamper-proof** because they bear the freelancer's cryptographic signature.
2. **Key 1: Gas Relayer (`settle-relayer.testnet`)**:
   - The gas relayer validates the delegate action against strict safety policies (receiver allowlist, method allowlist, nonce replay checks, rate limits) and submits the NEP-366 transaction. The freelancer pays **0 NEAR**.
3. **Key 2: Settlement Oracle (`settle-oracle.testnet`)**:
   - The settlement oracle is a dedicated separate key.
   - When 1Click signals payment, the backend **verifies the USDC receipt on NEAR via RPC** before attestation.
   - The oracle then executes `settle_invoice` on the Settle contract, storing the **NEAR receipt hash**, **1Click correlation ID**, **deposit address**, and **payer chain tx hash**.
   - **On-chain Guarantee**: Payment status is **oracle-attested** with immutable cross-chain receipt links.
4. **Key 3: Dedicated Bridge Simulator Account (`bridge.settle-relayer.testnet`)**:
   - Dedicated separate subaccount with its own keypair, funded with NEAR and tUSDC.
   - Strictly isolated from the gas relayer (`settle-relayer.testnet`), the settlement oracle (`settle-oracle.testnet`), and the tUSDC contract owner.
   - When simulating the receipt of cross-chain swaps, transfers originate strictly from `bridge.settle-relayer.testnet`, verified on-chain via RPC.

### 4.4 Storage Deposit Sponsorship: Explicit Narrow Exception
Receiving NEP-141 USDC on NEAR requires registering the account with the token contract and attaching a storage deposit (~0.00125 NEAR / 1.25 mNEAR). 

Under `near-relayer-safety`, relayers must reject attached deposits. To safely sponsor onboarding for new freelancers without creating an exploitable relayer drain, Settle implements an **explicit narrow exception**:
- **Target Contract**: Strictly restricted to the configured USDC contract (`CONFIG.usdcContractId`).
- **Permitted Method**: Strictly `storage_deposit`.
- **Attached Deposit**: Strictly fixed at `1250000000000000000000` yoctoNEAR (0.00125 NEAR). Any other amount is rejected.
- **Frequency**: Strictly **once per account** (tracked in `relayer_storage_sponsorships` database table).
- **Abuse Control**: Enforces sliding-window rate limiting per IP and account. All other contracts, methods, or repeat attempts are rejected.

---

## 5. The One Flow to Try

Follow this single end-to-end flow to verify the entire system:

1. **Freelancer creates an invoice**:
   - Go to `/` or `/invoices/new`.
   - Fill in: Client Name (`Acme Global`), Line Item (`UI/UX Design - Sprint 1`), Amount (`$150.00 USD`), and Due Date.
   - Click **Generate Invoice Link** → generates shareable link `/invoice/inv_...`.
2. **Client reviews & pays with preferred token**:
   - Open `/invoice/inv_...`.
   - Select payment asset (e.g., `Base USDC`, `Arbitrum USDC`, `Ethereum ETH`, or `Solana SOL`).
   - NEAR Intents 1Click calculates the live quote and generates a 10-minute reserved deposit address.
   - Click **Pay & Settle Invoice** to trigger simulated testnet deposit & gasless settlement.
3. **Automatic Settlement & Gasless Record**:
   - Settle backend observes deposit confirmation and registers receipt.
   - The relayer sponsors the NEP-366 meta transaction to record the settlement on the NEAR contract without the freelancer paying gas.
4. **Reconciliation & Bookkeeper CSV**:
   - Status updates from `PENDING` → `PAID` with verified transaction links to NEAR Explorer and origin explorer.
   - Click **Export CSV** in the top navigation bar to download `settle-ledger.csv`.

---

## 6. Accountant CSV Column Guide

The CSV export produced by `/api/export` is formatted for direct ingestion into bookkeeping software (QuickBooks, Xero, Excel). 

The exported file includes an audit comment header:
`# Settle Audit Ledger: deposit_address and payer_chain_tx represent simulated cross-chain leg in testnet mode. NEAR Tx Hash and Receipt Hash are real NEAR testnet transactions.`

| Column Name | Type | Description |
|---|---|---|
| `Invoice ID` | String | Unique system identifier for the invoice (e.g. `inv_17938...`). |
| `Date Created` | Date (YYYY-MM-DD) | Date the invoice was generated. |
| `Due Date` | Date (YYYY-MM-DD) | Agreed payment deadline. |
| `Client Name` | String | Legal or trading name of the billed entity. |
| `Description` | String | Itemized breakdown of services rendered. |
| `Amount (USD)` | Decimal | Face value billed in US Dollars. |
| `Status` | String | Settlement state: `PENDING` or `PAID`. |
| `Settlement Asset` | String | Token received by contractor (`tUSDC (NEAR)` on testnet, 6 decimals). |
| `Payer Chain` | String | Blockchain network used by the client (e.g. `Base`, `Arbitrum`, `Solana`). |
| `Token transfer tx` | String | On-chain NEP-141 token transfer receipt hash on NEAR Protocol (`testnet.nearblocks.io`). |
| `Token transfer explorer URL` | URL | Full block explorer link to the verified token transfer (`testnet.nearblocks.io/txns/<hash>`). |
| `NEAR Tx Hash` | String | Oracle settlement attestation transaction hash on NEAR Protocol (`testnet.nearblocks.io`). |
| `Oracle explorer URL` | URL | Full block explorer link to the oracle settlement attestation (`testnet.nearblocks.io/txns/<hash>`). |
| `Settled Date` | Date (YYYY-MM-DD) | Date funds were finalized and recorded on-chain. |
| `Cross-chain leg` | String | Labeled status of deposit leg (`SIMULATED (No 1Click testnet)` in testnet mode). |
| `NEAR Settlement leg` | String | Labeled status of NEAR settlement (`REAL (NEAR Testnet)`). |

---

## 7. Sustainability & Business Model

How Settle sustains itself post-hackathon:
1. **1Click Fee Share (`appFees`)**:
   - As documented in the official [1Click Fees Documentation](https://docs.near-intents.org/resources/fees.md):  
     > *"with `appFees`, revenue is split 50/50 with 1Click keeping its minimum. Not applicable to `ANY_INPUT` quotes (1Click fees skip them entirely)."*  
     *(Field: `appFees: [{ recipient: "yourfee.near", fee: 100 }]`, where fee is in basis points and 100 = 1%).*
   - Settle configures `appFees` on non-zero margin swaps, generating sustainable revenue on cross-chain volume.
2. **Premium Freelancer Tier (Planned)**:
   - A flat \$9/month subscription for power users wanting custom invoice branding, automated email reminders, and two-way QuickBooks/Xero sync.
3. **Low Operational Overhead**:
   - Serverless architecture and gasless relaying on NEAR costs fractions of a cent per invoice.

---

## 8. Honest Limitations

- **1Click Testnet & Quoting**: Cross-chain swaps on NEAR Intents are mainnet-only. In testnet demonstration mode, the 1Click quote and deposit address are simulated (`SIMULATED`), because the 1Click swap API operates exclusively on mainnet assets and mainnet account IDs.
- **Contract Account Full-Access Key**: The contract account (`settle-contract.testnet`) currently keeps a full-access key for rapid development, bug fixes, and contract upgrades during the hackathon evaluation. In production deployment, this key would be removed or locked under a multi-sig / DAO governance controller.
- **Bridge Simulator Account**: In production mainnet, 1Click market makers deliver native USDC directly to the contractor. In testnet demonstration mode, simulated deposits are funded by a dedicated testnet account (`bridge.settle-relayer.testnet`), isolated from the relayer and oracle accounts.
- **tUSDC Testnet Token & Minting Permissions**: `tusdc.settle-relayer.testnet` ("tUSDC", 6 decimals) is strictly a test token deployed on NEAR testnet for this hackathon demo; it has no real monetary value. Only the contract owner account (`settle-relayer.testnet`) has permission to call `mint()`. The bridge simulator uses this test token to transfer the exact invoice face value in tUSDC cents on testnet, verified via on-chain RPC lookup. No label claims mainnet USDC.
- **Key Custody in Demo**: In the current testnet demonstration environment, the server assists in signing the freelancer's NEP-366 delegate action for evaluation convenience. In production mode, the freelancer's browser holds the function-call access key directly in client storage, ensuring the server never holds contractor keys.
- **Test Suite Structure**:
  - `tests/contract-integration.test.js` is an in-memory JavaScript model and test harness of the smart contract's state and permission logic for rapid, zero-dependency offline test execution (`npm test`).
  - Native Rust smart contract unit tests (`cargo test` in `contracts/settle`) run natively and pass 4/4 tests locally. Target-scoped `.cargo/config.toml` restricts wasm flags strictly to `[target.wasm32-unknown-unknown]` and sets `AWS_LC_SYS_PREBUILT_NASM = "1"`, allowing native compilation on Windows and Linux without manual NASM installation.
- **Database Storage Engine & Parity**:
  - On Node.js `>= 22.5.0`, Settle uses the native built-in `node:sqlite` engine.
  - On Node.js `18.x` and `20.x`, Settle seamlessly falls back to `JsDatabase`, an isomorphic pure-JavaScript file-backed JSON database engine that eliminates native C++ compilation (`node-gyp`).
  - **Supported SQL Features**: Parameterized `INSERT`, `UPDATE`, `SELECT`, `WHERE`, `ORDER BY (ASC/DESC)`, and strict `UNIQUE` constraint validation on `invoices.id`, `invoices.near_receipt_hash`, `(relayer_nonces.account_id, relayer_nonces.nonce)`, and `relayer_storage_sponsorships.account_id`.
  - **Disk Persistence**: Persists state to disk across server restarts via file-backed JSON persistence (`save()`), verified with automated restart tests.
  - **Parity Test Suite**: `tests/db-parity.test.js` executes the exact same assertions, queries, and constraint validations across both engines side by side.
- **1Click Production Parameters & Fallback Honesty**:
  - In production mode, 1Click swap requests strictly require the client's own wallet address as `refundTo`, the contractor's NEAR account as `recipient`, and our configured account (or none) for `appFees`. Zero placeholder addresses (`0x000...000`) are allowed in production paths.
  - In testnet demonstration mode (since NEAR Intents 1Click operates on mainnet assets), all simulated quotes, deposit addresses, and correlation IDs are explicitly labeled `SIMULATED` across the UI, CSV ledger, and test outputs.
- **Relayer Gas Budget**: Daily gas cap (500 Tgas) protects the relayer account from balance exhaustion.
- **Fictional Demo Data**: All seeded demo invoices, client entity names (e.g. Acme International Ltd, ConsenSys Horizon Labs, Stripe Global Payments UK), and line-item descriptions generated by `npm run seed:demo` are fictional simulation records.
- **Fiat Off-Ramps**: Payout is delivered in on-chain USDC on NEAR; contractors must use local P2P or exchanges for fiat bank off-ramps.
- **Cryptographic Payer Requirement**: Clients must hold supported crypto assets on at least one supported network.

---

## 9. Architecture Diagram

```
                    ┌─────────────────────────┐
                    │ Client (Any Web3 Wallet) │
                    └────────────┬────────────┘
                                 │ 1. Pays via Preferred Chain/Token
                                 ▼
                    ┌─────────────────────────┐
                    │  NEAR Intents 1Click    │
                    │   Cross-Chain Swap      │
                    └────────────┬────────────┘
                                 │ 2. Swaps into USDC on NEAR
                                 ▼
┌──────────────────┐ 3. Delegate Action ┌─────────────────────────┐
│ Freelancer App   ├───────────────────►│ Settle Safe Relayer     │
│ (Zero gas needed)│                    │ (Method & gas checked)  │
└──────────────────┘                    └────────────┬────────────┘
                                                     │ 4. Submits NEP-366 tx
                                                     ▼
                                        ┌─────────────────────────┐
                                        │ Settle Registry Contract│
                                        │ (NEAR Testnet)          │
                                        └─────────────────────────┘
```

---

## 10. Prerequisites & Quickstart

### Prerequisites
- Node.js `>= 18.0.0` (Node 22 is recommended; on Node 20 the persistent store operates via the isomorphic pure-JS fallback).
- npm or pnpm
- Rust and `cargo` (optional; only needed if recompiling the contract; precompiled WASM included)

### Setup Steps
1. **Clone the repository and install dependencies**:
   ```bash
   git clone TODO_PUBLIC_REPO_URL.git
   cd settle
   npm install
   ```

2. **Clean Clone & Offline Verification (Default: `MODE=offline`)**:
   Settle is designed to run from a clean clone with **zero required secrets**. All automated tests run and pass completely offline without internet or private keys:
   ```bash
   npm test
   ```
   Expected output: `All relayer safety and reconciliation tests passed.` (36/36 tests pass across 9 suites on Node 22; 35/35 on Node 20 with isomorphic pure-JS storage engine).

   To populate the dashboard with realistic invoices (works in `MODE=offline` with labeled simulation data, or in `MODE=testnet`):
   ```bash
   npm run seed:demo
   ```

3. **Live NEAR Testnet Execution (Optional: `MODE=testnet`)**:
   To connect to live NEAR testnet contracts and verify real transactions:
   ```bash
   cp .env.example .env
   ```
   Populate `.env` with testnet account credentials (Relayer, Settlement Oracle, Freelancer). Then run the end-to-end flow:
   ```bash
   npm run demo
   ```

4. **Start the local development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 11. What Is Not Built Yet (Roadmap)

The following features are intentionally out-of-scope for the 9-day hackathon MVP:
- **Direct Local Fiat Off-Ramping**: Integration with regional payout rails (e.g., M-Pesa, Pix, SEPA).
- **Automated Recurring Billing**: Subscription-based invoices with automated pull schedules.
- **PDF Template Engine**: Drag-and-drop brand customization for printable PDF invoices.
- **Multi-Payer Split Invoicing**: Splitting single invoices across multiple funding wallets.
