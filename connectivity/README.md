# DeltaX Connectivity Intelligence
Capacidad compartible de DeltaX-SocialImpact (sucesor funcional del proyecto TerritorialImpact). No se crea otro repositorio ni maestro. Datos numéricos y geometrías autorizadas; ningún mapa raster ni datos personales. Investigación/pilotos, sin contratación de servicios.

## Adquisición y evidencia
- OpenCelliD: CSV nacional, deduplicación por contenido y revisión diaria. Cobertura colaborativa, no inventario de torres. Token existente por entorno; nunca en Git.
- OSIPTEL: CSV oficial mediante recurso CKAN, con checksum y revisión de publicación. El período real viene del CSV, no de la fecha de publicación del catálogo.
- ASEP: GeoJSON oficiales RBS y sitios descargados y validados; fecha de datos y condiciones de redistribución aún sin verificar.
- Ookla: Parquet trimestral de rendimiento móvil para investigación no comercial. Los archivos publicados llaman `tile` a la columna del polígono; también se aceptan los extractos anteriores de DeltaX con `tiles`. Fuente: https://github.com/teamookla/ookla-open-data. No informa cobertura absoluta ni mediciones dentro de cada parcela.
- SIGET, INDOTEL, GSMA y CellMapper: consultar catálogo de fuentes; no se presume permiso de descarga masiva.
- [Catálogo detallado](sources.json) y [evidencia de descarga real](source-evidence.json).

## Uso (desde la raíz)
```sh
python -m pip install -r connectivity/requirements.txt
python -m unittest discover -s connectivity -v
# Ejemplos: rutas de caché y maestro central existente, no archivos nuevos de territorio.
python connectivity/acquire.py osiptel --cache /ruta/cache-central/connectivity
python connectivity/acquire.py asep --cache /ruta/cache-central/connectivity
python connectivity/acquire.py opencellid --mcc 706 716 370 714 --cache /ruta/cache-central/connectivity
python connectivity/engine.py --master /ruta/maestro-autorizado.geojson --id-field id \
  --cells /ruta/archivo1.csv.gz /ruta/archivo2.csv.gz \
  --osiptel /ruta/osiptel.csv --out /ruta/resultados/connectivity.json
```
El motor recibe una FeatureCollection WGS84 con la clave única real (configurable mediante --id-field) o el maestro existente `DeltaX-MRV/engine/DeltaX-Master-Geometries.json`, comprobando sus hashes de geometría comprimida y uniendo las parcelas en memoria. No crea un maestro nuevo. Los módulos oficiales nacionales se aplican solo al país correspondiente cuando consta el país. No se publica ni se modifica. El análisis no tiene países, fincas, número de territorios o período fijos. El operador decide las fuentes y períodos disponibles. Para el extracto OpenCelliD, indicar los países relevantes y suficiente entorno geográfico; la distancia es aproximada a celdas del extracto, no a las estaciones reales. Para ASEP, --asep-rbs y --asep-sites reciben las capas originales; cuenta registros y ubicaciones únicas, bandas, tecnologías y alturas reportadas sin inferir torres físicas. Para polígonos declarados, pasar --coverage GeoJSON con propiedades source, period, operator y technology. Para Ookla, usar --ookla archivo.parquet --ookla-period AAAA-QN --noncommercial-research. No mezclar trimestres en un archivo. No publicar resultados bajo licencias incompatibles; conservar atribución y condiciones por fuente. El informe JSON conserva huellas de los insumos.

## Indicadores que ejecuta el motor
- Nº de celdas observadas dentro del territorio, redes MCC:MNC, tecnología, muestras, fecha de última observación y distancia aproximada a la celda más cercana del extracto.
- Superficie (%) intersectada con polígonos declarados, separada por fuente, período, operador y tecnología. La ausencia de polígonos no demuestra falta de cobertura.
- OSIPTEL: centroides de localidades declaradas dentro del territorio, operadores, cobertura tecnológica por localidad y período; no sumar estaciones base reportadas por localidades como torres físicas.
- Ookla: superficie intersectada por celdas de medición, número de pruebas, velocidad media de descarga/subida ponderada por pruebas y latencia; no extrapolar a toda la superficie.

## Pendientes operativos
La ruta del maestro vigente se verificó y se ejecutó sobre él (ver [evidencia territorial real](territory-evidence.json)); configurar su referencia estable y el almacenamiento compartido autorizado (no duplicar SQL central ni crear un maestro sustituto), registrar credencial OpenCelliD si falta, verificar licencias y fecha de ASEP, rutas de descarga de SIGET/INDOTEL y normalizar sus esquemas. Integrar superficie-población, relieve GLO-30 y vegetación CHM desde fuentes numéricas maestras; requerir altura, frecuencia y azimut reales para modelos de propagación. No emitir índice compuesto, intensidad de señal, cobertura de sensores ni estimación sectorial sin datos o metodología adecuados. No se programan descargas recurrentes hasta confirmar almacenamiento persistente y acceso; el comando de adquisición es idempotente y apto para la agenda existente. No se publican datos originales ni resultados de territorios privados en este repositorio público.
