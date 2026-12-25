import {projectBiomass} from './biomass-growth.mjs';
import {projectCarbon} from './carbon-projection.mjs';
export function projectBiomassCarbon({growth,carbonFraction,openingStocks,otherPoolsByYear,startYear,source}){
 if(!Number.isFinite(carbonFraction)||carbonFraction<=0||carbonFraction>1||!Number.isInteger(startYear)||!source||!openingStocks||!Array.isArray(otherPoolsByYear))return {status:'missing_inputs'};
 const b=projectBiomass(growth);
 if(b.status!=='scenario')return b;
 if(otherPoolsByYear.length!==b.annual.length)return {status:'missing_pool_scenarios',biomass:b};
 const years=b.annual.map((x,i)=>({year:startYear+i,closingStocks:{...otherPoolsByYear[i].closingStocks,aboveground:x.abovegroundDryBiomassTonnes*carbonFraction},otherEmissionsCO2e:otherPoolsByYear[i].otherEmissionsCO2e,modelSource:otherPoolsByYear[i].modelSource}));
 return {biomass:b,carbon:projectCarbon({openingStocks,years,source}),carbonFraction,source};
}
