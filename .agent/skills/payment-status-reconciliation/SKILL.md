---
name: payment-status-reconciliation
description: Designs trustworthy payment and invoice status tracking: state machine, idempotent webhook or polling handling, and links to transactions. Use when building invoices, payments, payroll, remittances, or any flow where users must trust "paid", "pending", or "refunded". Trigger on "payment status", "webhook", "reconcile", "refund", "double payment", "partial payment". Wrong statuses are the most common bug in payment apps.
---

# Payment Status and Reconciliation

## State machine
Define states explicitly and allow only valid transitions. Suggested:
`draft -> awaiting_payment -> pending -> paid`
with side exits to `expired`, `failed`, `refunded`, and `underpaid`/`overpaid` if amounts can differ.
Map the provider's raw statuses (see the near-intents skill for 1Click status values) to these states in one place. Never expose raw provider states to the UI.

## Rules
1. **Idempotency:** processing the same webhook or poll result twice must not change state or create a duplicate record. Store provider event/deposit IDs with a unique constraint.
2. **Source of truth:** mark `paid` only after the provider or chain confirms completion, never on the client's say-so.
3. **Amounts:** store amounts as integers in the smallest unit plus token and decimals. Never use floating point.
4. **Exactness:** compare received vs. expected amount; handle under/overpayment explicitly.
5. **Audit trail:** append-only status history (timestamp, old state, new state, reason, tx link).
6. **Links:** every status shown to the freelancer includes explorer links to the relevant transactions (deposit and payout).
7. **Expiry:** invoices past due date or quote expiry move to `expired` automatically.
8. **Recovery:** a reconciliation job re-checks `pending` items so a missed webhook never leaves a payment stuck.

## Tests
Duplicate event, out-of-order events, underpayment, expiry, refund, and a restart in the middle of a pending payment.
