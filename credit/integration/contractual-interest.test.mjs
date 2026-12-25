import test from 'node:test';
import assert from 'node:assert/strict';
import {recalculateContractualInterest as run} from './contractual-interest.mjs';
const p={openingPrincipal:10000,source:'synthetic contract',months:[{month:'2027-01',periodicRate:0.01,principal:1000,paidIndemnity:4000,conditionalIndemnity:2000}]};
test('opening balance interest',()=>assert.equal(run({...p,method:'opening_balance'}).rows[0].interest,100));
test('post indemnity interest',()=>{const r=run({...p,method:'post_indemnity_balance'}).rows[0];assert.equal(r.interest,60);assert.equal(r.closingPrincipal,5000)});
test('conditional interest scenario',()=>assert.equal(run({...p,method:'post_indemnity_balance',includeConditional:true}).rows[0].interest,40));
test('unknown contractual method',()=>assert.equal(run(p).status,'missing_contract_terms'));
