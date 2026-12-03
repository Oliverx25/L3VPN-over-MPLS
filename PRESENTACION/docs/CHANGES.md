# Resumen de la refactorización

## Problemas detectados en la versión previa

- Contenido denso en tarjetas genéricas, tipografía remota y estética tipo landing.
- Nombres individuales en portada; sin anexo Containerlab ni bibliografía formal.
- Un solo laboratorio enfatizado; el repositorio tiene tres proyectos (CORP, EMPRESARIAL, NOS).
- Sin notas del presentador, índice por secciones ni modo pantalla completa.
- Animaciones decorativas (Framer Motion) sin control didáctico por etapas.
- Riesgo de mezclar afirmaciones generales con resultados de laboratorio.

## Cambios realizados

- Reescritura completa del contenido en ocho bloques + anexo + bibliografía.
- Separación de contenido (`src/content`), componentes, hooks y estilos.
- Tipografías locales via Fontsource (offline tras instalar dependencias).
- Controles: teclado, fullscreen (F), índice (I), notas (N), anexo (A).
- StepPlayer para recorrido de paquete, PUSH/SWAP/POP y VRF.
- Datos de laboratorios alineados a YAML/guías del repo; mediciones solo documentadas.
- Portada sin nombres individuales ni número de equipo inventado.
- Documentación de ejecución, assets y verificaciones.

## Qué no se tocó

- Configuraciones, topologías y scripts de `L3VPN-over-MPLS` (repositorio externo).
