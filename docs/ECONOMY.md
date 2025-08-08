# MoneyTree Game Economy

## Currency System

The game operates with two types of currency:
1. **In-Game Coins**: Primary gameplay currency earned through playing
2. **LEEFS Tokens**: Premium blockchain token (TON) that can be traded or used for special items

## Conversion Mechanics

### Basic Conversion Rules
- **Minimum Conversion Amount**: 1,000 coins
- **Conversion Rate**: 1,000 coins = 1 LEEF
- **Gas Fees**:
  - Minting: 0.05 TON
  - Transfer: 0.03 TON
  - Converting: 0.05 TON

### Example Conversions
| Coins    | LEEFS |
|----------|-------|
| 1,000    | 1     |
| 5,000    | 5     |
| 10,000   | 10    |
| 100,000  | 100   |

## Economy Guidelines

### Coin Distribution
- Coins should be relatively easy to earn through regular gameplay
- Players should be able to earn ~100-200 coins per successful game session
- Special achievements or challenges can award bonus coins

### LEEFS Token Value
- LEEFS are premium tokens with real blockchain value
- The 1,000:1 conversion rate ensures LEEFS maintain value
- Each LEEF represents significant gameplay achievement

### Planned Uses for LEEFS
1. **Premium Items**
   - Special cosmetics
   - Unique game features
   - Exclusive power-ups

2. **Trading**
   - Player-to-player trading
   - Marketplace transactions
   - Collection items

3. **Future Features**
   - Special game modes
   - Tournament entry fees
   - Staking rewards

## Economic Balance

### Design Principles
1. **Accessibility**: Regular gameplay should feel rewarding with coins
2. **Achievement**: Converting to LEEFS should feel like a meaningful milestone
3. **Sustainability**: The 1,000:1 ratio helps prevent token inflation
4. **Value**: LEEFS should represent significant gameplay investment

### Price Guidelines for Future Features
- Common items: 1-2 LEEFS
- Rare items: 5-10 LEEFS
- Epic items: 20-50 LEEFS
- Legendary items: 100+ LEEFS

## Technical Implementation
- Contract Address (Testnet): [To be added after deployment]
- Contract Address (Mainnet): [To be added after deployment]
- Implementation details in `contracts/leefs/LeefsCoin.fc`
- Configuration in `contracts/leefs/config.ts` 