import {BaseBuilding, BuildingID} from "./buildings/common/Building.ts";
import {IronMine} from "./buildings/IronMine.ts";
import {BlackSmith} from "./buildings/BlackSmith.ts";
import {LumberMill} from "./buildings/LumberMill.ts";
import {Apothecary} from "./buildings/Apothecary.ts";
import {HuntersLodge} from "./buildings/HuntersLodge.ts";
import {Tannery} from "./buildings/Tannery.ts";
import {Fletcher} from "./buildings/Fletcher.ts";
import {AdventurersGuild} from "./buildings/AdventurersGuild.ts";
import {Market} from "./buildings/Market.ts";
import {InventoryAccountService} from "../../modules/inventory/inventory.service.ts";
import marketService from "../../modules/market/market.service.ts";
import questService from "../../modules/quests/quest.service.ts";

export class City {
    public citizens_count: number;
    public money: number;

    public buildings: Map<BuildingID, BaseBuilding>;

    public inventory: InventoryAccountService = new InventoryAccountService('City');

    public market: Market;

    constructor(citizens: number, money: number) {
        this.citizens_count = citizens;
        this.money = money;

        this.market = new Market();
        const guild = new AdventurersGuild();

        this.buildings = new Map<BuildingID, BaseBuilding>([
            [BuildingID.LumberMill, new LumberMill()],
            [BuildingID.IronMine, new IronMine()],
            [BuildingID.BlackSmith, new BlackSmith()],
            [BuildingID.Apothecary, new Apothecary()],
            [BuildingID.HuntersLodge, new HuntersLodge()],
            [BuildingID.Tannery, new Tannery()],
            [BuildingID.Fletcher, new Fletcher()],
            [BuildingID.AdventurersGuild, guild],
            [BuildingID.Market, this.market],
        ]);

        marketService.init(this.market);
        questService.init(guild);
    }

    handleTick(tick: number): void {

        // Let every building work before managing things in the city
        this.tickBuildings(tick);
    }

    private tickBuildings(tick: number): void {
        this.buildings.forEach((building) => {
            building.handleTick(this, tick);
        });
    }
}
