import {evaluateScenario} from '../risk/engine.mjs';
export function evaluateFarmCalendar({economics,scenario,calendar}){
 if(economics.status!=='calculated')return {status:'missing_economics'};
 const keys=['harvestShare','salesShare','costShare'];
 for(const k of keys){if(calendar.some(m=>typeof m[k]!=='number'||!Number.isFinite(m[k])||m[k]<0)||Math.abs(calendar.reduce((s,m)=>s+m[k],0)-1)>1e-8)throw new RangeError(k);}
 if(calendar.some(m=>!Number.isFinite(m.receipts)||m.receipts<0))throw new RangeError('Explicit receipts required');
 const price=economics.soldKg?economics.revenue/economics.soldKg:0;
 const months=calendar.map(m=>({month:m.month,productionKg:economics.productionKg*m.harvestShare,soldKg:economics.soldKg*m.salesShare,pricePerKg:price,agriculturalReceipts:m.receipts,operatingCosts:economics.cost*m.costShare,otherReceipts:m.otherReceipts,householdCosts:m.householdCosts,taxes:m.taxes,capitalCosts:m.capitalCosts,existingDebt:m.existingDebt,proposedDebt:m.proposedDebt}));
 return {status:'calculated',financial:evaluateScenario({...scenario,collectionMode:'explicit',months})};
}
