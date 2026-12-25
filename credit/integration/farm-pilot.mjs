import {farmEconomics} from './farm-economics.mjs';
export function evaluatePilotCrop(pilot,{crop,areaHa=null,yieldKgHa=null,pricePerKg=null,costPerHa=null,source,currency='USD'}){
 if(!pilot.identity.activities.includes(crop))throw new Error('Crop not listed in pilot');
 return {territoryId:pilot.territoryId,crop,reportedTerritoryAreaHa:pilot.identity.reportedAreaHa,candidateTerritoryAreaHa:pilot.territorial.candidateAreaHa,harvestMonths:crop==='Café'?pilot.agronomy.harvestMonths:null,inputs:{areaHa,yieldKgHa,pricePerKg,costPerHa},economics:farmEconomics({areaHa,yieldKgHa,pricePerKg,costPerHa,source,currency}),missing:Object.entries({areaHa,yieldKgHa,pricePerKg,costPerHa}).filter(([,v])=>v===null).map(([k])=>k)};
}
