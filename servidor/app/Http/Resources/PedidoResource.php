<?php

namespace App\Http\Resources;

use App\Models\EstadoPedido;
use App\Models\Pago;
use App\Models\Pedido;
use App\Models\PedidoDireccion;
use App\Models\PedidoPrenda;
use App\Models\PedidoServicio;
use App\Models\Reembolso;
use App\Pedidos\CancelacionDelPedido;
use App\Pedidos\HoraLista;
use App\Pedidos\PagoPendiente;
use App\Pedidos\PlazoDeCancelacion;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * El pedido como lo ve la cuenta que lo hizo: el resumen, el folio cuando ya está Confirmado
 * (openspec/changes/resumen-y-confirmacion/specs/confirmacion/spec.md), y su estado con los cinco del seguimiento
 * (openspec/changes/estados-del-pedido/specs/estados/spec.md). La forma exacta está en
 * App\Http\Controllers\Api\PedidosController.
 *
 * Lleva la copia del pedido, nunca la dirección guardada ni el precio actual de la lavandería (confirmacion-E14). No
 * lleva la llave interna, ni la cuenta, ni la plaza, ni de qué dirección guardada salió la copia.
 *
 * Lleva también si su dueño lo puede cancelar y hasta qué hora, la devolución de su pago si lo canceló o si la lavandería
 * lo rechazó (estados-E20, E28 y E29; pago-E16 y pago-E25; C-259 y C-289), y, si lo rechazó, el motivo de la lavandería
 * y la hora (estados-E19, lectura provisional de DD-103).
 *
 * @mixin Pedido
 */
class PedidoResource extends JsonResource
{
    /**
     * El pedido con lo que muestra la respuesta, ya cargado.
     */
    public static function delPedido(Pedido $pedido): self
    {
        return new self($pedido->load([
            'plaza',
            'lavanderia',
            'estado.paso',
            'eventos',
            'servicios' => fn ($servicios) => $servicios->with(['tipo', 'unidad'])->orderBy('id_pedido_servicios'),
            'prendas' => fn ($prendas) => $prendas->orderBy('id_pedido_prendas'),
            'direcciones' => fn ($direcciones) => $direcciones->conCoordenadas(),
            'cobro.reembolsos',
        ]));
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $zona = $this->plaza->zona_horaria;
        $inicio = $this->ventana_inicio->setTimezone($zona);
        $fin = $this->ventana_fin->setTimezone($zona);
        $direcciones = $this->direcciones->keyBy('tipo');

        return [
            'id_publico' => $this->id_publico,
            'folio' => $this->folio,
            'confirmado_en' => $this->confirmado_en?->toIso8601ZuluString(),
            // El instante en que su dueño lo canceló, en UTC; null si no está cancelado (estados-E20).
            'cancelado_en' => $this->cancelado_en?->toIso8601ZuluString(),
            'estado' => self::estadoParaElUsuario($this->estado),
            // Los cinco estados que ve el usuario, en el orden del contrato, para pintar el seguimiento (estados-E01),
            // cada uno con la hora en que el pedido llegó a él, en la hora de la plaza, o null si no ha llegado
            // (estados-E24).
            'seguimiento' => EstadoPedido::query()->delSeguimiento()->get()->map(fn (EstadoPedido $paso): array => [
                'codigo' => $paso->codigo,
                'nombre' => $paso->nombre_usuario,
                'ocurrido_en' => $this->horaDelEstado($paso, $zona),
            ])->all(),
            'lavanderia' => [
                'id_publico' => $this->lavanderia->id_publico,
                'nombre' => $this->lavanderia->nombre,
            ],
            'servicios' => $this->servicios->map(fn (PedidoServicio $servicio): array => [
                'codigo' => $servicio->tipo->codigo,
                'nombre' => $servicio->tipo->nombre,
                'unidad' => [
                    'codigo' => $servicio->unidad->codigo,
                    'nombre' => $servicio->unidad->nombre,
                ],
                // Texto con dos decimales, en pesos: el dinero nunca viaja como flotante.
                'precio_unitario' => $servicio->precio_unitario,
                // Los kilos del servicio y los de otras prendas (C-296 y C-298), y su monto, que calcula la base.
                'cantidad_estimada' => $servicio->cantidad_estimada,
                'cantidad_otras_prendas' => $servicio->cantidad_otras_prendas,
                'monto_estimado' => $servicio->monto_estimado,
            ])->values()->all(),
            // Lo que la persona dice que lleva, copiado al crear el pedido (C-298 y C-299).
            'prendas' => self::prendas($this->prendas),
            'zona_horaria' => $zona,
            // Como la da la agenda: instantes con el desfase de la plaza, y la fecha y las horas en su hora.
            'ventana' => [
                'inicio' => $inicio->toIso8601String(),
                'fin' => $fin->toIso8601String(),
                'fecha' => $inicio->toDateString(),
                'hora_inicio' => $inicio->format('H:i'),
                'hora_fin' => $fin->format('H:i'),
            ],
            // Cuándo dijo la lavandería, al aceptarlo, que estará lista la ropa; null si no lo ha dicho (estados-E37).
            'estara_lista' => HoraLista::paraLaApp($this->resource),
            'recogida' => self::direccion($direcciones[PedidoDireccion::RECOLECCION]),
            'entrega' => self::direccion($direcciones[PedidoDireccion::ENTREGA]),
            // El precio estimado por kilos (C-296); el envío espera DD-019 y DD-025.
            'monto_estimado' => $this->monto_estimado,
            'envio' => $this->envio,
            'cancelacion' => self::cancelacion(CancelacionDelPedido::plazo($this->resource), $zona),
            'reembolso' => self::reembolso($this->cobro),
            'rechazo' => $this->rechazo(),
            // El pago que espera, si sigue por pagar, para pagarlo desde el detalle (pago-E31).
            'por_pagar' => PagoPendiente::de($this->resource)?->paraLaApp(),
        ];
    }

    /**
     * Si la lavandería rechazó el pedido, su motivo y la hora, en UTC, del evento del rechazo (estados-E19; Módulo B #2:
     * "rechazar con motivo"); null en cualquier otro estado. Espera cargados el estado y los eventos.
     *
     * @return array{motivo: string|null, rechazado_en: string}|null
     */
    private function rechazo(): ?array
    {
        if ($this->estado->codigo !== EstadoPedido::RECHAZADO) {
            return null;
        }

        $evento = $this->eventos
            ->where('id_estados_pedido', $this->id_estados_pedido)
            ->sortBy([['ocurrido_en', 'asc'], ['id_pedido_eventos', 'asc']])
            ->last();

        return $evento === null ? null : [
            'motivo' => $evento->motivo,
            'rechazado_en' => $evento->ocurrido_en->utc()->toIso8601ZuluString(),
        ];
    }

    /**
     * Las prendas del pedido como las ven su dueño y su lavandería: qué, cuántas y cómo se cobran (C-298 y C-299).
     *
     * @param  iterable<PedidoPrenda>  $prendas
     * @return list<array{nombre: string, variante: string, forma_cobro: string, piezas: int, peso_kg: string|null, precio_pieza: string|null, monto: string|null}>
     */
    public static function prendas(iterable $prendas): array
    {
        $lista = [];

        foreach ($prendas as $prenda) {
            $lista[] = [
                'nombre' => $prenda->nombre,
                'variante' => $prenda->variante,
                'forma_cobro' => $prenda->forma_cobro,
                'piezas' => $prenda->piezas,
                'peso_kg' => $prenda->peso_kg,
                'precio_pieza' => $prenda->precio_pieza,
                'monto' => $prenda->monto,
            ];
        }

        return $lista;
    }

    /**
     * Si su dueño puede cancelar el pedido ahora, por qué no si no puede, y el límite, en la hora de la plaza
     * (estados-E28, E29 y E32; C-259 y C-289). Lo decide el servidor: la app solo lo muestra.
     *
     * @return array{se_puede: bool, motivo: string|null, limite: string, hora_limite: string}
     */
    private static function cancelacion(PlazoDeCancelacion $plazo, string $zona): array
    {
        $limite = $plazo->limite->setTimezone($zona);

        return [
            'se_puede' => $plazo->sePuede(),
            'motivo' => $plazo->motivo,
            'limite' => $limite->toIso8601String(),
            'hora_limite' => $limite->format('H:i'),
        ];
    }

    /**
     * La devolución más reciente del cobro, si la hay: en qué va, por cuánto y con qué se pagó, para que la app diga
     * cómo va (estados-E20; pago-E16 y pago-E24). No lleva la referencia de la pasarela.
     *
     * @return array{estado: string, monto: string, metodo: string, reembolsado_en: string|null}|null
     */
    private static function reembolso(?Pago $cobro): ?array
    {
        /** @var Reembolso|null $reembolso */
        $reembolso = $cobro?->reembolsos->sortByDesc('id_reembolsos')->first();

        if ($cobro === null || $reembolso === null) {
            return null;
        }

        return [
            'estado' => $reembolso->estado,
            'monto' => (string) $reembolso->monto,
            'metodo' => $cobro->metodo,
            'reembolsado_en' => $reembolso->reembolsado_en instanceof CarbonImmutable
                ? $reembolso->reembolsado_en->toIso8601ZuluString()
                : null,
        ];
    }

    /**
     * El estado actual como lo ve el usuario: el paso del seguimiento en que lo ve, con el nombre del estado. Un estado
     * operativo que se ve como uno de los cinco, como aceptado, sale con el código de ese paso, para que la app lo
     * ubique en el seguimiento; uno fuera del flujo, como por_pagar, sale con su código y visible_usuario falso (adenda
     * del 2026-11-22 de ADR-0021, punto 4). Espera cargado estado.paso.
     *
     * @return array{codigo: string, nombre: string, visible_usuario: bool}
     */
    public static function estadoParaElUsuario(EstadoPedido $estado): array
    {
        $paso = $estado->paso;

        return [
            'codigo' => $paso?->codigo ?? $estado->codigo,
            'nombre' => $estado->nombre_usuario,
            'visible_usuario' => $paso !== null,
        ];
    }

    /**
     * La hora en que el pedido llegó a ese estado, en la hora de la plaza: la de su evento más reciente en ese estado
     * (estados-E24). Sin evento, el pedido todavía no llega a él.
     */
    private function horaDelEstado(EstadoPedido $paso, string $zona): ?string
    {
        return $this->eventos
            ->where('id_estados_pedido', $paso->getKey())
            ->sortBy([['ocurrido_en', 'asc'], ['id_pedido_eventos', 'asc']])
            ->last()
            ?->ocurrido_en
            ->setTimezone($zona)
            ->toIso8601String();
    }

    /**
     * La copia de una dirección del pedido, leída con PedidoDireccion::conCoordenadas(). La usa también el pedido del
     * repartidor (PedidoDelRepartidorResource), con la misma forma.
     *
     * @return array<string, mixed>
     */
    public static function direccion(PedidoDireccion $copia): array
    {
        return [
            'alias' => $copia->alias,
            'calle' => $copia->calle,
            'numero_exterior' => $copia->numero_exterior,
            'numero_interior' => $copia->numero_interior,
            'colonia' => $copia->colonia,
            'codigo_postal' => $copia->codigo_postal,
            'municipio' => $copia->municipio,
            'referencias' => $copia->referencias,
            'latitud' => (float) $copia->latitud,
            'longitud' => (float) $copia->longitud,
        ];
    }
}
