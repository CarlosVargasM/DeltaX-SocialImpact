export function allocateIndemnity({amount,destination,outstandingDebt,status}){
 if(amount===null||amount===undefined||!destination||!status)return null;
 if(!Number.isFinite(amount)||amount<0||!['producer','lender'].includes(destination)||!['paid','scenario'].includes(status))throw new RangeError('Invalid indemnity');
 if(destination==='lender'&&(!Number.isFinite(outstandingDebt)||outstandingDebt<0))return null;
 const debtReduction=destination==='lender'?Math.min(amount,outstandingDebt):0;
 return {status,producerCash:destination==='producer'?amount:0,debtReduction,unallocated:destination==='lender'?amount-debtReduction:0,remainingDebt:destination==='lender'?outstandingDebt-debtReduction:outstandingDebt??null};
}
