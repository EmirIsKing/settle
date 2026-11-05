---
name: near-relayer-safety
description: Rules and checklist for building a gasless meta-transaction relayer on NEAR that cannot be abused. Use whenever the project sponsors gas, relays NEP-366 delegate actions, or lets users act without holding NEAR. Trigger on "gasless", "relayer", "meta transaction", "sponsor gas", "users shouldn't need NEAR". Use together with the near-kit skill for the implementation. An open relayer will be drained, so this is a hard requirement.
---

# NEAR Relayer Safety

The relayer pays gas only for actions that benefit this project. Implement and test every rule below.

## Validation before relaying
1. Verify the signature and that the signer is the account the request claims.
2. Check `receiver_id` equals our contract address only. Reject all other receivers.
3. Allowlist method names. Reject transfers, deploys, key changes, and any unlisted method.
4. Cap attached deposit (normally zero) and gas per call.
5. Check delegate action nonce and `max_block_height` to prevent replay and stale requests.
6. Reject malformed or oversized payloads.

## Abuse limits
- Per-account and per-IP rate limits.
- Daily gas budget for the relayer account; stop relaying when exhausted and return a clear error.
- Alert or log when the relayer balance is low.
- Keep the relayer key in env/secret storage, never in the repo or client code. Use a dedicated account with limited funds.

## Tests to include
- Valid call is relayed and succeeds on testnet.
- Call to another contract is rejected.
- Disallowed method is rejected.
- Replay of the same signed action is rejected.
- Rate limit triggers.

## Documentation
State plainly in the README what the relayer pays for, what it refuses, and its limits. Run the near-contract-audit skill on our contract when available.
