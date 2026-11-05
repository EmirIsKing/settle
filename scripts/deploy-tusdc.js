import { Near } from "near-kit";
import { KeyPair } from "near-api-js";
import fs from "fs";
import { CONFIG } from "../src/lib/config.js";

async function deployTusdc() {
  console.log("--- Deploying tUSDC (Testnet USD Coin) NEP-141 ---");

  const relayerNear = new Near({
    network: "testnet",
    privateKey: CONFIG.relayerPrivateKey,
    defaultSignerId: CONFIG.relayerAccountId,
  });

  const parentAccountId = CONFIG.relayerAccountId; // settle-relayer.testnet
  const subAccountId = `tusdc.${parentAccountId}`; // tusdc.settle-relayer.testnet
  console.log(`Parent Account: ${parentAccountId}`);
  console.log(`Sub Account   : ${subAccountId}`);

  const wasmPath = "contracts/tusdc/target/wasm32-unknown-unknown/release/tusdc_token.wasm";
  const wasmBytes = fs.readFileSync(wasmPath);
  console.log(`Loaded WASM: ${wasmBytes.length} bytes`);

  // Generate new keypair for the subaccount (or reuse relayer's public key)
  const keyPair = KeyPair.fromRandom("ed25519");
  const newPublicKey = keyPair.getPublicKey().toString();
  console.log(`Generated Public Key for subaccount: ${newPublicKey}`);

  try {
    console.log(`Creating subaccount ${subAccountId} and deploying contract...`);
    const tx = await relayerNear
      .transaction(parentAccountId)
      .createAccount(subAccountId)
      .transfer(subAccountId, "2.5 NEAR")
      .addKey(newPublicKey, { type: "fullAccess" })
      .deployContract(subAccountId, wasmBytes)
      .send();

    const txHash = tx.transaction?.hash || tx.transaction_outcome?.id;
    console.log(`SUCCESS! Created & Deployed to ${subAccountId}`);
    console.log(`Tx Hash: ${txHash}`);
    console.log(`Explorer: https://testnet.nearblocks.io/txns/${txHash}`);

    // Now initialize contract using subaccount Near client
    const subNear = new Near({
      network: "testnet",
      privateKey: keyPair.toString(),
      defaultSignerId: subAccountId,
    });

    console.log(`Initializing tUSDC contract on ${subAccountId}...`);
    const initTx = await subNear.call(
      subAccountId,
      "new",
      {
        owner_id: parentAccountId,
        total_supply: "1000000000000", // 1,000,000 tUSDC with 6 decimals ($1M)
      },
      { gas: "30 Tgas" }
    );
    console.log(`Init Tx: ${initTx.transaction?.hash || initTx.transaction_outcome?.id}`);

    // Register freelancer storage on tusdc contract
    console.log(`Registering storage for freelancer: ${CONFIG.freelancerAccountId}...`);
    const regTx = await relayerNear.call(
      subAccountId,
      "storage_deposit",
      { account_id: CONFIG.freelancerAccountId },
      { attachedDeposit: "0.01 NEAR", gas: "20 Tgas" }
    );
    console.log(`Freelancer storage registered: ${regTx.transaction?.hash || regTx.transaction_outcome?.id}`);

    // Verify balance of relayer
    const res = await relayerNear.view(subAccountId, "ft_balance_of", { account_id: parentAccountId });
    console.log(`Initial Relayer Balance: ${res} tUSDC micro-units ($${Number(res) / 1e6})`);

    const meta = await relayerNear.view(subAccountId, "ft_metadata", {});
    console.log(`Metadata:`, meta);

    return {
      subAccountId,
      txHash,
      newPrivateKey: keyPair.toString()
    };
  } catch (err) {
    console.error("Deployment failed:", err);
    throw err;
  }
}

deployTusdc()
  .then((res) => {
    console.log("\nDeployment script finished successfully.");
    console.log("SUBACCOUNT:", res.subAccountId);
    console.log("TX_HASH:", res.txHash);
  })
  .catch((e) => process.exit(1));
