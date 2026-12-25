import {evaluateInsuredFinancing} from './insured-financing.mjs';
const $=id=>document.getElementById(id);
let report=null, currentInput=null;
function row(id,values){const tr=document.createElement('tr');for(const v of values){const td=document.createElement('td');td.textContent=v;tr.append(td)}$(id).append(tr)}
$('insured-file').addEventListener('change',async()=>{
 report=null;$('insured-export').disabled=true;$('insured-error').textContent='';
 for(const id of ['insured-results','insured-schedules'])$(id).replaceChildren();
 try{
 const file=$('insured-file').files[0];if(!file)return;
 const input=JSON.parse(await file.text()); currentInput=input; loadPremium(); editSchedule(); renderEvaluation(input);
 }catch(e){$('insured-error').textContent=e.message}
});
function renderEvaluation(input){
 report=null;$('insured-export').disabled=true;for(const id of ['insured-results','insured-schedules'])$(id).replaceChildren();
 const r=evaluateInsuredFinancing(input);
 if(r.status!=='scenario')throw Error(r.status);
 const fmt=n=>n==null?'No informado':new Intl.NumberFormat('es',{style:'currency',currency:input.scenario.currency}).format(n);
 for(const [name,v] of [['Base',r.baseline],['Pagadas',r.paid.financial],['Pagadas y proyectadas',r.conditional.financial]])row('insured-results',[name,fmt(v?.totals.debtService),fmt(v?.endingCash),fmt(v?.maximumLiquidityGap),v?.dscr==null?'No calculable':v.dscr.toFixed(2)]);
 for(const [name,v] of [['Pagadas',r.paid],['Pagadas y proyectadas',r.conditional]])for(const d of v.schedules)for(const m of d.rows)row('insured-schedules',[name+' / '+(d.field==='existingDebt'?'Vigente':'Nueva'),m.month,fmt(m.debtReduction),fmt(m.principal),fmt(m.interest),fmt(m.closingPrincipal)]);
 report={input,result:r};$('insured-export').disabled=false;
}
$('insured-export').addEventListener('click',()=>{if(!report)return;const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='deltax-seguros-financiamiento.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});

function editSchedule(){
 const field=$('contract-field').value,d=currentInput?.debts?.find(x=>x.field===field);
 $('contract-rows').replaceChildren();
 $('contract-opening').value=d?.openingPrincipal??'';
 $('contract-source').value=d?.source??'';
 $('contract-method').value=d?.interestMethod??'supplied_interest';
 for(const m of currentInput?.scenario?.months??[]){
 const tr=document.createElement('tr'),td=document.createElement('td');td.textContent=m.month;tr.append(td);
 const old=d?.months?.find(x=>x.month===m.month);
 for(const k of ['principal','interest','periodicRate','paidIndemnity','conditionalIndemnity']){
 const cell=document.createElement('td'),n=document.createElement('input');n.type='number';n.min='0';n.step='any';n.dataset.field=k;n.setAttribute('aria-label',m.month+' '+k);n.value=old?.[k]==null?'':k==='periodicRate'?old[k]*100:old[k];cell.append(n);tr.append(cell)}
 tr.dataset.month=m.month;$('contract-rows').append(tr);
 }
 $('contract-apply').disabled=!currentInput?.scenario?.months?.length;
}
$('contract-field').addEventListener('change',editSchedule);
$('contract-apply').addEventListener('click',()=>{
 try{
 const read=e=>{if(e.value.trim()===''||!Number.isFinite(Number(e.value))||Number(e.value)<0)throw Error('Complete los importes contractuales');return Number(e.value)};
 const field=$('contract-field').value,method=$('contract-method').value,source=$('contract-source').value.trim();
 if(!source)throw Error('Indique la fuente contractual');
 const months=Array.from($('contract-rows').rows,tr=>{const m={month:tr.dataset.month};for(const n of tr.querySelectorAll('input')){if(n.dataset.field==='periodicRate'&&method==='supplied_interest')continue;m[n.dataset.field]=read(n)/(n.dataset.field==='periodicRate'?100:1)}return m});
 const d={field,source,currency:currentInput.scenario.currency,openingPrincipal:read($('contract-opening')),months,...(method==='supplied_interest'?{}:{interestMethod:method})};
 const premiumText=$('insured-premium').value.trim();
 const insurance={...currentInput.insurance,premium:premiumText===''?null:read($('insured-premium')),premiumPeriod:$('insured-premium-month').value||null,premiumAlreadyIncluded:$('insured-premium-included').checked};
 const candidate={...currentInput,insurance,debts:[...(currentInput.debts??[]).filter(x=>x.field!==field),d]};
 renderEvaluation(candidate);currentInput=candidate;$('contract-status').textContent='Condiciones aplicadas.';
 }catch(e){$('contract-status').textContent=e.message}
});

function loadPremium(){
 $('insured-premium').value=currentInput?.insurance?.premium??'';
 $('insured-premium-month').value=currentInput?.insurance?.premiumPeriod??'';
 $('insured-premium-included').checked=currentInput?.insurance?.premiumAlreadyIncluded===true;
}
document.addEventListener('insured-scenario',e=>{
 currentInput={scenario:e.detail,insurance:{premium:null,indemnities:[]},debts:[]};
 report=null;$('insured-export').disabled=true;
 for(const id of ['insured-results','insured-schedules'])$(id).replaceChildren();
 loadPremium();editSchedule();
 $('contract-status').textContent='Escenario seleccionado. Complete prima y condiciones contractuales.';
});
