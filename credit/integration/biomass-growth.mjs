export function projectBiomass({age,trees,asymptoteKg,rate,shape,annualMortality,years,source}){
 const positive=x=>Number.isFinite(x)&&x>0;
 if(!source||!Number.isFinite(age)||age<0||!Number.isInteger(trees)||trees<0||![asymptoteKg,rate,shape].every(positive)||!Number.isFinite(annualMortality)||annualMortality<0||annualMortality>1||!Number.isSafeInteger(years)||years<1)return {status:'missing_or_invalid_inputs',annual:[]};
 const mass=a=>asymptoteKg*Math.pow(-Math.expm1(-rate*a),shape);
 let living=trees,previous=trees*mass(age)/1000;const annual=[];
 for(let i=1;i<=years;i++){
  living*=1-annualMortality;
  const stock=living*mass(age+i)/1000;
  annual.push({yearOffset:i,age:age+i,expectedLivingTrees:living,abovegroundDryBiomassTonnes:stock,netBiomassChangeTonnes:stock-previous});
  previous=stock;
 }
 return {status:'scenario',method:'Chapman-Richards',source,annual,operationalApproval:false};
}
