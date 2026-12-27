# The Blacksmith's surplus is sold on the Market

The Blacksmith keeps a baseline of every product and sells what it makes above that to
the Market. The Market exports it with the rest of its stock. Equipment is now traded
like any other good.

**Why.** Nobody in the city buys gear yet. The Blacksmith used to make a fixed number of
each product and stop. Both smiths were idle from the tenth day, and there was no gold
to buy ore with.

**Why the export has to take equipment too.** The Market pays for the gear with the same
gold it needs for everybody else. When it could buy equipment and not export it, its gold
fell to 5g in the first month. After that nobody could sell, the Apothecary posted no
quests, and adventurers had nothing to do.

**Why ADR 0004 still stands.** It keeps the Apothecary's potions off the Market, because
adventurers are meant to buy those from the Apothecary directly. This decision is about
the Blacksmith only and is no argument for selling potions. The Blacksmith never sells
its baseline, so there is gear in the city for adventurers once they can buy some.

## Consequences

The Market starts with a reserve of 100 iron ore. Otherwise it would export the ore the
Blacksmith is about to buy. The amount is in `modules/market/exportable.ts`. The player can
change the reserve of every item, and reserves that are too high keep the Market from getting
its gold back (ADR 0011).

Only gear that is counted can be traded. The Blacksmith's is. A single piece with its own
wear, such as one an adventurer has used, still cannot go through the Market.

The Blacksmith earns more than it spends, about 440g a month, and nothing in the city
takes that gold yet.

When adventurers can buy gear, somebody has to decide whether they buy from the
Blacksmith's baseline or from the Market. This record does not settle that.
