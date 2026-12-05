---
estado: borrador
grado: mixto
fuente: pedido de Nadir del 2026-12-03 (C-262, C-263) y base de la comisión (C-275); NSV-2026-001-v8.pdf:8:Cláusula IV y :18:ANEXO A, Sección A.3, Módulo C (A); acta-2026-11-05-resultados-de-la-recalibracion.md:43 (C-129); 2026-11-05-reporte-del-formulario.md:118 y :139; búsqueda de Claude del 2026-12-03 sobre Uber y DiDi (E, SIN VERIFICAR); plantilla-orden-de-cambio.md
fecha: 2026-12-03
dueño: Nadir Hadad Navarrete
---
# Orden de Cambio (borrador) — Reparto con Uber y DiDi

**BORRADOR. No se ha enviado ni firmado.** La negocia Nadir. No se envía hasta llenar lo de "Lo que falta antes de
enviarla". Mientras no esté firmada, nada de esto existe ni se construye (`NSV-2026-001-v8.pdf:8:Cláusula IV`;
CLAUDE.md §2-bis).

---

## Documento

**Orden de Cambio OC-[número por asignar] al contrato NSV-2026-001**

**Fecha:** [AAAA-MM-DD]
**Partes:** EL PRESTADOR, Nadir Hadad Navarrete, y EL CLIENTE, C. Alfredo Navarrete Molina y C. Christian Emmanuel
Leal Cupich, representado por su interlocutor único, Alfredo Navarrete Molina.

### 1. Qué cambia

Se agrega a la plataforma Lavandi la opción de mandar la recolección y la entrega de un pedido con una plataforma de
envíos externa, además de los repartidores registrados en la app.

1. **Elegir la plataforma al asignar.** Quien asigna el pedido puede elegir, en lugar de un repartidor registrado,
   "Uber" o "DiDi".
2. **Pedir el viaje desde Lavandi.** Lavandi le pide a la plataforma los dos viajes del pedido: de la casa del
   cliente a la lavandería, y de la lavandería a la casa del cliente.
3. **Seguir el viaje.** El estado del viaje que informe la plataforma mueve el estado del pedido en Lavandi
   (Recolectado, Entregado), y quien pidió lo ve en su app como en cualquier otro pedido.
4. **Si el viaje falla o se cancela,** el pedido vuelve a quedar sin asignar y la administración recibe aviso para
   asignarlo de nuevo.
5. **El costo de cada viaje** queda registrado en el pedido y aparece en los reportes de la administración.
6. **La comisión de Lavandi** de un pedido repartido por una plataforma se calcula solo sobre el lavado, sin el envío.
7. **Pruebas** en el ambiente de pruebas de cada plataforma, antes de usarla con pedidos reales.

**No incluye:** Rappi u otras plataformas; elegir la plataforma automáticamente o la más barata; asignación
automática de pedidos; mapa con la posición del repartidor de la plataforma; propinas, pagos o liquidaciones a los
repartidores de la plataforma; atender reclamaciones ante la plataforma.

### 2. Por qué

EL CLIENTE pidió que los pedidos se puedan repartir también con Uber y DiDi, además de repartidores propios y de la
gente de la lavandería. Lo marcó en el formulario del 5 de noviembre de 2026 y lo repitió el 3 de diciembre de 2026.

### 3. Qué no cambia

- La app del repartidor sigue como dice el contrato. Repartidores propios y empleados de la lavandería registrados
  como repartidores siguen incluidos, sin costo adicional.
- Las fechas del contrato no cambian: la entrega formal sigue siendo el 27 de diciembre de 2026. Esta Orden de Cambio
  se ejecuta después.
- El precio del contrato no cambia.

### 4. Condiciones previas, a cargo de EL CLIENTE

Antes de empezar, EL CLIENTE entrega por escrito, por cada plataforma:

1. Su cuenta de empresa con la plataforma, a su nombre y con su forma de pago.
2. La aprobación de la plataforma para conectar Lavandi a su servicio de envíos, con acceso a su ambiente de pruebas.
3. La confirmación de la plataforma de que da servicio de envíos en Durango, Torreón y Matamoros.

Lo que cobre cada plataforma por cada viaje lo paga EL CLIENTE directamente a la plataforma. No forma parte de esta
Orden de Cambio.

### 5. Efecto en el plazo

[N] semanas por plataforma, contadas desde que EL CLIENTE entregue las tres condiciones previas de esa plataforma.
Cada plataforma se trabaja por separado: si una no da acceso, no detiene a la otra.

### 6. Efecto en el precio

[Monto] más IVA por la conexión con Uber y [monto] más IVA por la conexión con DiDi. [Forma y fecha de pago.]

Si una plataforma no da acceso dentro de [plazo] desde la firma, esa parte se cancela sin costo para las dos partes.

### 7. Condiciones

- Esta Orden de Cambio surte efectos al firmarla las dos partes. Nada de lo que describe se ejecuta antes.
- Lo que no modifica esta Orden de Cambio sigue como en el contrato y sus anexos.

**Firmas**

| EL PRESTADOR | EL CLIENTE |
|---|---|
| Nadir Hadad Navarrete | Alfredo Navarrete Molina · Christian Emmanuel Leal Cupich |
| Fecha: | Fecha: |

---

## Lo que falta antes de enviarla (no se envía)

| # | Qué | Quién | Dónde |
|---|---|---|---|
| 1 | Las semanas por plataforma: las estima Arthur | Arthur | DD-144 |
| 2 | El monto por plataforma, la forma de pago y el plazo para cancelar sin costo | Nadir | DD-144 |
| 3 | El número de la Orden de Cambio. No hay ninguna en el vault; la hoja del cambio de pasarela (DD-079) podría tomar la primera | Nadir | — |
| 4 | Quién asigna los pedidos (DD-014) y si la lavandería puede entregar con su gente (DD-022). El punto 1 del documento depende de DD-014 | EL CLIENTE | DD-014, DD-022 |
| 6 | La base de la comisión con plataformas ya está decidida (C-275): solo el lavado. Queda en el punto 1.6 del documento | — | — |
| 5 | Que el cliente sepa, antes de firmar, que puede no recibir acceso a las plataformas (abajo) y cuánto le costaría cada pedido | Nadir | Mensaje de envío |

## Lo que encontró Claude sobre las plataformas (grado E, SIN VERIFICAR, consultado el 2026-12-03)

- **Uber Direct.** Su página para comercios en México dice que la API está pensada para negocios de **más de 1,000
  entregas al mes**; con menos, se usa su panel web, a mano. No cobra alta ni mínimos: se paga por entrega, según
  distancia y velocidad. En 2023 Uber anunció el servicio para comercios en 68 ciudades de México. No se encontró
  documentación técnica pública ni precios vigentes. Fuentes: <https://merchants.ubereats.com/mx/en/services/uber-direct>,
  <https://www.uber.com/mx/es/newsroom/uber-direct>.
- **DiDi Entrega.** No se encontró una API pública de envíos para terceros en México; sí el servicio dentro de su app
  (Entrega Light, paquetes de menos de 10 kg, desde 29 pesos, según prensa). Fuentes:
  <https://dplnews.com/?p=191343>, <https://expansion.mx/tecnologia/2023/05/04/didi-entrega-light>.
- **Lo que implica.** Con el volumen de arranque, Uber puede no dar acceso a la API y DiDi puede no tenerla. Por eso
  las condiciones previas del punto 4 van antes de cualquier trabajo y la cláusula de cancelación sin costo del
  punto 6 protege a las dos partes. La alternativa sin Orden de Cambio es pedir el viaje a mano desde el panel de Uber
  o la app de DiDi; depende de DD-022 (quién marca el estado si no hay repartidor de la app).
- **El costo por viaje.** Con la tarifa que Uber anunciaba en 2023, dos viajes por pedido salían en unos $98 más IVA,
  casi el triple de los $35 de envío de C-31 (`2026-10-09-guia-de-reunion-decisiones-del-negocio.md:257`; cuenta, no
  cotización). Con "envío incluido y pedido mínimo de $250", conviene que el cliente lo revise antes de pagar por la
  conexión.

## Por qué está redactada así (no se envía)

| Parte | Para qué |
|---|---|
| "No incluye" con asignación automática y pagos a repartidores | Son exclusiones del Módulo C (`:18:A.3`); esta Orden de Cambio no las abre |
| Condiciones previas del cliente | Las cuentas con terceros van a nombre del cliente, igual que las tiendas y el alojamiento (`:34:B.11`); y sin acceso no hay qué construir |
| Una plataforma a la vez, con cancelación sin costo | El acceso a las dos APIs está en duda; ninguna parte paga por algo que no se puede hacer |
| "Se ejecuta después" del 27 de diciembre | Las fechas del contrato no se mueven (CLAUDE.md §2-bis, punto 6) |

## Control interno (no se envía)

| Campo | Valor |
|---|---|
| Número | por asignar |
| Enviada el | |
| Firmada el | |
| PDF firmado | `cliente/ordenes-de-cambio/` con el mismo nombre |
| Cierra | DD-144 al firmar o al descartarse |
