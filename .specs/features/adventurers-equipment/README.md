# Adventurers And Equipment Feature

## Status

One adventurer works, learns and has traits. The equipment is defined, and nothing uses it yet.

## Goal

Represent recruitable adventurers who can hold items, equip gear, improve over time, and eventually participate in missions and expeditions.

## Current implementation surface

The repository currently contains:

- an `Adventurer` class, and a roster with one Scout, Wren
- the Adventurers panel, and the `adventurers` console command
- skills and attributes that grow with finished work
- 12 personality traits, five of which choose the quests
- enums for ranks, classes, and equipment slots
- an equipment validation model
- abstract base classes for equippable items, weapons, and armor
- concrete iron and wood gear classes

The repository does not currently contain:

- recruitment
- missions beyond gather quests
- combat
- rank progression, which needs the rank tests
- persistence of adventurer state

## Adventurer model

### Rank ladder

- Iron
- Bronze
- Silver
- Gold
- Adamantium
- Platinum

### Classes

- Scout
- Swordsman
- Archer
- Mage
- Tank
- Healer
- Spearman

### Core stats currently modeled

- max health
- current damage
- money

### Attributes

- Strength
- Vitality
- Agility
- Dexterity
- Stealth
- Perception
- Intelligence
- Wisdom

### Skills

The code calls them proficiencies.

- utility: Herbalism, Survival, Tracking
- weapons: Dagger, Sword, Shield, Dual Wielding, Bow, Spear
- armor: Light Armor, Heavy Armor
- magic: Fire, Ice, Earth, Air, Lightning

### How skills and attributes grow

A finished action gives experience, by the ticks it took
([ADR 0008](../../../docs/adr/0008-only-a-finished-action-teaches.md)). The amounts are in
`modules/progression/lessons.ts`:

| Experience per tick | Herbalism | Perception | Wisdom |
|---------------------|-----------|------------|--------|
| Forage              | 10        | 2          | 1      |
| Travel or deliver   | 0         | 0          | 1      |
| Wait                | 0         | 0          | 0      |

- Everyone starts at 0, and level `n` takes 50 × n × n experience. The highest level is 100.
- After a month of 31 days, the default Wren has Herbalism 13, Perception 6 and Wisdom 5.
- Each Herbalism level adds 0.35 points to the chance of finding an herb in a tick, and each
  Perception level adds 0.1. The formula is in `modules/world/forage.ts`.
- Nothing reads Wisdom yet, and nothing teaches the other 21.

### Personality traits

Everyone has two or three, for life, and never both sides of a pair. The rare ones come up a
third as often as the others.

| Common      | Opposite                |
|-------------|-------------------------|
| Curious     | Traditional, rare       |
| Restless    | Patient, common as well |
| Proud       | Humble, rare            |
| Disciplined | Undisciplined, rare     |
| Protective  | Selfish, rare           |
| Loner       | Extrovert, rare         |

Five of them decide which open quest someone claims, in `modules/quests/choice.ts`:

| Trait       | What it looks for              |
|-------------|--------------------------------|
| Proud       | The hardest herb to find       |
| Humble      | The easiest herb to find       |
| Patient     | The longest quest              |
| Selfish     | The best pay for the time      |
| Traditional | What they have done most often |

Each of these scores the open quests from 0 to 1, and the highest sum wins. Ten quests posted
later weigh as much as one trait, so nothing waits forever. Someone without any of the five
claims the oldest quest.

At the default seed, Wren is Loner, Traditional and Restless.

## Inventory and equipment

Each adventurer currently owns:

- an `InventoryAccountService` keyed as `adventurer:{id}` (migrated from legacy `Inventory` in PR #1)
- an equipment map keyed by slot

Slots:

- Head
- Chest
- Pants
- Gloves
- Boots
- FirstArm
- SecondArm

## Equipment rules already expressed in code

- armor slots only accept armor
- armor pieces must match the slot-specific armor type
- first arm accepts weapons
- second arm rejects most armor except shields
- second arm allows only dual-wield-compatible weapons
- equipping a slot replaces and returns the previously equipped item

## Equipment catalog already defined

### Weapons

- Wood Bow
- Reinforced Wood Bow
- Wood Staff
- Iron Sword
- Iron Dagger
- Iron Spear

### Armor

- Iron Helmet
- Iron Plate
- Iron Mail
- Iron Pants
- Iron Boot
- Iron Gauntlet
- Leather Helmet
- Leather Chest
- Leather Pants
- Leather Boot
- Leather Glove
- Wood Shield
- Reinforced Wood Shield
- Iron Shield

## Durability model

Equippable items already encode:

- current wear
- max durability
- a degradation multiplier

The intent is for item effectiveness to decay with wear:

- linearly up to a threshold
- then more sharply after the threshold

## Item module location

All equipment classes now live in `src/modules/items/`:

- `modules/items/id.ts` — `ItemID` enum
- `modules/items/item.ts` — `Item`, `ItemInstance`, `EquippableItem` base classes
- `modules/items/registry.ts` — `ItemRegistry` (ItemID → constructor)
- `modules/items/values/weapons.ts` — concrete weapon classes + `WeaponType`, `WeaponID`
- `modules/items/values/armor.ts` — concrete armor classes + `ArmorType`, `ArmorID`

## Known implementation gaps

- There is no combat, no loadout screen, and no way for equipment to get from a building to an adventurer.
- Seven traits change nothing yet: Curious, Restless, Disciplined, Undisciplined, Protective, Loner and Extrovert.
- `damage_value` and `armor_value` are stored properties set in the constructor rather than getters, so they do not update when wear increases.

## Design intent from notes

The design notes indicate that adventurers are expected to become the main downstream consumer of crafted gear and the main actors in missions, adventures, and zone exploration.
