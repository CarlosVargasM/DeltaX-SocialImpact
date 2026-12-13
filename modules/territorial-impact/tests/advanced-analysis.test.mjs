import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate} from '../advanced-analysis.mjs';
const r={comunidad:'A',periodo_base:'2025',periodo_actual:'2026',fuente:'fixture',moneda:'USD',metodo_conteo:'fixture',hogares_base:'10',hogares_actual:'15',productores_base:'5',productores_actual:'6',valor_agricola_base:'100',valor_agricola_actual:'200',valor_productores_base:'40',valor_productores_actual:'100'};
test('aligned changes and undefined shares',()=>{const x=evaluate([r])[0];assert.equal(x.householdsChange,5);assert.equal(x.shareChangePp,10);assert.equal(evaluate([{...r,valor_agricola_base:'0',valor_productores_base:'0'}])[0].shareChangePp,null);assert.throws(()=>evaluate([r,r]),/duplicada/);});
