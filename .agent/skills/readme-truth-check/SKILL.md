---
name: readme-truth-check
description: Verifies that every claim and command in the README is true by actually running it. Use whenever the README is written or edited, after any feature is finished, before every commit that touches setup or behavior, and before submission. Trigger on "update the README", "is the README accurate", "check the docs", or "ready to submit". Hackathon projects are screened first by AI agents that run the project and compare it to the README, so a README that overpromises can disqualify a good project.
---

# README Truth Check

The README is a contract. An automated reviewer will follow it literally and check the project does what it says.

## Procedure
1. Extract every claim from the README: features, setup commands, env vars, URLs, expected outputs, screenshots.
2. For each setup command, run it exactly as written in a fresh clone (use the clean-clone-runner skill if available). Record pass/fail.
3. For each feature claim, exercise it once (curl, test, or UI click-through) and confirm the stated result.
4. Fix mismatches in this order: change the code if the claim is reasonable, otherwise change the README. Never leave a claim that does not work.
5. Remove or label anything unfinished under a "Roadmap / Not yet built" heading. Never describe planned work as done.
6. Confirm every link, transaction hash, and contract address in the README resolves and is on the network stated (testnet vs mainnet).

## README must contain
- One-sentence description and who it is for.
- Prerequisites with versions.
- Setup in numbered, copy-pasteable steps, ending with a visible success signal.
- The one end-to-end flow to try, with expected result.
- Architecture in a short paragraph or diagram.
- Which tracks it targets and which NEAR components it uses.
- Honest limitations.

## Output
A short report: claims checked, failures found, fixes made. Say plainly if anything could not be verified.
