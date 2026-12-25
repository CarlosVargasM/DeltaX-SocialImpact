const valid=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
export function insurancePremium({areaHa,basePerHa,rate,subsidyAmount=null}){
 const gross=[areaHa,basePerHa,rate].every(valid)?areaHa*basePerHa*rate:null;
 if(subsidyAmount!==null&&(!valid(subsidyAmount)||(gross!==null&&subsidyAmount>gross)))throw new RangeError('Invalid subsidy');
 return {gross,producerPremium:gross===null||subsidyAmount===null?null:gross-subsidyAmount};
}
export function insuranceCashFlow(months,{premium=null,premiumPeriod=null,premiumAlreadyIncluded=false,indemnities=[]}={}){
 if(premium!==null&&!valid(premium))throw new RangeError('Invalid premium');
 if(premium!==null&&!premiumAlreadyIncluded&&!months.some(m=>m.period===premiumPeriod))throw new RangeError('Missing premium period');
 for(const i of indemnities)if(!valid(i.amount)||!['paid','scenario'].includes(i.status)||!months.some(m=>m.period===i.period))throw new RangeError('Invalid indemnity');
 return months.map(m=>{
 const paid=indemnities.filter(i=>i.period===m.period&&i.status==='paid').reduce((s,i)=>s+i.amount,0);
 const conditional=indemnities.filter(i=>i.period===m.period&&i.status==='scenario').reduce((s,i)=>s+i.amount,0);
 const expense=premiumAlreadyIncluded?0:premium===null?null:m.period===premiumPeriod?premium:0;
 return {...m,insuranceExpense:expense,paidIndemnity:paid,conditionalIndemnity:conditional,observedAdjustment:expense===null?null:paid-expense,scenarioAdjustment:expense===null?null:paid+conditional-expense};
 });
}
