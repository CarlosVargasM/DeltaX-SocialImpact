import {test} from 'node:test';import assert from 'node:assert/strict';import {evaluateFarmCalendar} from './farm-calendar.mjs';import {farmEconomics} from './farm-economics.mjs';
const economics=farmEconomics({areaHa:1,yieldKgHa:100,pricePerKg:4,costPerHa:200,source:'illustrative',currency:'USD'});
const scenario={country:'SV',currency:'USD',name:'season',source:'illustrative',demo:true,openingCash:0};
const common={otherReceipts:0,householdCosts:0,taxes:0,capitalCosts:0,existingDebt:0,proposedDebt:0};
const calendar=[{...common,month:'2027-01',harvestShare:0,salesShare:0,costShare:1,receipts:0},{...common,month:'2027-02',harvestShare:1,salesShare:1,costShare:0,receipts:0},{...common,month:'2027-03',harvestShare:0,salesShare:0,costShare:0,receipts:400}];
test('seasonal financing and delayed collection',()=>{const r=evaluateFarmCalendar({economics,scenario,calendar}).financial;assert.equal(r.maximumLiquidityGap,200);assert.equal(r.firstGapMonth,'2027-01');assert.equal(r.monthly[1].closingReceivables,400);assert.equal(r.endingCash,200);assert.equal(r.closingReceivables,0)});
test('reject incomplete cost allocation',()=>assert.throws(()=>evaluateFarmCalendar({economics,scenario,calendar:calendar.map(m=>({...m,costShare:0}))})));
test('missing economic inputs remain unknown',()=>assert.equal(evaluateFarmCalendar({economics:{status:'missing_inputs'},scenario,calendar}).status,'missing_economics'));
