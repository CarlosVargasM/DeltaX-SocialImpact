import test from 'node:test';
import assert from 'node:assert/strict';
import {projectBiomassCarbon} from './biomass-carbon.mjs';
const pools={aboveground:0,belowground:0,deadwood:0,litter:0,soil:20};
const p={growth:{age:0,trees:100,asymptoteKg:1000,rate:0.1,shape:2,annualMortality:0,years:2,source:'synthetic'},carbonFraction:0.5,openingStocks:pools,otherPoolsByYear:Array.from({length:2},()=>({closingStocks:pools,otherEmissionsCO2e:0,modelSource:'synthetic'})),startYear:2027,source:'synthetic'};
test('coupled stock conversion',()=>{const r=projectBiomassCarbon(p);assert.equal(r.carbon.status,'scenario');assert.ok(Math.abs(r.carbon.cumulativeNetCO2e-r.biomass.annual[1].abovegroundDryBiomassTonnes*0.5*44/12)<1e-10);assert.equal(r.carbon.annual[1].issuedCredits,null)});
test('missing pool trajectory',()=>assert.equal(projectBiomassCarbon({...p,otherPoolsByYear:[]}).status,'missing_pool_scenarios'));
test('missing soil stock is not zero',()=>{const r=projectBiomassCarbon({...p,otherPoolsByYear:p.otherPoolsByYear.map(x=>({...x,closingStocks:{belowground:0,deadwood:0,litter:0}}))});assert.equal(r.carbon.status,'incomplete_scenario')});
