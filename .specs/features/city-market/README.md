# City Market Feature

## Status

Implemented in April 2026. All 11 tasks are complete and logged under `.spec-workflow/specs/city-market/`. Linear: [CQR-36](https://linear.app/cqr/issue/CQR-36/feature-city-market). The [adventurer-progression](../../.cycles/adventurer-progression/plan.md) cycle added the automatic export in December 2026. In the same month the [blacksmith-sells-surplus](../../.cycles/blacksmith-sells-surplus/plan.md) cycle let equipment through and made the Market keep 100 ore. [CQR-288](https://linear.app/cqr/issue/CQR-288) then took the export button and the recent trades out of the panel, and [CQR-290](https://linear.app/cqr/issue/CQR-290) let the player set what the Market keeps.

## Goal

Introduce a single city-wide **Market** building that acts as the canonical sink/source for goods. Production buildings (LumberMill, IronMine, BlackSmith) deliver output to the Market and receive money in return. Other buildings and adventurers can purchase goods from the Market. This is the first concrete step turning the production loop into an actual economy.

## Design decisions

- **Scope**: one `Market` building per city, owned by `City`.
- **Money**: each building and the Market keep their own `money` counters (no unified treasury yet).
- **Pricing**: static — `ItemRegistry[id].value` for both buy and sell sides. No spread, no dynamic pricing.
- **Directions**: sell (producer → market), buy (building/adventurer → market), and export (market → world sink). An export sells everything above the reserves, at `ItemRegistry.value * EXPORT_PRICE_MULTIPLIER`. The Market does it by itself when it has less than 200g at the end of its tick. The player cannot start one.
- **Reserves**: how much of each item an export leaves in the Market. They start at 100 for Iron Ore, 40 for Wood Plank, 24 for Feather, 12 for Rabbit Pelt and 4 each for Deer Pelt and Antler, and at 0 for everything else. Without them the Market exports these before the Blacksmith, the Tannery and the Fletcher can buy any. The player sets them in the "Keep" column of the Market panel, to any whole number from 0 up. A reserve only holds back exports, so buyers can still take from it.
- **Warning**: the panel warns when the Market has less than 200g and nothing above its reserves. It never breaks a reserve to get gold, so high reserves can freeze the city ([ADR 0011](../../../docs/adr/0011-the-player-may-freeze-the-economy.md)).
- **Equipment**: traded like any other good, by the count. The Blacksmith sells its surplus here ([ADR 0009](../../../docs/adr/0009-the-blacksmiths-surplus-is-sold-on-the-market.md)). The Apothecary's potions stay off the Market (ADR 0004).
- **Delivery**: producer sell actions (`TransportAction`) delegate to `MarketService.sell`; worker travel ticks are preserved.
- **Buyers**: buildings via `BuyFromMarketAction` (travel ticks), adventurers directly (no tick cost).

## Architecture

```
src/
├── modules/market/
│   ├── common.ts            # Wallet interface, TradeRecord, error classes
│   ├── exportable.ts        # What an export may take, the starting reserves, and when to warn
│   └── market.service.ts    # MarketService singleton (sell/buy/export)
├── game/city/buildings/
│   ├── Market.ts            # Market extends BaseBuilding, exports when its gold runs low
│   └── actions/
│       └── BuyFromMarketAction.ts
└── components/panels/
    ├── MarketPanel.vue      # the stock with prices, the warning, and a line about the export
    └── KeepField.vue        # the number field for a reserve
```

All goods movement goes through `TransactionService.createTransaction` / `commitTransaction`. `MarketService` never imports `BaseBuilding` or `Adventurer` directly — callers pass a `Wallet` adapter.

## Key interfaces

```typescript
// src/modules/market/common.ts
interface Wallet {
  get(): number;
  add(n: number): void; // throws MarketInsufficientFundsError if would go negative
}

type TradeRecord = {
  tick: number;
  side: 'buy' | 'sell' | 'export';
  counterpartyId: string;
  items: Map<ItemID, number>;
  total: number;
};
```

```typescript
// src/modules/market/market.service.ts (singleton)
marketService.getStock(): Map<ItemID, number>
marketService.getPrice(id: ItemID): number
marketService.getReserve(id: ItemID): number
marketService.setReserve(id: ItemID, amount: number): void
marketService.cannotRaiseGold(): boolean  // the panel's warning
marketService.sell(sellerId, sellerWallet, items): void
marketService.buy(buyerId, buyerWallet, items): void
marketService.export(items: Map<ItemID, number>): void
marketService.exportAll(): void
marketService.recentTrades: TradeRecord[]  // ring buffer, cap 20, printed by the console's `market` command
```

`export` validates stock, routes goods to a write-only `market:export` sink
account via `TransactionService`, credits the market treasury with the price of
the goods, and pushes an `'export'` `TradeRecord` with `counterpartyId: 'world'`.
`exportAll` passes it everything in `getStock()` that `exportable` lets go. When
that is nothing, for example when only the reserves are left, `export` does nothing. The reserves are
in `Market.reserves`, and `STARTING_RESERVES` in `exportable.ts` fills them.

## Files changed from prior spec

| File                                            | Change                                               |
|-------------------------------------------------|------------------------------------------------------|
| `src/modules/inventory/inventory.repository.ts` | Fix `validateLedger` forEach early-return bug        |
| `src/modules/inventory/common.ts`               | Add `'market'` to `BuildingID`/`InventoryID`         |
| `src/game/city/City.ts`                         | Instantiate Market, call `marketService.init`        |
| `src/game/city/buildings/common/Action.ts`      | `TransportAction.finished()` → `MarketService.sell`  |
| `src/game/city/buildings/BlackSmith.ts`         | Add `BuyFromMarketAction` branch                     |
| `src/components/left-menu/BuildingsList.vue`    | Add Market entry                                     |
| `src/App.vue`                                   | Wire Market panel + reactive wrapping                |
| `src/game/adventurer/Adventurer.ts`             | Add temporary `buyFromMarket`/`sellToMarket` methods |

## Error handling

- `MarketInsufficientFundsError` — thrown when Market cannot pay a seller, or a buyer cannot cover the total. No partial mutations.
- `MarketInsufficientStockError` — thrown when Market stock is insufficient for a buy. No partial mutations.
- All errors caught at the action level (`TransportAction`, `BuyFromMarketAction`) and logged as warnings so the game loop never crashes.

## Known gaps / out of scope for this iteration

- **Only what a building buys has a reserve at the start**, in `STARTING_RESERVES` in `exportable.ts`. A building that wants to buy something else needs its own entry. A test keeps all of them together well below the 1,000g the Market starts with.
- **The warning only shows in the Market panel.** Nothing tells a player who has another panel open.
- **Reserves are lost on reload**, like everything else in the game.
- **Export price multiplier is neutral.** `EXPORT_PRICE_MULTIPLIER` in `market.service.ts` defaults to `1.0`, meaning export exactly refunds what the market paid producers — it prevents bankruptcy but does not let the market fund structural growth. A real balance pass should tune this below 1.0 in combination with a producer sell price also below 1.0 of buyer cost to create a true spread. Held at 1.0 until there is data to tune against.
- **Export sink is a memory leak.** The `market:export` destination account is write-only and never garbage-collected. Acceptable at prototype scale; a real caravan/trade entity (or a dedicated `takeGoods`-only path on the repository) would replace it.
- Dynamic supply/demand pricing, buy/sell spread.
- Persistence of trade history across reload.
- Market UI polish (charts, filters, pagination).
- Market workers, transport time for the Market itself.
- Migrating per-building wallets to a unified city treasury.
- Trading single pieces of equipment with their own wear. The Blacksmith's gear is held as counts in `stacks`, so it can be sold and exported. The transaction service does not move `instances` yet.

## Relation to buildings-economy spec

This feature supersedes the `TransportAction → building.money` sell flow described in `.specs/features/buildings-economy/README.md`. That spec's "Known implementation gaps" item — *"Sales currently increase `building.money`, while the visible header shows `city.money`"* — is now addressed by routing all sales through a real Market counterparty. The buildings-economy spec remains accurate for everything else (worker/action lifecycle, production recipes, goods catalog).
