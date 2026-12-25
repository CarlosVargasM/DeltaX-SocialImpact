import {test} from 'node:test';import assert from 'node:assert/strict';import {allocateIndemnity} from './insurance-debt.mjs';
test('lender payment',()=>assert.deepEqual(allocateIndemnity({amount:600,destination:'lender',outstandingDebt:500,status:'paid'}),{status:'paid',producerCash:0,debtReduction:500,unallocated:100,remainingDebt:0}));
test('conditional producer payment',()=>assert.equal(allocateIndemnity({amount:600,destination:'producer',status:'scenario'}).status,'scenario'));
test('unknown debt',()=>assert.equal(allocateIndemnity({amount:600,destination:'lender',status:'paid'}),null));
