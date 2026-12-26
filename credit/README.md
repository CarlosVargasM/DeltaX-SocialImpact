# DeltaX Financial Passport / Expediente crediticio agrícola

Módulo independiente dentro de DeltaX-WFP. No constituye una entidad prestamista, ni aprueba/rechaza créditos, ni emite una calificación de personas. El expediente reúne evidencia para revisión humana por la institución financiera. No almacenar datos reales de productores en GitHub; el repositorio es público.

## Alcance propio
- Identificación de productor y finca mediante referencias internas; titularidad/tenencia y evidencia documental por confirmar.
- Evidencia agrícola, territorial, climática y ambiental, con procedencia, fecha, unidades, cobertura, método y estado (observado, declarado, estimado, faltante).
- Historial de ventas y costos, flujo mensual, obligaciones, escenarios de cosecha e ingresos; cálculos separados por moneda y periodo. No tratar CO2 estimado como ingreso ni valor de garantía. Solo reconocer ventas ambientales efectivas como ingresos observados.
- Estado de completitud documental (no es scoring crediticio), revisión humana, exportación de expediente con consentimiento limitado, trazabilidad y control de acceso.
- Interfaz en español, visualización comprensible para pequeños productores; extensión futura EN y soporte de cultivos múltiples.

## Fuentes DeltaX (contratos internos pendientes de validación)
AgroEconomy: ventas y precios; Forecast: cosechas e ingresos proyectados; MRV/EarthEngine: mediciones ambientales independientes; GeoVerify: evidencia geográfica; Satellite: cobertura y fechas; Leaf: identificación de cultivos; LiDAR: topografía; Water/Soil/Climate/Risk/EarlyWarning: condiciones de producción y amenazas; MarketAccess/Insurance/Field/TerritorialImpact: evidencia complementaria. No duplicar motores ni solicitar archivos de coordenadas; usar identificador de finca autorizado y resolver geometría por fuente. No afirmar que los conectores ya funcionan.

## Integraciones externas bloqueadas
- AgroWeb3: identidad, credenciales verificables, emisión/consulta y billetera según permisos; sin endpoint supuesto, sin claves, sin llamadas.
- Proyecto peruano de billeteras digitales: nombre/alcance API por confirmar; antecedente de LNET y AgroWeb3 en Perú. Mantener adaptador separado hasta confirmar si es el mismo sistema. No custodiar fondos, ni iniciar pagos.
- Habilitar solo después de recibir documentación, credenciales de entorno de pruebas, permisos y consentimiento. Usar secrets del entorno, nunca código, chat ni datos de producción en pruebas.

## Territorios
El expediente toma nombre, país y superficie registrada del maestro de DeltaX-MRV. Esa referencia no acredita titular, superficie cultivada, ventas ni capacidad de pago. Perú: posible aplicación en Huánuco, sujeta a confirmación de alcance y autorización. Usar datos ficticios únicamente para demostraciones.

## Primera entrega
`index.html`: prototipo local sin dependencias y sin persistencia, cálculo de flujos observados/proyectados y exportación JSON controlada. No es plataforma productiva: faltan conectores reales, autenticación/autorización de servidor, cifrado y auditoría persistente, revisión legal y validación con bancos. Abrir localmente en el navegador.
