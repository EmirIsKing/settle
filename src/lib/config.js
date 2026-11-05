import path from "path";
import fs from "fs";

const [nodeMajor] = process.versions.node.split(".").map(Number);
if (nodeMajor < 18) {
  console.error(`\x1b[31mError: Settle requires Node.js >= 18.0.0. Current version is ${process.version}.\x1b[0m`);
  process.exit(1);
}

// Load .env if present
if (fs.existsSync(".env")) {
  try {
    if (typeof process.loadEnvFile === "function") {
      process.loadEnvFile(".env");
    } else {
      const content = fs.readFileSync(".env", "utf-8");
      for (const line of content.split("\n")) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith("#")) {
          const idx = trimmed.indexOf("=");
          if (idx !== -1) {
            const k = trimmed.substring(0, idx).trim();
            const v = trimmed.substring(idx + 1).trim();
            if (!process.env[k]) process.env[k] = v;
          }
        }
      }
    }
  } catch (e) {
    // ignore
  }
}

export const CONFIG = {
  // Default to 'offline' for clean clones so 'npm test' runs with no secrets
  mode: process.env.MODE || "offline", // 'offline' | 'testnet'
  nearNetwork: process.env.NEAR_NETWORK || "testnet",
  nearNodeUrl: process.env.NEAR_NODE_URL || "https://rpc.testnet.near.org",
  settleContractId: process.env.SETTLE_CONTRACT_ID || "settle-contract.testnet",
  
  // Testnet NEP-141 token: tusdc.settle-relayer.testnet (tUSDC with 6 decimals)
  usdcContractId: process.env.USDC_CONTRACT_ID || "tusdc.settle-relayer.testnet",
  tokenSymbol: "tUSDC",
  tokenDecimals: 6,

  // Separate keys for Gas Relayer and Settlement Oracle
  relayerAccountId: process.env.RELAYER_ACCOUNT_ID || "settle-relayer.testnet",
  relayerPrivateKey: process.env.RELAYER_PRIVATE_KEY || "",

  oracleAccountId: process.env.ORACLE_ACCOUNT_ID || "settle-oracle.testnet",
  oraclePrivateKey: process.env.ORACLE_PRIVATE_KEY || "",

  freelancerAccountId: process.env.FREELANCER_ACCOUNT_ID || "settle-freelancer.testnet",
  freelancerPrivateKey: process.env.FREELANCER_PRIVATE_KEY || "",

  // Bridge simulator account (funds testnet NEP-141 token transfer to simulate bridge deposit)
  bridgeSimulatorAccountId: process.env.BRIDGE_SIMULATOR_ACCOUNT_ID || "bridge.settle-relayer.testnet",
  bridgeSimulatorPrivateKey: process.env.BRIDGE_SIMULATOR_PRIVATE_KEY || "",
  
  // 1Click API config
  oneClickApiUrl: process.env.ONECLICK_API_URL || "https://1click.chaindefuser.com/v0",
  oneClickApiKey: process.env.ONECLICK_API_KEY || "",
  oneClickFeeRecipient: process.env.ONECLICK_FEE_RECIPIENT || "",
  oneClickFeeBps: process.env.ONECLICK_FEE_BPS || "10",

  // Relayer Safety Limits (near-relayer-safety)
  allowedContractIds: [process.env.SETTLE_CONTRACT_ID || "settle-contract.testnet"],
  allowedMethods: ["record_invoice"],
  maxGasAllowedTgas: 50,
  maxDepositYocto: 0n,
  dailyGasBudgetTgas: 500,
  rateLimitMaxRequestsPerWindow: 10,
  rateLimitWindowMs: 60 * 1000,

  // Explicit narrow exception: storage deposit sponsorship
  storageDepositAmountYocto: 1250000000000000000000n, // Exactly 0.00125 NEAR

  // Database
  databasePath: process.env.DATABASE_PATH || path.join(process.cwd(), "data", "settle.db"),
};
