import { Address, beginCell, Cell, Contract, ContractProvider, Sender, SendMode, contractAddress } from 'ton-core';

export class TestLeefsCoin implements Contract {
    constructor(readonly address: Address) {}

    static createForDeploy(ownerAddress: Address): TestLeefsCoin {
        const data = beginCell()
            .storeUint(0n, 64) // initial total supply
            .storeRef(beginCell().storeAddress(ownerAddress).endCell()) // owner address
            .storeRef(beginCell().endCell()) // empty balances dict
            .endCell();

        const workchain = 0;
        const address = contractAddress(workchain, { code: Cell.EMPTY, data });
        return new TestLeefsCoin(address);
    }

    async sendDeploy(provider: ContractProvider, via: Sender) {
        await provider.internal(via, {
            value: '0.1',
            sendMode: SendMode.PAY_GAS_SEPARATELY,
            body: beginCell().endCell(),
        });
    }

    async mintTokens(provider: ContractProvider, via: Sender, toAddress: Address, amount: bigint) {
        await provider.internal(via, {
            value: '0.05',
            sendMode: SendMode.PAY_GAS_SEPARATELY,
            body: beginCell()
                .storeUint(1, 32) // op code for mint
                .storeAddress(toAddress)
                .storeUint(amount, 64)
                .endCell(),
        });
    }

    async getBalance(provider: ContractProvider, address: Address) {
        const result = await provider.get('get_wallet_balance', [
            { type: 'slice', cell: beginCell().storeAddress(address).endCell() }
        ]);
        return result.stack.readBigNumber();
    }
} 