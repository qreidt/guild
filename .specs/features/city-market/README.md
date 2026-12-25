# City Market Feature

## Status

Implemented in April 2026. All 11 tasks are complete and logged under `.spec-workflow/specs/city-market/`. Linear: [CQR-36](https://linear.app/cqr/issue/CQR-36/feature-city-market). The [adventurer-progression](../../.cycles/adventurer-progression/plan.md) cycle added the automatic export in December 2026. In the same month the [blacksmith-sells-surplus](../../.cycles/blacksmith-sells-surplus/plan.md) cycle let equipment through and made the Market keep 100 ore.

## Goal

Introduce a single city-wide **Market** building that acts as the canonical sink/source for goods. Production buildings (LumberMill, IronMine, BlackSmith) deliver output to the Market and receive money in return. Other buildings and adventurers can purchase goods from the Market. This is the first concrete step turning the production loop into an actual economy.

## Design decisions

- **Scope**: one `Market` building per city, owned by `City`.
- **Money**: each building and the Market keep their own `money` counters (no unified treasury yet).
- **Pricing**: static — `ItemRegistry[id].value` for both buy and sell sides. No spread, no dynamic pricing.
- **Directions**: sell (producer → market), buy (building/adventurer → market), and export (market → world sink). An export sells everything the Market does not keep for the city, at `ItemRegistry.value * EXPORT_PRICE_MULTIPLIER`. The Market does it by itself when it has less than 200g at the end of its tick, and the player can do it at any time with the "Export stock" button in the Market panel.
- **Kept for the city**: 100 Iron Ore. Only the ore above that leaves, whoever starts the export. Without this the Market exports its ore before the Blacksmith can buy any.
- **Equipment**: traded like any other good, by the count. The Blacksmith sells its surplus here ([ADR 0009](../../../docs/adr/0009-the-blacksmiths-surplus-is-sold-on-the-market.md)). The Apothecary's potions stay off the Market (ADR 0004).
- **Delivery**: producer sell actions (`TransportAction`) delegate to `MarketService.sell`; worker travel ticks are preserved.
- **Buyers**: buildings via `BuyFromMarketAction` (travel ticks), adventurers directly (no tick cost).

## Architecture

```
src/
├── modules/market/
│   ├── common.ts            # Wallet interface, TradeRecord, error classes
│   ├── exportable.ts        # What an export may take, and what stays for the city
│   └── market.service.ts    # MarketService singleton (sell/buy/export)
├── game/city/buildings/
│   ├── Market.ts            # Market extends BaseBuilding, exports when its gold runs low
│   └── actions/
│       └── BuyFromMarketAction.ts
└── components/panels/
    └── MarketPanel.vue      # includes the "Export stock" button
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
marketService.sell(sellerId, sellerWallet, items): void
marketService.buy(buyerId, buyerWallet, items): void
marketService.export(items: Map<ItemID, number>): void
marketService.exportAll(): void
marketService.getExportQuote(items?: Map<ItemID, number>): number
marketService.recentTrades: TradeRecord[]  // ring buffer, cap 20
```

`export` validates stock, routes goods to a write-only `market:export` sink
account via `TransactionService`, credits the market treasury by
`getExportQuote(items)`, and pushes an `'export'` `TradeRecord` with
`counterpartyId: 'world'`. `exportAll` passes it everything in `getStock()` that
`exportable` lets go. `getExportQuote` is the single source of truth for the
multiplier math, and without an argument it quotes what `exportAll` would take. So
the UI label and the actual treasury delta cannot disagree. The button is off when
that quote is zero, for example when only the kept ore is left.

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

- **Only ore is kept back.** `KEPT_FOR_THE_CITY` in `exportable.ts` has one entry. A building that wants to buy something else needs its own.
- **Export price multiplier is neutral.** `EXPORT_PRICE_MULTIPLIER` in `market.service.ts` defaults to `1.0`, meaning export exactly refunds what the market paid producers — it prevents bankruptcy but does not let the market fund structural growth. A real balance pass should tune this below 1.0 in combination with a producer sell price also below 1.0 of buyer cost to create a true spread. Held at 1.0 until there is data to tune against.
- **Export sink is a memory leak.** The `market:export` destination account is write-only and never garbage-collected. Acceptable at prototype scale; a real caravan/trade entity (or a dedicated `takeGoods`-only path on the repository) would replace it.
- **Per-row export with quantity selector.** The MarketPanel exposes one "Export stock" button; a finer affordance (per-good row, quantity field) is explicitly out of scope here. Do not rescope into this iteration.
- Dynamic supply/demand pricing, buy/sell spread.
- Persistence of trade history across reload.
- Market UI polish (charts, filters, pagination).
- Market workers, transport time for the Market itself.
- Migrating per-building wallets to a unified city treasury.
- Trading single pieces of equipment with their own wear. The Blacksmith's gear is held as counts in `stacks`, so it can be sold and exported. The transaction service does not move `instances` yet.

## Relation to buildings-economy spec

This feature supersedes the `TransportAction → building.money` sell flow described in `.specs/features/buildings-economy/README.md`. That spec's "Known implementation gaps" item — *"Sales currently increase `building.money`, while the visible header shows `city.money`"* — is now addressed by routing all sales through a real Market counterparty. The buildings-economy spec remains accurate for everything else (worker/action lifecycle, production recipes, goods catalog).
