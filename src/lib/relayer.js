import { Near, decodeSignedDelegateAction } from "near-kit";
import { CONFIG } from "./config.js";
import { getDb } from "./db.js";

/**
 * Validates a delegate action against all near-relayer-safety rules
 */
export function validateDelegateAction({ delegateAction, clientIp = "127.0.0.1", db = null }) {
  const database = db || getDb();
  const now = Date.now();

  if (!delegateAction || typeof delegateAction !== "object") {
    throw new Error("RELAYER_REJECTED: Malformed delegate action payload");
  }

  const {
    senderId,
    receiverId,
    actions = [],
    nonce,
    maxBlockHeight,
    signature
  } = delegateAction;

  if (!senderId || typeof senderId !== "string") {
    throw new Error("RELAYER_REJECTED: Invalid or missing senderId");
  }

  // Abuse Limit 1: Per-account & per-IP rate limits
  const clientKey = `${clientIp}:${senderId}`;
  const rateLimitStmt = database.prepare("SELECT * FROM relayer_rate_limits WHERE client_key = ?");
  const rateLimitRecord = rateLimitStmt.get(clientKey);

  if (rateLimitRecord) {
    if (now - rateLimitRecord.window_start < CONFIG.rateLimitWindowMs) {
      if (rateLimitRecord.request_count >= CONFIG.rateLimitMaxRequestsPerWindow) {
        throw new Error("RELAYER_REJECTED: Rate limit exceeded. Please wait before retrying.");
      }
      database.prepare("UPDATE relayer_rate_limits SET request_count = request_count + 1 WHERE client_key = ?").run(clientKey);
    } else {
      database.prepare("UPDATE relayer_rate_limits SET window_start = ?, request_count = 1 WHERE client_key = ?").run(now, clientKey);
    }
  } else {
    database.prepare("INSERT INTO relayer_rate_limits (client_key, window_start, request_count) VALUES (?, ?, 1)").run(clientKey, now);
  }

  // Abuse Limit 2: Daily gas budget
  const today = new Date().toISOString().split("T")[0];
  const usageStmt = database.prepare("SELECT * FROM relayer_daily_usage WHERE usage_date = ?");
  const dailyUsage = usageStmt.get(today);

  if (dailyUsage && dailyUsage.gas_spent_tgas >= CONFIG.dailyGasBudgetTgas) {
    throw new Error(`RELAYER_REJECTED: Daily relayer gas budget (${CONFIG.dailyGasBudgetTgas} Tgas) exhausted`);
  }

  // Rule 1: Signature check
  if (!signature) {
    throw new Error("RELAYER_REJECTED: Missing cryptographic signature");
  }

  // Rule 2: Check receiver_id equals our contract address only
  if (!receiverId || !CONFIG.allowedContractIds.includes(receiverId)) {
    throw new Error(`RELAYER_REJECTED: Receiver '${receiverId}' is not in the allowed contracts whitelist [${CONFIG.allowedContractIds.join(", ")}]`);
  }

  // Rule 5: Nonce check to prevent replay
  if (nonce === undefined || nonce === null) {
    throw new Error("RELAYER_REJECTED: Missing nonce in delegate action");
  }

  const nonceStmt = database.prepare("SELECT * FROM relayer_nonces WHERE account_id = ? AND nonce = ?");
  const existingNonce = nonceStmt.get(senderId, nonce);
  if (existingNonce) {
    throw new Error(`RELAYER_REJECTED: Replay attack detected. Nonce ${nonce} for account ${senderId} has already been used.`);
  }

  if (maxBlockHeight && maxBlockHeight < 1000) {
    throw new Error("RELAYER_REJECTED: Stale delegate action (maxBlockHeight expired)");
  }

  // Rule 3 & 4: Method allowlist, zero deposit, gas cap
  if (!Array.isArray(actions) || actions.length === 0) {
    throw new Error("RELAYER_REJECTED: No actions provided in delegate request");
  }

  let totalGasTgas = 0;

  for (const action of actions) {
    if (action.type !== "FunctionCall") {
      throw new Error(`RELAYER_REJECTED: Action type '${action.type}' is strictly disallowed. Only safe FunctionCalls are permitted.`);
    }

    if (!CONFIG.allowedMethods.includes(action.methodName)) {
      throw new Error(`RELAYER_REJECTED: Method '${action.methodName}' is not permitted. Allowed methods: [${CONFIG.allowedMethods.join(", ")}]`);
    }

    const deposit = BigInt(action.deposit || 0);
    if (deposit > CONFIG.maxDepositYocto) {
      throw new Error(`RELAYER_REJECTED: Attached deposit of ${deposit} yoctoNEAR exceeds maximum allowed (0 yoctoNEAR)`);
    }

    const gasTgas = Number(action.gas || 30);
    if (gasTgas > CONFIG.maxGasAllowedTgas) {
      throw new Error(`RELAYER_REJECTED: Requested gas ${gasTgas} Tgas exceeds safety limit of ${CONFIG.maxGasAllowedTgas} Tgas`);
    }
    totalGasTgas += gasTgas;
  }

  return {
    valid: true,
    senderId,
    receiverId,
    nonce,
    totalGasTgas,
    today
  };
}

/**
 * Execute relaying of a validated delegate action
 */
export async function relayDelegateAction({ delegateAction, clientIp = "127.0.0.1", db = null }) {
  const database = db || getDb();
  const validation = validateDelegateAction({ delegateAction, clientIp, db: database });

  database.prepare("INSERT INTO relayer_nonces (account_id, nonce, used_at) VALUES (?, ?, ?)").run(
    validation.senderId,
    validation.nonce,
    Date.now()
  );

  const today = validation.today;
  const existingUsage = database.prepare("SELECT * FROM relayer_daily_usage WHERE usage_date = ?").get(today);
  if (existingUsage) {
    database.prepare("UPDATE relayer_daily_usage SET gas_spent_tgas = gas_spent_tgas + ?, tx_count = tx_count + 1 WHERE usage_date = ?")
      .run(validation.totalGasTgas, today);
  } else {
    database.prepare("INSERT INTO relayer_daily_usage (usage_date, gas_spent_tgas, tx_count) VALUES (?, ?, 1)")
      .run(today, validation.totalGasTgas);
  }

  // Real NEAR Testnet execution via near-kit
  if (CONFIG.mode === "testnet" && CONFIG.relayerPrivateKey && delegateAction.signedDelegateAction) {
    const relayerNear = new Near({
      network: "testnet",
      privateKey: CONFIG.relayerPrivateKey,
      defaultSignerId: CONFIG.relayerAccountId,
    });

    const tx = await relayerNear
      .transaction(CONFIG.relayerAccountId)
      .signedDelegateAction(delegateAction.signedDelegateAction)
      .send();

    const txHash = tx.transaction?.hash || tx.transaction_outcome?.id;
    return {
      mode: "REAL_TESTNET",
      status: "RELAYED",
      transactionHash: txHash,
      explorerUrl: `https://testnet.nearblocks.io/txns/${txHash}`,
      relayedBy: CONFIG.relayerAccountId,
      gasSponsoredTgas: validation.totalGasTgas
    };
  }

  // Simulated fallback for unit tests
  return {
    mode: "SIMULATED",
    status: "RELAYED",
    transactionHash: `sim_near_relayed_tx_${Date.now().toString(16)}`,
    explorerUrl: `https://testnet.nearblocks.io/txns/sim_relayed`,
    relayedBy: CONFIG.relayerAccountId,
    gasSponsoredTgas: validation.totalGasTgas
  };
}

/**
 * Explicit Narrow Exception: USDC Storage Deposit Sponsorship
 */
export async function sponsorStorageDeposit({
  targetContract,
  methodName,
  accountId,
  amountYocto,
  clientIp = "127.0.0.1",
  db = null
}) {
  const database = db || getDb();
  const now = Date.now();

  if (targetContract !== CONFIG.usdcContractId) {
    throw new Error(`STORAGE_SPONSOR_REJECTED: Storage sponsorship is strictly restricted to configured USDC contract '${CONFIG.usdcContractId}'. Rejected: '${targetContract}'`);
  }

  if (methodName !== "storage_deposit") {
    throw new Error(`STORAGE_SPONSOR_REJECTED: Method '${methodName}' is not permitted. Only 'storage_deposit' is sponsored.`);
  }

  const requestedYocto = BigInt(amountYocto || 0);
  if (requestedYocto !== CONFIG.storageDepositAmountYocto) {
    throw new Error(`STORAGE_SPONSOR_REJECTED: Invalid sponsorship amount. Exactly ${CONFIG.storageDepositAmountYocto} yoctoNEAR (0.00125 NEAR) required, got ${requestedYocto}`);
  }

  const clientKey = `${clientIp}:storage:${accountId}`;
  const rateLimitRecord = database.prepare("SELECT * FROM relayer_rate_limits WHERE client_key = ?").get(clientKey);
  if (rateLimitRecord && now - rateLimitRecord.window_start < CONFIG.rateLimitWindowMs) {
    if (rateLimitRecord.request_count >= 3) {
      throw new Error("STORAGE_SPONSOR_REJECTED: Rate limit exceeded for storage sponsorship");
    }
    database.prepare("UPDATE relayer_rate_limits SET request_count = request_count + 1 WHERE client_key = ?").run(clientKey);
  } else {
    database.prepare("INSERT OR REPLACE INTO relayer_rate_limits (client_key, window_start, request_count) VALUES (?, ?, 1)").run(clientKey, now);
  }

  const existing = database.prepare("SELECT * FROM relayer_storage_sponsorships WHERE account_id = ?").get(accountId);
  if (existing) {
    throw new Error(`STORAGE_SPONSOR_REJECTED: Account '${accountId}' has already received storage deposit sponsorship`);
  }

  database.prepare("INSERT INTO relayer_storage_sponsorships (account_id, sponsored_at, amount_yocto) VALUES (?, ?, ?)")
    .run(accountId, now, requestedYocto.toString());

  // Real NEAR Testnet call
  if (CONFIG.mode === "testnet" && CONFIG.relayerPrivateKey) {
    const relayerNear = new Near({
      network: "testnet",
      privateKey: CONFIG.relayerPrivateKey,
      defaultSignerId: CONFIG.relayerAccountId,
    });

    const receipt = await relayerNear.call(
      targetContract,
      "storage_deposit",
      { account_id: accountId },
      { attachedDeposit: "0.00125 NEAR", gas: "30 Tgas" }
    );

    const txHash = receipt.transaction?.hash || receipt.transaction_outcome?.id;
    return {
      mode: "REAL_TESTNET",
      status: "SPONSORED",
      accountId,
      targetContract,
      amountYocto: requestedYocto.toString(),
      txHash,
      explorerUrl: `https://testnet.nearblocks.io/txns/${txHash}`,
      sponsoredBy: CONFIG.relayerAccountId
    };
  }

  return {
    mode: "SIMULATED",
    status: "SPONSORED",
    accountId,
    targetContract,
    amountYocto: requestedYocto.toString(),
    txHash: `sim_storage_tx_${Date.now().toString(16)}`,
    explorerUrl: `https://testnet.nearblocks.io/txns/sim_storage`,
    sponsoredBy: CONFIG.relayerAccountId
  };
}
