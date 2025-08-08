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
} from 'ton-core';

export type LeefsCoinConfig = {
    owner: Address;
    totalSupply: bigint;
};

export class LeefsCoin implements Contract {
    constructor(
        readonly address: Address,
        readonly init?: { code: Cell; data: Cell }
    ) {}

    static createFromConfig(config: LeefsCoinConfig, code: Cell) {
        const data = beginCell()
            .storeUint(config.totalSupply, 64)
            .storeRef(beginCell().storeAddress(config.owner).endCell())
            .storeRef(beginCell().endCell())
            .endCell();

        const init = { code, data };
        const address = contractAddress(0, init);
        return new LeefsCoin(address, init);
    }

    async sendDeploy(provider: ContractProvider, via: Sender, value: bigint) {
        await provider.internal(via, {
            value,
            sendMode: SendMode.PAY_GAS_SEPARATELY,
            body: beginCell().endCell(),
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

    async verifyContractData(provider: ContractProvider) {
        try {
            const { stack } = await provider.get('get_total_supply', []);
            const totalSupply = stack.readBigNumber();
            console.log('Contract verification - Total supply:', totalSupply.toString());
            return true;
        } catch (error) {
            console.error('Contract verification failed:', error);
            return false;
        }
    }

    async getBalance(provider: ContractProvider, address: Address) {
        console.log('Attempting to get balance for address:', address.toString());
        
        // First verify the contract's data structure
        const isValid = await this.verifyContractData(provider);
        if (!isValid) {
            throw new Error('Contract data structure verification failed');
        }
        
        try {
            const result = await provider.get('get_wallet_balance', [
                { type: 'slice', cell: beginCell().storeAddress(address).endCell() }
            ]);
            return result.stack.readBigNumber();
        } catch (error) {
            console.error('Error in getBalance:', error);
            throw error;
        }
    }

    async getTotalSupply(provider: ContractProvider) {
        const result = await provider.get('get_total_supply', []);
        return result.stack.readBigNumber();
    }

    async getOwner(provider: ContractProvider): Promise<Address> {
        const result = await provider.get('get_owner', []);
        return result.stack.readAddress();
    }

    async isOwner(provider: ContractProvider, address: Address): Promise<boolean> {
        try {
            const owner = await this.getOwner(provider);
            console.log('Contract owner:', owner.toString());
            console.log('Checking address:', address.toString());
            return owner.equals(address);
        } catch (error) {
            console.error('Error checking ownership:', error);
            return false;
        }
    }

    async mintInitialTokens(
        provider: ContractProvider,
        via: Sender,
        opts: {
            toAddress: Address;
            amount: bigint;
        }
    ) {
        console.log('Attempting to mint initial tokens...');
        const isOwnerResult = await this.isOwner(provider, via.address!);
        if (!isOwnerResult) {
            throw new Error('Only the owner can mint tokens');
        }

        console.log('Minting tokens to:', opts.toAddress.toString());
        console.log('Amount:', opts.amount.toString());
        
        await this.sendMint(provider, via, {
            toAddress: opts.toAddress,
            amount: opts.amount
        });
    }
} 