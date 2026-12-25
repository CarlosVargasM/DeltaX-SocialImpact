export function insuredDebtSchedule({openingPrincipal,months,includeConditional=false}){
 const valid=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
 if(!valid(openingPrincipal)||!Array.isArray(months))throw new RangeError('Invalid debt schedule');
 let balance=openingPrincipal,previous='';
 return months.map(m=>{
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(m.month)||m.month<=previous||![m.principal,m.interest,m.paidIndemnity,m.conditionalIndemnity].every(valid))throw new RangeError('Invalid monthly terms');
 previous=m.month;
 const opening=balance;
 const payment=m.paidIndemnity+(includeConditional?m.conditionalIndemnity:0);
 const reduction=Math.min(balance,payment);balance-=reduction;
 const principal=Math.min(balance,m.principal);balance-=principal;
 return {month:m.month,openingPrincipal:opening,debtReduction:reduction,unallocatedIndemnity:payment-reduction,principal,interest:m.interest,debtService:principal+m.interest,closingPrincipal:balance,producerCashFromIndemnity:0,method:'principal prepayment before scheduled principal; supplied interest unchanged; contractual confirmation required'};
 });
}
