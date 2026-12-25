export function documentary(checks){
 const counts={verified:0,failed:0,pending:0,notApplicable:0,bank:0,shared:0};
 const seen=new Set();
 for(const c of checks){
  if(!c.id||seen.has(c.id))throw Error("Identificador duplicado o ausente");
  seen.add(c.id);
  if(c.actor==="bank"){counts.bank++;continue}
  if(c.actor==="producer_or_bank"){counts.shared++;continue}
  if(c.actor!=="producer")throw Error("Responsable desconocido");
  const evidence=typeof c.reference==="string"&&c.reference.trim().length>0;
  if(c.status==="no_aplica"&&evidence)counts.notApplicable++;
  else if(c.status==="verificado"&&evidence)counts.verified++;
  else if(c.status==="no_cumple"&&evidence)counts.failed++;
  else counts.pending++;
 }
 const denominator=counts.verified+counts.failed+counts.pending;
 return {...counts,denominator,documentaryCompletion:denominator?counts.verified/denominator:null,scope:"producer controls in selected published profile; shared responsibilities require allocation"};
}
export function harvest(actual,reference){
 if(actual==null||reference==null)return {status:"missing",deviation:null};
 if(!Number.isFinite(actual)||!Number.isFinite(reference)||actual<0||reference<0)throw Error("Producción inválida");
 return {actual,reference,difference:actual-reference,deviation:reference>0?(actual-reference)/reference:null,status:actual<reference?"below_reference":actual>reference?"above_reference":"at_reference"};
}
export function passport({checks,actualHarvest,referenceHarvest,financial=null,forecast=null}){
 return {documentary:documentary(checks),productive:harvest(actualHarvest,referenceHarvest),financial,forecast,combinedScore:null};
}
