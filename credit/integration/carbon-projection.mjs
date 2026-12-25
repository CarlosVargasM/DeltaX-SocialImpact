const pools=['aboveground','belowground','deadwood','litter','soil'];
export function projectCarbon({openingStocks,years,source}){
 const valid=x=>Number.isFinite(x)&&x>=0;
 if(!source||!openingStocks||!pools.every(k=>valid(openingStocks[k]))||!Array.isArray(years)||!years.length)return {status:'missing_inputs',annual:[]};
 let stocks={...openingStocks},cumulative=0;const annual=[];
 for(const [i,y] of years.entries()){
  if(!Number.isInteger(y.year)||(i&&y.year!==years[i-1].year+1)||!y.closingStocks||!pools.every(k=>valid(y.closingStocks[k]))||!valid(y.otherEmissionsCO2e)||!y.modelSource)return {status:'incomplete_scenario',annual,cumulativeNetCO2e:null};
  const stockChangeC=pools.reduce((s,k)=>s+y.closingStocks[k]-stocks[k],0);
  const netCO2e=stockChangeC*44/12-y.otherEmissionsCO2e;cumulative+=netCO2e;
  annual.push({year:y.year,stockChangeC,netCO2e,cumulativeNetCO2e:cumulative,closingStocks:{...y.closingStocks},potentialCredits:null,issuedCredits:null,soldCredits:null,modelSource:y.modelSource});
  stocks={...y.closingStocks};
 }
 return {status:'scenario',annual,cumulativeNetCO2e:cumulative,source,operationalApproval:false,units:{stocks:'tC',net:'tCO2e'},boundary:'stock change plus emissions not already represented by stock losses'};
}
