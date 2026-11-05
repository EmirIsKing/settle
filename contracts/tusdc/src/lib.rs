use near_sdk::json_types::U128;
use near_sdk::store::LookupMap;
use near_sdk::{env, near, AccountId, NearToken, PanicOnDefault};

#[near(serializers = [json, borsh])]
#[derive(Clone)]
pub struct StorageBalance {
    pub total: NearToken,
    pub available: NearToken,
}

#[near(serializers = [json, borsh])]
#[derive(Clone)]
pub struct FungibleTokenMetadata {
    pub spec: String,
    pub name: String,
    pub symbol: String,
    pub icon: Option<String>,
    pub reference: Option<String>,
    pub reference_hash: Option<String>,
    pub decimals: u8,
}

#[near(contract_state)]
#[derive(PanicOnDefault)]
pub struct TusdcContract {
    pub owner_id: AccountId,
    pub accounts: LookupMap<AccountId, u128>,
    pub total_supply: u128,
}

#[near]
impl TusdcContract {
    #[init]
    pub fn new(owner_id: AccountId, total_supply: U128) -> Self {
        assert!(!env::state_exists(), "Already initialized");
        let mut accounts = LookupMap::new(b"a");
        let initial_supply: u128 = total_supply.into();
        accounts.insert(owner_id.clone(), initial_supply);

        Self {
            owner_id,
            accounts,
            total_supply: initial_supply,
        }
    }

    #[payable]
    pub fn ft_transfer(&mut self, receiver_id: AccountId, amount: U128, memo: Option<String>) {
        assert!(
            env::attached_deposit() >= NearToken::from_yoctonear(1),
            "Requires attached deposit of at least 1 yoctoNEAR"
        );

        let sender_id = env::predecessor_account_id();
        let amount_u128: u128 = amount.into();
        assert!(amount_u128 > 0, "Transfer amount must be positive");

        let sender_bal = self.accounts.get(&sender_id).copied().unwrap_or(0);
        assert!(sender_bal >= amount_u128, "Insufficient balance");

        let receiver_bal = self.accounts.get(&receiver_id).copied().unwrap_or(0);

        self.accounts.insert(sender_id.clone(), sender_bal - amount_u128);
        self.accounts.insert(receiver_id.clone(), receiver_bal + amount_u128);

        env::log_str(&format!(
            "EVENT_JSON:{{\"standard\":\"nep141\",\"version\":\"1.0.0\",\"event\":\"ft_transfer\",\"data\":[{{\"old_owner_id\":\"{}\",\"new_owner_id\":\"{}\",\"amount\":\"{}\"{}}}]}}",
            sender_id,
            receiver_id,
            amount_u128,
            memo.map(|m| format!(",\"memo\":\"{}\"", m)).unwrap_or_default()
        ));
    }

    pub fn ft_total_supply(&self) -> U128 {
        U128(self.total_supply)
    }

    pub fn ft_balance_of(&self, account_id: AccountId) -> U128 {
        U128(self.accounts.get(&account_id).copied().unwrap_or(0))
    }

    pub fn ft_metadata(&self) -> FungibleTokenMetadata {
        FungibleTokenMetadata {
            spec: "ft-1.0.0".to_string(),
            name: "Testnet USD Coin".to_string(),
            symbol: "tUSDC".to_string(),
            icon: None,
            reference: None,
            reference_hash: None,
            decimals: 6,
        }
    }

    #[payable]
    pub fn storage_deposit(
        &mut self,
        account_id: Option<AccountId>,
        #[allow(unused_variables)] registration_only: Option<bool>,
    ) -> StorageBalance {
        let target = account_id.unwrap_or_else(env::predecessor_account_id);
        if !self.accounts.contains_key(&target) {
            self.accounts.insert(target, 0);
        }
        StorageBalance {
            total: env::attached_deposit(),
            available: env::attached_deposit(),
        }
    }

    pub fn storage_balance_of(&self, account_id: AccountId) -> Option<StorageBalance> {
        if self.accounts.contains_key(&account_id) {
            Some(StorageBalance {
                total: NearToken::from_millinear(1),
                available: NearToken::from_millinear(1),
            })
        } else {
            None
        }
    }

    pub fn mint(&mut self, account_id: AccountId, amount: U128) {
        assert!(
            env::predecessor_account_id() == self.owner_id,
            "Only owner can mint"
        );
        let amount_u128: u128 = amount.into();
        let bal = self.accounts.get(&account_id).copied().unwrap_or(0);
        self.accounts.insert(account_id, bal + amount_u128);
        self.total_supply += amount_u128;
    }
}
