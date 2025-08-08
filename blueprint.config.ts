import { Config } from '@ton-community/blueprint';

export default {
    contracts: {
        LeefsCoin: {
            data: {
                testnet: {
                    workchain: 0,
                    balance: '0.1',
                },
                mainnet: {
                    workchain: 0,
                    balance: '0.1',
                },
            },
        },
    },
    testnet: {
        endpoint: process.env.REACT_APP_TON_ENDPOINT || 'https://testnet.toncenter.com/api/v2/jsonRPC',
        apiKey: process.env.REACT_APP_TON_API_KEY,
    },
    mainnet: {
        endpoint: 'https://toncenter.com/api/v2/jsonRPC',
        apiKey: process.env.REACT_APP_TON_API_KEY,
    },
    compiler: {
        tsConfigPath: './scripts/blueprint.tsconfig.json'
    }
} as Config; 