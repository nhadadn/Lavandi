<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\RegistroRequest;
use App\Http\Resources\UsuarioResource;
use App\Identidad\AltaDeCuenta;
use App\Identidad\TokensDeLaApp;
use Illuminate\Http\JsonResponse;

/**
 * POST /api/socio/registro: crea la cuenta de quien une su lavandería, con el rol de socio lavandería, y abre su sesión
 * (alta-lavanderias-E40 y E41; C-354). Pide lo mismo que el registro del usuario y responde igual. La lavandería la
 * registra después, con su sesión (LavanderiaDelSocioController), y nace pendiente hasta su alta (alta-lavanderias-E12).
 *
 *     POST /api/socio/registro   { "nombre": "Ana", "correo": "ana@ejemplo.com", "password": "…" }
 *     201  { "token": "…", "usuario": { "id_publico": "…", "correo": "…", "rol": "lavanderia" } }
 *     422  { "message": "…", "errors": { "nombre": ["Escribe tu nombre."], … } }
 */
class RegistroDeSocioController extends Controller
{
    public function __invoke(RegistroRequest $request, AltaDeCuenta $alta, TokensDeLaApp $tokens): JsonResponse
    {
        $datos = $request->validated();

        $usuario = $alta->deSocioLavanderia($datos['correo'], $datos['nombre'], $datos['password']);

        return response()->json([
            'token' => $tokens->crear($usuario)->plainTextToken,
            'usuario' => new UsuarioResource($usuario),
        ], 201);
    }
}
