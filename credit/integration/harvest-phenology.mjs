export function estimateMaturityWindow({startDate,baseTemperature,thermalRequirement,weather,source}){
 if(!source||!startDate||!Number.isFinite(baseTemperature)||!Array.isArray(thermalRequirement)||thermalRequirement.length!==2||!thermalRequirement.every(Number.isFinite)||thermalRequirement[0]<=0||thermalRequirement[1]<thermalRequirement[0]||!Array.isArray(weather))return {status:'missing_inputs',earliest:null,latest:null};
 let accumulated=0,earliest=null,latest=null,previous=null;
 const rows=weather.filter(x=>x.date>=startDate).sort((a,b)=>a.date.localeCompare(b.date));
 for(const x of rows){
  const t=Date.parse(x.date+'T00:00:00Z');
  if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==x.date||(!previous&&x.date!==startDate)||(previous!==null&&t-previous!==86400000)||!Number.isFinite(x.tmin)||!Number.isFinite(x.tmax)||x.tmin>x.tmax)return {status:'incomplete_weather',earliest:null,latest:null};
  previous=t;accumulated+=Math.max(0,(x.tmin+x.tmax)/2-baseTemperature);
  if(earliest===null&&accumulated>=thermalRequirement[0])earliest=x.date;
  if(accumulated>=thermalRequirement[1]){latest=x.date;break;}
 }
 return {status:latest?'estimated_window':'insufficient_thermal_accumulation',earliest,latest,accumulated,source,method:'growing_degree_days',operationalApproval:false};
}
