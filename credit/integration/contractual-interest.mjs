export function recalculateContractualInterest({openingPrincipal,months,method,source,includeConditional=false}){
 const valid=x=>Number.isFinite(x)&&x>=0;
 if(!source||!valid(openingPrincipal)||!Array.isArray(months)||!['opening_balance','post_indemnity_balance'].includes(method))return {status:'missing_contract_terms'};
 let balance=openingPrincipal;const rows=[];
 for(const m of months){
  if(![m.periodicRate,m.principal,m.paidIndemnity,m.conditionalIndemnity].every(valid))return {status:'invalid_terms'};
  const opening=balance,indemnity=Math.min(balance,m.paidIndemnity+(includeConditional?m.conditionalIndemnity:0));
  balance-=indemnity;
  const interest=(method==='opening_balance'?opening:balance)*m.periodicRate;
  const principal=Math.min(balance,m.principal);balance-=principal;
  rows.push({month:m.month,openingPrincipal:opening,debtReduction:indemnity,interest,principal,debtService:principal+interest,closingPrincipal:balance});
 }
 return {status:'scenario',method,source,rows};
}
