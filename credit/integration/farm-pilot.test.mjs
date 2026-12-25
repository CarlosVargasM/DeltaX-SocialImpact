import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {evaluatePilotCrop} from './farm-pilot.mjs';
const p=JSON.parse(readFileSync(new URL('./pilots/SV-05.json',import.meta.url)));
test('territory area is not assumed to be coffee crop area',()=>{const x=evaluatePilotCrop(p,{crop:'Café',source:'SV05 evidence'});assert.equal(x.reportedTerritoryAreaHa,490);assert.equal(x.inputs.areaHa,null);assert.equal(x.economics.status,'missing_inputs');assert.deepEqual(x.harvestMonths,[12,1,2,3])});
test('explicit scenario inputs can be evaluated',()=>{const x=evaluatePilotCrop(p,{crop:'Café',areaHa:10,yieldKgHa:1000,pricePerKg:4,costPerHa:2000,source:'illustrative'});assert.equal(x.economics.result,20000)});
