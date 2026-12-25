const valid=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
export function rankHarvestOptions(options){
 const evaluated=options.map(o=>{
 const fields=['harvestableKg','fieldLossFraction','storageLossFraction','pricePerKg','qualityMultiplier','harvestCost','storageCost','sellingCost','financingCost'];
 const missing=fields.filter(k=>o[k]==null);
 if(missing.length)return {...o,status:'missing_inputs',missing};
 if(fields.some(k=>!valid(o[k]))||o.fieldLossFraction>1||o.storageLossFraction>1)throw new RangeError('Invalid economic input');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(o.harvestDate)||!/^\d{4}-\d{2}-\d{2}$/.test(o.saleDate)||o.saleDate<o.harvestDate)throw new RangeError('Invalid date sequence');
 if(o.agronomicallyFeasible!==true)return {...o,status:o.agronomicallyFeasible===false?'infeasible':'feasibility_unknown'};
 if(!o.currency||!o.source)throw new Error('Currency and provenance required');
 const saleKg=o.harvestableKg*(1-o.fieldLossFraction)*(1-o.storageLossFraction);
 const revenue=saleKg*o.pricePerKg*o.qualityMultiplier;
 const incrementalCost=o.harvestCost+o.storageCost+o.sellingCost+o.financingCost;
 return {...o,status:'calculated',saleKg,revenue,incrementalCost,netValue:revenue-incrementalCost};
 });
 const ranked=evaluated.filter(o=>o.status==='calculated');
 if(new Set(ranked.map(o=>o.currency)).size>1)throw new Error('Normalize currencies before ranking');
 ranked.sort((a,b)=>b.netValue-a.netValue);
 return {ranked,excluded:evaluated.filter(o=>o.status!=='calculated'),best:ranked[0]??null,scope:'conditional scenario comparison; common sunk costs excluded'};
}
