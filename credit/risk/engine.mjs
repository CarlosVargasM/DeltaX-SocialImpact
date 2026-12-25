// DeltaX: scenario engine. Observed or illustrative scenarios. No trained credit score.
function evaluateScenario(s){
  if(!s||typeof s!=="object")throw Error("Escenario requerido");
  if(!["SV","PE","DO","PA"].includes(s.country))throw Error("País fuera del alcance AFCIA");
  if(!["USD","PEN","DOP","PAB"].includes(s.currency))throw Error("Moneda no admitida");
  if(typeof s.demo!=="boolean")throw Error("Identifique si los datos son sintéticos o no");
  const nonneg=(x,k)=>{if(typeof x!=="number"||!Number.isFinite(x)||x<0)throw Error("Valor faltante o inválido: "+k);return x};
  const start=nonneg(s.openingCash,"saldo inicial");
  if(typeof s.name!=="string"||!s.name.trim()||typeof s.source!=="string"||!s.source.trim())throw Error("Identificación y fuente requeridas");
  if(!Array.isArray(s.months)||s.months.length===0)throw Error("Se requiere al menos un mes; los meses deben ser consecutivos");
  const openingInventoryKg=nonneg(s.openingInventoryKg??0,"inventario inicial");
  let inventory=openingInventoryKg;
  const openingReceivables=nonneg(s.openingReceivables??0,'cuentas por cobrar iniciales');
  let receivables=openingReceivables;
  const explicitCollections=s.collectionMode==='explicit';
  if(s.collectionMode!==undefined&&!['explicit','immediate'].includes(s.collectionMode))throw Error('Modo de cobro inválido');
  let previous=null,cash=start,minimum=start,firstGap=null,negativeMonths=0;
  let totals={productionKg:0,agriculturalReceipts:0,otherReceipts:0,operatingCosts:0,householdCosts:0,taxes:0,capitalCosts:0,existingDebt:0,proposedDebt:0,cfads:0,debtService:0,netCash:0};
  const monthly=s.months.map((m,i)=>{
    if(!m||typeof m.month!=="string"||!/^\d{4}-(0[1-9]|1[0-2])$/.test(m.month))throw Error("Mes inválido");
    const [y,mo]=m.month.split("-").map(Number),ordinal=y*12+mo;
    if(previous!==null&&ordinal!==previous+1)throw Error("Meses duplicados, desordenados o incompletos");
    previous=ordinal;
    const fields=["productionKg","soldKg","pricePerKg","otherReceipts","operatingCosts","householdCosts","taxes","capitalCosts","existingDebt","proposedDebt"];
    for(const k of fields)nonneg(m[k],m.month+" "+k);
    const inventoryBefore=inventory;
    inventory+=m.productionKg;
    if(!Number.isFinite(inventory)||m.soldKg>inventory)throw Error("Ventas mayores que existencias disponibles");
    inventory-=m.soldKg;
    const agriculturalSales=m.soldKg*m.pricePerKg;
    const openingMonthReceivables=receivables;
    const agriculturalReceipts=explicitCollections?nonneg(m.agriculturalReceipts,m.month+' cobros agrícolas'):agriculturalSales;
    receivables+=agriculturalSales-agriculturalReceipts;
    if(!Number.isFinite(receivables)||receivables < -1e-8)throw Error('Cobros superiores a ventas y cuentas por cobrar');
    receivables=Math.max(0,receivables);
    const cfads=agriculturalReceipts+m.otherReceipts-m.operatingCosts-m.householdCosts-m.taxes-m.capitalCosts;
    const debtService=m.existingDebt+m.proposedDebt,netCash=cfads-debtService;
    cash+=netCash;if(![agriculturalReceipts,cfads,debtService,netCash,cash].every(Number.isFinite))throw Error("Desbordamiento numérico");
    minimum=Math.min(minimum,cash);if(cash<0){negativeMonths++;if(!firstGap)firstGap=m.month;}
    const values={productionKg:m.productionKg,agriculturalReceipts,otherReceipts:m.otherReceipts,operatingCosts:m.operatingCosts,householdCosts:m.householdCosts,taxes:m.taxes,capitalCosts:m.capitalCosts,existingDebt:m.existingDebt,proposedDebt:m.proposedDebt,cfads,debtService,netCash};
    for(const k of Object.keys(totals)){totals[k]+=values[k];if(!Number.isFinite(totals[k]))throw Error("Desbordamiento de totales");}
    return {month:m.month,...values,soldKg:m.soldKg,agriculturalSales,openingReceivables:openingMonthReceivables,closingReceivables:receivables,openingInventoryKg:inventoryBefore,closingInventoryKg:inventory,dscr:debtService>0?cfads/debtService:null,closingCash:cash};
  });
  return {schema:"deltax.credit.risk/0.1",demo:s.demo,country:s.country,currency:s.currency,name:s.name,source:s.source,openingCash:start,openingInventoryKg,closingInventoryKg:inventory,openingReceivables,closingReceivables:receivables,collectionMode:explicitCollections?'explicit':'immediate',totals,monthly,dscr:totals.debtService>0?totals.cfads/totals.debtService:null,endingCash:cash,minimumCash:minimum,maximumLiquidityGap:Math.max(0,-minimum),firstGapMonth:firstGap,negativeMonths,probabilityOfDefault:null,lossGivenDefault:null,exposureAtDefault:null,expectedLoss:null,probabilityStatus:"not_calibrated",decision:null,limitations:[s.demo?"Supuestos sintéticos; no equivale a score FICO ni decisión crediticia.":"Datos declarados no sintéticos; no verificados independientemente ni equivalentes a score FICO.",explicitCollections?"Cobros explícitos y cuentas por cobrar acumuladas; sin valoración contable del inventario.":"Supuesto de cobro inmediato; inventario físico sin valoración contable.","No representa probabilidades de eventos; no usar como aprobación."]};
}

function demoScenario({country="SV",currency="USD",name="base",production=6700,price=4,openingCash=12000,operatingCosts=12000,householdCosts=0,taxes=0,capitalCosts=0,existingDebt=0,proposedDebt=10000}={}){
 const months=Array.from({length:12},(_,i)=>({month:"2027-"+String(i+1).padStart(2,"0"),productionKg:i===11?production:0,soldKg:i===11?production:0,pricePerKg:price,otherReceipts:0,operatingCosts:i===11?operatingCosts-11*(operatingCosts/12):operatingCosts/12,householdCosts:i===11?householdCosts-11*(householdCosts/12):householdCosts/12,taxes:i===11?taxes:0,capitalCosts:i===0?capitalCosts:0,existingDebt:i===11?existingDebt:0,proposedDebt:i===11?proposedDebt:0}));
 return {country,currency,name,demo:true,source:"Escenario ilustrativo, no datos de finca",openingCash,months};
}

function expectedLossIllustrative(pd,lgd,ead){
 for(const [name,val] of [["PD",pd],["LGD",lgd],["EAD",ead]])if(typeof val!=="number"||!Number.isFinite(val)||val<0||(name!=="EAD"&&val>1))throw Error("Supuesto inválido: "+name);
 const value=pd*lgd*ead;if(!Number.isFinite(value))throw Error("Desbordamiento");
 return {demo:true,expectedLoss:value,pd,lgd,ead,source:"Supuestos externos ficticios; no estimación calibrada"};
}

function testRisk(){
 const results=[];function check(name,fn){try{if(!fn())throw Error("assertion");results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}}
 const close=(a,b)=>Math.abs(a-b)<1e-8;
 const rejects=(fn)=>{try{fn();return false}catch{return true}};
 const low=()=>evaluateScenario(demoScenario({production:5400}));
 const base=()=>evaluateScenario(demoScenario());
 const high=()=>evaluateScenario(demoScenario({production:8500}));
 check("DSCR inferior 0.96",()=>close(low().dscr,.96));
 check("DSCR base 1.48",()=>close(base().dscr,1.48));
 check("DSCR superior 2.20",()=>close(high().dscr,2.2));
 check("Estrés conjunto precio y rendimiento 0.42",()=>close(evaluateScenario(demoScenario({production:5400,price:3})).dscr,.42));
 check("Pérdida total conserva gastos",()=>close(evaluateScenario(demoScenario({production:0})).dscr,-1.2));
 check("Brecha liquidez pese a DSCR anual favorable",()=>{const r=evaluateScenario(demoScenario({openingCash:0}));return r.dscr>1&&r.maximumLiquidityGap===11000&&r.firstGapMonth==="2027-01"});
 check("Sin deuda, DSCR nulo",()=>evaluateScenario(demoScenario({proposedDebt:0})).dscr===null);
 check("Sin PD calibrada ni decisión",()=>base().probabilityOfDefault===null&&base().decision===null&&base().expectedLoss===null);
 check("Rechaza costo faltante",()=>{const s=demoScenario();delete s.months[0].taxes;return rejects(()=>evaluateScenario(s))});
 check("Rechaza meses duplicados",()=>{const s=demoScenario();s.months[1].month=s.months[0].month;return rejects(()=>evaluateScenario(s))});
 check("Permite ventas de cosechas anteriores",()=>{const s=demoScenario();s.months[0].productionKg=10;s.months[1].soldKg=7;const r=evaluateScenario(s);return r.monthly[1].closingInventoryKg===3&&r.closingInventoryKg===3});
 check("Admite inventario inicial",()=>{const s=demoScenario();s.openingInventoryKg=5;s.months[0].soldKg=5;return evaluateScenario(s).monthly[0].closingInventoryKg===0});
 check("Rechaza ventas sin inventario",()=>{const s=demoScenario();s.months[0].soldKg=1;return rejects(()=>evaluateScenario(s))});
 check("Incluye gastos familiares y ambas deudas",()=>close(evaluateScenario(demoScenario({householdCosts:2000,existingDebt:2000})).dscr,12800/12000));
 check("Admite datos declarados no sintéticos",()=>{const s=demoScenario();s.demo=false;return evaluateScenario(s).demo===false});
 check("Admite períodos consecutivos distintos de 12 meses",()=>{const s=demoScenario();s.months=s.months.slice(0,3);return evaluateScenario(s).monthly.length===3});
 check("Pérdida esperada ejemplo 240",()=>close(expectedLossIllustrative(.04,.6,10000).expectedLoss,240));
 check("Rechaza PD fuera de rango",()=>rejects(()=>expectedLossIllustrative(1.1,.6,10000)));
 check("AFCIA tres países y moneda explícita",()=>["SV","PE","DO"].every((country,i)=>evaluateScenario(demoScenario({country,currency:["USD","PEN","DOP"][i]})).country===country));
 check('Venta a crédito y cobro posterior',()=>{const s=demoScenario();s.months=s.months.slice(0,2);s.collectionMode='explicit';s.months[0].productionKg=10;s.months[0].soldKg=10;s.months[0].agriculturalReceipts=0;s.months[1].agriculturalReceipts=40;const r=evaluateScenario(s);return r.monthly[0].closingReceivables===40&&r.monthly[0].agriculturalReceipts===0&&r.closingReceivables===0&&r.monthly[1].agriculturalReceipts===40});
 check('Rechaza cobros sin respaldo',()=>{const s=demoScenario();s.collectionMode='explicit';s.months[0].agriculturalReceipts=1;return rejects(()=>evaluateScenario(s))});
 check('Cobro de saldo inicial',()=>{const s=demoScenario();s.months=s.months.slice(0,1);s.collectionMode='explicit';s.openingReceivables=50;s.months[0].agriculturalReceipts=20;return evaluateScenario(s).closingReceivables===30});
 return results;
}
export {evaluateScenario,demoScenario,expectedLossIllustrative,testRisk};
