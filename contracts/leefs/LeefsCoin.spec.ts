import { Blockchain, SandboxContract, TreasuryContract } from '@ton-community/sandbox';
import { Cell, toNano, beginCell, Address } from 'ton-core';
import { compile } from '@ton-community/blueprint';

describe('LeefsCoin', () => {
    let code: Cell;
    let blockchain: Blockchain;
    let leefsCoin: SandboxContract;
    let owner: SandboxContract;
    let user: SandboxContract;

    beforeAll(async () => {
        code = await compile('LeefsCoin');
    });

    beforeEach(async () => {
        blockchain = await Blockchain.create();
        owner = await blockchain.treasury('owner');
        user = await blockchain.treasury('user');

        const data = beginCell()
            .storeUint(0, 64) // initial total supply
            .storeRef(beginCell().storeAddress(owner.address).endCell()) // owner address
            .storeRef(beginCell().endCell()) // empty balances dict
            .endCell();

        leefsCoin = blockchain.openContract(
            await blockchain.deployContract({
                code,
                data,
                value: toNano('0.1'),
            })
        );
    });

    it('should mint tokens', async () => {
        const mintAmount = 1000n;
        const mintMessage = beginCell()
            .storeUint(1, 32) // op: mint
            .storeAddress(user.address)
            .storeUint(mintAmount, 64)
            .endCell();

        await owner.send({
            to: leefsCoin.address,
            value: toNano('0.05'),
            body: mintMessage,
        });

        // Check user balance
        const balance = await leefsCoin.get('get_wallet_balance', [{ type: 'slice', cell: beginCell().storeAddress(user.address).endCell() }]);
        expect(balance).toBe(mintAmount);

        // Check total supply
        const totalSupply = await leefsCoin.get('get_total_supply');
        expect(totalSupply).toBe(mintAmount);
    });

    it('should transfer tokens', async () => {
        // First mint some tokens to the user
        const mintAmount = 1000n;
        const mintMessage = beginCell()
            .storeUint(1, 32)
            .storeAddress(user.address)
            .storeUint(mintAmount, 64)
            .endCell();

        await owner.send({
            to: leefsCoin.address,
            value: toNano('0.05'),
            body: mintMessage,
        });

        // Now transfer some tokens
        const transferAmount = 500n;
        const recipient = await blockchain.treasury('recipient');
        const transferMessage = beginCell()
            .storeUint(2, 32) // op: transfer
            .storeAddress(recipient.address)
            .storeUint(transferAmount, 64)
            .endCell();

        await user.send({
            to: leefsCoin.address,
            value: toNano('0.05'),
            body: transferMessage,
        });

        // Check balances
        const userBalance = await leefsCoin.get('get_wallet_balance', [{ type: 'slice', cell: beginCell().storeAddress(user.address).endCell() }]);
        const recipientBalance = await leefsCoin.get('get_wallet_balance', [{ type: 'slice', cell: beginCell().storeAddress(recipient.address).endCell() }]);

        expect(userBalance).toBe(mintAmount - transferAmount);
        expect(recipientBalance).toBe(transferAmount);
    });

    it('should convert coins to LEEFS', async () => {
        const coinAmount = 100n;
        const convertMessage = beginCell()
            .storeUint(3, 32) // op: convert_coins
            .storeAddress(user.address)
            .storeUint(coinAmount, 64)
            .endCell();

        await owner.send({
            to: leefsCoin.address,
            value: toNano('0.05'),
            body: convertMessage,
        });

        // Check user's LEEFS balance
        const balance = await leefsCoin.get('get_wallet_balance', [{ type: 'slice', cell: beginCell().storeAddress(user.address).endCell() }]);
        expect(balance).toBe(coinAmount); // 1:1 conversion rate

        // Check total supply increased
        const totalSupply = await leefsCoin.get('get_total_supply');
        expect(totalSupply).toBe(coinAmount);
    });

    it('should fail when non-owner tries to mint', async () => {
        const mintAmount = 1000n;
        const mintMessage = beginCell()
            .storeUint(1, 32)
            .storeAddress(user.address)
            .storeUint(mintAmount, 64)
            .endCell();

        await user.send({
            to: leefsCoin.address,
            value: toNano('0.05'),
            body: mintMessage,
        });

        // Balance should remain 0
        const balance = await leefsCoin.get('get_wallet_balance', [{ type: 'slice', cell: beginCell().storeAddress(user.address).endCell() }]);
        expect(balance).toBe(0n);
    });
}); 