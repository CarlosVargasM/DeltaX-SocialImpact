// Compare explicitly aligned community aggregates; do not infer causal impact.
import {label,number} from './csv.mjs';
export function evaluate(input){
 const seen=new Set();
 return input.map((r,i)=>{
  const community=label(r,'comunidad',i),baselinePeriod=label(r,'periodo_base',i),currentPeriod=label(r,'periodo_actual',i),source=label(r,'fuente',i),currency=label(r,'moneda',i),method=label(r,'metodo_conteo',i);
  if(!['USD','DOP','PEN','PAB'].includes(currency)||baselinePeriod===currentPeriod)throw Error('Moneda o períodos inválidos');
  const key=JSON.stringify([community,baselinePeriod,currentPeriod]);if(seen.has(key))throw Error('Comparación comunitaria duplicada');seen.add(key);
  const householdsBase=number(r,'hogares_base',i,{integer:true}),householdsCurrent=number(r,'hogares_actual',i,{integer:true}),producersBase=number(r,'productores_base',i,{integer:true}),producersCurrent=number(r,'productores_actual',i,{integer:true});
  const valueBase=number(r,'valor_agricola_base',i),valueCurrent=number(r,'valor_agricola_actual',i),retainedBase=number(r,'valor_productores_base',i,{max:valueBase}),retainedCurrent=number(r,'valor_productores_actual',i,{max:valueCurrent});
  const shareBase=valueBase?100*retainedBase/valueBase:null,shareCurrent=valueCurrent?100*retainedCurrent/valueCurrent:null;
  return {community,baselinePeriod,currentPeriod,currency,method,source,householdsBase,householdsCurrent,householdsChange:householdsCurrent-householdsBase,producersBase,producersCurrent,producersChange:producersCurrent-producersBase,valueBase,valueCurrent,retainedBase,retainedCurrent,retainedChange:retainedCurrent-retainedBase,shareBase,shareCurrent,shareChangePp:shareBase===null||shareCurrent===null?null:shareCurrent-shareBase};
 });
}
