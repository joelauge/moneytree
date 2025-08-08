import {
    Address,
    beginCell,
    Cell,
    Contract,
    contractAddress,
    ContractProvider,
    Sender,
    SendMode,
    toNano,
    Dictionary,
    DictionaryValue,
    StateInit
} from 'ton-core';

export type LeefsCoinConfig = {
    owner: Address;
    totalSupply: bigint;
};

export function dictionaryValue(value: bigint): DictionaryValue<bigint> {
    return {
        serialize: (src, builder) => {
            builder.storeUint(src, 64);
        },
        parse: (src) => src.loadUint(64),
    };
}

export class LeefsCoin implements Contract {
    constructor(
        readonly address: Address,
        readonly init?: { code: Cell; data: Cell }
    ) {}

    static createFromConfig(config: LeefsCoinConfig, code: Cell) {
        // Create empty balances dictionary
        const balances = Dictionary.empty(Dictionary.Keys.BigUint(256), dictionaryValue(0n));
        
        // Create owner cell
        const ownerCell = beginCell()
            .storeAddress(config.owner)
            .endCell();
        
        // Create balances cell
        const balancesCell = beginCell()
            .storeDict(balances)
            .endCell();
        
        // Create initial data cell exactly as expected by the contract
        const data = beginCell()
            .storeUint(config.totalSupply, 64)  // ctx_total_supply
            .storeRef(ownerCell)                // ctx_owner_address
            .storeRef(balancesCell)             // ctx_balances
            .endCell();

        // Create state init
        const stateInit = beginCell()
            .storeUint(0, 2)  // split_depth
            .storeMaybeRef(code)
            .storeMaybeRef(data)
            .storeUint(0, 1)  // libraries
            .endCell();

        // Calculate the contract address
        const workchain = 0;
        const address = contractAddress(workchain, { code, data });

        return new LeefsCoin(address, { code, data });
    }

    async sendDeploy(provider: ContractProvider, via: Sender, value: bigint) {
        if (!this.init) {
            throw new Error('Contract not initialized');
        }
        await provider.internal(via, {
            value,
            sendMode: SendMode.PAY_GAS_SEPARATELY,
            body: beginCell().endCell(),
            stateInit: this.init,
            bounce: true
        });
    }

    async sendMint(
        provider: ContractProvider,
        via: Sender,
        opts: {
            toAddress: Address;
            amount: bigint;
        }
    ) {
        await provider.internal(via, {
            value: toNano('0.05'),
            sendMode: SendMode.PAY_GAS_SEPARATELY,
            body: beginCell()
                .storeUint(21, 32) // op: mint
                .storeAddress(opts.toAddress)
                .storeUint(opts.amount, 64)
                .endCell(),
        });
    }

    async sendTransfer(
        provider: ContractProvider,
        via: Sender,
        opts: {
            toAddress: Address;
            amount: bigint;
        }
    ) {
        await provider.internal(via, {
            value: toNano('0.05'),
            sendMode: SendMode.PAY_GAS_SEPARATELY,
            body: beginCell()
                .storeUint(0x5fcc3d14, 32) // op: transfer
                .storeAddress(opts.toAddress)
                .storeUint(opts.amount, 64)
                .endCell(),
        });
    }

    async sendConvertCoins(
        provider: ContractProvider,
        via: Sender,
        opts: {
            amount: bigint;
        }
    ) {
        await provider.internal(via, {
            value: toNano('0.05'),
            sendMode: SendMode.PAY_GAS_SEPARATELY,
            body: beginCell()
                .storeUint(3, 32) // op: convert_coins
                .storeUint(opts.amount, 64)
                .endCell(),
        });
    }

    async getBalance(provider: ContractProvider, address: Address) {
        const result = await provider.get('get_wallet_balance', [
            { type: 'slice', cell: beginCell().storeAddress(address).endCell() }
        ]);
        return result.stack.readBigNumber();
    }

    async getTotalSupply(provider: ContractProvider) {
        const result = await provider.get('get_total_supply', []);
        return result.stack.readBigNumber();
    }

    async getOwner(provider: ContractProvider): Promise<Address> {
        const result = await provider.get('get_owner', []);
        return result.stack.readAddress();
    }
} 