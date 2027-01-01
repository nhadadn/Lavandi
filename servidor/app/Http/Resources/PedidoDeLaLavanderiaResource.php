<?php

namespace App\Http\Resources;

use App\Models\EstadoPedido;
use App\Models\Pedido;
use App\Models\PedidoPrenda;
use App\Models\PedidoServicio;
use App\Pedidos\CambioDeEstado;
use App\Pedidos\DatosParaAtenderElPedido;
use App\Pedidos\FotosDeEvidencia;
use App\Pedidos\HoraLista;
use App\Repartidores\RepartidorDelPedido;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * El pedido como lo ve la lavandería que lo atiende (openspec/changes/pedidos-de-la-lavanderia/specs/pedidos-lavanderia/
 * spec.md, pedidos-lavanderia-E03): su folio, su servicio, su fecha y su ventana de recolección, su estado operativo y
 * si espera su respuesta. La forma exacta está en App\Http\Controllers\Api\PedidosDeLaLavanderiaController.
 *
 * Lleva quién lo reparte y si se le puede asignar uno de sus repartidores (C-260; repartidor-E41 y E42;
 * App\Repartidores\RepartidorDelPedido). Desde que la lavandería lo acepta y mientras lo atiende, lleva además el
 * nombre y el teléfono del cliente y las dos direcciones completas, con su punto (App\Pedidos\DatosParaAtenderElPedido;
 * pedidos-lavanderia-E04, lectura provisional de DD-022); antes de aceptarlo, ninguno. Nunca la llave interna, la plaza
 * ni los montos.
 *
 * @mixin Pedido
 */
class PedidoDeLaLavanderiaResource extends JsonResource
{
    /**
     * Cómo nombra la app de la lavandería cada estado operativo, y cada botón por el estado al que lleva: "Por aceptar"
     * es el de la tarjeta de pedido de socio lavandería (vault/design-system/componentes.md, componente 4); "Aceptado"
     * y "Rechazado", los de su respuesta (Módulo B #2; pedidos-lavanderia-E07 y E12); los cuatro botones, con sus
     * nombres del contrato (Módulo B #3), y Entregado, con el del Módulo A #12. Un estado que no está aquí se nombra como
     * lo ve el usuario.
     */
    private const NOMBRES = [
        EstadoPedido::CONFIRMADO => 'Por aceptar',
        EstadoPedido::ACEPTADO => 'Aceptado',
        EstadoPedido::RECHAZADO => 'Rechazado',
        EstadoPedido::RECOLECTADO => 'Recolectado',
        EstadoPedido::EN_PROCESO => 'En proceso',
        EstadoPedido::LISTO => 'Listo',
        EstadoPedido::EN_ENTREGA => 'En proceso de entrega',
        EstadoPedido::ENTREGADO => 'Entregado',
        EstadoPedido::CANCELADO => 'Cancelado',
    ];

    /**
     * El botón del paso siguiente, con su nombre, o null si la lavandería no tiene ninguno que tocar. Recolectado lleva
     * además cuántas fotos de lo que recolecta pide, de config/fotos.php (C-263; estados-E25).
     *
     * @return array{estado: string, boton: string, fotos?: array{minimo: int, maximo: int}}|null
     */
    private function siguiente(string $codigo): ?array
    {
        $siguiente = CambioDeEstado::botonSiguiente($codigo);

        if ($siguiente === null) {
            return null;
        }

        $fotos = FotosDeEvidencia::quePide($siguiente);
        $paso = ['estado' => $siguiente, 'boton' => self::NOMBRES[$siguiente]];

        return $fotos === null ? $paso : [...$paso, 'fotos' => $fotos];
    }

    /**
     * El pedido con lo que muestra la respuesta, ya cargado.
     */
    public static function delPedido(Pedido $pedido): self
    {
        return new self($pedido->load(self::relaciones()));
    }

    /**
     * Lo que la respuesta lee del pedido, para cargarlo junto con una lista.
     *
     * @return array<int|string, mixed>
     */
    public static function relaciones(): array
    {
        return [
            'plaza',
            'estado',
            'servicios.tipo',
            'servicios.unidad',
            'prendas',
            ...RepartidorDelPedido::RELACIONES,
            ...DatosParaAtenderElPedido::relaciones(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $codigo = $this->estado->codigo;
        $inicio = $this->plaza->horaLocal($this->ventana_inicio);
        $fin = $this->plaza->horaLocal($this->ventana_fin);

        return [
            'id_publico' => $this->id_publico,
            'folio' => $this->folio,
            'confirmado_en' => $this->confirmado_en?->toIso8601ZuluString(),
            'estado' => [
                'codigo' => $codigo,
                'nombre' => self::NOMBRES[$codigo] ?? $this->estado->nombre_usuario,
            ],
            // Solo el pedido que espera la respuesta de la lavandería ofrece Aceptar y Rechazar (pedidos-lavanderia-E03).
            'por_responder' => $codigo === EstadoPedido::CONFIRMADO,
            // El único botón que puede tocar: el paso siguiente, o ninguno (estados-E06).
            'siguiente' => $this->siguiente($codigo),
            'servicios' => $this->servicios->sortBy('id_pedido_servicios')->map(fn (PedidoServicio $servicio): array => [
                'codigo' => $servicio->tipo->codigo,
                'nombre' => $servicio->tipo->nombre,
                'unidad' => [
                    'codigo' => $servicio->unidad->codigo,
                    'nombre' => $servicio->unidad->nombre,
                ],
                // Los kilos que espera recoger y los de otras prendas, fuera del catálogo (C-298).
                'cantidad_estimada' => $servicio->cantidad_estimada,
                'cantidad_otras_prendas' => $servicio->cantidad_otras_prendas,
            ])->values()->all(),
            // Lo que la persona dijo que lleva, para saber qué recoge (C-298 y C-299): qué prenda y cuántas piezas.
            'prendas' => $this->prendas->sortBy('id_pedido_prendas')->map(fn (PedidoPrenda $prenda): array => [
                'nombre' => $prenda->nombre,
                'variante' => $prenda->variante,
                'piezas' => $prenda->piezas,
            ])->values()->all(),
            'zona_horaria' => $this->plaza->zona_horaria,
            // Como en el pedido del usuario: instantes con el desfase de la plaza, y la fecha y las horas en su hora.
            'ventana' => [
                'inicio' => $inicio->toIso8601String(),
                'fin' => $fin->toIso8601String(),
                'fecha' => $inicio->toDateString(),
                'hora_inicio' => $inicio->format('H:i'),
                'hora_fin' => $fin->format('H:i'),
            ],
            // Cuándo dijo que estará lista la ropa; y, mientras lo puede aceptar, qué horas puede poner
            // (pedidos-lavanderia-E24, E26 y E28).
            'estara_lista' => HoraLista::paraLaApp($this->resource),
            'puede_estar_lista' => $codigo === EstadoPedido::CONFIRMADO ? HoraLista::limites($this->resource) : null,
            // Quién lo reparte, o null si nunca se asignó; y si se le puede asignar uno ahora (repartidor-E41 y E42).
            'repartidor' => RepartidorDelPedido::de($this->resource),
            'asignable' => $this->seAsigna(),
            // El contacto del cliente y las direcciones, solo desde que la lavandería lo acepta y mientras lo atiende
            // (pedidos-lavanderia-E04).
            ...$this->datosDelCliente(),
        ];
    }

    /**
     * El cliente, la recogida, la entrega y si se entrega en la misma, o todos en null si la lavandería no los ve.
     *
     * @return array<string, mixed>
     */
    private function datosDelCliente(): array
    {
        if (! DatosParaAtenderElPedido::laLavanderiaLosVe($this->resource)) {
            return ['cliente' => null, 'recogida' => null, 'entrega' => null, 'entrega_en_la_recogida' => null];
        }

        return [
            'cliente' => DatosParaAtenderElPedido::cliente($this->resource),
            ...DatosParaAtenderElPedido::direcciones($this->resource),
        ];
    }
}
