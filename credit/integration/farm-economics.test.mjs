import {test} from 'node:test';import assert from 'node:assert/strict';import {farmEconomics,compareMarkets} from './farm-economics.mjs';
const f={areaHa:10,yieldKgHa:5000,pricePerKg:.65,costPerHa:2565.98,currency:'USD',source:'illustrative'};
test('maize example',()=>{const r=farmEconomics(f);assert.equal(r.revenue,32500);assert.equal(r.result.toFixed(2),'6840.20')});
test('yield stress',()=>assert.equal(farmEconomics({...f,yieldKgHa:3500}).result.toFixed(2),'-2909.80'));
test('market costs',()=>assert.equal(compareMarkets(f,[{name:'regional',pricePerKg:.8,fxToFarmCurrency:1,sellingCostPerKg:.1,source:'illustrative'}])[0].result.toFixed(2),'9340.20'));
test('missing cost',()=>assert.equal(farmEconomics({...f,costPerHa:null}).status,'missing_inputs'));
