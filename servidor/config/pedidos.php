<?php

/*
|--------------------------------------------------------------------------
| El pedido
|--------------------------------------------------------------------------
|
| openspec/changes/resumen-y-confirmacion/design.md, decisión 1; C-188.
|
*/

return [

    /*
     * El código, en estados_pedido, del estado interno en que nace el pedido al aceptar el resumen y en que espera su
     * pago. No es ninguno de los cinco que ve el usuario: el pedido pasa a Confirmado solo cuando la pasarela confirma
     * el pago (C-188).
     *
     * Es por_pagar (ADR-0021, decisión 2), que siembra la migración 2026_11_21_410000. Si estuviera vacío, no existiera
     * en estados_pedido o fuera un estado que ve el usuario, POST /api/pedidos respondería 503 sin crear nada.
     */
    'estado_previo_al_pago' => 'por_pagar',

    /*
     * El largo máximo, en caracteres, del motivo con que la lavandería rechaza un pedido. El contrato pide el motivo y
     * no le pone largo (NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #2): es un límite técnico, configurable
     * (openspec/changes/pedidos-de-la-lavanderia/design.md, pregunta 3).
     */
    'motivo_de_rechazo_maximo' => 500,

    /*
     * Hasta cuántos días después de la recolección puede la lavandería poner, al aceptar, el día en que estará lista la
     * ropa (App\Pedidos\HoraLista; pedidos-lavanderia-E26). La Orden de Cambio 3 no pone un tope: es un límite técnico,
     * PROVISIONAL, para que un error de captura no prometa una fecha lejana. No es un dato del negocio.
     */
    'dias_para_estar_lista' => (int) env('PEDIDOS_DIAS_PARA_ESTAR_LISTA', 7),

    /*
     * El largo máximo, en caracteres, del comentario opcional de la calificación del servicio. El contrato pide el
     * comentario y no le pone largo (NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo A #14): es un límite técnico,
     * configurable, para proteger la tabla (openspec/changes/historial-y-calificacion/design.md, "La calificación").
     */
    'comentario_de_calificacion_maximo' => 1000,

    /*
     * Hasta cuántos minutos antes del inicio de la ventana de recolección elegida puede su dueño cancelar el pedido
     * pagado, con el reembolso de lo que pagó: 30 (C-259, "hasta 30 minutos antes de la recolección"; C-289, "cuentan
     * desde que inicia" la ventana). Pasado ese límite la app no ofrece cancelar (estados-E29 y E32). Es una sola regla,
     * no una por plaza: C-259 no las distingue. La app muestra el mismo número en el resumen
     * (movil/src/pedido/cancelacion.ts; confirmacion-E04); si cambia aquí, cambia allá.
     */
    'minutos_para_cancelar' => 30,

    /*
     * Los estados, por su código en estados_pedido, desde los que su dueño repite un pedido del historial
     * (NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo A #13, "opción de repetir pedido"; historial-E23): los que ya
     * terminaron, entregado, cancelado y rechazado. Uno que espera su pago se paga; uno en curso, se sigue. El contrato
     * no dice desde qué estados se repite: es la lectura provisional de DD-107 (BR-25), recomendación de Claude, y la DD
     * sigue abierta (openspec/changes/historial-y-calificacion/design.md, "Repetir un pedido"). La app no lo repite:
     * lee "se_puede_repetir" del historial (App\Pedidos\RepeticionDelPedido).
     */
    'se_repite_en' => ['entregado', 'cancelado', 'rechazado'],

    /*
     * Los kilos que la persona calcula que lleva, al elegir el servicio del pedido (C-296). El contrato cobra por kilo
     * ("precios por kilo", NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #5) y pide un "precio estimado" en el
     * resumen (Módulo A #9): el precio estimado es esos kilos por el precio por kilo del servicio en la lavandería, y es
     * el monto del cobro (pago-E14). No incluye el envío, que sigue sin precio (DD-019, DD-025).
     *
     * El mínimo, el máximo y el paso con que se eligen salen del entorno. El servidor rechaza otros kilos al crear el
     * pedido, y le da los mismos a la app en el perfil de la lavandería para su selector (App\Pedidos\KilosEstimados).
     *
     * PROVISIONALES: los valores por omisión (1, 50 y 0.5 kilos) son límites técnicos para que el selector funcione
     * (openspec/changes/resumen-y-confirmacion/design.md, "Los kilos estimados"). No son datos del negocio: el pedido
     * mínimo, si lo hay, y lo que pasa al pesar los fija EL CLIENTE (DD-012, DD-025).
     */
    'kilos' => [
        'minimo' => env('PEDIDOS_KILOS_MINIMO', '1'),
        'maximo' => env('PEDIDOS_KILOS_MAXIMO', '50'),
        'paso' => env('PEDIDOS_KILOS_PASO', '0.5'),
    ],

    /*
     * Las prendas que la persona agrega de la libreta (C-298 y C-299; App\Pedidos\PrendasDelPedido): cuántas distintas en
     * un pedido y cuántas piezas de cada una, a lo más. Son límites técnicos, PROVISIONALES, para proteger el pedido de un
     * error de captura; no son datos del negocio. Desde C-298, "kilos" de arriba son los aproximados de otras prendas, las
     * que no están en la libreta: con prendas, pueden faltar.
     */
    'prendas' => [
        'lineas_maximas' => (int) env('PEDIDOS_PRENDAS_DISTINTAS_MAXIMAS', 100),
        'piezas_maximas' => (int) env('PEDIDOS_PIEZAS_MAXIMAS', 99),
    ],

    /*
     * El monto mínimo de un pedido, en pesos con hasta dos decimales (App\Pedidos\MontoMinimo; confirmacion-E20): un
     * pedido cuyo precio estimado queda debajo no se crea (422 en "monto"), y la app lo dice antes de llegar al resumen.
     * Sin él, un pedido de una sola prenda ligera podía quedar debajo del cobro mínimo de la pasarela, que entonces no da
     * el checkout.
     *
     * Por omisión, 10.00: el cobro mínimo de Stripe en pesos mexicanos, "MXN 10" en "Importe mínimo del cargo por
     * moneda" (docs.stripe.com/currencies#minimum-and-maximum-charge-amounts, consultada el 2026-12-15; grado E,
     * SIN VERIFICAR). Es un límite técnico, PROVISIONAL, no un dato del negocio: el pedido mínimo de EL CLIENTE, si lo
     * hay, va aquí (DD-012, DD-025). Vacío, cero o no numérico: sin mínimo.
     */
    'monto_minimo' => env('PEDIDOS_MONTO_MINIMO', '10.00'),

];
