<?php

namespace App\Pedidos;

use App\Autorizacion\Autorizacion;
use App\Models\Calificacion;
use App\Models\Usuario;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Las estadísticas básicas de la lavandería: sus pedidos completados del día y de la semana (NSV-2026-001-v8.pdf:17:ANEXO
 * A, Sección A.3, Módulo B #5; openspec/changes/historial-de-la-lavanderia/design.md, decisiones 1 a 3).
 *
 * - Cuenta los pedidos en Entregado por el instante de su paso a Entregado (Pedido::entregados()).
 * - "Del día" y "de la semana" se leen en la zona horaria de la plaza de cada pedido, la de su lavandería: una entrega a
 *   las 19:30 del jueves en la plaza es del jueves, aunque en UTC ya sea el viernes. La semana va de lunes a domingo
 *   (date_trunc('week') de PostgreSQL empieza en lunes).
 * - Qué pedidos son de la cuenta lo dice el componente de autorización (Autorizacion::pedidosDeLaLavanderia()).
 *
 * - La calificación promedio es la de todas las calificaciones de las lavanderías de la cuenta, como la de su perfil
 *   (historial-lavanderia-E08; C-200; M12 de la auditoría del 2026-12-07, C-263): de 1 a 5 con dos decimales, y null
 *   sin ninguna.
 *
 * El ingreso total espera DD-013, DD-020 y DD-012 (historial-lavanderia-E07).
 */
final class EstadisticasDeLaLavanderia
{
    public function __construct(private readonly Autorizacion $autorizacion) {}

    /**
     * Los conteos de la cuenta en ese instante; sin instante, ahora.
     *
     * @return array{pedidos_del_dia: int, pedidos_de_la_semana: int, calificacion_promedio: float|null, numero_de_calificaciones: int}
     */
    public function de(Usuario $cuenta, ?CarbonImmutable $ahora = null): array
    {
        // El instante va como parámetro y no como now() de la base: el reloj es el de la aplicación.
        $instante = ($ahora ?? CarbonImmutable::now())->utc()->toIso8601String();

        $entregas = $this->autorizacion->pedidosDeLaLavanderia($cuenta)
            ->entregados()
            ->join('plazas', 'plazas.id_plazas', '=', 'pedidos.id_plazas')
            ->addSelect('plazas.zona_horaria');

        $conteos = DB::query()
            ->fromSub($entregas, 'entregas')
            ->selectRaw(
                'count(*) filter (where (entregado_en at time zone zona_horaria)::date
                    = (cast(? as timestamptz) at time zone zona_horaria)::date) as pedidos_del_dia',
                [$instante],
            )
            ->selectRaw(
                "count(*) filter (where date_trunc('week', entregado_en at time zone zona_horaria)
                    = date_trunc('week', cast(? as timestamptz) at time zone zona_horaria)) as pedidos_de_la_semana",
                [$instante],
            )
            ->sole();

        $calificaciones = Calificacion::query()->whereIn(
            'id_lavanderias',
            $this->autorizacion->lavanderiasDeLaCuenta($cuenta)->select('id_lavanderias'),
        );

        return [
            'pedidos_del_dia' => (int) $conteos->pedidos_del_dia,
            'pedidos_de_la_semana' => (int) $conteos->pedidos_de_la_semana,
            ...self::promedio($calificaciones),
        ];
    }

    /**
     * El promedio de esas calificaciones, de 1 a 5 con dos decimales, y cuántas son; sin ninguna, null y 0.
     *
     * @param  Builder<Calificacion>  $calificaciones
     * @return array{calificacion_promedio: float|null, numero_de_calificaciones: int}
     */
    public static function promedio(Builder $calificaciones): array
    {
        $resumen = $calificaciones->toBase()->selectRaw('avg(estrellas) as promedio, count(*) as cuantas')->sole();

        return [
            'calificacion_promedio' => $resumen->promedio === null ? null : round((float) $resumen->promedio, 2),
            'numero_de_calificaciones' => (int) $resumen->cuantas,
        ];
    }
}
