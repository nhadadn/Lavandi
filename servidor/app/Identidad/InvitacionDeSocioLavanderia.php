<?php

namespace App\Identidad;

use App\Models\Rol;
use App\Models\Usuario;
use App\Validacion\CorreoSinCuenta;
use Closure;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use RuntimeException;

/**
 * La administración da de alta al socio lavandería: crea su cuenta, con el rol de socio lavandería y sin contraseña, y le
 * manda por correo el enlace para fijarla (NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #1, "Alta, baja,
 * suspensión y edición de socios."; C-256: las lavanderías se unen desde la administración; con C-354, también desde el registro;
 * alta-lavanderias-E32 a E35).
 *
 * Es la lectura provisional de DD-053, recomendación de Claude; la DD sigue abierta. Con su contraseña, el socio entra a
 * la app, que lo lleva a su módulo y, mientras no tenga lavandería, al registro de la lavandería: nombre, dirección,
 * foto, servicios, precios y horario (NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #1; alta-lavanderias-E01,
 * E03 y E04). La lavandería nace pendiente, a nombre de su cuenta, y la administración le da de alta (E11).
 *
 * La usan el panel (la acción "Invitar socio lavandería" de la lista de lavanderías) y la API de la administración en la
 * app (POST /api/administracion/lavanderias/invitaciones), con la misma validación (ADR-0022, decisión 9).
 *
 * Invitar es idempotente: con el correo de una cuenta de socio lavandería que ya existe, no crea otra, le vuelve a
 * mandar el enlace y, si llega el nombre, lo actualiza. Así la administración reenvía la invitación si el enlace venció
 * o el correo no llegó. Con el correo de cualquier otra cuenta, también una borrada, la rechaza: en la v1 una cuenta
 * tiene un solo rol (DD-053), y el correo es único entre todas (registro-E02).
 */
final class InvitacionDeSocioLavanderia
{
    public function __construct(
        private readonly AltaDeCuenta $alta,
        private readonly RecuperacionDeContrasena $recuperacion,
    ) {}

    /**
     * Las reglas de los datos de la invitación: el correo, obligatorio, y el nombre del socio, opcional.
     *
     * @return array<string, list<mixed>>
     */
    public static function reglas(): array
    {
        return [
            'correo' => ['bail', 'required', 'string', 'email', 'max:255', self::correoLibreODeSocio()],
            'nombre' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public static function mensajes(): array
    {
        return [
            'correo.required' => 'Escribe el correo del socio.',
            'correo.string' => 'El correo no es válido.',
            'correo.email' => 'El correo no es válido.',
            'correo.max' => 'El correo no puede tener más de :max caracteres.',
            'nombre.string' => 'El nombre no es válido.',
            'nombre.max' => 'El nombre no puede tener más de :max caracteres.',
        ];
    }

    /**
     * Los datos que llegan, ya validados: los textos recortados y el nombre vacío como nulo. Cualquier otro campo, como
     * un rol, se ignora.
     *
     * @param  array<string, mixed>  $datos
     * @return array{correo: string, nombre: string|null}
     *
     * @throws ValidationException
     */
    public function validar(array $datos): array
    {
        $aValidar = [];

        foreach (['correo', 'nombre'] as $campo) {
            $valor = $datos[$campo] ?? null;
            $aValidar[$campo] = is_string($valor) ? (trim($valor) === '' ? null : trim($valor)) : $valor;
        }

        /** @var array{correo: string, nombre?: string|null} $validados */
        $validados = Validator::make($aValidar, self::reglas(), self::mensajes())->validate();

        return ['correo' => $validados['correo'], 'nombre' => $validados['nombre'] ?? null];
    }

    /**
     * Crea la cuenta, o toma la del socio que ya existe, y le manda el enlace. El correo sale después de guardar la
     * cuenta: si no sale, la cuenta se queda y la administración vuelve a invitar con el mismo correo.
     *
     * @param  array{correo: string, nombre: string|null}  $validados  Lo que devuelve validar().
     *
     * @throws RuntimeException Si el enlace no salió.
     */
    public function invitar(array $validados): SocioInvitado
    {
        $existente = $this->cuentaDeSocio($validados['correo']);

        if ($existente === null) {
            try {
                $cuenta = $this->alta->deSocioLavanderia($validados['correo'], $validados['nombre']);
                $nueva = true;
            } catch (UniqueConstraintViolationException) {
                // Otra invitación con el mismo correo la creó primero: se usa esa.
                $cuenta = $this->cuentaDeSocio($validados['correo']) ?? throw new RuntimeException('El correo ya tiene otra cuenta.');
                $nueva = false;
            }
        } else {
            $cuenta = $existente;
            $nueva = false;

            if ($validados['nombre'] !== null) {
                $cuenta->forceFill(['nombre' => $validados['nombre']])->save();
            }
        }

        if (! $this->recuperacion->mandarInvitacionDeSocioLavanderia($cuenta)) {
            throw new RuntimeException('No salió el correo de la invitación.');
        }

        return new SocioInvitado($cuenta, $nueva);
    }

    /**
     * La cuenta de socio lavandería con ese correo, sin borrar; ninguna si no existe o es de otro rol.
     */
    private function cuentaDeSocio(string $correo): ?Usuario
    {
        return Usuario::query()
            ->conCorreo($correo)
            ->whereHas('roles', fn ($roles) => $roles->where('codigo', Rol::LAVANDERIA))
            ->first();
    }

    /**
     * El correo no tiene cuenta, o es de una cuenta de socio lavandería sin borrar, a la que se le reenvía el enlace.
     * Cualquier otra, también una borrada, ocupa el correo, con el mensaje de los registros (CorreoSinCuenta).
     */
    private static function correoLibreODeSocio(): Closure
    {
        return function (string $atributo, mixed $valor, Closure $falla): void {
            if (! is_string($valor)) {
                return;
            }

            $cuenta = Usuario::withTrashed()->conCorreo($valor)->with('roles')->first();

            if ($cuenta === null) {
                return;
            }

            $esSocio = ! $cuenta->trashed() && $cuenta->roles->contains('codigo', Rol::LAVANDERIA);

            if (! $esSocio) {
                $falla(CorreoSinCuenta::MENSAJE);
            }
        };
    }
}
