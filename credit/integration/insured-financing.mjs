import {recalculateContractualInterest} from './contractual-interest.mjs';
import {insuredDebtSchedule} from './insured-debt-schedule.mjs';
import {evaluateInsuredScenario} from './insured-scenario.mjs';
export function evaluateInsuredFinancing({scenario,insurance,debts}){
 if(!Array.isArray(debts)||!scenario?.months||!insurance)return {status:'missing_inputs'};
 const keys=new Set();
 for(const d of debts){
  if(!['existingDebt','proposedDebt'].includes(d.field)||keys.has(d.field)||d.currency!==scenario.currency||!d.source||!Array.isArray(d.months)||d.months.length!==scenario.months.length)return {status:'invalid_debt'};
  if(d.interestMethod!==undefined){
   const check=recalculateContractualInterest({...d,method:d.interestMethod,includeConditional:false});
   if(check.status!=='scenario')return {status:'invalid_contract_terms'};
  }
  keys.add(d.field);
  if(d.months.some((m,i)=>m.month!==scenario.months[i].month||Math.abs(m.principal+m.interest-scenario.months[i][d.field])>1e-8))return {status:'schedule_mismatch'};
 }
 if((insurance.indemnities??[]).some(x=>x.destination==='lender'))return {status:'lender_payments_belong_in_debt_schedule'};
 const run=conditional=>{
  const schedules=debts.map(d=>({field:d.field,rows:d.interestMethod===undefined?insuredDebtSchedule({...d,includeConditional:conditional}):recalculateContractualInterest({...d,method:d.interestMethod,includeConditional:conditional}).rows}));
  const adjusted={...scenario,months:scenario.months.map((m,i)=>({...m,...Object.fromEntries(schedules.map(d=>[d.field,d.rows[i].debtService]))}))};
  const result=evaluateInsuredScenario(adjusted,insurance);
  return {financial:conditional?result.conditional:result.paid,schedules};
 };
 return {status:'scenario',baseline:evaluateInsuredScenario(scenario,insurance).base,paid:run(false),conditional:run(true),interestMethods:debts.map(d=>({field:d.field,method:d.interestMethod??'supplied_interest',source:d.source}))};
}
