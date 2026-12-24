/**
 * What an adventurer can get better at. The values are the words on screen.
 *
 * Few of them have something that teaches them yet. The others stay at 0.
 */

/** What someone is like. Willpower comes later. Charisma and Luck are left out. */
export enum Attribute {
    Strength = 'Strength',
    Vitality = 'Vitality',
    Agility = 'Agility',
    Dexterity = 'Dexterity',
    Stealth = 'Stealth',
    Perception = 'Perception',
    Intelligence = 'Intelligence',
    Wisdom = 'Wisdom',
}

/** What someone has practised. On screen it is a skill. */
export enum Proficiency {
    Herbalism = 'Herbalism',
    Survival = 'Survival',
    Tracking = 'Tracking',
    Dagger = 'Dagger',
    Sword = 'Sword',
    Shield = 'Shield',
    DualWielding = 'Dual Wielding',
    Bow = 'Bow',
    Spear = 'Spear',
    LightArmor = 'Light Armor',
    HeavyArmor = 'Heavy Armor',
    Fire = 'Fire',
    Ice = 'Ice',
    Earth = 'Earth',
    Air = 'Air',
    Lightning = 'Lightning',
}

export type Stat = Attribute | Proficiency;
