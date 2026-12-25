import test from 'node:test';
import assert from 'node:assert/strict';
import {carbonRevenue} from './carbon-revenue.mjs';
const p={currency:'USD',source:'synthetic test'};
const run=y=>carbonRevenue({...p,annual:[{year:2027,...y}]}).annual[0];
test('potential carbon revenue is not cash',()=>{const r=run({potentialCredits:100,scenarioPrice:7});assert.equal(r.potentialRevenue,700);assert.equal(r.actualReceipts,null);assert.equal(r.realizedSales,null)});
test('sold credits without collection',()=>{const r=run({soldCredits:80,realizedPrice:7});assert.equal(r.realizedSales,560);assert.equal(r.actualReceipts,null)});
test('actual receipts independent of sales',()=>{const r=run({soldCredits:80,realizedPrice:7,actualReceipts:200});assert.equal(r.actualReceipts,200);assert.equal(r.realizedSales,560)});
test('missing values distinct from observed zero',()=>{assert.equal(run({}).potentialRevenue,null);assert.equal(run({actualReceipts:0}).actualReceipts,0)});
