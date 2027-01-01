<?php

namespace App\Lavanderias;

use App\Agenda\Disponibilidad;
use App\Fotos\AlmacenDeFotos;
use App\Models\Lavanderia;
use App\Plazas\ResolucionDePunto;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/**
 * Las lavanderías cercanas a un punto: las que ve el usuario (Lavanderia::visiblesParaElUsuario()) de la plaza que da
 * servicio en ese punto, cada una con su distancia en línea recta desde el punto, calculada en la base con PostGIS
 * sobre lavanderias.ubicacion, y con el promedio y el número de sus calificaciones
 * (openspec/changes/lavanderias-cercanas/design.md, decisiones 2, 3 y 4; ADR-0004; ADR-0009).
 *
 * El límite de cercanía (cercanas-E08), en su forma provisional (C-293): el punto se resuelve a la plaza activa cuya
 * zona activa lo contiene (App\Plazas\ResolucionDePunto), y solo salen las lavanderías de esa plaza. Si el punto no
 * cae en ninguna zona, la lista va vacía, sin error (cercanas-E11), y la respuesta lo dice. Encima de la zona puede ir
 * un radio en metros (config/cercanas.php); hoy va vacío, porque su valor lo fija DD-083.
 *
 * No llama a ningún servicio externo de rutas ni de mapas (cercanas-E06), y el punto de la persona no se guarda ni se
 * registra (decisión 6): viaja solo en la consulta.
 *
 * Los filtros se combinan (cercanas-E18):
 * - la distancia máxima, en metros, contra la distancia que se responde: medida sobre el esferoide, como ST_Distance de
 *   geography, y redondeada al metro, así que una lavandería a 3 km pasa el filtro de 3,000 m (cercanas-E16). Con el
 *   radio de la configuración, rige el menor de los dos;
 * - la calificación mínima, contra el promedio de las calificaciones que tienen id_lavanderias (cercanas-E17). Una
 *   lavandería sin calificaciones no tiene promedio y no pasa este filtro; si debe pasarlo es pregunta de DD-083;
 * - la disponibilidad (cercanas-E19), en su lectura provisional de DD-083: que la agenda le ofrezca al menos una hora de
 *   recolección en el plazo de su plaza (App\Agenda\Disponibilidad). Se aplica sobre lo que dejan los otros dos, así la
 *   agenda solo se calcula para las que ya pasaron.
 *
 * Pendiente de DD-083 (tarea 1.4): el valor del radio (cercanas-E08), el resto de "activa" (E09), la definición final
 * de disponibilidad (E19) y el orden por defecto (E20). Mientras tanto el orden es de la más cercana a la más lejana, con
 * el identificador público como desempate, solo para que la respuesta sea estable.
 */
final class ConsultaDeCercanas
{
    public function __construct(
        private readonly ResolucionDePunto $resolucion,
        private readonly Disponibilidad $disponibilidad,
        private readonly AlmacenDeFotos $fotos,
    ) {}

    /**
     * @param  int|null  $distanciaMaximaMetros  Sin filtro si es null.
     * @param  float|null  $calificacionMinima  De 1 a 5; sin filtro si es null.
     * @param  bool  $soloDisponibles  Solo las disponibles (cercanas-E19); sin filtro si es false.
     */
    public function buscar(
        float $latitud,
        float $longitud,
        ?int $distanciaMaximaMetros = null,
        ?float $calificacionMinima = null,
        bool $soloDisponibles = false,
    ): CercanasDelPunto {
        $enPlaza = $this->resolucion->resolver($latitud, $longitud);

        if ($enPlaza === null) {
            return CercanasDelPunto::fueraDeZona();
        }

        $distanciaMaximaMetros = $this->distanciaMaxima($distanciaMaximaMetros);
        $punto = Lavanderia::punto($latitud, $longitud)->getValue(DB::connection()->getQueryGrammar());

        $calificaciones = DB::table('calificaciones')
            ->select('id_lavanderias')
            ->selectRaw('avg(estrellas) as promedio')
            ->selectRaw('count(*) as numero')
            ->whereNotNull('id_lavanderias')
            ->groupBy('id_lavanderias');

        // La principal es la de menor orden, como en el perfil (App\Lavanderias\FotosDeLaLavanderia::principal()). Va en
        // la misma consulta, para no pedir una por lavandería (cercanas-E29).
        $fotoPrincipal = DB::table('lavanderia_fotos')
            ->select('ruta')
            ->whereColumn('lavanderia_fotos.id_lavanderias', 'lavanderias.id_lavanderias')
            ->orderBy('orden')
            ->orderBy('id_lavanderia_fotos')
            ->limit(1);

        $lavanderias = Lavanderia::query()
            ->visiblesParaElUsuario()
            ->where('lavanderias.id_plazas', $enPlaza->plaza->getKey())
            ->leftJoinSub($calificaciones, 'resumen', 'resumen.id_lavanderias', '=', 'lavanderias.id_lavanderias')
            ->select('lavanderias.id_publico', 'lavanderias.nombre')
            ->selectRaw('ST_Y(lavanderias.ubicacion::geometry) as latitud')
            ->selectRaw('ST_X(lavanderias.ubicacion::geometry) as longitud')
            ->selectRaw("round(ST_Distance(lavanderias.ubicacion, {$punto}))::integer as distancia_metros")
            ->selectRaw('resumen.promedio as calificacion_promedio')
            ->selectRaw('coalesce(resumen.numero, 0) as numero_de_calificaciones')
            ->selectSub($fotoPrincipal, 'ruta_de_la_foto')
            // ST_DWithin usa el índice GiST de la ubicación. El metro de más deja pasar lo que se redondea hacia abajo;
            // la comparación exacta es la de afuera, sobre la distancia redondeada.
            ->when($distanciaMaximaMetros !== null, fn (Builder $consulta) => $consulta->whereRaw(
                "ST_DWithin(lavanderias.ubicacion, {$punto}, ?)",
                [$distanciaMaximaMetros + 1],
            ))
            ->when($calificacionMinima !== null, fn (Builder $consulta) => $consulta->where(
                'resumen.promedio',
                '>=',
                $calificacionMinima,
            ));

        $cercanas = DB::query()
            ->fromSub($lavanderias->toBase(), 'cercanas')
            ->when($distanciaMaximaMetros !== null, fn ($consulta) => $consulta->where(
                'distancia_metros',
                '<=',
                $distanciaMaximaMetros,
            ))
            ->orderBy('distancia_metros')
            ->orderBy('id_publico')
            ->get()
            ->map(fn (object $fila): LavanderiaCercana => new LavanderiaCercana(
                idPublico: $fila->id_publico,
                nombre: $fila->nombre,
                latitud: (float) $fila->latitud,
                longitud: (float) $fila->longitud,
                distanciaMetros: (int) $fila->distancia_metros,
                calificacionPromedio: $fila->calificacion_promedio === null
                    ? null
                    : round((float) $fila->calificacion_promedio, 2),
                numeroDeCalificaciones: (int) $fila->numero_de_calificaciones,
                foto: $fila->ruta_de_la_foto === null ? null : $this->fotos->urlFirmada($fila->ruta_de_la_foto),
            ));

        if ($soloDisponibles) {
            $disponibles = $this->disponibilidad
                ->disponibles($enPlaza->plaza, $cercanas->map(fn (LavanderiaCercana $cercana): string => $cercana->idPublico))
                ->flip();
            $cercanas = $cercanas
                ->filter(fn (LavanderiaCercana $cercana): bool => $disponibles->has($cercana->idPublico))
                ->values();
        }

        return new CercanasDelPunto(true, $cercanas);
    }

    /**
     * La distancia que limita la consulta: la que pide la app, el radio de la configuración, o el menor de los dos.
     */
    private function distanciaMaxima(?int $pedida): ?int
    {
        $radio = $this->radioConfigurado();

        if ($radio === null || $pedida === null) {
            return $radio ?? $pedida;
        }

        return min($radio, $pedida);
    }

    /**
     * El radio de cercanía de config/cercanas.php, o null si no hay. Vacío mientras DD-083 no responda. Un valor que no
     * es un entero de 1 en adelante no se aplica: se anota, para que no pase desapercibido.
     */
    private function radioConfigurado(): ?int
    {
        $valor = config('cercanas.radio_maximo_metros');

        if ($valor === null || $valor === '') {
            return null;
        }

        $radio = filter_var($valor, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);

        if ($radio === false) {
            Log::warning('El radio de cercanía de config/cercanas.php no es un entero de 1 en adelante; no se aplica.');

            return null;
        }

        return $radio;
    }
}
