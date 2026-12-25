import {test} from 'node:test';import assert from 'node:assert/strict';import {insurancePremium,insuranceCashFlow} from './insurance.mjs';
test('MIDA maize reference',()=>{const p=insurancePremium({areaHa:1,basePerHa:2178.29,rate:.035,subsidyAmount:0});assert.equal(p.gross.toFixed(2),'76.24');assert.equal(p.producerPremium,p.gross)});
test('unknown subsidy is not zero',()=>assert.equal(insurancePremium({areaHa:1,basePerHa:2178.29,rate:.035}).producerPremium,null));
test('conditional receipts separate and no double counting',()=>{const m=[{period:'2027-01'}];const [x]=insuranceCashFlow(m,{premium:76.24,premiumAlreadyIncluded:true,indemnities:[{period:'2027-01',amount:500,status:'scenario'}]});assert.equal(x.observedAdjustment,0);assert.equal(x.scenarioAdjustment,500)});
test('unknown premium stays unknown',()=>assert.equal(insuranceCashFlow([{period:'2027-01'}])[0].observedAdjustment,null));
