<?php

namespace App\Http\Controllers\Api;

use App\Direcciones\SugerenciasDeDireccion;
use App\Http\Controllers\Controller;
use App\Http\Requests\LugarElegidoRequest;
use App\Http\Requests\SugerenciaDelPuntoRequest;
use App\Http\Requests\SugerenciasDeCalleRequest;
use App\Http\Resources\SugerenciaDeDireccionResource;
use App\Models\Usuario;
use Illuminate\Http\JsonResponse;

/**
 * Las señas que el servidor sugiere para llenar la dirección nueva del usuario (NSV-2026-001-v8.pdf:16:ANEXO A, Sección
 * A.3, Módulo A #8): las del pin (C-291; direcciones-E25 a E29) y las sugerencias mientras se escribe la calle (C-292;
 * direcciones-E21 a E23), en openspec/changes/direcciones/ y en las adendas del 2026-12-14 de ADR-0009.
 *
 * Contrato para la app. Las rutas llevan sesión y pasan por el componente de autorización, como las demás direcciones:
 *
 *     Authorization: Bearer <token de la sesión>        (auth:sanctum y autorizar:<roles>)
 *
 *     401  { "message": "Unauthenticated." }              sin sesión
 *     403  { "message": "Esta cuenta no tiene acceso." }  la cuenta no tiene uno de los roles de la ruta
 *
 * Los roles de cada ruta: la del punto, el usuario; las sugerencias y la elegida, también la lavandería, para la
 * dirección de su negocio (NSV-2026-001-v8.pdf:17:Módulo B #1; alta-lavanderias-E42).
 *
 * La sugerencia, como sale en todas las respuestas. Cada campo puede venir vacío; la app llena solo los campos que la
 * persona no escribió, y la persona la corrige:
 *
 *     {
 *       "calle": "Avenida Allende" | null,
 *       "numero_exterior": "123" | null,
 *       "colonia": "Zona Centro" | null,       la del catálogo si coincide con una del municipio; si no, la del servicio
 *       "codigo_postal": "34000" | null,       cinco números; el del catálogo si el servicio no lo trajo y la colonia
 *                                              coincide sin duda
 *       "municipio": {                         solo si el lugar cae en un municipio del catálogo del territorio
 *         "codigo": "05035",                   el que la app manda en POST /api/direcciones
 *         "nombre": "Torreón",
 *         "estado": { "codigo": "05", "nombre": "Coahuila de Zaragoza" }
 *       } | null,
 *       "latitud": null, "longitud": null,     el punto del lugar; en la del pin, siempre null: el punto es el del pin
 *       "fuente": "openstreetmap" | "google" | null   de dónde salió, para la atribución; null si viene vacía
 *     }
 *
 * ---------------------------------------------------------------------------------------------------------------------
 *
 *     GET /api/direcciones/sugerencia-del-punto?latitud=25.5428&longitud=-103.4068
 *                                                 Las señas del punto del pin (direcciones-E25 a E27)
 *
 *     latitud   obligatorio, número de -90 a 90
 *     longitud  obligatorio, número de -180 a 180
 *
 *     200  { "sugerencia": { ...la sugerencia... } }
 *          Con la llave de Google Geocoding, de Google; sin ella, de Nominatim de OpenStreetMap, que se apaga con
 *          OPENSTREETMAP_ACTIVO=false. Si el servicio no respondió, no encontró nada o está apagado, todos los campos
 *          vienen en null: no es un error, y la dirección se guarda igual (direcciones-E27). No guarda nada.
 *     422  { "message": "...", "errors": { "latitud": ["Falta la latitud del pin."] } }
 *          Falta el punto o no es válido. No se consultó ningún servicio.
 *     429  { "message": "Demasiadas consultas. Espera un minuto y vuelve a intentarlo." }
 *          La cuenta pasó de 20 por minuto (throttle:sugerencia-del-punto). La app lo ignora y la persona escribe.
 *
 * ---------------------------------------------------------------------------------------------------------------------
 *
 *     GET /api/direcciones/sugerencias?texto=Avenida%20All&sesion=6f1c2a9e-3b7d-4c5e-9a1f-2d8b7e4c6a10
 *                                     &lavanderia=01jd8x6m3v2c9q4w5e7r8t0y1z
 *                                                 Las sugerencias mientras se escribe la calle (C-292; direcciones-E21)
 *
 *     texto       obligatorio, de 3 a 255 caracteres: lo que lleva escrito la calle
 *     sesion      obligatorio, un UUID: el token de la sesión de esa dirección, el mismo en cada petición hasta elegir
 *     lavanderia  opcional, el id_publico de la lavandería del pedido: ordena primero lo cercano a ella
 *
 *     200  { "activo": true,
 *            "fuente": "openstreetmap" | "google",     para la atribución bajo la lista
 *            "sugerencias": [
 *              { "id_lugar": "W1111811399", "principal": "Avenida Allende", "secundario": "Torreón, 27289" | null }
 *            ] }
 *          Hasta cinco, solo del territorio. Con Google Places encendido y su llave, de Google; si no, de Photon, con los
 *          datos de OpenStreetMap. Si el servicio no respondió, la lista viene vacía: no es un error, la persona sigue
 *          escribiendo (direcciones-E23).
 *     200  { "activo": false, "fuente": null, "sugerencias": [] }
 *          No hay servicio en este entorno: Places apagado o sin llave, y OpenStreetMap apagado. No se consultó nada. La
 *          app deja de pedir para esa dirección (direcciones-E23).
 *     422  { "message": "...", "errors": { "texto": ["Escribe al menos tres letras."] } }
 *          Falta un campo o no es válido. No se consultó nada.
 *     429  { "message": "Demasiadas consultas. Espera un minuto y vuelve a intentarlo." }
 *          La cuenta pasó de 30 por minuto, entre esta ruta y la de abajo (throttle:sugerencias-de-direccion).
 *
 * ---------------------------------------------------------------------------------------------------------------------
 *
 *     GET /api/direcciones/sugerencias/elegida?id_lugar=W1111811399&sesion=6f1c2a9e-3b7d-4c5e-9a1f-2d8b7e4c6a10
 *                                                 La sugerencia que eligió la persona, completa (direcciones-E22)
 *
 *     id_lugar  obligatorio: el de la sugerencia elegida
 *     sesion    obligatorio: el mismo token de sus sugerencias
 *
 *     200  { "sugerencia": { ...la sugerencia, con su "latitud" y su "longitud"... } }
 *          Con Photon, sale de lo que trajo la lista, sin otra consulta. Con Google, del detalle del lugar, una sola vez
 *          por lugar y sesión, con el mismo token: cierra la sesión, y la app usa un token nuevo para lo que siga. Si el
 *          lugar ya no está o el servicio no respondió, la sugerencia viene vacía y la persona escribe.
 *          Guardar la dirección con "lugar" (POST /api/direcciones) usa este punto sin geocodificar.
 *     422  { "message": "...", "errors": { "id_lugar": ["La sugerencia elegida no es válida."] } }
 *     429  como la de arriba.
 */
class SugerenciasDeDireccionController extends Controller
{
    public function __construct(private readonly SugerenciasDeDireccion $sugerencias) {}

    public function delPunto(SugerenciaDelPuntoRequest $peticion): JsonResponse
    {
        return response()->json([
            'sugerencia' => new SugerenciaDeDireccionResource($this->sugerencias->delPunto($peticion->punto())),
        ]);
    }

    public function paraElTexto(SugerenciasDeCalleRequest $peticion): JsonResponse
    {
        /** @var Usuario $usuario */
        $usuario = $peticion->user();

        $lista = $this->sugerencias->paraElTexto(
            $usuario,
            (string) $peticion->validated('texto'),
            (string) $peticion->validated('sesion'),
            $peticion->cerca(),
        );

        return response()->json([
            'activo' => $lista['activo'],
            'fuente' => $lista['fuente'],
            'sugerencias' => $lista['lugares'],
        ]);
    }

    public function elegida(LugarElegidoRequest $peticion): JsonResponse
    {
        /** @var Usuario $usuario */
        $usuario = $peticion->user();

        $sugerencia = $this->sugerencias->elegida(
            $usuario,
            (string) $peticion->validated('id_lugar'),
            (string) $peticion->validated('sesion'),
        );

        return response()->json(['sugerencia' => new SugerenciaDeDireccionResource($sugerencia)]);
    }
}
