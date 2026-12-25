export const source='https://www.sbs.gob.pe/Portals/0/2-OFICIO-N-75679-2026-SBS-PL-562.pdf#page=5';
export function peruSac({coverage,insuredHa,lossHa,insuredYield,observedYield,amountPerHa,policyLimit,previousIndemnities,coveredRisk,campaign}){
 const missing={status:'missing_inputs',amount:null,currency:'PEN',source};
 const valid=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
 if(!['2025-2026','2026-2027'].includes(campaign)||!['catastrophic','complementary'].includes(coverage)||typeof coveredRisk!=='boolean'||![insuredHa,amountPerHa,policyLimit,previousIndemnities].every(valid)||amountPerHa>1000)return missing;
 if(coverage==='complementary'&&(!valid(lossHa)||lossHa>insuredHa))return missing;
 if(coverage==='catastrophic'&&![insuredYield,observedYield].every(valid))return missing;
 const eligible=coveredRisk&&(coverage==='complementary'?lossHa>0:observedYield<=insuredYield);
 const area=eligible?(coverage==='complementary'?lossHa:insuredHa):0;
 return {status:'scenario',amount:Math.min(area*amountPerHa,Math.max(0,policyLimit-previousIndemnities)),eligibleHa:area,currency:'PEN',source,campaign,coverage};
}
