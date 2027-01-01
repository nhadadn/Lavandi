<?php

namespace Tests\Feature\Registro;

use App\Models\Rol;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Process;
use Illuminate\Testing\TestResponse;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\TestDox;
use Tests\Feature\AdministracionEnLaApp\Soporte\SesionesDeLaApp;
use Tests\TestCase;

/**
 * La sesión de la app que nadie usa se cierra sola (C-368; ADR-0018, adenda del 2026-12-29): cada papel tiene su tope de
 * minutos sin uso, contado desde la última petición con ese token. Mientras se use, sigue abierta sin pedir otra vez la
 * contraseña (NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3, Control de acceso).
 *
 * Los tokens son los reales, de App\Identidad\TokensDeLaApp, y van con withToken().
 *
 * Escenario: registro-E42 · Spec: openspec/changes/registro-e-inicio-de-sesion/specs/registro/spec.md
 */
class SesionSinUsoTest extends TestCase
{
    use RefreshDatabase;
    use SesionesDeLaApp;

    /**
     * @return array<string, array{string, int}>
     */
    public static function topes(): array
    {
        return [
            'el usuario, 30 días' => [Rol::USUARIO, 30 * 24 * 60],
            'la lavandería, 24 horas' => [Rol::LAVANDERIA, 24 * 60],
            'el repartidor, 24 horas' => [Rol::REPARTIDOR, 24 * 60],
            'la administración, 24 horas' => [Rol::ADMINISTRACION, 24 * 60],
        ];
    }

    #[DataProvider('topes')]
    #[TestDox('registro-E42: la sesión sirve hasta su tope sin uso y después recibe 401, sin datos; cada uso vuelve a contar desde cero')]
    public function test_registro_e42_la_sesion_sin_uso_se_cierra_a_su_tope(string $rol, int $minutos): void
    {
        $this->freezeSecond();
        $cuenta = $rol === Rol::ADMINISTRACION ? $this->cuentaDeAdministracion() : $this->cuentaQueOperaComo($rol);
        $token = $this->tokenDeLaApp($cuenta);

        // Recién creada cuenta desde que se abrió; después, desde la última vez que se usó.
        $this->travel($minutos)->minutes();
        $this->consultarCuenta($token)->assertOk()->assertJsonPath('usuario.rol', $rol);
        $this->travel($minutos)->minutes();
        $this->consultarCuenta($token)->assertOk();

        $this->travel($minutos * 60 + 1)->seconds();
        $this->consultarCuenta($token)->assertUnauthorized()->assertJsonMissingPath('usuario');
        // El intento rechazado no cuenta como uso: la sesión no revive.
        $this->consultarCuenta($token)->assertUnauthorized();
        $this->llamarConToken($token, 'DELETE', '/api/sesion')->assertUnauthorized();
    }

    #[TestDox('registro-E42: recién abierta y sin usarse ni una vez, también se cierra a su tope')]
    public function test_registro_e42_la_sesion_que_nunca_se_uso_cuenta_desde_que_se_abrio(): void
    {
        $this->freezeSecond();
        $token = $this->tokenDeLaApp($this->cuentaQueOperaComo(Rol::REPARTIDOR));

        $this->travel(24 * 60 * 60 + 1)->seconds();

        $this->consultarCuenta($token)->assertUnauthorized();
    }

    #[TestDox('registro-E42: se cierra solo la sesión del teléfono que no se usa; la de otro teléfono sigue, y se puede volver a entrar')]
    public function test_registro_e42_solo_se_cierra_la_sesion_que_no_se_usa(): void
    {
        $this->freezeSecond();
        $cuenta = $this->cuentaQueOperaComo(Rol::LAVANDERIA);
        $olvidado = $this->tokenDeLaApp($cuenta);
        $enUso = $this->tokenDeLaApp($cuenta);

        $this->travel(20)->hours();
        $this->consultarCuenta($enUso)->assertOk();
        $this->travel(5)->hours();

        $this->consultarCuenta($olvidado)->assertUnauthorized();
        $this->consultarCuenta($enUso)->assertOk();
        $this->consultarCuenta($this->tokenDeLaApp($cuenta))->assertOk();
    }

    #[TestDox('registro-E42: el tope sale de la configuración, y si cambia vale también para las sesiones que ya estaban abiertas')]
    public function test_registro_e42_el_tope_sale_de_la_configuracion(): void
    {
        $this->freezeSecond();
        $token = $this->tokenDeLaApp($this->cuentaQueOperaComo(Rol::USUARIO));
        config(['acceso.minutos_sin_uso.'.Rol::USUARIO => 5]);

        $this->travel(5)->minutes();
        $this->consultarCuenta($token)->assertOk();
        $this->travel(301)->seconds();
        $this->consultarCuenta($token)->assertUnauthorized();
    }

    #[TestDox('registro-E42: los minutos salen de las variables ACCESO_MINUTOS_SIN_USO_*; vacías o en cero, quedan los de fábrica')]
    public function test_registro_e42_los_minutos_salen_de_las_variables_de_entorno(): void
    {
        $codigo = 'require "vendor/autoload.php"; echo json_encode((require "config/acceso.php")["minutos_sin_uso"]);';
        $leer = fn (string $valor): array => json_decode(Process::path(base_path())
            ->env([
                'ACCESO_MINUTOS_SIN_USO_DE_USUARIO' => $valor,
                'ACCESO_MINUTOS_SIN_USO_DE_LAVANDERIA' => $valor,
                'ACCESO_MINUTOS_SIN_USO_DE_REPARTIDOR' => $valor,
                'ACCESO_MINUTOS_SIN_USO_DE_ADMINISTRACION' => $valor,
            ])
            ->run([PHP_BINARY, '-r', $codigo])->throw()->output(), true, flags: JSON_THROW_ON_ERROR);

        $deFabrica = array_column(self::topes(), 1, 0);
        $this->assertSame(array_fill_keys(array_keys($deFabrica), 7), $leer('7'));
        // En cero, ninguna sesión duraría.
        $this->assertSame($deFabrica, $leer('0'));
        $this->assertSame($deFabrica, $leer(''));
    }

    private function consultarCuenta(string $token): TestResponse
    {
        return $this->llamarConToken($token, 'GET', route('cuenta'));
    }
}
