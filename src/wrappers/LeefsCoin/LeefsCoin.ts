import { Address, beginCell, Cell, Contract, ContractProvider, Sender, contractAddress } from 'ton-core';

export class LeefsCoin implements Contract {
    constructor(readonly address: Address) {}

    static createForDeploy(code: Cell, initialData: Cell): LeefsCoin {
        const data = beginCell()
            .storeRef(initialData)
            .endCell();
        const workchain = 0; // deploy to workchain 0
        const address = contractAddress(workchain, { code, data });
        return new LeefsCoin(address);
    }

    async sendDeploy(provider: ContractProvider, via: Sender) {
        await provider.internal(via, {
            value: '0.01', // Initial balance for the contract
            bounce: false
        });
    }

    async getBalance(provider: ContractProvider, address: Address) {
        const result = await provider.get('get_wallet_balance', [
            { type: 'slice', cell: beginCell().storeAddress(address).endCell() }
        ]);
        return result.stack.readBigNumber();
    }

    async convertCoins(provider: ContractProvider, coins: number, via: Sender) {
        const messageBody = beginCell()
            .storeUint(3, 32) // op for convert_coins
            .storeUint(coins, 64)
            .endCell();

        await provider.internal(via, {
            value: '0.03', // Standard TON transfer gas fee
            bounce: true,
            body: messageBody
        });
    }

    async mintTokens(provider: ContractProvider, via: Sender, toAddress: Address, amount: bigint) {
        const messageBody = beginCell()
            .storeUint(1, 32) // op code for mint
            .storeAddress(toAddress)
            .storeUint(amount, 64)
            .endCell();

        await provider.internal(via, {
            value: '0.05', // Gas fee for minting
            bounce: true,
            body: messageBody
        });
    }
} 