// ISA Manual 2026, Gaceta 30551 pp.191–194. Conditional estimates only.
const valid=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
export function yieldIndemnity({insuredValue,deductibleRate,harvestQuantity,adjustmentPrice,covered}){
 if(covered===false)return 0;
 if(covered!==true||![insuredValue,deductibleRate,harvestQuantity,adjustmentPrice].every(valid))return null;
 if(deductibleRate>1)throw new RangeError('deductible');
 return Math.max(0,insuredValue*(1-deductibleRate)-harvestQuantity*adjustmentPrice);
}
export function plantIndemnity({insuredPlants,deadPlants,adjustmentPrice,deductibleRate,covered}){
 if(covered===false)return 0;
 if(covered!==true||![insuredPlants,deadPlants,adjustmentPrice,deductibleRate].every(valid))return null;
 if(!Number.isInteger(insuredPlants)||!Number.isInteger(deadPlants)||insuredPlants===0||deadPlants>insuredPlants||deductibleRate>1)throw new RangeError('invalid policy inputs');
 if(deadPlants/insuredPlants<=.05)return 0;
 return Math.max(0,deadPlants-insuredPlants*deductibleRate)*adjustmentPrice;
}
