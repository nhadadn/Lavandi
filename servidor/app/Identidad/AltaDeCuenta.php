<?php

namespace App\Identidad;

use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * Da de alta una cuenta con su rol, en una transacción: la de una persona que pide el servicio, siempre con el rol de
 * usuario sin importar lo que traiga la petición (registro-E01), y la del socio lavandería, que crea su cuenta desde la
 * app (alta-lavanderias-E40; C-354) o a quien invita la administración (alta-lavanderias-E32). El registro del repartidor es otro camino
 * (App\Repartidores\RegistroDeRepartidor), porque crea también su fila en repartidores.
 *
 * La de usuario la usan el registro con correo y contraseña y, sin contraseña, la entrada con Google o con Apple
 * (registro-E16).
 *
 * La contraseña se cifra aquí, sin dejárselo al cast hashed del modelo: el cast guarda tal cual un texto que ya tiene
 * forma de hash, y quien lo mandara entraría con la contraseña de la que ese texto es hash (registro-E05).
 */
final class AltaDeCuenta
{
    /**
     * El nombre lo pide el registro con correo (registro-E36) y lo da Google si la cuenta lo trae; sin él, la persona lo
     * escribe en su perfil (perfil-usuario-E02).
     */
    public function deUsuario(string $correo, ?string $password, ?string $nombre = null): Usuario
    {
        $hash = $password === null ? null : Hash::make($password);

        return $this->conRol(Rol::USUARIO, $correo, $hash, $nombre);
    }

    /**
     * La cuenta del socio lavandería. Con la contraseña que escribió al unirse desde la app; o sin ella, si lo invitó la
     * administración: la fija con el enlace de la invitación, la misma página de la recuperación
     * (App\Identidad\InvitacionDeSocioLavanderia), y mientras no la fije no inicia sesión. Su lavandería la registra el
     * socio desde la app, ya con su sesión (alta-lavanderias-E01 y E04).
     */
    public function deSocioLavanderia(string $correo, ?string $nombre, ?string $password = null): Usuario
    {
        $hash = $password === null ? null : Hash::make($password);

        return $this->conRol(Rol::LAVANDERIA, $correo, $hash, $nombre);
    }

    private function conRol(string $rol, string $correo, ?string $hash, ?string $nombre = null): Usuario
    {
        return DB::transaction(function () use ($rol, $correo, $hash, $nombre): Usuario {
            $usuario = Usuario::create(['correo' => $correo, 'password' => $hash]);

            if ($nombre !== null) {
                $usuario->forceFill(['nombre' => $nombre])->save();
            }

            $usuario->roles()->attach(Rol::where('codigo', $rol)->sole());

            return $usuario->load('roles');
        });
    }
}
