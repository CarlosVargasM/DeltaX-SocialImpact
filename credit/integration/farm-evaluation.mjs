import {farmEconomics} from './farm-economics.mjs';
// territory: row of the DeltaX-MRV master. evidence: reviewed file of that territory in ./evidence.
export function evaluateCrop(territory,evidence,{crop,areaHa=null,yieldKgHa=null,pricePerKg=null,costPerHa=null,source,currency='USD'}){
 if(territory?.id!==evidence?.territoryId)throw new Error('Evidence belongs to another territory');
 if(!evidence.activities.includes(crop))throw new Error('Crop not listed for the territory');
 return {territoryId:territory.id,crop,reportedTerritoryAreaHa:territory.reported_area_ha??null,harvestMonths:crop==='Café'?evidence.agronomy.harvestMonths:null,inputs:{areaHa,yieldKgHa,pricePerKg,costPerHa},economics:farmEconomics({areaHa,yieldKgHa,pricePerKg,costPerHa,source,currency}),missing:Object.entries({areaHa,yieldKgHa,pricePerKg,costPerHa}).filter(([,v])=>v===null).map(([k])=>k)};
}
