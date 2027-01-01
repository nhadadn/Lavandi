<?php

namespace App\Pedidos;

use App\Cobro\ReembolsoDelCobro;
use App\Models\EstadoPedido;
use App\Models\Evidencia;
use App\Models\Pedido;
use App\Models\PedidoAsignacion;
use App\Models\PedidoEvento;
use App\Models\Repartidor;
use App\Models\Usuario;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * El único componente que mueve el estado del pedido por mano de un socio (ADR-0021, decisión 4): la tabla de lo que la
 * lavandería puede hacer desde cada estado, la del repartidor (adenda del 2026-11-24 de ADR-0021), y la operación que lo
 * guarda.
 *
 * Cada cambio agrega su evento a pedido_eventos, con la hora y la cuenta que lo hizo, y cambia pedidos.id_estados_pedido
 * en la misma transacción (ADR-0016, segunda excepción). Ya guardado, publica EstadoDelPedidoCambiado, que se entrega al
 * confirmarse la transacción (avisos). Un cambio fuera de la tabla se rechaza con CambioDeEstadoNoPermitido y el pedido
 * no cambia.
 *
 * Recolectado, de la lavandería o del repartidor, y Entregado, del repartidor, solo se marcan con sus fotos de evidencia
 * (C-257 y C-263, que cierran DD-110): las rutas de las fotos ya guardadas (App\Pedidos\FotosDeEvidencia) entran aquí, y
 * sus filas de evidencias se crean en la misma transacción que el cambio. Sin fotos, el cambio se rechaza con 422 y el
 * pedido no cambia, venga de donde venga.
 *
 * Rechazar un pedido pagado le devuelve todo lo pagado a su dueño, por el mismo camino que la cancelación a tiempo
 * (App\Cobro\ReembolsoDelCobro; pago-E25): es la lectura provisional de DD-103, que sigue abierta.
 *
 * No decide quién ve el pedido: lo recibe ya leído por App\Autorizacion\Autorizacion. La confirmación por el pago es de
 * App\Pedidos\ConfirmacionDePedido.
 */
final class CambioDeEstado
{
    /**
     * Por qué se reembolsa al rechazar, en reembolsos.motivo. El motivo de la lavandería queda en el evento del rechazo.
     */
    public const MOTIVO_DEL_REEMBOLSO = 'La lavandería rechazó el pedido.';

    /**
     * Los botones de la lavandería, en el orden del contrato: "Recolectado → En proceso → Listo → En proceso de entrega"
     * (NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #3). Cada uno es el estado al que lleva el pedido.
     */
    public const BOTONES = [
        EstadoPedido::RECOLECTADO,
        EstadoPedido::EN_PROCESO,
        EstadoPedido::LISTO,
        EstadoPedido::EN_ENTREGA,
    ];

    /**
     * Los botones del repartidor, en el orden del contrato: "Recolectado → En tránsito → Entregado"
     * (NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3, Módulo C #3). Cada uno es el estado al que lleva el pedido: En
     * tránsito es en_entrega, el mismo paso operativo que "En proceso de entrega" de la lavandería (ADR-0021).
     */
    public const BOTONES_DEL_REPARTIDOR = [
        EstadoPedido::RECOLECTADO,
        EstadoPedido::EN_ENTREGA,
        EstadoPedido::ENTREGADO,
    ];

    private const YA_RESPONDIDO = 'El pedido ya fue respondido.';

    private const SIN_ACEPTAR = 'Primero acepta el pedido.';

    private const NO_ES_EL_SIGUIENTE = 'Ese no es el paso siguiente del pedido.';

    public function __construct(private readonly ReembolsoDelCobro $reembolsos) {}

    /**
     * Los pasos que solo se marcan con fotos de evidencia, con el tipo con que se guardan y el mensaje sin ellas
     * (C-257 y C-263; estados-E25, repartidor-E24 y repartidor-E35).
     *
     * @var array<string, array{tipo: string, sin_fotos: string}>
     */
    private const CON_FOTOS = [
        EstadoPedido::RECOLECTADO => ['tipo' => Evidencia::RECOLECCION, 'sin_fotos' => FotosDeEvidencia::SIN_FOTOS_AL_RECOLECTAR],
        EstadoPedido::ENTREGADO => ['tipo' => Evidencia::ENTREGA, 'sin_fotos' => FotosDeEvidencia::SIN_FOTO_AL_ENTREGAR],
    ];

    /**
     * Lo que la lavandería puede hacer desde cada estado: el estado al que llega (ADR-0021, decisión 2, y su adenda
     * del 2026-11-22). Desde un estado que no está aquí, como por_pagar, rechazado, en_entrega o entregado, la
     * lavandería no puede hacer nada.
     *
     * @var array<string, list<string>>
     */
    private const DE_LA_LAVANDERIA = [
        // Aceptar o rechazar con motivo (Módulo B #2).
        EstadoPedido::CONFIRMADO => [EstadoPedido::ACEPTADO, EstadoPedido::RECHAZADO],
        // Los botones, uno tras otro (Módulo B #3). Sin aceptar no hay botones (estados-E09).
        EstadoPedido::ACEPTADO => [EstadoPedido::RECOLECTADO],
        EstadoPedido::RECOLECTADO => [EstadoPedido::EN_PROCESO],
        EstadoPedido::EN_PROCESO => [EstadoPedido::LISTO],
        EstadoPedido::LISTO => [EstadoPedido::EN_ENTREGA],
        // Desde en_entrega, Entregado espera DD-022 (estados-E13).
    ];

    /**
     * Lo que el repartidor puede hacer desde cada estado, en un pedido que aceptó (adenda del 2026-11-24 de ADR-0021;
     * repartidor-E19 y E20):
     *
     * - Recolectado, desde aceptado: solo lo que la lavandería ya aceptó (Módulo B #2), como sus propios botones;
     * - En tránsito, desde listo: entre los dos, la lavandería marca En proceso y Listo (Módulo B #3);
     * - Entregado, desde en_entrega, también si fue la lavandería quien marcó En proceso de entrega.
     *
     * Desde un estado que no está aquí, el repartidor no puede hacer nada. Cómo ve el usuario estos cambios espera DD-022
     * y DD-140 (repartidor-E22).
     *
     * @var array<string, list<string>>
     */
    private const DEL_REPARTIDOR = [
        EstadoPedido::ACEPTADO => [EstadoPedido::RECOLECTADO],
        EstadoPedido::LISTO => [EstadoPedido::EN_ENTREGA],
        EstadoPedido::EN_ENTREGA => [EstadoPedido::ENTREGADO],
    ];

    /**
     * El botón que la lavandería puede tocar en un pedido en ese estado: el paso siguiente, o ninguno (estados-E06).
     */
    public static function botonSiguiente(string $estado): ?string
    {
        $siguientes = array_values(array_intersect(self::DE_LA_LAVANDERIA[$estado] ?? [], self::BOTONES));

        return $siguientes[0] ?? null;
    }

    /**
     * El botón que el repartidor puede tocar en un pedido en ese estado, si ya lo aceptó: el paso siguiente, o ninguno.
     */
    public static function botonSiguienteDelRepartidor(string $estado): ?string
    {
        return self::DEL_REPARTIDOR[$estado][0] ?? null;
    }

    /**
     * Si el paso a ese estado solo se marca con fotos de evidencia: Recolectado y Entregado.
     */
    public static function pideFotos(string $estado): bool
    {
        return isset(self::CON_FOTOS[$estado]);
    }

    /**
     * El repartidor toca un botón en el pedido que aceptó: el pedido pasa al estado de ese botón si es el paso siguiente
     * (repartidor-E19). Un salto, un regreso, el mismo botón otra vez, o un botón en un pedido que no aceptó, no cambian
     * nada (repartidor-E20). El evento queda con la cuenta del repartidor y su hora.
     *
     * Que el pedido sea suyo lo decide antes App\Autorizacion\Autorizacion::pedidosDelRepartidor(): uno de otro
     * repartidor no llega aquí (repartidor-E21). Aquí se revisa además, con el pedido bloqueado, que lo haya aceptado.
     * Recolectado y Entregado van con las rutas de sus fotos (repartidor-E24 y E34).
     *
     * @param  string  $estado  Uno de BOTONES_DEL_REPARTIDOR.
     * @param  list<string>  $fotos  Las rutas de las fotos de evidencia, ya guardadas.
     *
     * @throws CambioDeEstadoNoPermitido
     * @throws ValidationException sin fotos en Recolectado o Entregado, o con fotos en otro paso
     */
    public function marcarComoRepartidor(Pedido $pedido, Repartidor $repartidor, string $estado, array $fotos = []): Pedido
    {
        if (! in_array($estado, self::BOTONES_DEL_REPARTIDOR, true)) {
            throw new CambioDeEstadoNoPermitido($pedido, self::NO_ES_EL_SIGUIENTE, $repartidor);
        }

        return $this->cambiar(
            $pedido,
            $repartidor->cuenta()->sole(),
            $estado,
            self::NO_ES_EL_SIGUIENTE,
            tabla: self::DEL_REPARTIDOR,
            repartidor: $repartidor,
            fotos: $fotos,
            antes: function (Pedido $bloqueado) use ($repartidor): void {
                if (! $this->loAcepto($bloqueado, $repartidor)) {
                    throw new CambioDeEstadoNoPermitido($bloqueado, self::SIN_ACEPTAR, $repartidor);
                }
            },
        );
    }

    /**
     * La lavandería acepta el pedido que espera su respuesta y dice cuándo estará lista la ropa (pedidos-lavanderia-E07 y
     * E24; Orden de Cambio 3). El estado y la hora se guardan juntos. Uno ya respondido no cambia, y tampoco la hora que
     * prometió (pedidos-lavanderia-E08 y E27).
     *
     * @throws CambioDeEstadoNoPermitido
     * @throws ValidationException si esa hora no vale para el pedido (pedidos-lavanderia-E26)
     */
    public function aceptar(Pedido $pedido, Usuario $lavanderia, CarbonImmutable $estaraLista): Pedido
    {
        return $this->cambiar(
            $pedido,
            $lavanderia,
            EstadoPedido::ACEPTADO,
            self::YA_RESPONDIDO,
            antes: function (Pedido $bloqueado) use ($estaraLista): void {
                // De uno ya respondido lo dice la tabla: la hora no se revisa ni se toca.
                if ($bloqueado->estado->codigo === EstadoPedido::CONFIRMADO) {
                    HoraLista::revisar($bloqueado, $estaraLista);
                    $bloqueado->forceFill(['estara_lista_en' => $estaraLista]);
                }
            },
        );
    }

    /**
     * La lavandería rechaza con su motivo el pedido que espera su respuesta (pedidos-lavanderia-E12). El motivo queda en
     * el evento. Uno ya respondido no cambia (pedidos-lavanderia-E08).
     *
     * El pedido termina rechazado y se le devuelve a su dueño todo lo que pagó (pedidos-lavanderia-E14 y pago-E25,
     * lectura provisional de DD-103): el reembolso pendiente se registra en la misma transacción que el rechazo y, ya
     * guardados, se le pide a la pasarela del cobro. Si la pasarela falla, el pedido sigue rechazado y el reembolso
     * pendiente, para la administración.
     *
     * @throws CambioDeEstadoNoPermitido
     */
    public function rechazar(Pedido $pedido, Usuario $lavanderia, string $motivo): Pedido
    {
        [$rechazado, $reembolso] = DB::transaction(function () use ($pedido, $lavanderia, $motivo): array {
            $rechazado = $this->cambiar($pedido, $lavanderia, EstadoPedido::RECHAZADO, self::YA_RESPONDIDO, $motivo);

            return [$rechazado, $this->reembolsos->registrarTodoLoPagadoDelPedido($rechazado, self::MOTIVO_DEL_REEMBOLSO)];
        });

        if ($reembolso !== null) {
            $this->reembolsos->enviar($reembolso);
        }

        return $rechazado;
    }

    /**
     * La lavandería toca un botón: el pedido pasa al estado de ese botón si es el paso siguiente (estados-E03 y E04). Un
     * salto, un regreso o un botón en un pedido que no aceptó o que rechazó no cambian nada (estados-E05 y E09).
     * Recolectado va con las rutas de sus fotos (C-263; estados-E25).
     *
     * @param  string  $estado  Uno de BOTONES.
     * @param  list<string>  $fotos  Las rutas de las fotos de evidencia, ya guardadas.
     *
     * @throws CambioDeEstadoNoPermitido
     * @throws ValidationException sin fotos en Recolectado, o con fotos en otro paso
     */
    public function marcar(Pedido $pedido, Usuario $lavanderia, string $estado, array $fotos = []): Pedido
    {
        if (! in_array($estado, self::BOTONES, true)) {
            throw new CambioDeEstadoNoPermitido($pedido, self::NO_ES_EL_SIGUIENTE);
        }

        return $this->cambiar($pedido, $lavanderia, $estado, self::NO_ES_EL_SIGUIENTE, fotos: $fotos);
    }

    /**
     * Si el repartidor aceptó el pedido: es el repartidor del pedido y su oferta quedó aceptada (repartidor-E15).
     */
    private function loAcepto(Pedido $pedido, Repartidor $repartidor): bool
    {
        return $pedido->id_repartidores === $repartidor->getKey()
            && $pedido->asignaciones()
                ->where('id_repartidores', $repartidor->getKey())
                ->where('estado', PedidoAsignacion::ACEPTADO)
                ->exists();
    }

    /**
     * @param  string  $siNoSePuede  El mensaje de CambioDeEstadoNoPermitido si el cambio no está en la tabla.
     * @param  array<string, list<string>>  $tabla  Lo que puede hacer quien mueve el pedido, desde cada estado.
     * @param  Repartidor|null  $repartidor  Si lo mueve un repartidor, para responderle con su forma del pedido.
     * @param  (callable(Pedido): void)|null  $antes  Lo que se revisa con el pedido ya bloqueado, antes de la tabla.
     * @param  list<string>  $fotos  Las rutas de las fotos de evidencia del paso, ya guardadas.
     *
     * @throws CambioDeEstadoNoPermitido
     * @throws ValidationException
     */
    private function cambiar(
        Pedido $pedido,
        Usuario $quien,
        string $nuevo,
        string $siNoSePuede,
        ?string $motivo = null,
        array $tabla = self::DE_LA_LAVANDERIA,
        ?Repartidor $repartidor = null,
        ?callable $antes = null,
        array $fotos = [],
    ): Pedido {
        return DB::transaction(function () use ($pedido, $quien, $nuevo, $siNoSePuede, $motivo, $tabla, $repartidor, $antes, $fotos): Pedido {
            // Bloquea el pedido: dos toques a la vez no lo mueven dos veces.
            $bloqueado = Pedido::query()->whereKey($pedido->getKey())->lockForUpdate()->with('estado')->sole();

            if ($antes !== null) {
                $antes($bloqueado);
            }

            if (! in_array($nuevo, $tabla[$bloqueado->estado->codigo] ?? [], true)) {
                throw new CambioDeEstadoNoPermitido($bloqueado, $siNoSePuede, $repartidor);
            }

            $conFotos = self::CON_FOTOS[$nuevo] ?? null;
            if ($conFotos !== null && $fotos === []) {
                throw ValidationException::withMessages(['fotos' => $conFotos['sin_fotos']]);
            }
            if ($conFotos === null && $fotos !== []) {
                throw ValidationException::withMessages(['fotos' => FotosDeEvidencia::FOTOS_EN_OTRO_PASO]);
            }

            $estado = EstadoPedido::query()->where('codigo', $nuevo)->sole();
            $bloqueado->forceFill(['id_estados_pedido' => $estado->getKey()])->save();
            // En UTC, como toda fecha que se guarda (App\Agenda\Ventana); la misma para el evento y sus fotos.
            $ahora = CarbonImmutable::now()->utc();

            /** @var PedidoEvento $evento */
            $evento = $bloqueado->eventos()->create([
                'id_estados_pedido' => $estado->getKey(),
                'id_usuarios' => $quien->getKey(),
                'motivo' => $motivo,
                'ocurrido_en' => $ahora,
            ]);

            // Las fotos quedan ligadas al pedido, con quién las tomó y cuándo; en la base, solo su ruta (ADR-0006).
            foreach ($fotos as $ruta) {
                $bloqueado->evidencias()->create([
                    'tipo' => $conFotos['tipo'],
                    'ruta' => $ruta,
                    'id_usuarios' => $quien->getKey(),
                    'tomada_en' => $ahora,
                ]);
            }

            EstadoDelPedidoCambiado::dispatch($bloqueado->setRelation('estado', $estado), $evento->setRelation('estado', $estado));

            return $bloqueado;
        });
    }
}
