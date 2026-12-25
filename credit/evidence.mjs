export const modules=['MRV','Risk','Field','FoodSecurity','AgroEconomy','MarketAccess'];
export function attach({module,document,source,period,territory,plot,country}){
 if(!modules.includes(module)||!document||typeof document!=='object'||!source?.trim()||!period?.trim()||!territory?.trim()||!plot?.trim()||!['SLV','PER','DOM','PAN'].includes(country))throw Error('Metadatos requeridos');
 const dc=document.country||document.metadata?.country||document.country_reference;if(dc&&dc!==country)throw Error('País de informe distinto');
 return {module,source,period,territory,plot,country,status:'attached_not_independently_verified',document};
}
export function passport(profile,items){if(!['SLV','PER','DOM','PAN'].includes(profile.country)||!profile.plot||!profile.producerRef||!profile.territory)throw Error('Perfil requerido');if(!items.length||items.some(x=>x.country!==profile.country||x.plot!==profile.plot||x.territory!==profile.territory))throw Error('Evidencias no corresponden a referencia declarada');return {schema:'deltax.credit.evidence/1',profile,items,generatedAt:new Date().toISOString(),decision:null,creditScore:null,verification:'declared_not_verified',missingModules:modules.filter(m=>!items.some(x=>x.module===m))}}
