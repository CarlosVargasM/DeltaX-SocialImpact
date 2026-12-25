import {evaluateInsuredFinancing} from './insured-financing.mjs';
const $=id=>document.getElementById(id);
let report=null;
function row(id,values){const tr=document.createElement('tr');for(const v of values){const td=document.createElement('td');td.textContent=v;tr.append(td)}$(id).append(tr)}
$('insured-file').addEventListener('change',async()=>{
 report=null;$('insured-export').disabled=true;$('insured-error').textContent='';
 for(const id of ['insured-results','insured-schedules'])$(id).replaceChildren();
 try{
 const file=$('insured-file').files[0];if(!file)return;
 const input=JSON.parse(await file.text()),r=evaluateInsuredFinancing(input);
 if(r.status!=='scenario')throw Error(r.status);
 const fmt=n=>n==null?'No informado':new Intl.NumberFormat('es',{style:'currency',currency:input.scenario.currency}).format(n);
 for(const [name,v] of [['Base',r.baseline],['Pagadas',r.paid.financial],['Pagadas y proyectadas',r.conditional.financial]])row('insured-results',[name,fmt(v?.totals.debtService),fmt(v?.endingCash),fmt(v?.maximumLiquidityGap),v?.dscr==null?'No calculable':v.dscr.toFixed(2)]);
 for(const [name,v] of [['Pagadas',r.paid],['Pagadas y proyectadas',r.conditional]])for(const d of v.schedules)for(const m of d.rows)row('insured-schedules',[name+' / '+(d.field==='existingDebt'?'Vigente':'Nueva'),m.month,fmt(m.debtReduction),fmt(m.principal),fmt(m.interest),fmt(m.closingPrincipal)]);
 report={input,result:r};$('insured-export').disabled=false;
 }catch(e){$('insured-error').textContent=e.message}
});
$('insured-export').addEventListener('click',()=>{if(!report)return;const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='deltax-seguros-financiamiento.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
