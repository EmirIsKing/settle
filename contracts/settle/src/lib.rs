use near_sdk::store::LookupMap;
use near_sdk::{env, near, AccountId, PanicOnDefault};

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

#[near(serializers = [borsh])]
pub struct OldSettleContract {
    pub oracle_id: AccountId,
    pub invoices: LookupMap<String, OnChainInvoice>,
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

    #[private]
    #[init(ignore_state)]
    pub fn migrate() -> Self {
        let old: OldSettleContract = env::state_read().expect("Failed to read old state");
        Self {
            oracle_id: old.oracle_id,
            invoices: old.invoices,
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
        assert!(
            caller == freelancer_id,
            "Unauthorized: Invoice terms must be recorded by the freelancer"
        );
        assert!(
            !self.invoices.contains_key(&id),
            "Invoice with this ID already exists"
        );
        assert!(amount_usd_cents > 0, "Amount must be greater than zero");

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
        assert_eq!(
            caller, self.oracle_id,
            "Unauthorized: Only the designated settlement oracle can attest settlement"
        );

        let mut invoice = self
            .invoices
            .get(&id)
            .cloned()
            .expect("Invoice does not exist");

        // Idempotent: If already settled with this receipt, do not overwrite or error
        if invoice.is_paid {
            return;
        }

        // Receipt uniqueness: Ensure this receipt hash has not been bound to another invoice
        if let Some(existing_invoice_id) = self.used_receipts.get(&near_receipt_hash) {
            assert!(
                existing_invoice_id == &id,
                "Receipt hash has already been used by another invoice"
            );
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
