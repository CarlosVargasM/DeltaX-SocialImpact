import test from 'node:test';
import assert from 'node:assert/strict';
import {estimateMaturityWindow} from './harvest-phenology.mjs';
const weather=Array.from({length:5},(_,i)=>({date:'2026-12-0'+(i+1),tmin:15,tmax:25}));
const input={startDate:'2026-12-01',baseTemperature:10,thermalRequirement:[20,40],weather,source:'synthetic test'};
test('thermal window',()=>{const r=estimateMaturityWindow(input);assert.equal(r.earliest,'2026-12-02');assert.equal(r.latest,'2026-12-04');assert.equal(r.accumulated,40)});
test('missing calibration',()=>assert.equal(estimateMaturityWindow({...input,thermalRequirement:null}).status,'missing_inputs'));
test('missing day',()=>assert.equal(estimateMaturityWindow({...input,weather:weather.filter((_,i)=>i!==1)}).status,'incomplete_weather'));
test('partial window',()=>{const r=estimateMaturityWindow({...input,weather:weather.slice(0,2)});assert.equal(r.earliest,'2026-12-02');assert.equal(r.latest,null)});
