<?php

namespace App\Direcciones;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

/**
 * Las sugerencias mientras se escribe con Photon, sin llave, con los datos de OpenStreetMap (C-292; ADR-0009, adenda
 * del 2026-12-14 sobre las sugerencias al escribir). Photon está hecho para buscar mientras se escribe; Nominatim lo
 * prohíbe. Las reglas de uso del servidor público las cumple App\Direcciones\ClienteDeOpenStreetMap: el mismo turno de
 * un segundo, el User-Agent de la configuración y OPENSTREETMAP_ACTIVO.
 *
 * Su política (grado E, https://photon.komoot.io y https://github.com/komoot/photon, consultadas el 2026-12-14, SIN
 * VERIFICAR): "please be fair - extensive usage will be throttled", y el servidor público es para "very occasional
 * searches". Sirve para probar sin llave; en producción va Google o un servidor propio.
 *
 * Lo que pide y lo que lee (vault/evidencias/direcciones/consultas-a-nominatim-y-photon.md, consultas del 2026-12-14):
 * - Solo calles y casas (layer=street y layer=house): sin ellas, "20 de Noviembre" trae primero colonias.
 * - Dentro de la caja del territorio (config/territorio.php), y cerca del punto que se dé, como la lavandería.
 * - lang=default, los nombres locales: "es" no existe y responde 400.
 * - De cada lugar: la calle ("name" en una calle, "street" en una casa), el número ("housenumber"), la colonia
 *   ("district" o "locality"), el código postal, el municipio ("county" y luego "city"), el estado y el punto.
 * - Pide más de cinco, porque quien la usa quita las que caen fuera del territorio.
 * - Caché de un día por lo escrito y el punto cercano redondeado, para no repetir la consulta.
 */
final class AutocompletadoDePhoton implements Autocompletado
{
    public const FUENTE = 'openstreetmap';

    /** De sobra: las que caen fuera del territorio se quitan, y sin un punto cercano se eligen por ciudad (E32). */
    private const CUANTAS = 50;

    private const HORAS_EN_CACHE = 24;

    public function __construct(private readonly ClienteDeOpenStreetMap $cliente) {}

    public function fuente(): ?string
    {
        return $this->cliente->activo() ? self::FUENTE : null;
    }

    public function sugerencias(string $texto, string $sesion, ?Punto $cerca): array
    {
        $buscado = Str::lower(trim((string) preg_replace('/\s+/u', ' ', $texto)));
        // "45-A": con la letra, Photon busca otra cosa.
        $buscado = (string) preg_replace('/(\s#?\d+)[\s-]*[a-z]$/', '$1', $buscado);
        $parametros = [
            'q' => $buscado,
            'limit' => self::CUANTAS,
            'lang' => 'default',
            'layer' => ['street', 'house'],
            'bbox' => self::caja(),
        ];

        if ($cerca !== null) {
            $parametros['lat'] = sprintf('%.2F', $cerca->latitud);
            $parametros['lon'] = sprintf('%.2F', $cerca->longitud);
        }

        $clave = 'direcciones:photon:'.hash('sha256', (string) json_encode($parametros));
        $guardadas = Cache::get($clave);

        if (! is_array($guardadas)) {
            $guardadas = $this->buscar($parametros);

            // "Hidalgo 120" no da nada y "Hidalgo" sí: Photon casi no tiene números de casa en el territorio.
            if ($guardadas === [] && preg_match('/^(.+\S)\s+#?\d+$/u', $buscado, $sinNumero)) {
                $guardadas = $this->buscar(['q' => $sinNumero[1]] + $parametros);
            }

            Cache::put($clave, $guardadas, now()->addHours(self::HORAS_EN_CACHE));
        }

        return array_map(fn (array $lugar): LugarSugerido => new LugarSugerido(
            idLugar: $lugar['id'],
            principal: $lugar['principal'],
            direccion: DireccionDelServicio::desdeArreglo($lugar['direccion']),
        ), $guardadas);
    }

    /**
     * @param  array<string, mixed>  $parametros
     * @return list<array{id: string, principal: string, direccion: array<string, mixed>}>
     */
    private function buscar(array $parametros): array
    {
        $respuesta = $this->cliente->consultar(ClienteDeOpenStreetMap::PHOTON, '/api', $parametros);

        return array_values(array_filter(array_map(
            fn (mixed $lugar): ?array => self::leer($lugar),
            (array) $respuesta->json('features', []),
        )));
    }

    /**
     * Photon no tiene detalle: el lugar completo viene en la lista, y quien la usa lo guarda.
     */
    public function lugar(string $idLugar, string $sesion): ?DireccionDelServicio
    {
        return null;
    }

    /**
     * "oeste,sur,este,norte", el orden de Photon.
     */
    private static function caja(): string
    {
        $caja = (array) config('territorio.caja');

        return implode(',', array_map(
            fn (string $lado): string => (string) $caja[$lado],
            ['oeste', 'sur', 'este', 'norte'],
        ));
    }

    /**
     * Un lugar de la respuesta como se guarda en la caché; null si no es de México o no tiene lo mínimo.
     *
     * @return array{id: string, principal: string, direccion: array<string, mixed>}|null
     */
    private static function leer(mixed $lugar): ?array
    {
        $propiedades = is_array($lugar) ? ($lugar['properties'] ?? null) : null;
        $coordenadas = is_array($lugar) ? ($lugar['geometry']['coordinates'] ?? null) : null;

        if (! is_array($propiedades) || strtoupper((string) ($propiedades['countrycode'] ?? '')) !== 'MX') {
            return null;
        }

        $esCasa = ($propiedades['type'] ?? null) === 'house';
        $calle = DireccionDelServicio::texto($esCasa ? ($propiedades['street'] ?? null) : ($propiedades['name'] ?? null));
        $numero = DireccionDelServicio::texto($propiedades['housenumber'] ?? null);
        $id = DireccionDelServicio::texto(($propiedades['osm_type'] ?? '').($propiedades['osm_id'] ?? ''));

        if ($calle === null || $id === null) {
            return null;
        }

        $punto = is_array($coordenadas) && is_numeric($coordenadas[1] ?? null) && is_numeric($coordenadas[0] ?? null)
            ? new Punto((float) $coordenadas[1], (float) $coordenadas[0])
            : null;

        $direccion = new DireccionDelServicio(
            fuente: self::FUENTE,
            calle: $calle,
            numeroExterior: $numero,
            colonia: DireccionDelServicio::texto($propiedades['district'] ?? null)
                ?? DireccionDelServicio::texto($propiedades['locality'] ?? null),
            codigoPostal: DireccionDelServicio::texto($propiedades['postcode'] ?? null),
            municipios: array_values(array_filter([
                DireccionDelServicio::texto($propiedades['county'] ?? null),
                DireccionDelServicio::texto($propiedades['city'] ?? null),
            ])),
            estado: DireccionDelServicio::texto($propiedades['state'] ?? null),
            punto: $punto,
        );

        return [
            'id' => $id,
            'principal' => $numero === null ? $calle : "{$calle} {$numero}",
            'direccion' => $direccion->aArreglo(),
        ];
    }
}
