import test from 'node:test';
import assert from 'node:assert/strict';
import {documentary,harvest,passport} from './assessment.mjs';
test('separate responsibilities and evidence',()=>{const x=documentary([{id:'1',actor:'producer',status:'verificado',reference:'doc'},{id:'2',actor:'producer',status:'no_aplica',reference:'reason'},{id:'3',actor:'producer',status:'no_cumple',reference:'review'},{id:'4',actor:'producer',status:'verificado'},{id:'5',actor:'bank'},{id:'6',actor:'producer_or_bank'}]);assert.equal(x.denominator,3);assert.equal(x.documentaryCompletion,1/3);assert.equal(x.bank,1);assert.equal(x.shared,1)});
test('bad harvest not documentary failure',()=>{const x=passport({checks:[],actualHarvest:60,referenceHarvest:100});assert.equal(x.productive.deviation,-.4);assert.equal(x.documentary.failed,0);assert.equal(x.combinedScore,null)});
test('missing and zero reference',()=>{assert.equal(harvest(null,100).status,'missing');assert.equal(harvest(0,100).deviation,-1);assert.equal(harvest(10,0).deviation,null)});
