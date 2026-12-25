import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateInsuredFinancing} from './insured-financing.mjs';
const scenario={name:'synthetic',source:'test',country:'SV',currency:'USD',demo:true,openingCash:10000,months:[{month:'2027-01',productionKg:0,soldKg:0,pricePerKg:0,otherReceipts:0,operatingCosts:0,householdCosts:0,taxes:0,capitalCosts:0,existingDebt:4100,proposedDebt:0}]};
const debt={field:'existingDebt',currency:'USD',source:'test',openingPrincipal:10000,months:[{month:'2027-01',principal:4000,interest:100,paidIndemnity:6400,conditionalIndemnity:0}]};
const p={scenario,insurance:{premium:0,premiumPeriod:'2027-01'},debts:[debt]};
test('lender indemnity changes debt service without producer receipt',()=>{const r=evaluateInsuredFinancing(p);assert.equal(r.baseline.endingCash,5900);assert.equal(r.paid.financial.endingCash,6300);assert.equal(r.paid.financial.totals.otherReceipts,0);assert.equal(r.paid.schedules[0].rows[0].closingPrincipal,0)});
test('conditional lender indemnity only changes conditional scenario',()=>{const r=evaluateInsuredFinancing({...p,debts:[{...debt,months:[{...debt.months[0],paidIndemnity:0,conditionalIndemnity:6400}]}]});assert.equal(r.paid.financial.endingCash,5900);assert.equal(r.conditional.financial.endingCash,6300)});
test('reject mismatched debt and lender receipts',()=>{assert.equal(evaluateInsuredFinancing({...p,debts:[{...debt,months:[{...debt.months[0],principal:1}]}]}).status,'schedule_mismatch');assert.equal(evaluateInsuredFinancing({...p,insurance:{...p.insurance,indemnities:[{destination:'lender'}]}}).status,'lender_payments_belong_in_debt_schedule')});

test('contractual post-indemnity interest integrated into cash flow',()=>{const r=evaluateInsuredFinancing({...p,debts:[{...debt,interestMethod:'post_indemnity_balance',months:[{...debt.months[0],periodicRate:0.01}]}]});assert.equal(r.paid.schedules[0].rows[0].interest,36);assert.equal(r.paid.financial.endingCash,6364);assert.equal(r.baseline.endingCash,5900)});
test('unknown contractual rate prevents recalculation',()=>assert.equal(evaluateInsuredFinancing({...p,debts:[{...debt,interestMethod:'post_indemnity_balance'}]}).status,'invalid_contract_terms'));
