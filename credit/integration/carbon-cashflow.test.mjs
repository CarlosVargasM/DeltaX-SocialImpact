import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateCarbonCashFlow} from './carbon-cashflow.mjs';
const scenario={name:'synthetic',source:'test',country:'SV',currency:'USD',demo:true,openingCash:0,openingInventoryKg:0,collectionMode:'explicit',months:[{month:'2027-01',productionKg:0,soldKg:0,pricePerKg:0,agriculturalReceipts:0,otherReceipts:0,operatingCosts:100,householdCosts:0,taxes:0,capitalCosts:0,existingDebt:0,proposedDebt:0}]};
const receipt={id:'a',month:'2027-01',currency:'USD',amount:40,status:'received',source:'test',alreadyIncluded:false};
const p={scenario,source:'test',receipts:[receipt,{...receipt,id:'b',amount:80,status:'projected'}]};
test('received and projected carbon cash separated',()=>{const r=evaluateCarbonCashFlow(p);assert.equal(r.baseline.endingCash,-100);assert.equal(r.received.endingCash,-60);assert.equal(r.conditional.endingCash,20)});
test('duplicate receipt rejected',()=>assert.equal(evaluateCarbonCashFlow({...p,receipts:[receipt,receipt]}).status,'invalid_or_duplicate_receipt'));
test('already included or unknown currency rejected',()=>{for(const x of [{...receipt,alreadyIncluded:true},{...receipt,currency:'PEN'}])assert.equal(evaluateCarbonCashFlow({...p,receipts:[x]}).status,'invalid_or_duplicate_receipt')});
