import crypto from "crypto";
import { PublicKey } from "near-api-js";

// Store in-flight challenges in memory (or redis/db in multi-instance prod)
const challengeStore = new Map();

/**
 * Generate a random challenge nonce for NEP-413 sign-in
 */
export function generateAuthChallenge(accountId) {
  const nonce = crypto.randomBytes(32);
  const challenge = {
    nonceHex: nonce.toString("hex"),
    nonceBytes: nonce,
    accountId,
    recipient: "settle.near",
    message: `Sign in to Settle as ${accountId} at ${Date.now()}`,
    createdAt: Date.now(),
    expiresAt: Date.now() + 5 * 60 * 1000 // 5 minutes validity
  };
  challengeStore.set(accountId, challenge);
  return {
    nonce: challenge.nonceHex,
    recipient: challenge.recipient,
    message: challenge.message
  };
}

/**
 * Borsh serialize NEP-413 payload
 */
export function serializeNep413({ tag, message, recipient, nonce }) {
  const tagBuf = Buffer.alloc(4);
  tagBuf.writeUInt32LE(tag, 0);

  const messageBuf = Buffer.from(message, "utf-8");
  const messageLenBuf = Buffer.alloc(4);
  messageLenBuf.writeUInt32LE(messageBuf.length, 0);

  const nonceBuf = Buffer.from(nonce);

  const recipientBuf = Buffer.from(recipient, "utf-8");
  const recipientLenBuf = Buffer.alloc(4);
  recipientLenBuf.writeUInt32LE(recipientBuf.length, 0);

  const callbackUrlBuf = Buffer.from([0]); // None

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
 * Verify NEP-413 signature for account login
 */
export async function verifyAuthSignature({ accountId, publicKey, signature }) {
  const challenge = challengeStore.get(accountId);
  if (!challenge) {
    throw new Error("No active challenge found for account. Request a new challenge.");
  }
  if (Date.now() > challenge.expiresAt) {
    challengeStore.delete(accountId);
    throw new Error("Challenge has expired. Please retry sign-in.");
  }

  // Construct canonical NEP-413 payload
  const payload = {
    tag: 2147484061,
    message: challenge.message,
    recipient: challenge.recipient,
    nonce: challenge.nonceBytes
  };

  const serialized = serializeNep413(payload);
  const hash = crypto.createHash("sha256").update(serialized).digest();
  const pubKey = PublicKey.from(publicKey);
  const sigBytes = Buffer.from(signature, "base64");

  const isValid = pubKey.verify(hash, sigBytes);
  if (!isValid) {
    throw new Error("Invalid signature: failed cryptographic verification against public key");
  }

  // Clear challenge after single use
  challengeStore.delete(accountId);

  // Generate session token
  const sessionToken = crypto.randomBytes(32).toString("hex");

  // Format HttpOnly session cookie
  const cookieString = `settle_session=${sessionToken}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=86400`;

  return {
    verified: true,
    accountId,
    publicKey,
    sessionToken,
    cookieString
  };
}

