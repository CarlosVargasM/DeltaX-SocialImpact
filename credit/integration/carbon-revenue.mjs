export function carbonRevenue({annual,currency,source}){
 if(!Array.isArray(annual)||!currency||!source)return {status:'missing_inputs'};
 const valid=x=>Number.isFinite(x)&&x>=0;
 const rows=[];
 for(const [i,y] of annual.entries()){
  if(!Number.isInteger(y.year)||(i&&y.year!==annual[i-1].year+1))return {status:'invalid_years'};
  const potential=valid(y.potentialCredits)&&valid(y.scenarioPrice)?y.potentialCredits*y.scenarioPrice:null;
  const realized=valid(y.soldCredits)&&valid(y.realizedPrice)?y.soldCredits*y.realizedPrice:null;
  const receipts=valid(y.actualReceipts)?y.actualReceipts:null;
  rows.push({year:y.year,netCO2e:y.netCO2e??null,potentialCredits:y.potentialCredits??null,issuedCredits:y.issuedCredits??null,soldCredits:y.soldCredits??null,potentialRevenue:potential,realizedSales:realized,actualReceipts:receipts,currency,source});
 }
 return {status:'scenario',annual:rows,operationalApproval:false};
}
