import { Near } from "near-kit";
import { KeyPair } from "near-api-js";
import fs from "fs";
import { CONFIG } from "../src/lib/config.js";

async function main() {
  console.log("=== Creating Dedicated Bridge Simulator Account ===");
  const parentId = CONFIG.relayerAccountId; // settle-relayer.testnet
  const bridgeId = `bridge.${parentId}`; // bridge.settle-relayer.testnet

  console.log(`Parent account: ${parentId}`);
  console.log(`Bridge account: ${bridgeId}`);

  const relayerNear = new Near({
    network: "testnet",
    privateKey: CONFIG.relayerPrivateKey,
    defaultSignerId: parentId,
  });

  const keyPair = KeyPair.fromRandom("ed25519");
  const newPublicKey = keyPair.getPublicKey().toString();
  const newPrivateKey = keyPair.toString();
  console.log(`Bridge Public Key : ${newPublicKey}`);

  console.log(`\n1. Creating subaccount ${bridgeId} funded with 1.5 NEAR...`);
  const createTx = await relayerNear
    .transaction(parentId)
    .createAccount(bridgeId)
    .transfer(bridgeId, "1.5 NEAR")
    .addKey(newPublicKey, { type: "fullAccess" })
    .send();

  const createTxHash = createTx.transaction?.hash || createTx.transaction_outcome?.id;
  console.log(`Account created! Tx Hash: ${createTxHash}`);
  console.log(`Explorer: https://testnet.nearblocks.io/txns/${createTxHash}`);

  const bridgeNear = new Near({
    network: "testnet",
    privateKey: newPrivateKey,
    defaultSignerId: bridgeId,
  });

  console.log(`\n2. Registering storage on tUSDC contract (${CONFIG.usdcContractId})...`);
  const regTx = await bridgeNear.call(
    CONFIG.usdcContractId,
    "storage_deposit",
    { account_id: bridgeId },
    { attachedDeposit: "0.01 NEAR", gas: "20 Tgas" }
  );
  console.log(`Storage registered! Tx Hash: ${regTx.transaction?.hash || regTx.transaction_outcome?.id}`);

  console.log(`\n3. Funding bridge simulator with 10,000 tUSDC ($10,000.00)...`);
  const fundTx = await relayerNear.call(
    CONFIG.usdcContractId,
    "ft_transfer",
    {
      receiver_id: bridgeId,
      amount: "10000000000", // 10,000 tUSDC in 6 decimals
      memo: "Funding dedicated bridge simulator account"
    },
    { attachedDeposit: "1 yocto", gas: "20 Tgas" }
  );
  console.log(`Funded! Tx Hash: ${fundTx.transaction?.hash || fundTx.transaction_outcome?.id}`);

  const bal = await bridgeNear.view(CONFIG.usdcContractId, "ft_balance_of", { account_id: bridgeId });
  console.log(`Verified Bridge tUSDC Balance: ${bal} micro-units ($${Number(bal) / 1e6})`);

  // Update .env
  let envContent = fs.readFileSync(".env", "utf-8");
  if (!envContent.includes("BRIDGE_SIMULATOR_ACCOUNT_ID=")) {
    envContent += `\nBRIDGE_SIMULATOR_ACCOUNT_ID=${bridgeId}\nBRIDGE_SIMULATOR_PRIVATE_KEY=${newPrivateKey}\n`;
  } else {
    envContent = envContent.replace(/BRIDGE_SIMULATOR_ACCOUNT_ID=.*\n/, `BRIDGE_SIMULATOR_ACCOUNT_ID=${bridgeId}\n`);
    envContent = envContent.replace(/BRIDGE_SIMULATOR_PRIVATE_KEY=.*\n/, `BRIDGE_SIMULATOR_PRIVATE_KEY=${newPrivateKey}\n`);
  }
  fs.writeFileSync(".env", envContent);
  console.log(`\nUpdated .env with dedicated bridge simulator credentials.`);
}

main().catch(err => {
  console.error("Setup bridge account failed:", err);
  process.exit(1);
});

