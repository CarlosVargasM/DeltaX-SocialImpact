import {peruSac} from './peru-sac.mjs';
import {allocateIndemnity} from './insurance-debt.mjs';
import {insurancePremium} from './insurance.mjs';
const $=id=>document.getElementById(id);
const countryCodes={'El Salvador':'SV','Perú':'PE','República Dominicana':'DO','Panamá':'PA'};
const number=id=>$(id).value.trim()===''?null:Number($(id).value);
const result=$('insuranceResult');
try{
 const response=await fetch(new URL('./agricultural-insurance-catalog.json',import.meta.url));
 if(!response.ok)throw Error('Catálogo no disponible');
 const {programs}=await response.json();
 function refresh(){
  const code=countryCodes[$('country').value];
  $('insuranceProgram').replaceChildren(new Option('Seleccione programa',''));
  programs.forEach((p,i)=>{if(!code||p.country===code)$('insuranceProgram').add(new Option(p.country+' · '+p.name,String(i)))});
  show();
 }
 function show(){
  const id=$('insuranceProgram').value,p=id===''?null:programs[Number(id)];
  $('insuranceTerms').replaceChildren();
  if(p){const a=document.createElement('a');a.href=p.source;a.textContent='Fuente oficial';$('insuranceTerms').append(document.createTextNode((p.premiumBase==='loan'?'Prima sobre crédito; no aplicar fórmula por hectárea. ':'Verifique condiciones de la póliza. ')),a)}
  $('sacPanel').hidden=countryCodes[$('country').value]!=='PE';
  result.textContent='';
 }
 $('country').addEventListener('change',refresh);
 $('pilot').addEventListener('click',refresh);
 $('insuranceProgram').addEventListener('change',show);
 $('insuranceCalculate').addEventListener('click',()=>{
  try{
   const id=$('insuranceProgram').value,p=id===''?null:programs[Number(id)];
   if(p?.premiumBase==='loan')throw Error('Este programa requiere cálculo sobre monto del crédito.');
   const rate=number('insuranceRate');
   const v=insurancePremium({areaHa:number('insuranceArea'),basePerHa:number('insuranceBase'),rate:rate===null?null:rate/100,subsidyAmount:number('insuranceSubsidy')});
   const fmt=n=>n===null?'No informado':new Intl.NumberFormat('es',{style:'currency',currency:$('insuranceCurrency').value}).format(n);
   result.textContent='Prima bruta: '+fmt(v.gross)+' · Prima a cargo del agricultor: '+fmt(v.producerPremium);
  }catch(e){result.textContent=e.message}
 });
 refresh();
}catch(e){result.textContent=e.message}

$('claimCalculate').addEventListener('click',()=>{
 const out=$('claimResult');
 try{
 const v=allocateIndemnity({amount:number('claimAmount'),destination:$('claimDestination').value,outstandingDebt:number('claimDebt'),status:$('claimStatus').value});
 if(!v){out.textContent='Complete los datos de indemnización y deuda aplicables.';return}
 const fmt=n=>n===null?'No informado':new Intl.NumberFormat('es',{style:'currency',currency:$('insuranceCurrency').value}).format(n);
 out.textContent=(v.status==='paid'?'Pagada':'Proyectada')+' · Efectivo agricultor: '+fmt(v.producerCash)+' · Reducción deuda: '+fmt(v.debtReduction)+' · Saldo: '+fmt(v.remainingDebt)+' · Excedente sin asignar: '+fmt(v.unallocated);
 }catch(e){out.textContent=e.message}
});

let sac=null;
$('sacPanel').addEventListener('input',()=>{sac=null;$('sacTransfer').disabled=true;$('sacResult').textContent='';});
$('sacCalculate').addEventListener('click',()=>{
 const risk=$('sacRisk').value;
 sac=peruSac({campaign:$('sacCampaign').value,coverage:$('sacCoverage').value,insuredHa:number('sacArea'),lossHa:number('sacLoss'),insuredYield:number('sacYield'),observedYield:number('sacObserved'),amountPerHa:number('sacAmount'),policyLimit:number('sacLimit'),previousIndemnities:number('sacPrevious'),coveredRisk:risk===''?null:risk==='yes'});
 $('sacTransfer').disabled=sac.amount===null;
 $('sacResult').textContent=sac.amount===null?'Complete las condiciones de cobertura.':'Indemnización proyectada: '+new Intl.NumberFormat('es-PE',{style:'currency',currency:'PEN'}).format(sac.amount);
});
$('sacTransfer').addEventListener('click',()=>{if(sac?.amount==null)return;$('insuranceCurrency').value='PEN';$('claimAmount').value=sac.amount;$('claimDestination').value='producer';$('claimStatus').value='scenario';$('claimCalculate').click()});
