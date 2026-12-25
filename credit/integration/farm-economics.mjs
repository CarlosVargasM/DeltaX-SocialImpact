const n=(x,k)=>{if(typeof x!=='number'||!Number.isFinite(x)||x<0)throw new RangeError(k);return x};
export function farmEconomics({areaHa,yieldKgHa,pricePerKg,costPerHa,soldFraction=1,additionalCost=0,source,currency}){
 if(!source||!currency)throw new Error('Source and currency required');
 if([areaHa,yieldKgHa,pricePerKg,costPerHa].some(x=>x==null))return {status:'missing_inputs',source,currency};
 for(const [k,v] of Object.entries({areaHa,yieldKgHa,pricePerKg,costPerHa,soldFraction,additionalCost}))n(v,k);
 if(soldFraction>1)throw new RangeError('soldFraction');
 const productionKg=areaHa*yieldKgHa,soldKg=productionKg*soldFraction,revenue=soldKg*pricePerKg,cost=areaHa*costPerHa+additionalCost,result=revenue-cost;
 return {status:'calculated',source,currency,productionKg,soldKg,revenue,cost,result,margin:revenue?result/revenue:null,breakEvenPrice:soldKg?cost/soldKg:null,breakEvenYield:areaHa*pricePerKg*soldFraction?cost/(areaHa*pricePerKg*soldFraction):null};
}
export function compareMarkets(farm,markets){
 return markets.map(m=>{if(m.pricePerKg==null||m.sellingCostPerKg==null||m.fxToFarmCurrency==null)return {market:m.name,status:'missing_inputs'};
 const price=n(m.pricePerKg,'price')*n(m.fxToFarmCurrency,'fx'),selling=n(m.sellingCostPerKg,'selling cost');
 const base=farmEconomics({...farm,pricePerKg:price,source:m.source});
 if(base.status!=='calculated')return {...base,market:m.name};
 const result=farmEconomics({...farm,pricePerKg:price,additionalCost:(farm.additionalCost??0)+base.soldKg*selling,source:m.source});
 return {...result,market:m.name,netPricePerKg:price-selling};
 });
}
