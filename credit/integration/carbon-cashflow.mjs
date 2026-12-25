import {evaluateScenario} from '../risk/engine.mjs';
export function evaluateCarbonCashFlow({scenario,receipts,source}){
 if(!source||!scenario||!Array.isArray(scenario.months)||!Array.isArray(receipts))return {status:'missing_inputs'};
 const periods=new Set(scenario.months.map(m=>m.month)),ids=new Set();
 for(const r of receipts){
  if(!r.id||ids.has(r.id)||!periods.has(r.month)||r.currency!==scenario.currency||!Number.isFinite(r.amount)||r.amount<0||!['received','projected'].includes(r.status)||!r.source||r.alreadyIncluded!==false)return {status:'invalid_or_duplicate_receipt'};
  ids.add(r.id);
 }
 const run=includeProjected=>evaluateScenario({...scenario,months:scenario.months.map(m=>({...m,otherReceipts:m.otherReceipts+receipts.filter(r=>r.month===m.month&&(r.status==='received'||includeProjected)).reduce((s,r)=>s+r.amount,0)}))});
 return {status:'scenario',baseline:evaluateScenario(scenario),received:run(false),conditional:run(true),source,operationalApproval:false};
}
