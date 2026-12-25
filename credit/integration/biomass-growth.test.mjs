import test from 'node:test';
import assert from 'node:assert/strict';
import {projectBiomass} from './biomass-growth.mjs';
const p={age:0,trees:100,asymptoteKg:1000,rate:0.1,shape:2,annualMortality:0,years:120,source:'synthetic test'};
test('growth saturates below asymptote',()=>{const r=projectBiomass(p);assert.equal(r.annual.length,120);assert.ok(r.annual[119].abovegroundDryBiomassTonnes<100);assert.ok(r.annual[119].abovegroundDryBiomassTonnes>99);assert.ok(r.annual[119].netBiomassChangeTonnes<r.annual[10].netBiomassChangeTonnes)});
test('mortality reduces living stock',()=>{const r=projectBiomass({...p,age:20,annualMortality:1});assert.equal(r.annual[0].expectedLivingTrees,0);assert.ok(r.annual[0].netBiomassChangeTonnes<0)});
test('missing parameters do not generate estimates',()=>assert.equal(projectBiomass({...p,rate:null}).status,'missing_or_invalid_inputs'));
