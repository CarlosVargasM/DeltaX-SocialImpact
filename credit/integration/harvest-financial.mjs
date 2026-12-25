import {rankHarvestOptions} from './harvest-intelligence.mjs';
import {evaluateScenario} from '../risk/engine.mjs';
export function compareHarvestFinancial({options,scenario,maximumFunding=null}){
 const ranked=rankHarvestOptions(options);
 const alternatives=ranked.ranked.map(o=>{
 if(o.currency!==scenario.currency)throw Error('Currency mismatch');
 if(!o.collectionDate||!o.costSchedule)return {...o,financial:null,financialStatus:'missing_schedule'};
 if(o.collectionDate<o.saleDate)throw Error('Collection before sale');
 const harvest=o.harvestDate.slice(0,7),sale=o.saleDate.slice(0,7),collection=o.collectionDate.slice(0,7);
 const months=scenario.months.map(m=>m.month);
 if(![harvest,sale,collection,...Object.keys(o.costSchedule)].every(m=>months.includes(m)))throw Error('Schedule outside horizon');
 const costs=Object.values(o.costSchedule);
 if(costs.some(v=>!Number.isFinite(v)||v<0)||Math.abs(costs.reduce((a,b)=>a+b,0)-o.incrementalCost)>1e-6)throw Error('Cost schedule mismatch');
 const financial=evaluateScenario({...scenario,collectionMode:'explicit',months:scenario.months.map(m=>({...m,productionKg:m.month===harvest?o.saleKg:0,soldKg:m.month===sale?o.saleKg:0,pricePerKg:o.pricePerKg*o.qualityMultiplier,agriculturalReceipts:m.month===collection?o.revenue:0,operatingCosts:m.operatingCosts+(o.costSchedule[m.month]??0)}))});
 return {...o,financial,financialStatus:'calculated',fundingFeasible:maximumFunding===null?null:financial.maximumLiquidityGap<=maximumFunding};
 });
 return {alternatives,excluded:ranked.excluded,highestEconomicValue:alternatives[0]??null,bestWithinFunding:maximumFunding===null?null:alternatives.find(a=>a.fundingFeasible===true)??null,scope:'single crop alternative; common costs supplied separately; inventory expressed as eventual saleable equivalent'};
}
