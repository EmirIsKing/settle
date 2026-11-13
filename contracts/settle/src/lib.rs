use near_sdk::store::LookupMap;
use near_sdk::{env, near, require, AccountId, PanicOnDefault};

#[near(serializers = [json, borsh])]
#[derive(Clone)]
pub struct OnChainInvoice {
    pub id: String,
    pub freelancer_id: AccountId,
    pub amount_usd_cents: u64,
    pub description: String,
    pub is_paid: bool,
    pub near_receipt_hash: Option<String>,
    pub correlation_id: Option<String>,
    pub deposit_address: Option<String>,
    pub payer_chain_tx: Option<String>,
    pub payer_chain: Option<String>,
    pub settled_at_timestamp: Option<u64>,
}

#[near(contract_state)]
#[derive(PanicOnDefault)]
pub struct SettleContract {
    pub oracle_id: AccountId,
    pub invoices: LookupMap<String, OnChainInvoice>,
    pub used_receipts: LookupMap<String, String>,
}

#[near]
impl SettleContract {
    #[init]
    pub fn new(oracle_id: AccountId) -> Self {
        Self {
            oracle_id,
            invoices: LookupMap::new(b"i"),
            used_receipts: LookupMap::new(b"r"),
        }
    }

    /// Records a new invoice on-chain.
    /// Terms are tamper-proof: created and signed by the freelancer.
    pub fn record_invoice(
        &mut self,
        id: String,
        freelancer_id: AccountId,
        amount_usd_cents: u64,
        description: String,
    ) {
        let caller = env::predecessor_account_id();
        require!(
            caller == freelancer_id,
            "Unauthorized: Invoice terms must be recorded by the freelancer"
        );
        require!(
            !id.is_empty() && id.len() <= 64,
            "Invoice ID length must be between 1 and 64 characters"
        );
        require!(
            !description.is_empty() && description.len() <= 256,
            "Description length must be between 1 and 256 characters"
        );
        require!(
            !self.invoices.contains_key(&id),
            "Invoice with this ID already exists"
        );
        require!(amount_usd_cents > 0, "Amount must be greater than zero");

        let invoice = OnChainInvoice {
            id: id.clone(),
            freelancer_id,
            amount_usd_cents,
            description,
            is_paid: false,
            near_receipt_hash: None,
            correlation_id: None,
            deposit_address: None,
            payer_chain_tx: None,
            payer_chain: None,
            settled_at_timestamp: None,
        };

        self.invoices.insert(id, invoice);
    }

    /// Marks an invoice as settled after cross-chain receipt verification.
    /// Payment status is oracle-attested: can only be called by the designated settlement oracle.
    pub fn settle_invoice(
        &mut self,
        id: String,
        near_receipt_hash: String,
        correlation_id: String,
        deposit_address: String,
        payer_chain_tx: String,
        payer_chain: String,
    ) {
        let caller = env::predecessor_account_id();
        require!(
            caller == self.oracle_id,
            "Unauthorized: Only the designated settlement oracle can attest settlement"
        );
        require!(
            !id.is_empty() && id.len() <= 64,
            "Invoice ID length must be between 1 and 64 characters"
        );
        require!(
            !near_receipt_hash.is_empty() && near_receipt_hash.len() <= 128,
            "Receipt hash length must be between 1 and 128 characters"
        );

        let mut invoice = self
            .invoices
            .get(&id)
            .cloned()
            .unwrap_or_else(|| env::panic_str("Invoice does not exist"));

        // Idempotent: If already settled with this receipt, do not overwrite or error
        if invoice.is_paid {
            return;
        }

        // Receipt uniqueness: Ensure this receipt hash has not been bound to another invoice
        if let Some(existing_invoice_id) = self.used_receipts.get(&near_receipt_hash) {
            if existing_invoice_id != &id {
                env::panic_str("Receipt hash has already been used by another invoice");
            }
        }

        invoice.is_paid = true;
        invoice.near_receipt_hash = Some(near_receipt_hash.clone());
        invoice.correlation_id = Some(correlation_id);
        invoice.deposit_address = Some(deposit_address);
        invoice.payer_chain_tx = Some(payer_chain_tx);
        invoice.payer_chain = Some(payer_chain);
        invoice.settled_at_timestamp = Some(env::block_timestamp());

        self.used_receipts.insert(near_receipt_hash, id.clone());
        self.invoices.insert(id, invoice);
    }

    /// View method: retrieves on-chain invoice details
    pub fn get_invoice(&self, id: String) -> Option<OnChainInvoice> {
        self.invoices.get(&id).cloned()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use near_sdk::test_utils::VMContextBuilder;
    use near_sdk::testing_env;

    fn get_context(predecessor: AccountId) -> VMContextBuilder {
        let mut builder = VMContextBuilder::new();
        builder.predecessor_account_id(predecessor);
        builder
    }

    #[test]
    fn test_record_and_settle() {
        let oracle: AccountId = "oracle.testnet".parse().unwrap();
        let freelancer: AccountId = "freelancer.testnet".parse().unwrap();

        let mut context = get_context(freelancer.clone());
        testing_env!(context.build());

        let mut contract = SettleContract::new(oracle.clone());
        contract.record_invoice(
            "inv_1".to_string(),
            freelancer.clone(),
            5000,
            "Test invoice".to_string(),
        );

        let inv = contract.get_invoice("inv_1".to_string()).unwrap();
        assert_eq!(inv.amount_usd_cents, 5000);
        assert!(!inv.is_paid);

        testing_env!(context.predecessor_account_id(oracle).build());
        contract.settle_invoice(
            "inv_1".to_string(),
            "rcpt_1".to_string(),
            "corr_1".to_string(),
            "0x123".to_string(),
            "0xabc".to_string(),
            "Base".to_string(),
        );

        let settled = contract.get_invoice("inv_1".to_string()).unwrap();
        assert!(settled.is_paid);
        assert_eq!(settled.near_receipt_hash, Some("rcpt_1".to_string()));
    }

    #[test]
    #[should_panic(expected = "Unauthorized: Only the designated settlement oracle can attest settlement")]
    fn test_settle_unauthorized() {
        let oracle: AccountId = "oracle.testnet".parse().unwrap();
        let freelancer: AccountId = "freelancer.testnet".parse().unwrap();

        let context = get_context(freelancer.clone());
        testing_env!(context.build());

        let mut contract = SettleContract::new(oracle);
        contract.record_invoice(
            "inv_1".to_string(),
            freelancer.clone(),
            5000,
            "Test invoice".to_string(),
        );

        contract.settle_invoice(
            "inv_1".to_string(),
            "rcpt_1".to_string(),
            "corr_1".to_string(),
            "0x123".to_string(),
            "0xabc".to_string(),
            "Base".to_string(),
        );
    }

    #[test]
    #[should_panic(expected = "Receipt hash has already been used by another invoice")]
    fn test_duplicate_receipt_rejection() {
        let oracle: AccountId = "oracle.testnet".parse().unwrap();
        let freelancer: AccountId = "freelancer.testnet".parse().unwrap();

        let mut context = get_context(freelancer.clone());
        testing_env!(context.build());

        let mut contract = SettleContract::new(oracle.clone());
        contract.record_invoice(
            "inv_1".to_string(),
            freelancer.clone(),
            5000,
            "Test 1".to_string(),
        );
        contract.record_invoice(
            "inv_2".to_string(),
            freelancer.clone(),
            8000,
            "Test 2".to_string(),
        );

        testing_env!(context.predecessor_account_id(oracle).build());
        contract.settle_invoice(
            "inv_1".to_string(),
            "rcpt_duplicate".to_string(),
            "corr_1".to_string(),
            "0x123".to_string(),
            "0xabc".to_string(),
            "Base".to_string(),
        );

        // Try settling invoice 2 with the same receipt
        contract.settle_invoice(
            "inv_2".to_string(),
            "rcpt_duplicate".to_string(),
            "corr_2".to_string(),
            "0x456".to_string(),
            "0xdef".to_string(),
            "Base".to_string(),
        );
    }

    #[test]
    fn test_settle_idempotency() {
        let oracle: AccountId = "oracle.testnet".parse().unwrap();
        let freelancer: AccountId = "freelancer.testnet".parse().unwrap();

        let mut context = get_context(freelancer.clone());
        testing_env!(context.build());

        let mut contract = SettleContract::new(oracle.clone());
        contract.record_invoice(
            "inv_1".to_string(),
            freelancer.clone(),
            5000,
            "Test".to_string(),
        );

        testing_env!(context.predecessor_account_id(oracle).build());
        contract.settle_invoice(
            "inv_1".to_string(),
            "rcpt_1".to_string(),
            "corr_1".to_string(),
            "0x123".to_string(),
            "0xabc".to_string(),
            "Base".to_string(),
        );

        // Calling settle_invoice again on already settled invoice is a no-op (idempotent)
        contract.settle_invoice(
            "inv_1".to_string(),
            "rcpt_1".to_string(),
            "corr_1".to_string(),
            "0x123".to_string(),
            "0xabc".to_string(),
            "Base".to_string(),
        );

        let settled = contract.get_invoice("inv_1".to_string()).unwrap();
        assert!(settled.is_paid);
    }

    #[test]
    #[should_panic(expected = "Invoice ID length must be between 1 and 64 characters")]
    fn test_record_invoice_id_too_long() {
        let oracle: AccountId = "oracle.testnet".parse().unwrap();
        let freelancer: AccountId = "freelancer.testnet".parse().unwrap();

        let mut context = get_context(freelancer.clone());
        testing_env!(context.build());

        let mut contract = SettleContract::new(oracle);
        let id_long = "a".repeat(65);
        contract.record_invoice(id_long, freelancer, 5000, "Valid description".to_string());
    }

    #[test]
    #[should_panic(expected = "Description length must be between 1 and 256 characters")]
    fn test_record_invoice_description_too_long() {
        let oracle: AccountId = "oracle.testnet".parse().unwrap();
        let freelancer: AccountId = "freelancer.testnet".parse().unwrap();

        let mut context = get_context(freelancer.clone());
        testing_env!(context.build());

        let mut contract = SettleContract::new(oracle);
        let desc_long = "d".repeat(257);
        contract.record_invoice("inv_1".to_string(), freelancer, 5000, desc_long);
    }
}
