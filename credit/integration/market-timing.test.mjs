import {test} from 'node:test';import assert from 'node:assert/strict';import {historicalMarketTiming} from './market-timing.mjs';
const s={source:'illustrative',currency:'USD',unit:'kg',marketLevel:'farmgate',observations:[{period:'2025-01',price:100},{period:'2025-02',price:120},{period:'2026-01',price:100},{period:'2026-02',price:90},{period:'2026-04',price:150}]};
test('historical changes retain sample counts',()=>{const r=historicalMarketTiming(s);assert.equal(r.transitions[0].sampleCount,2);assert.ok(Math.abs(r.transitions[0].meanChange-.05)<1e-9);assert.equal(r.transitions[0].positiveFraction,.5)});
test('missing months are not fabricated',()=>assert.equal(historicalMarketTiming(s).transitions[1].meanChange,null));
test('duplicates rejected',()=>assert.throws(()=>historicalMarketTiming({...s,observations:[...s.observations,s.observations[0]]})));
