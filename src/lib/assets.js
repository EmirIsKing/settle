// Shared cross-chain asset definitions for Settle & 1Click
export const SUPPORTED_PAYER_ASSETS = [
  {
    chain: "Base",
    symbol: "USDC",
    name: "USD Coin on Base",
    assetId: "nep141:base-0x833589fcd6edb6e08f4c7c32d4f71b54bda02913.omft.near",
    decimals: 6,
    icon: "base",
    live: true
  },
  {
    chain: "Arbitrum",
    symbol: "USDC",
    name: "USD Coin on Arbitrum",
    assetId: "nep141:arb-0xaf88d065e77c8cc2239327c5edb3a432268e5831.omft.near",
    decimals: 6,
    icon: "arbitrum",
    live: false
  },
  {
    chain: "Ethereum",
    symbol: "ETH",
    name: "Ethereum on Mainnet",
    assetId: "nep141:eth-0x0000000000000000000000000000000000000000.omft.near",
    decimals: 18,
    icon: "ethereum",
    live: false
  },
  {
    chain: "Solana",
    symbol: "SOL",
    name: "Solana SOL",
    assetId: "nep141:sol-11111111111111111111111111111111.omft.near",
    decimals: 9,
    icon: "solana",
    live: false
  }
];

export const NEAR_USDC_ASSET_ID = "nep141:17208628f84f5d6ad33f0da3bbbeb27ffcb398eac501a31bd6ad2011e36133a1";

