# LEEFS Token System

## Overview
LEEFS is a proper token on the TON blockchain, implemented as a smart contract. This document explains how the token system works and its integration with MoneyTree.

## How It Works

### Smart Contract as Token
When we deploy the `LeefsCoin` smart contract, it creates a new token on the TON blockchain. The contract implements all essential functionality required for a fungible token:

- Balance tracking for all addresses
- Transfer functionality between addresses
- Minting capability (controlled by contract owner)
- Total supply management
- Conversion from in-game coins to LEEFS tokens

### Conversion Rate
LEEFS tokens are designed to be valuable, with a conversion rate of:
- 1000 in-game coins = 1 LEEF
- 100 coins = 0.1 LEEFS
- 200 coins = 0.2 LEEFS

This rate ensures that LEEFS maintain their value as a premium token. When converting coins to LEEFS:
1. The minimum conversion amount is 100 coins
2. Each conversion requires a small TON fee (approximately 0.1 TON) for the blockchain transaction
3. The conversion is permanent and cannot be reversed

### Token Precision
LEEFS tokens support 3 decimal places of precision:
- In-game display: 0.100 LEEFS
- On-chain storage: 100 units
- Conversion: 1 unit = 0.001 LEEFS

### Key Components

```solidity
// Core token storage
global int ctx_total_supply;  // Total supply of LEEFS tokens
global cell ctx_balances;     // Dictionary of balances (address -> amount)
```

### Standard Token Operations

The contract implements several key operations:
- `mint_tokens`: Creates new tokens (owner only)
- `transfer_tokens`: Moves tokens between addresses
- `get_balance_internal`: Checks token balance for any address
- `convert_coins`: Converts in-game coins to LEEFS tokens

### Network Integration

LEEFS exists as a real token on the TON network because:
1. It has a unique contract address
2. It follows TON's token standards
3. It's deployed on the blockchain (testnet/mainnet)
4. It can interact with other wallets and contracts

### Verification

You can verify the token's existence by:
- Looking up the contract address on TON Explorer
- Checking balances through TON wallets
- Interacting with it through the MoneyTree game interface

## Technical Details

### Contract Address
- Testnet: `0:e38f6b1ce67505815ad4d0c1fcae7f9ce972de25715775b7215a01ec4c8f8130`
- Mainnet: [To be deployed]

### Minimum Requirements
- Minimum TON balance for transactions: 0.1 TON
- Minimum coins for conversion: 100 coins

### Integration
The token is integrated with the game through the `LeefsService` class, which handles:
- Balance checking
- Token transfers
- Coin conversion
- Network verification

## Usage in MoneyTree

1. **Earning LEEFS**
   - Play the game to earn coins
   - Accumulate at least 100 coins
   - Convert coins to LEEFS using the "Convert" button
   - Note: 100 coins will give you 0.1 LEEFS

2. **Managing LEEFS**
   - View your LEEFS balance in the game HUD
   - Transfer LEEFS to other addresses
   - Store LEEFS in any TON-compatible wallet

3. **Technical Requirements**
   - Connected TON wallet
   - Sufficient TON for transaction fees (approximately 0.1 TON per transaction)
   - Correct network connection (testnet/mainnet) 