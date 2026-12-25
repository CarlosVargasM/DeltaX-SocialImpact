import {evaluateScenario} from '../risk/engine.mjs';
import {insuranceCashFlow} from './insurance.mjs';
export function evaluateInsuredScenario(s,insurance){
 const base=evaluateScenario(s);
 const adjusted=insuranceCashFlow(s.months.map(m=>({...m,period:m.month})),insurance);
 if(adjusted.some(m=>m.insuranceExpense===null))return {base,paid:null,conditional:null,status:'premium_unknown'};
 const run=conditional=>evaluateScenario({...s,months:adjusted.map(m=>({...m,operatingCosts:m.operatingCosts+m.insuranceExpense,otherReceipts:m.otherReceipts+m.paidIndemnity+(conditional?m.conditionalIndemnity:0)}))});
 return {base,paid:run(false),conditional:run(true),status:'calculated',scope:'producer-directed payments only; lender-directed debt schedule requires separate contractual recalculation'};
}
