import {test} from 'node:test';import assert from 'node:assert/strict';import {yieldIndemnity,plantIndemnity} from './isa-indemnity.mjs';
test('official rice example',()=>assert.equal(yieldIndemnity({insuredValue:20000,deductibleRate:.2,harvestQuantity:400,adjustmentPrice:24,covered:true}),6400));
test('official pitahaya example',()=>assert.equal(plantIndemnity({insuredPlants:1200,deadPlants:300,adjustmentPrice:4,deductibleRate:.1,covered:true}),720));
test('minimum loss threshold',()=>assert.equal(plantIndemnity({insuredPlants:100,deadPlants:5,adjustmentPrice:4,deductibleRate:0,covered:true}),0));
test('unknown coverage',()=>assert.equal(yieldIndemnity({insuredValue:20000,deductibleRate:.2,harvestQuantity:400,adjustmentPrice:24}),null));
