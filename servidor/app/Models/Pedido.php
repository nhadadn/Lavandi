<?php

namespace App\Models;

use App\Comisiones\ComisionesDeLosPedidos;
use App\Models\Concerns\TieneIdPublico;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Query\Builder as QueryBuilder;

/**
 * Un pedido: siempre de la plaza de su lavandería, de una cuenta, con su ventana de recolección, su estado actual y sus
 * hijas, los servicios con su precio copiado, las dos direcciones copiadas y su historial de eventos
 * (openspec/changes/resumen-y-confirmacion/design.md; vault/arquitectura/modelo-de-datos.md; ADR-0016).
 *
 * La API lo identifica por su id_publico, un ULID, nunca por id_pedidos ni por su folio (modelo-E15). No se borra
 * nunca: el trigger impedir_cambio() lo impide (modelo-E11). El folio y confirmado_en quedan vacíos hasta que la
 * pasarela confirma el pago (C-188).
 *
 * La ventana se guarda en UTC, como la da App\Agenda\Agenda::validar(), y se presenta en la hora de la plaza.
 */
class Pedido extends Modelo
{
    use TieneIdPublico;

    /**
     * Los estados que el monitoreo cuenta como activos, en el orden del modelo del pedido: los confirmados que no se
     * entregan ni se cancelan, también el rechazado (administracion-E06). Es la única lista: la usan la consulta,
     * activosDelMonitoreo(), y la respuesta del monitoreo de la app, que dice cuáles son (administracion-app-E69;
     * adenda del 2026-11-26 de ADR-0022, decisión 5), así que no pueden discrepar. Un estado que se agregue después, como
     * cancelado, no es activo mientras no se nombre aquí (administracion-E08).
     *
     * @var list<string>
     */
    public const ESTADOS_ACTIVOS_DEL_MONITOREO = [
        EstadoPedido::CONFIRMADO,
        EstadoPedido::ACEPTADO,
        EstadoPedido::RECHAZADO,
        EstadoPedido::RECOLECTADO,
        EstadoPedido::EN_PROCESO,
        EstadoPedido::LISTO,
        EstadoPedido::EN_ENTREGA,
    ];

    /**
     * Los estados en que el repartidor ve y responde el pedido, y en que se le asigna: los confirmados que todavía no
     * llegan a Entregado (repartidor-E10 y E38). Es la única lista: la usan activosDelRepartidor() y seAsigna().
     *
     * @var list<string>
     */
    public const ESTADOS_ACTIVOS_DEL_REPARTIDOR = [
        EstadoPedido::CONFIRMADO,
        EstadoPedido::ACEPTADO,
        EstadoPedido::RECOLECTADO,
        EstadoPedido::EN_PROCESO,
        EstadoPedido::LISTO,
        EstadoPedido::EN_ENTREGA,
    ];

    /** Cuántos pedidos cerrados sin entregar dan las listas de la lavandería y del repartidor, los más recientes. */
    public const CERRADOS_QUE_SE_MUESTRAN = 50;

    protected $table = 'pedidos';

    protected $primaryKey = 'id_pedidos';

    protected $fillable = [
        'id_plazas',
        'folio',
        'id_usuarios',
        'id_lavanderias',
        'id_estados_pedido',
        'ventana_inicio',
        'ventana_fin',
        'confirmado_en',
        'clave_de_envio',
        'huella_de_envio',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'ventana_inicio' => 'immutable_datetime',
            'ventana_fin' => 'immutable_datetime',
            // Cuándo dijo la lavandería, al aceptarlo, que estará lista la ropa (App\Pedidos\HoraLista).
            'estara_lista_en' => 'immutable_datetime',
            'monto_estimado' => 'decimal:2',
            'monto_final' => 'decimal:2',
            'envio' => 'decimal:2',
            'comision_porcentaje' => 'decimal:2',
            // La tarifa por entrega que regía cuando el repartidor lo aceptó (App\Repartidores\TarifaPorEntrega).
            'monto_repartidor' => 'decimal:2',
            'confirmado_en' => 'immutable_datetime',
            'cancelado_en' => 'immutable_datetime',
            // No es columna: la trae entregados(), de pedido_eventos.
            'entregado_en' => 'immutable_datetime',
            // No es columna: la trae conLaMarcaParaReasignar().
            'para_reasignar' => 'boolean',
        ];
    }

    /**
     * Los pedidos que ya entraron al flujo: el pago quedó acreditado y tienen folio (C-188; ADR-0021). Uno que espera su
     * pago no tiene estado que nombrar al usuario.
     *
     * @param  Builder<Pedido>  $consulta
     */
    public function scopeConfirmados(Builder $consulta): void
    {
        $consulta->whereNotNull($consulta->qualifyColumn('confirmado_en'));
    }

    /**
     * Los que ve su dueño en "Mis pedidos": los confirmados y los que esperan su pago, para que pueda pagarlos después
     * (pago-E31; App\Pedidos\PagoPendiente). El estado previo al pago es el de config/pedidos.php.
     *
     * @param  Builder<Pedido>  $consulta
     */
    public function scopeConfirmadosOPorPagar(Builder $consulta): void
    {
        $consulta->where(fn (Builder $deLaCuenta) => $deLaCuenta
            ->whereNotNull($consulta->qualifyColumn('confirmado_en'))
            ->orWhereHas('estado', fn (Builder $estado) => $estado->where('codigo', config('pedidos.estado_previo_al_pago'))));
    }

    /**
     * Los pedidos activos de la lavandería: los confirmados que esperan su respuesta y los que aceptó y aún no llegan a
     * Entregado (pedidos-lavanderia-E01). Nunca uno entregado, rechazado o que espera su pago; tampoco uno de un estado
     * que se agregue después, como cancelado, mientras no se nombre aquí.
     *
     * @param  Builder<Pedido>  $consulta
     */
    public function scopeActivosDeLaLavanderia(Builder $consulta): void
    {
        $consulta->whereHas('estado', fn (Builder $estado) => $estado->whereIn('codigo', [
            EstadoPedido::CONFIRMADO,
            EstadoPedido::ACEPTADO,
            EstadoPedido::RECOLECTADO,
            EstadoPedido::EN_PROCESO,
            EstadoPedido::LISTO,
            EstadoPedido::EN_ENTREGA,
        ]));
    }

    /**
     * Los pedidos que la lavandería ya no atiende porque los rechazó o porque su dueño los canceló, del que se cerró al
     * último al primero (pedidos-lavanderia-E22): los más recientes, hasta CERRADOS_QUE_SE_MUESTRAN. El entregado va a
     * su historial.
     *
     * @param  Builder<Pedido>  $consulta
     */
    public function scopeCerradosSinEntregar(Builder $consulta): void
    {
        $consulta->whereHas('estado', fn (Builder $estado) => $estado->whereIn('codigo', [
            EstadoPedido::RECHAZADO,
            EstadoPedido::CANCELADO,
        ]))
            // El último evento es el del cierre: un pedido rechazado o cancelado ya no cambia.
            ->withMax('eventos as cerrado_en', 'ocurrido_en')
            ->orderByDesc('cerrado_en')
            ->orderByDesc($consulta->qualifyColumn('id_pedidos'))
            ->limit(self::CERRADOS_QUE_SE_MUESTRAN);
    }

    /**
     * Los pedidos activos del repartidor, los de su lista en tiempo real: los confirmados que todavía no llegan a
     * Entregado, de confirmado a en_entrega, se los haya ofrecido o los haya aceptado (repartidor-E10). Nunca uno
     * entregado, que va a su historial (repartidor-E25), ni uno que la lavandería rechazó; tampoco uno de un estado que
     * se agregue después, como cancelado, mientras no se nombre en ESTADOS_ACTIVOS_DEL_REPARTIDOR.
     *
     * @param  Builder<Pedido>  $consulta
     */
    public function scopeActivosDelRepartidor(Builder $consulta): void
    {
        $consulta->whereHas('estado', fn (Builder $estado) => $estado->whereIn('codigo', self::ESTADOS_ACTIVOS_DEL_REPARTIDOR));
    }

    /**
     * Si el pedido se puede asignar a un repartidor ahora: está pagado y en uno de los estados en que el repartidor lo
     * ve y lo responde, ESTADOS_ACTIVOS_DEL_REPARTIDOR (repartidor-E38). Lee el estado ya cargado.
     */
    public function seAsigna(): bool
    {
        return $this->confirmado_en !== null
            && in_array($this->estado->codigo, self::ESTADOS_ACTIVOS_DEL_REPARTIDOR, true);
    }

    /**
     * Los pedidos activos del monitoreo del panel: los que entraron al flujo y todavía no se entregan ni se cancelan
     * (openspec/changes/administracion/design.md, lectura 1; administracion-E06). Además de los activos de la
     * lavandería, entra el rechazado: está pagado y no se entregó ni se canceló, y lo que pasa con él esperan DD-103 y
     * DD-016. Nunca uno entregado ni uno que espera su pago; tampoco uno de un estado que se agregue después, como
     * cancelado, mientras no se nombre en ESTADOS_ACTIVOS_DEL_MONITOREO (administracion-E08).
     *
     * @param  Builder<Pedido>  $consulta
     */
    public function scopeActivosDelMonitoreo(Builder $consulta): void
    {
        $consulta->whereHas('estado', fn (Builder $estado) => $estado->whereIn('codigo', self::ESTADOS_ACTIVOS_DEL_MONITOREO));
    }

    /**
     * Los pedidos activos del monitoreo que nadie puede seguir atendiendo y quedan para reasignar: su lavandería o su
     * repartidor está suspendido o dado de baja (Lavanderia::ESTADOS_SIN_ACCESO y Repartidor::ESTADOS_SIN_ACCESO), o se
     * le ofreció a un repartidor así y no lo ha respondido. No se pierden ni cambian de estado: la administración los ve
     * marcados en el monitoreo, y al levantar la suspensión dejan de estar para reasignar. Es la lectura provisional de
     * DD-104, recomendación de Claude; la DD sigue abierta. Reasignarlos es otra pieza (M8 de la auditoría del 2026-12-07).
     *
     * @param  Builder<Pedido>  $consulta
     */
    public function scopeParaReasignar(Builder $consulta): void
    {
        $consulta->activosDelMonitoreo()->where(self::sinQuienLoAtienda());
    }

    /**
     * Agrega a cada pedido para_reasignar: si su lavandería o su repartidor ya no lo atiende, con la regla de
     * paraReasignar(). El monitoreo de la administración, en el panel y en la app, lo marca con ella.
     *
     * @param  Builder<Pedido>  $consulta
     */
    public function scopeConLaMarcaParaReasignar(Builder $consulta): void
    {
        $consulta->addSelect([
            'para_reasignar' => $consulta->getQuery()->newQuery()->selectRaw('count(*) > 0')->where(self::sinQuienLoAtienda()),
        ]);
    }

    /**
     * La condición de paraReasignar() sobre la fila de pedidos: su lavandería, su repartidor o el repartidor de una oferta
     * abierta, suspendido, de baja o borrado en suave.
     *
     * Recibe la consulta de la base, o la de Eloquent cuando va en un where() del modelo.
     *
     * @return Closure(QueryBuilder|Builder<Pedido>): mixed
     */
    private static function sinQuienLoAtienda(): Closure
    {
        return fn (QueryBuilder|Builder $cual) => $cual
            ->whereExists(fn (QueryBuilder $lavanderia) => $lavanderia->selectRaw('1')
                ->from('lavanderias')
                ->whereColumn('lavanderias.id_lavanderias', 'pedidos.id_lavanderias')
                ->where(fn (QueryBuilder $sinAcceso) => $sinAcceso
                    ->whereIn('lavanderias.estado', Lavanderia::ESTADOS_SIN_ACCESO)
                    ->orWhereNotNull('lavanderias.deleted_at')))
            ->orWhereExists(fn (QueryBuilder $repartidor) => self::repartidorSinAcceso($repartidor)
                ->whereColumn('repartidores.id_repartidores', 'pedidos.id_repartidores'))
            ->orWhereExists(fn (QueryBuilder $oferta) => self::repartidorSinAcceso($oferta)
                ->join('pedido_asignaciones', 'pedido_asignaciones.id_repartidores', '=', 'repartidores.id_repartidores')
                ->whereColumn('pedido_asignaciones.id_pedidos', 'pedidos.id_pedidos')
                ->where('pedido_asignaciones.estado', PedidoAsignacion::OFRECIDO));
    }

    private static function repartidorSinAcceso(QueryBuilder $consulta): QueryBuilder
    {
        return $consulta->selectRaw('1')
            ->from('repartidores')
            ->where(fn (QueryBuilder $sinAcceso) => $sinAcceso
                ->whereIn('repartidores.estado', Repartidor::ESTADOS_SIN_ACCESO)
                ->orWhereNotNull('repartidores.deleted_at'));
    }

    /**
     * Los pedidos completados: los que están en Entregado, el último de los cinco estados (Módulo A #12), con el instante
     * de su paso a Entregado en entregado_en, leído de su historial en pedido_eventos
     * (openspec/changes/historial-de-la-lavanderia/design.md, decisión 1). Entregado no tiene salida (ADR-0021).
     *
     * @param  Builder<Pedido>  $consulta
     */
    public function scopeEntregados(Builder $consulta): void
    {
        $consulta->whereHas('estado', fn (Builder $estado) => $estado->where('codigo', EstadoPedido::ENTREGADO))
            ->addSelect([
                'entregado_en' => PedidoEvento::query()
                    ->selectRaw('max(pedido_eventos.ocurrido_en)')
                    ->whereColumn('pedido_eventos.id_pedidos', $consulta->qualifyColumn('id_pedidos'))
                    ->whereHas('estado', fn (Builder $estado) => $estado->where('codigo', EstadoPedido::ENTREGADO)),
            ]);
    }

    /**
     * Agrega a cada pedido su lavado, su comisión y lo que le queda a su lavandería, en pesos con dos decimales, con la
     * regla única de App\Comisiones\ComisionesDeLosPedidos: el lavado sin el envío por el porcentaje congelado al
     * confirmar el pago. Los leen el historial y las estadísticas de la lavandería (historial-lavanderia-E03 y E07).
     *
     * @param  Builder<Pedido>  $consulta
     */
    public function scopeConSuComision(Builder $consulta): void
    {
        if ($consulta->getQuery()->columns === null) {
            $consulta->select($consulta->qualifyColumn('*'));
        }

        $consulta->selectRaw(ComisionesDeLosPedidos::LAVADO.' as lavado')
            ->selectRaw(ComisionesDeLosPedidos::COMISION.' as comision')
            ->selectRaw(ComisionesDeLosPedidos::NETO.' as neto');
    }

    /**
     * De la entrega más reciente a la más antigua; con la misma, del pedido más nuevo al más viejo. Va después de
     * entregados(), que trae entregado_en.
     *
     * @param  Builder<Pedido>  $consulta
     */
    public function scopeDeLaEntregaMasReciente(Builder $consulta): void
    {
        $consulta->orderByDesc('entregado_en')->orderByDesc($consulta->qualifyColumn('id_pedidos'));
    }

    /**
     * De la recolección más próxima a la más lejana; con la misma recolección, del pedido más viejo al más nuevo.
     *
     * @param  Builder<Pedido>  $consulta
     */
    public function scopeDeLaRecoleccionMasProxima(Builder $consulta): void
    {
        $consulta->orderBy($consulta->qualifyColumn('ventana_inicio'))
            ->orderBy($consulta->qualifyColumn('id_pedidos'));
    }

    /**
     * Los pedidos con la recolección entre esos dos días, los dos incluidos, contados en la hora de la plaza de cada
     * pedido: la fecha que muestra su resumen (historial-E03; openspec/changes/historial-y-calificacion/design.md,
     * decisión 1). Sin uno de los dos, el rango queda abierto de ese lado.
     *
     * @param  Builder<Pedido>  $consulta
     */
    public function scopeRecolectadosEntre(Builder $consulta, ?string $desde, ?string $hasta): void
    {
        $fecha = sprintf(
            '(%s at time zone (select plazas.zona_horaria from plazas where plazas.id_plazas = %s))::date',
            $consulta->qualifyColumn('ventana_inicio'),
            $consulta->qualifyColumn('id_plazas'),
        );

        if ($desde !== null) {
            $consulta->whereRaw("{$fecha} >= cast(? as date)", [$desde]);
        }

        if ($hasta !== null) {
            $consulta->whereRaw("{$fecha} <= cast(? as date)", [$hasta]);
        }
    }

    /**
     * Del pedido con la recolección más reciente al de la más antigua; con la misma recolección, del más nuevo al más
     * viejo.
     *
     * @param  Builder<Pedido>  $consulta
     */
    public function scopeDelMasRecienteAlMasAntiguo(Builder $consulta): void
    {
        $consulta->orderByDesc($consulta->qualifyColumn('ventana_inicio'))
            ->orderByDesc($consulta->qualifyColumn('id_pedidos'));
    }

    /**
     * @return BelongsTo<Plaza, $this>
     */
    public function plaza(): BelongsTo
    {
        return $this->belongsTo(Plaza::class, 'id_plazas');
    }

    /**
     * La cuenta que hizo el pedido.
     *
     * @return BelongsTo<Usuario, $this>
     */
    public function usuario(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'id_usuarios');
    }

    /**
     * La lavandería, aunque después se borre en suave: el pedido es historial.
     *
     * @return BelongsTo<Lavanderia, $this>
     */
    public function lavanderia(): BelongsTo
    {
        return $this->belongsTo(Lavanderia::class, 'id_lavanderias')->withTrashed();
    }

    /**
     * El repartidor que aceptó el pedido, aunque después se dé de baja: el pedido es historial (repartidor-E07). Vacío
     * mientras ninguno lo acepte.
     *
     * @return BelongsTo<Repartidor, $this>
     */
    public function repartidor(): BelongsTo
    {
        return $this->belongsTo(Repartidor::class, 'id_repartidores')->withTrashed();
    }

    /**
     * Las ofertas del pedido a los repartidores, con su respuesta (repartidor-E15 y E16).
     *
     * @return HasMany<PedidoAsignacion, $this>
     */
    public function asignaciones(): HasMany
    {
        return $this->hasMany(PedidoAsignacion::class, 'id_pedidos');
    }

    /**
     * La oferta más reciente del pedido, la que dice quién lo lleva o quién lo rechazó (repartidor-E42): la última que
     * no se retiró. Una oferta solo se retira al pasarle el pedido a otro repartidor, en la misma transacción que crea
     * la nueva (App\Repartidores\AsignacionDeRepartidor), así que la última nunca es una retirada. Ninguna si nunca se
     * asignó.
     *
     * @return HasOne<PedidoAsignacion, $this>
     */
    public function ultimaAsignacion(): HasOne
    {
        return $this->hasOne(PedidoAsignacion::class, 'id_pedidos')->ofMany(
            ['id_pedido_asignaciones' => 'max'],
            fn (Builder $oferta) => $oferta->where('pedido_asignaciones.estado', '<>', PedidoAsignacion::RETIRADO),
        );
    }

    /**
     * Las fotos de evidencia del pedido (repartidor-E23).
     *
     * @return HasMany<Evidencia, $this>
     */
    public function evidencias(): HasMany
    {
        return $this->hasMany(Evidencia::class, 'id_pedidos');
    }

    /**
     * Los pagos del pedido: su cobro y, si DD-012 lo pide, un ajuste (openspec/changes/pago/).
     *
     * @return HasMany<Pago, $this>
     */
    public function pagos(): HasMany
    {
        return $this->hasMany(Pago::class, 'id_pedidos');
    }

    /**
     * El cobro del pedido, el único pago de tipo cobro. Vacío mientras pago-E14 no lo cree (DD-012).
     *
     * @return HasOne<Pago, $this>
     */
    public function cobro(): HasOne
    {
        return $this->hasOne(Pago::class, 'id_pedidos')->where('tipo', Pago::COBRO);
    }

    /**
     * El estado actual; su historia está en eventos().
     *
     * @return BelongsTo<EstadoPedido, $this>
     */
    public function estado(): BelongsTo
    {
        return $this->belongsTo(EstadoPedido::class, 'id_estados_pedido');
    }

    /**
     * @return HasMany<PedidoServicio, $this>
     */
    public function servicios(): HasMany
    {
        return $this->hasMany(PedidoServicio::class, 'id_pedidos');
    }

    /**
     * Las prendas que la persona agregó y cuántas, copiadas al crear el pedido (C-298 y C-299).
     *
     * @return HasMany<PedidoPrenda, $this>
     */
    public function prendas(): HasMany
    {
        return $this->hasMany(PedidoPrenda::class, 'id_pedidos');
    }

    /**
     * La recogida y la entrega, copiadas al crear el pedido.
     *
     * @return HasMany<PedidoDireccion, $this>
     */
    public function direcciones(): HasMany
    {
        return $this->hasMany(PedidoDireccion::class, 'id_pedidos');
    }

    /**
     * El historial de cambios de estado.
     *
     * @return HasMany<PedidoEvento, $this>
     */
    public function eventos(): HasMany
    {
        return $this->hasMany(PedidoEvento::class, 'id_pedidos');
    }

    /**
     * Las calificaciones del pedido, una por calificado: la de su lavandería y la de su repartidor (historial-E13; C-200).
     *
     * @return HasMany<Calificacion, $this>
     */
    public function calificaciones(): HasMany
    {
        return $this->hasMany(Calificacion::class, 'id_pedidos');
    }

    /**
     * La calificación del servicio que hizo el usuario: la de la lavandería del pedido (historial-E12;
     * App\Calificaciones\CalificacionDelServicio). Vacía mientras no lo califique. La del repartidor no lleva lavandería
     * y no entra.
     *
     * @return HasOne<Calificacion, $this>
     */
    public function calificacionDelServicio(): HasOne
    {
        return $this->hasOne(Calificacion::class, 'id_pedidos')->whereNotNull('id_lavanderias');
    }

    /**
     * La calificación que el usuario le dio al repartidor que le entregó el pedido (historial-E14; C-200;
     * App\Calificaciones\CalificacionDelRepartidor). Vacía mientras no lo califique.
     *
     * @return HasOne<Calificacion, $this>
     */
    public function calificacionDelRepartidor(): HasOne
    {
        return $this->hasOne(Calificacion::class, 'id_pedidos')->whereNotNull('id_repartidores');
    }

    /**
     * Agrega entregado_por_su_repartidor: si el paso a Entregado lo marcó su repartidor, el de pedidos.id_repartidores,
     * con su cuenta. Es la entrega completada de Autorizacion::entregasDelRepartidor(), la que cuenta su historial, y la
     * única con repartidor que calificar (historial-E16). Un pedido sin entregar, sin repartidor o que entregó otra
     * cuenta, no.
     *
     * @param  Builder<Pedido>  $consulta
     */
    public function scopeConLaEntregaDeSuRepartidor(Builder $consulta): void
    {
        $consulta->withExists(['eventos as entregado_por_su_repartidor' => fn (Builder $eventos) => $eventos
            ->join('estados_pedido', 'estados_pedido.id_estados_pedido', '=', 'pedido_eventos.id_estados_pedido')
            ->join('repartidores', 'repartidores.id_usuarios', '=', 'pedido_eventos.id_usuarios')
            ->where('estados_pedido.codigo', EstadoPedido::ENTREGADO)
            ->whereColumn('repartidores.id_repartidores', $consulta->qualifyColumn('id_repartidores'))]);
    }
}
