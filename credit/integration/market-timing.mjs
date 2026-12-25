export function historicalMarketTiming(series){
 if(!series.source||!series.currency||!series.unit||!series.marketLevel)throw Error('Missing provenance');
 const seen=new Set(),years=new Map();
 for(const o of series.observations){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(o.period)||!Number.isFinite(o.price)||o.price<=0||seen.has(o.period))throw Error('Invalid or duplicate observation');
 seen.add(o.period);const y=o.period.slice(0,4),m=Number(o.period.slice(5));if(!years.has(y))years.set(y,new Map());years.get(y).set(m,o.price);
 }
 const transitions=[];
 for(let m=1;m<=12;m++){const changes=[];for(const [y,months] of years){const next=m===12?years.get(String(Number(y)+1))?.get(1):months.get(m+1);const current=months.get(m);if(current!==undefined&&next!==undefined)changes.push({year:y,returnFraction:next/current-1});}
 transitions.push({fromMonth:m,toMonth:m===12?1:m+1,sampleCount:changes.length,meanChange:changes.length?changes.reduce((s,x)=>s+x.returnFraction,0)/changes.length:null,positiveFraction:changes.length?changes.filter(x=>x.returnFraction>0).length/changes.length:null,changes});}
 return {source:series.source,currency:series.currency,unit:series.unit,marketLevel:series.marketLevel,sourceStatus:series.status??null,observations:seen.size,transitions,scope:'descriptive historical changes, not forecast or causal attribution'};
}
