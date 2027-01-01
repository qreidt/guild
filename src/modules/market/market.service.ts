import { reactive } from 'vue';
import { ItemRegistry } from '../items/registry.ts';
import type { ItemID } from '../items/id.ts';
import transactionService from '../inventory/transaction.service.ts';
import inventoryRepository from '../inventory/inventory.repository.ts';
import { BuildingID } from '../../game/city/buildings/common/Building.ts';
import gameController from '../../game/controllers/GameController.ts';
import {
    MarketInsufficientFundsError,
    MarketInsufficientStockError,
    type TradeRecord,
    type Wallet,
} from './common.ts';
import { cannotRaiseGold, exportable } from './exportable.ts';
import type { Market } from '../../game/city/buildings/Market.ts';

const TRADE_RING_BUFFER_CAP = 20;

// Tunable: <1.0 creates a real market spread (market recovers less than it paid).
// 1.0 is neutral — export exactly refunds the cost of the stock at registry value.
const EXPORT_PRICE_MULTIPLIER = 1.0;

// Write-only inventory account used as the destination for exported goods.
// Nothing ever reads from it; it is an accepted in-memory leak at prototype scale.
// A real caravan/trade entity would replace this sink later.
const EXPORT_SINK_ID = 'market:export';

class MarketService {
    private market: Market | null = null;

    public readonly recentTrades: TradeRecord[] = [];

    public init(market: Market): void {
        this.market = market;
    }

    /** No Market and no trades, for a new game. */
    public reset(): void {
        this.market = null;
        this.recentTrades.length = 0;
    }

    public getStock(): Map<ItemID, number> {
        return this.market!.inventory.getCountByGoodId();
    }

    public getPrice(itemId: ItemID): number {
        return ItemRegistry[itemId].value;
    }

    /** How much of an item an export leaves in the Market. */
    public getReserve(itemId: ItemID): number {
        return this.market!.reserves.get(itemId) ?? 0;
    }

    /** `amount` is a whole number from 0 up. The next export goes by it. */
    public setReserve(itemId: ItemID, amount: number): void {
        this.market!.reserves.set(itemId, amount);
    }

    /** Whether the reserves stop the Market from getting the gold it needs. */
    public cannotRaiseGold(): boolean {
        return cannotRaiseGold(this.market!.money, this.getStock(), this.market!.reserves);
    }

    /**
     * Sell items from a seller to the market.
     * Goods move from sellerId's inventory to market's inventory.
     * Market pays the seller.
     */
    public sell(sellerId: string, sellerWallet: Wallet, items: Map<ItemID, number>): void {
        const total = this.computeTotal(items);

        if (this.market!.money < total) {
            throw new MarketInsufficientFundsError(
                `Market cannot pay ${total}g to seller '${sellerId}' (has ${this.market!.money}g)`
            );
        }

        const txId = transactionService.createTransaction(
            sellerId,
            BuildingID.Market,
            { stacks: items },
            { stacks: items },
        );
        transactionService.commitTransaction(txId);

        this.market!.money -= total;
        sellerWallet.add(total);

        this.pushTrade({
            tick: gameController.tick,
            side: 'sell',
            counterpartyId: sellerId,
            items,
            total,
        });
    }

    /**
     * Buy items from the market for a buyer.
     * Goods move from market's inventory to buyerId's inventory.
     * Buyer pays the market.
     */
    public buy(buyerId: string, buyerWallet: Wallet, items: Map<ItemID, number>): void {
        if (!inventoryRepository.validateLedger(BuildingID.Market, items)) {
            throw new MarketInsufficientStockError(
                `Market has insufficient stock for buyer '${buyerId}'`
            );
        }

        const total = this.computeTotal(items);

        if (buyerWallet.get() < total) {
            throw new MarketInsufficientFundsError(
                `Buyer '${buyerId}' cannot pay ${total}g (has ${buyerWallet.get()}g)`
            );
        }

        const txId = transactionService.createTransaction(
            BuildingID.Market,
            buyerId,
            { stacks: items },
            { stacks: items },
        );
        transactionService.commitTransaction(txId);

        buyerWallet.add(-total);
        this.market!.money += total;

        this.pushTrade({
            tick: gameController.tick,
            side: 'buy',
            counterpartyId: buyerId,
            items,
            total,
        });
    }

    /**
     * Export items out of the world for gold.
     * Goods move from the Market's inventory to a write-only sink account,
     * and the Market's treasury is credited with their price.
     *
     * This is the third trade direction (sell, buy, export) and is the main
     * lever that keeps the market economy solvent — producers sell into the
     * market, and export converts piled-up stock back into liquidity.
     *
     * Equipment leaves too. The Blacksmith makes it by the count, so the Market
     * holds it in `stacks`. Single pieces with their own wear cannot go through
     * here, because the transaction service does not move `instances` yet.
     */
    public export(items: Map<ItemID, number>): void {
        if (items.size === 0) return;

        if (!inventoryRepository.validateLedger(BuildingID.Market, items)) {
            throw new MarketInsufficientStockError(
                `Market has insufficient stock for export`
            );
        }

        const total = Math.floor(this.computeTotal(items) * EXPORT_PRICE_MULTIPLIER);

        const txId = transactionService.createTransaction(
            BuildingID.Market,
            EXPORT_SINK_ID,
            { stacks: items },
            { stacks: items },
        );
        transactionService.commitTransaction(txId);

        this.market!.money += total;

        this.pushTrade({
            tick: gameController.tick,
            side: 'export',
            counterpartyId: 'world',
            items,
            total,
        });
    }

    /**
     * Export everything above the reserves, in one shot.
     */
    public exportAll(): void {
        this.export(exportable(this.getStock(), this.market!.reserves));
    }

    private computeTotal(items: Map<ItemID, number>): number {
        let total = 0;
        for (const [itemId, qty] of items) {
            total += ItemRegistry[itemId].value * qty;
        }
        return total;
    }

    private pushTrade(record: TradeRecord): void {
        if (this.recentTrades.length >= TRADE_RING_BUFFER_CAP) {
            this.recentTrades.shift();
        }
        this.recentTrades.push(record);
    }
}

// Reactive singleton: writes to the Market's money and reserves go through the shared reactive
// Market instance, so an open Market panel re-renders instead of staying frozen.
export default reactive(new MarketService()) as MarketService;
