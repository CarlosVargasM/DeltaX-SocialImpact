import test from 'node:test';
import assert from 'node:assert/strict';
import {projectCarbon} from './carbon-projection.mjs';
const openingStocks={aboveground:10,belowground:5,deadwood:1,litter:1,soil:20};
const row=(year,aboveground,otherEmissionsCO2e=0)=>({year,closingStocks:{...openingStocks,aboveground},otherEmissionsCO2e,modelSource:'synthetic test'});
test('stock gain and emissions',()=>{const r=projectCarbon({openingStocks,years:[row(2027,13,2)],source:'test'});assert.equal(r.cumulativeNetCO2e,9);assert.equal(r.annual[0].issuedCredits,null)});
test('carbon loss remains negative',()=>assert.equal(projectCarbon({openingStocks,years:[row(2027,7)],source:'test'}).cumulativeNetCO2e,-11));
test('no universal horizon cap',()=>{const r=projectCarbon({openingStocks,years:Array.from({length:101},(_,i)=>row(2027+i,10)),source:'test'});assert.equal(r.annual.length,101);assert.equal(r.cumulativeNetCO2e,0)});
test('missing pool and discontinuity',()=>{assert.equal(projectCarbon({openingStocks:{soil:20},years:[row(2027,10)],source:'test'}).status,'missing_inputs');assert.equal(projectCarbon({openingStocks,years:[row(2027,10),row(2029,10)],source:'test'}).cumulativeNetCO2e,null)});
