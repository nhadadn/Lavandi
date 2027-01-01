<?php

namespace App\Http\Controllers\Api;

use App\Autorizacion\Autorizacion;
use App\Http\Controllers\Controller;
use App\Http\Requests\RegistroDeRepartidorRequest;
use App\Models\Lavanderia;
use App\Models\Repartidor;
use App\Models\Usuario;
use App\Repartidores\RegistroDeRepartidor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

/**
 * Los repartidores de la lavandería del socio: los ve y registra a uno (C-320, opción B de DD-152; repartidor-E50 a E52).
 * No está en el contrato: el Módulo B no tiene funciones de repartidores. Sí se conserva lo que dice, que "el alta,
 * validación y autorización del repartidor corresponden a EL CLIENTE" (NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3,
 * Módulo C #1): el que registra la lavandería queda pendiente hasta que la administración lo da de alta.
 *
 * Contrato para la app, con sesión de socio lavandería (auth:sanctum y autorizar:lavanderia):
 *
 *     GET /api/socio/lavanderias/{id_publico}/repartidores    Los ligados a ella, sin los de baja, por nombre
 *
 *     200  { "repartidores": [
 *            { "id_publico": "01jd…", "nombre": "Ana", "telefono": "618 123 4567", "tipo_vehiculo": "Motocicleta",
 *              "estado": "pendiente" | "activo" | "suspendido" }
 *          ] }
 *
 *     POST /api/socio/lavanderias/{id_publico}/repartidores   Registra a uno, en multipart: la foto va como archivo
 *
 *     Los mismos campos y reglas de POST /api/repartidor/registro (RepartidorController): nombre, telefono, correo,
 *     password (la contraseña inicial que la lavandería le da), foto y tipo_vehiculo. Cualquier otro se ignora.
 *
 *     201  { "repartidor": { ...como en la lista, "pendiente"... } }
 *          Sin token: la sesión sigue siendo la de la lavandería.
 *     422  { "message": "…", "errors": { "<campo>": ["…"] } }   no se crea ninguna cuenta ni se guarda la foto
 *
 *     429  { "message": "…" }   más de 10 registros por minuto de la misma cuenta
 *
 * Las dos responden 404 { "message": "No existe la lavandería." } si no existe, está borrada o es de otra cuenta, antes
 * que cualquier error del cuerpo (ADR-0019, decisión 3), y 403 a una cuenta sin el rol de socio lavandería.
 */
class RepartidoresDeLaLavanderiaController extends Controller
{
    /** Lo que cambia de los mensajes del registro: aquí los datos son de otra persona. */
    private const MENSAJES = [
        'nombre.required' => 'Escribe su nombre.',
        'telefono.required' => 'Escribe su teléfono.',
        'correo.required' => 'Escribe su correo.',
        'tipo_vehiculo.required' => 'Elige su tipo de vehículo.',
        'foto.required' => 'Toma o elige su foto de perfil.',
    ];

    public function __construct(private readonly Autorizacion $autorizacion) {}

    public function lista(Request $peticion, string $lavanderia): JsonResponse
    {
        $repartidores = Repartidor::query()
            ->where('id_lavanderias', $this->deLaCuenta($peticion, $lavanderia)->getKey())
            ->with('cuenta')
            ->get()
            ->sortBy(fn (Repartidor $repartidor): string => Str::lower((string) $repartidor->cuenta?->nombre))
            ->map($this->resumen(...))
            ->values();

        return response()->json(['repartidores' => $repartidores]);
    }

    public function registrar(Request $peticion, RegistroDeRepartidor $registro, string $lavanderia): JsonResponse
    {
        $propia = $this->deLaCuenta($peticion, $lavanderia);
        $reglas = new RegistroDeRepartidorRequest;
        $datos = Validator::make($peticion->all(), $reglas->rules(), [...$reglas->messages(), ...self::MENSAJES])->validate();

        $repartidor = $registro->registrar(
            Arr::only($datos, ['nombre', 'telefono', 'correo', 'password', 'tipo_vehiculo']),
            $datos['foto'],
            $propia,
        );

        return response()->json(['repartidor' => $this->resumen($repartidor)], 201);
    }

    /**
     * @return array<string, string|null>
     */
    private function resumen(Repartidor $repartidor): array
    {
        return [
            'id_publico' => $repartidor->id_publico,
            'nombre' => $repartidor->cuenta?->nombre,
            'telefono' => $repartidor->cuenta?->telefono,
            'tipo_vehiculo' => $repartidor->tipo_vehiculo,
            'estado' => $repartidor->estado,
        ];
    }

    /**
     * La lavandería de la cuenta con ese ULID, como en AsuetosDeLaLavanderiaController.
     */
    private function deLaCuenta(Request $peticion, string $lavanderia): Lavanderia
    {
        /** @var Usuario $cuenta */
        $cuenta = $peticion->user();

        $encontrada = $this->autorizacion->lavanderiasDeLaCuenta($cuenta)
            // HasUlids guarda el ULID en minúsculas.
            ->where('id_publico', Str::lower($lavanderia))
            ->with('plaza')
            ->first();

        abort_if($encontrada === null, 404, 'No existe la lavandería.');

        return $encontrada;
    }
}
