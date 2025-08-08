# Money Tree Game

A Telegram Mini App game built on the TON blockchain where players can grow and customize their money trees, earn coins, and participate in a dynamic economy.

## Features

- Tap-based gameplay mechanics
- Tree customization and upgrades
- TON blockchain integration
- Social features and community forests
- Daily challenges and special events
- In-game economy with TON token integration

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a Telegram Bot and get your API key from @BotFather

3. Configure your environment variables:
```bash
# Set up development environment
./scripts/setup-env.sh development

# Or set up a specific environment:
# ./scripts/setup-env.sh test
# ./scripts/setup-env.sh production
```

4. Start the development server:
```bash
npm start
```

## Smart Contract Integration

The game uses TON blockchain for:
- In-game currency (TREE tokens)
- NFT tree ownership
- Marketplace transactions
- Community forest management

## Development

- Frontend: React with TypeScript
- Backend: Node.js
- Blockchain: TON
- Mini App SDK: @twa-dev/sdk

## Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request 