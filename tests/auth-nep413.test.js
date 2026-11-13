import { test, describe } from "node:test";
import assert from "node:assert/strict";
import crypto from "crypto";
import { KeyPairEd25519 } from "near-api-js";
import { generateAuthChallenge, verifyAuthSignature, serializeNep413 } from "../src/lib/auth.js";

describe("NEP-413 Authentication with Two Real NEAR Wallets (simulated keys, offline)", () => {
  // Wallet 1: Keypair for alex-freelancer.near
  const wallet1 = KeyPairEd25519.fromRandom();
  const wallet1AccountId = "alex-freelancer.near";

  // Wallet 2: Keypair for studio-design.near
  const wallet2 = KeyPairEd25519.fromRandom();
  const wallet2AccountId = "studio-design.near";

  test("Wallet 1 (alex-freelancer.near) authenticates via challenge and receives HttpOnly session cookie", async () => {
    // 1. Backend issues challenge
    const challenge = generateAuthChallenge(wallet1AccountId);
    assert.ok(challenge.nonce, "Challenge must include a nonce");
    assert.equal(challenge.recipient, "settle.near");

    // 2. Client wallet signs NEP-413 payload
    const payload = {
      tag: 2147484061,
      message: challenge.message,
      recipient: challenge.recipient,
      nonce: Buffer.from(challenge.nonce, "hex")
    };
    const serialized = serializeNep413(payload);
    const hash = crypto.createHash("sha256").update(serialized).digest();
    const signature = wallet1.sign(hash);
    const signatureBase64 = Buffer.from(signature.signature).toString("base64");

    // 3. Backend verifies signature and sets HttpOnly cookie
    const authResult = await verifyAuthSignature({
      accountId: wallet1AccountId,
      publicKey: wallet1.publicKey.toString(),
      signature: signatureBase64
    });

    assert.equal(authResult.verified, true);
    assert.equal(authResult.accountId, wallet1AccountId);
    assert.ok(authResult.sessionToken);
    assert.match(authResult.cookieString, /HttpOnly/);
    assert.match(authResult.cookieString, /settle_session=/);
  });

  test("Wallet 2 (studio-design.near) authenticates independently with separate challenge and keys", async () => {
    const challenge = generateAuthChallenge(wallet2AccountId);
    const payload = {
      tag: 2147484061,
      message: challenge.message,
      recipient: challenge.recipient,
      nonce: Buffer.from(challenge.nonce, "hex")
    };
    const serialized = serializeNep413(payload);
    const hash = crypto.createHash("sha256").update(serialized).digest();
    const signature = wallet2.sign(hash);
    const signatureBase64 = Buffer.from(signature.signature).toString("base64");

    const authResult = await verifyAuthSignature({
      accountId: wallet2AccountId,
      publicKey: wallet2.publicKey.toString(),
      signature: signatureBase64
    });

    assert.equal(authResult.verified, true);
    assert.equal(authResult.accountId, wallet2AccountId);
    assert.match(authResult.cookieString, /HttpOnly/);
  });

  test("Negative test: Replay attack or wrong wallet signature fails verification", async () => {
    const challenge = generateAuthChallenge(wallet1AccountId);
    const payload = {
      tag: 2147484061,
      message: challenge.message,
      recipient: challenge.recipient,
      nonce: Buffer.from(challenge.nonce, "hex")
    };
    const serialized = serializeNep413(payload);
    const hash = crypto.createHash("sha256").update(serialized).digest();
    
    // Sign with Wallet 2 instead of Wallet 1
    const invalidSignature = wallet2.sign(hash);
    const invalidSigBase64 = Buffer.from(invalidSignature.signature).toString("base64");

    await assert.rejects(
      async () => {
        await verifyAuthSignature({
          accountId: wallet1AccountId,
          publicKey: wallet1.publicKey.toString(),
          signature: invalidSigBase64
        });
      },
      /Invalid signature/
    );
  });
});

