<?php

namespace App\Direcciones;

use App\Models\Municipio;
use App\Models\Usuario;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/**
 * Las señas que el servidor sugiere para llenar la dirección nueva (openspec/changes/direcciones/specs/direcciones/
 * spec.md):
 * - la del pin, con la geocodificación inversa (C-291; direcciones-E25 a E29);
 * - las sugerencias mientras se escribe la calle y la que la persona elige, con su punto (C-292; direcciones-E21 a
 *   E23).
 * Todas se empatan con el catálogo del territorio (App\Direcciones\EmpateConElCatalogo).
 *
 * Nunca bloquea: si el servicio no responde, no encuentra nada o está apagado, la sugerencia o la lista vienen vacías,
 * la falla queda en el registro como advertencia y la persona escribe las señas como antes.
 *
 * El lugar que se sugiere mientras se escribe se guarda en la caché una hora, por cuenta, por sesión y por lugar: así
 * elegirlo no vuelve a consultar el servicio si la lista ya lo trajo completo (Photon), y guardar la dirección usa su
 * punto sin geocodificar (direcciones-E22). Una cuenta no puede usar el lugar de otra.
 */
final class SugerenciasDeDireccion
{
    /** Las sugerencias que ve la persona bajo la calle. */
    public const EN_LA_LISTA = 5;

    private const MINUTOS_DEL_LUGAR = 60;

    public function __construct(
        private readonly GeocodificadorInverso $inverso,
        private readonly Autocompletado $autocompletado,
        private readonly EmpateConElCatalogo $empate,
    ) {}

    /**
     * Las señas del punto del pin. Su punto no viaja: el que se guarda es el del pin (direcciones-E04).
     */
    public function delPunto(Punto $punto): SugerenciaDeDireccion
    {
        try {
            $direccion = $this->inverso->direccionDe($punto);
        } catch (GeocodificacionNoDisponible $error) {
            Log::warning($error->getMessage());

            return SugerenciaDeDireccion::vacia();
        }

        $sugerencia = $this->empate->sugerencia($direccion);

        return new SugerenciaDeDireccion(
            fuente: $sugerencia->fuente,
            calle: $sugerencia->calle,
            numeroExterior: $sugerencia->numeroExterior,
            colonia: $sugerencia->colonia,
            codigoPostal: $sugerencia->codigoPostal,
            municipio: $sugerencia->municipio,
        );
    }

    /**
     * Las sugerencias para lo que lleva escrito la calle (direcciones-E21 y E23). Las que el servicio da completas y caen
     * fuera del territorio no salen; las repetidas, tampoco. Sin un punto cercano, primero las de La Laguna y Durango
     * (direcciones-E32).
     *
     * @return array{activo: bool, fuente: ?string, lugares: list<array{id_lugar: string, principal: string, secundario: ?string}>}
     */
    public function paraElTexto(Usuario $usuario, string $texto, string $sesion, ?Punto $cerca): array
    {
        $fuente = $this->autocompletado->fuente();

        if ($fuente === null) {
            return ['activo' => false, 'fuente' => null, 'lugares' => []];
        }

        try {
            $lugares = $this->autocompletado->sugerencias($texto, $sesion, $cerca);
        } catch (GeocodificacionNoDisponible $error) {
            Log::warning($error->getMessage());

            return ['activo' => true, 'fuente' => $fuente, 'lugares' => []];
        }

        $lista = [];

        foreach ($lugares as $lugar) {
            $secundario = $lugar->secundario;
            $municipio = null;

            if ($lugar->direccion !== null) {
                $sugerencia = $this->empate->sugerencia($lugar->direccion);

                if ($sugerencia->municipio === null) {
                    continue;
                }

                $municipio = $sugerencia->municipio->codigo;
                $secundario = implode(', ', array_filter([
                    $sugerencia->colonia,
                    $sugerencia->municipio->nombre,
                    $sugerencia->codigoPostal,
                ]));
            }

            $lista["{$lugar->principal}\0{$secundario}"] ??= [
                'lugar' => $lugar,
                'secundario' => $secundario === '' ? null : $secundario,
                'municipio' => $municipio,
            ];
        }

        $lista = array_values($lista);

        if ($cerca === null) {
            $lista = $this->primeroLasCiudades($lista, $texto);
        }

        $lugares = [];

        foreach (array_slice($lista, 0, self::EN_LA_LISTA) as ['lugar' => $lugar, 'secundario' => $secundario]) {
            if ($lugar->direccion !== null) {
                Cache::put(
                    $this->claveDelLugar($usuario, $sesion, $lugar->idLugar),
                    $lugar->direccion->aArreglo(),
                    now()->addMinutes(self::MINUTOS_DEL_LUGAR),
                );
            }

            $lugares[] = ['id_lugar' => $lugar->idLugar, 'principal' => $lugar->principal, 'secundario' => $secundario];
        }

        return ['activo' => true, 'fuente' => $fuente, 'lugares' => $lugares];
    }

    /**
     * Las sugerencias con las ciudades de territorio.primero delante (direcciones-E32): la mejor calle de cada una, las
     * demás de esas ciudades y, al final, los otros municipios. Dentro de cada grupo queda el orden del servicio. Una
     * calle que no lleva todo lo escrito no se adelanta por ser de otra ciudad. Las que vienen sin municipio (Google) no
     * cambian de orden.
     *
     * @param  list<array{lugar: LugarSugerido, secundario: ?string, municipio: ?string}>  $lista
     * @return list<array{lugar: LugarSugerido, secundario: ?string, municipio: ?string}>
     */
    private function primeroLasCiudades(array $lista, string $texto): array
    {
        $ciudades = (array) config('territorio.primero');
        // Los números y las letras sueltas no cuentan: son los de la casa ("Hidalgo 120-B"), y casi nunca vienen.
        $palabras = array_values(array_filter(
            explode(' ', self::comparable($texto)),
            fn (string $palabra): bool => strlen($palabra) > 1 && ! ctype_digit($palabra),
        ));
        $grupos = [[], [], []];
        $vistas = [];

        foreach ($lista as $una) {
            $ciudad = $una['municipio'];

            if (! in_array($ciudad, $ciudades, true)) {
                $grupos[2][] = $una;
            } elseif (! isset($vistas[$ciudad])
                && Str::containsAll(self::comparable($una['lugar']->principal.' '.$una['secundario']), $palabras)) {
                $vistas[$ciudad] = true;
                $grupos[0][] = $una;
            } else {
                $grupos[1][] = $una;
            }
        }

        return array_merge(...$grupos);
    }

    /** Sin acentos, mayúsculas ni signos, y con "blvd" completo: "Av." ya está dentro de "avenida". */
    private static function comparable(string $texto): string
    {
        $limpio = trim((string) preg_replace('/[^a-z0-9]+/', ' ', Str::lower(Str::ascii($texto))));

        return (string) preg_replace('/\bblvd\b/', 'boulevard', $limpio);
    }

    /**
     * Las señas del lugar elegido, con su punto (direcciones-E22). Si la lista ya lo trajo completo, sale de la caché; si
     * no, se pide su detalle una sola vez, con el mismo token de sesión, y se guarda.
     */
    public function elegida(Usuario $usuario, string $idLugar, string $sesion): SugerenciaDeDireccion
    {
        $clave = $this->claveDelLugar($usuario, $sesion, $idLugar);
        $direccion = DireccionDelServicio::desdeArreglo(Cache::get($clave));

        if ($direccion === null) {
            try {
                $direccion = $this->autocompletado->lugar($idLugar, $sesion);
            } catch (GeocodificacionNoDisponible $error) {
                Log::warning($error->getMessage());

                return SugerenciaDeDireccion::vacia();
            }

            if ($direccion !== null) {
                Cache::put($clave, $direccion->aArreglo(), now()->addMinutes(self::MINUTOS_DEL_LUGAR));
            }
        }

        return $this->empate->sugerencia($direccion);
    }

    /**
     * El punto del lugar elegido, para guardar la dirección escrita sin geocodificarla (direcciones-E22); null si la
     * cuenta no lo eligió en esa sesión, si ya venció, si no trae punto o si cae en otro municipio que el que se guarda.
     */
    public function puntoElegido(Usuario $usuario, string $idLugar, string $sesion, Municipio $municipio): ?Punto
    {
        $direccion = DireccionDelServicio::desdeArreglo(Cache::get($this->claveDelLugar($usuario, $sesion, $idLugar)));

        if ($direccion?->punto === null) {
            return null;
        }

        $delLugar = $this->empate->municipio($direccion->municipios, $direccion->estado);

        return $delLugar !== null && $delLugar->is($municipio) ? $direccion->punto : null;
    }

    private function claveDelLugar(Usuario $usuario, string $sesion, string $idLugar): string
    {
        return 'direcciones:lugar:'.$usuario->getKey().':'.strtolower($sesion).':'.hash('sha256', $idLugar);
    }
}
