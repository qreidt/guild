import {ItemID} from "./id.ts";
import type {IItem} from "./item.ts";
import Goods from "./values/goods.ts";
import Weapons from "./values/weapons.ts";
import Armors from "./values/armor.ts";


// Registry maps enum → constructor
export const ItemRegistry: Record<ItemID, IItem> = {
    // Goods
    [ItemID.Lumber]: Goods.Lumber,
    [ItemID.WoodPlank]: Goods.WoodPlank,
    [ItemID.IronOre]: Goods.IronOre,
    [ItemID.IronIngot]: Goods.IronIngot,

    // Weapons
    [ItemID.WoodBow]: Weapons.WoodBow,
    [ItemID.ReinforcedWoodBow]: Weapons.ReinforcedWoodBow,
    [ItemID.WoodStaff]: Weapons.WoodStaff,
    [ItemID.IronSword]: Weapons.IronSword,
    [ItemID.IronDagger]: Weapons.IronDagger,
    [ItemID.IronSpear]: Weapons.IronSpear,

    // Armors
    [ItemID.IronShield]: Armors.IronShield,
    [ItemID.IronHelmet]: Armors.IronHelmet,
    [ItemID.IronPlate]: Armors.IronPlate,
    [ItemID.IronMail]: Armors.IronMail,
    [ItemID.IronGauntlet]: Armors.IronGauntlet,
    [ItemID.IronPants]: Armors.IronPants,
    [ItemID.IronBoots]: Armors.IronBoots,
    [ItemID.ReinforcedWoodShield]: Armors.ReinforcedWoodShield,
    [ItemID.LeatherHelmet]: Armors.LeatherHelmet,
    [ItemID.LeatherChest]: Armors.LeatherChest,
    [ItemID.LeatherPants]: Armors.LeatherPants,
    [ItemID.LeatherBoots]: Armors.LeatherBoots,
    [ItemID.LeatherGlove]: Armors.LeatherGlove,
    [ItemID.WoodShield]: Armors.WoodShield,

    // Herbs
    [ItemID.Greycap]: Goods.Greycap,
    [ItemID.Stonemoss]: Goods.Stonemoss,
    [ItemID.Thistlewort]: Goods.Thistlewort,
    [ItemID.Hollowreed]: Goods.Hollowreed,
    [ItemID.Bloodroot]: Goods.Bloodroot,
    [ItemID.Manabloom]: Goods.Manabloom,
    [ItemID.Sunleaf]: Goods.Sunleaf,
    [ItemID.Oxroot]: Goods.Oxroot,
    [ItemID.Bitterleaf]: Goods.Bitterleaf,
    [ItemID.Ashcap]: Goods.Ashcap,
    [ItemID.Coldmint]: Goods.Coldmint,
    [ItemID.Sourberry]: Goods.Sourberry,
    [ItemID.Copperfern]: Goods.Copperfern,
    [ItemID.Duskbloom]: Goods.Duskbloom,
    [ItemID.Gallnut]: Goods.Gallnut,
    [ItemID.Mirebloom]: Goods.Mirebloom,
    [ItemID.Witchhazel]: Goods.Witchhazel,
    [ItemID.IronbarkMoss]: Goods.IronbarkMoss,
    [ItemID.Bloodcap]: Goods.Bloodcap,
    [ItemID.Foxglove]: Goods.Foxglove,
    [ItemID.Moonwort]: Goods.Moonwort,
    [ItemID.Nightshade]: Goods.Nightshade,
    [ItemID.Emberfruit]: Goods.Emberfruit,
    [ItemID.Amberseed]: Goods.Amberseed,
    [ItemID.Frostcap]: Goods.Frostcap,
    [ItemID.Ghostcap]: Goods.Ghostcap,
    [ItemID.Glowspore]: Goods.Glowspore,
    [ItemID.Cryptbloom]: Goods.Cryptbloom,
    [ItemID.Starbloom]: Goods.Starbloom,
    [ItemID.Silverleaf]: Goods.Silverleaf,
    [ItemID.Heartsap]: Goods.Heartsap,
    [ItemID.Emberheart]: Goods.Emberheart,
    [ItemID.Kingsroot]: Goods.Kingsroot,

    // Everyday ingredients
    [ItemID.Kelp]: Goods.Kelp,
    [ItemID.Mint]: Goods.Mint,
    [ItemID.CarrageenMoss]: Goods.CarrageenMoss,
    [ItemID.WillowBark]: Goods.WillowBark,
    [ItemID.SphagnumMoss]: Goods.SphagnumMoss,
    [ItemID.PineResin]: Goods.PineResin,
    [ItemID.ValerianRoot]: Goods.ValerianRoot,
    [ItemID.Sulfur]: Goods.Sulfur,

    // Prey
    [ItemID.Rabbit]: Goods.Rabbit,
    [ItemID.Pheasant]: Goods.Pheasant,
    [ItemID.Fox]: Goods.Fox,
    [ItemID.Deer]: Goods.Deer,

    // What prey gives
    [ItemID.Meat]: Goods.Meat,
    [ItemID.RabbitPelt]: Goods.RabbitPelt,
    [ItemID.FoxPelt]: Goods.FoxPelt,
    [ItemID.DeerPelt]: Goods.DeerPelt,
    [ItemID.Feather]: Goods.Feather,
    [ItemID.Antler]: Goods.Antler,

    // What the workshops make of it
    [ItemID.Leather]: Goods.Leather,
    [ItemID.Arrow]: Goods.Arrow,

    // Everyday goods
    [ItemID.KelpSoap]: Goods.KelpSoap,
    [ItemID.CoughSyrup]: Goods.CoughSyrup,
    [ItemID.WillowBarkTea]: Goods.WillowBarkTea,
    [ItemID.MossBandage]: Goods.MossBandage,
    [ItemID.PineBalm]: Goods.PineBalm,
    [ItemID.SleepingDraught]: Goods.SleepingDraught,
    [ItemID.SulfurOintment]: Goods.SulfurOintment,

    // Potions
    [ItemID.HealthPotion]: Goods.HealthPotion,
    [ItemID.ManaPotion]: Goods.ManaPotion,
} as const;