import { KeyPair, KeyPairEd25519, PublicKey } from "near-api-js";
import crypto from "crypto";

/**
 * NEP-413 Standard Payload Structure:
 * Tag: 2147484061 (u32, 2^31 + 413)
 * message: string
 * nonce: 32 bytes
 * recipient: string (e.g. "settle.near")
 * callbackUrl?: string
 */

export function createNep413Message({ message, recipient, nonce }) {
  const nonceBytes = nonce || crypto.randomBytes(32);
  return {
    tag: 2147484061,
    message,
    recipient,
    nonce: nonceBytes,
  };
}

export function serializeNep413({ tag, message, recipient, nonce }) {
  // Borsh serialization of NEP-413 payload
  const tagBuf = Buffer.alloc(4);
  tagBuf.writeUInt32LE(tag, 0);

  const messageBuf = Buffer.from(message, "utf-8");
  const messageLenBuf = Buffer.alloc(4);
  messageLenBuf.writeUInt32LE(messageBuf.length, 0);

  const nonceBuf = Buffer.from(nonce);

  const recipientBuf = Buffer.from(recipient, "utf-8");
  const recipientLenBuf = Buffer.alloc(4);
  recipientLenBuf.writeUInt32LE(recipientBuf.length, 0);

  // callbackUrl None (0)
  const callbackUrlBuf = Buffer.from([0]);

  return Buffer.concat([
    tagBuf,
    messageLenBuf,
    messageBuf,
    nonceBuf,
    recipientLenBuf,
    recipientBuf,
    callbackUrlBuf
  ]);
}

/**
 * Simulate signing with a real NEAR Ed25519 KeyPair
 */
export async function signNep413Message(keyPair, payload) {
  const serialized = serializeNep413(payload);
  const hash = crypto.createHash("sha256").update(serialized).digest();
  const signature = keyPair.sign(hash);
  return {
    accountId: keyPair.publicKey.toString(),
    publicKey: keyPair.publicKey.toString(),
    signature: Buffer.from(signature.signature).toString("base64"),
    hash: hash.toString("hex")
  };
}

/**
 * Verify NEP-413 signature against public key
 */
export function verifyNep413Signature(payload, signatureBase64, publicKeyStr) {
  const serialized = serializeNep413(payload);
  const hash = crypto.createHash("sha256").update(serialized).digest();
  const pubKey = PublicKey.from(publicKeyStr);
  const sigBytes = Buffer.from(signatureBase64, "base64");
  return pubKey.verify(hash, sigBytes);
}

// Spike runner
async function runSpike() {
  console.log("=== WALLET-SIGNING SPIKE (NEP-413) WITH REAL ED25519 KEYPAIR ===");
  const testKey = KeyPairEd25519.fromRandom();
  console.log("Generated test wallet public key:", testKey.publicKey.toString());

  const invoiceMessage = JSON.stringify({
    invoiceId: "inv_spike_1001",
    amount: "3500.00",
    token: "USDC",
    payee: "alex.near",
    timestamp: 1700000000
  });

  const payload = createNep413Message({
    message: invoiceMessage,
    recipient: "settle.near",
    nonce: crypto.randomBytes(32)
  });

  console.log("Signing NEP-413 invoice payload with wallet key...");
  const signedResult = await signNep413Message(testKey, payload);
  console.log("Produced Signature (base64):", signedResult.signature);
  console.log("Payload SHA-256 Hash:", signedResult.hash);

  const isValid = verifyNep413Signature(payload, signedResult.signature, signedResult.publicKey);
  console.log("Verification result:", isValid ? "VALID (Verified ✅)" : "INVALID ❌");

  if (!isValid) process.exit(1);

  // Negative test: Tampering detection
  const tamperedPayload = { ...payload, message: payload.message + "_tampered" };
  const isTamperedValid = verifyNep413Signature(tamperedPayload, signedResult.signature, signedResult.publicKey);
  console.log("Tampered payload verification:", isTamperedValid ? "FAIL (Allowed tampering ❌)" : "PASS (Rejected tampering ✅)");

  if (isTamperedValid) process.exit(1);
}

runSpike().catch(console.error);

