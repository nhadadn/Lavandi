<?php

namespace Tests\Feature\Registro;

use App\Models\Usuario;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\TestDox;
use Tests\TestCase;

/**
 * El límite de intentos de las demás entradas públicas: el registro, el registro del repartidor y la entrada con Google,
 * con el mismo valor y la misma respuesta que el inicio de sesión (registro-E30), cada una con su propio contador
 * (hallazgo B8 de la auditoría del 2026-12-07; C-263; NSV-2026-001-v8.pdf:10:Cláusula X, medidas de seguridad técnicas
 * razonables).
 *
 * Auditoría: vault/evidencias/auditoria/auditoria-de-la-app-2026-12-07.md, B8
 */
class LimiteDeIntentosDeLasEntradasTest extends TestCase
{
    use RefreshDatabase;

    private const INTENTOS_POR_MINUTO = 3;

    private const CORREO = 'persona@ejemplo.com';

    private const DEMASIADOS_INTENTOS = 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.';

    protected function setUp(): void
    {
        parent::setUp();

        config(['acceso.intentos_por_minuto' => self::INTENTOS_POR_MINUTO]);
    }

    /**
     * @return array<string, array{string, array<string, mixed>}>
     */
    public static function entradas(): array
    {
        // Cada una con datos que no valen, para que ningún intento abra una cuenta ni una sesión.
        return [
            'el registro' => ['/api/registro', ['correo' => self::CORREO, 'password' => 'corta']],
            'el registro del repartidor' => ['/api/repartidor/registro', ['correo' => self::CORREO]],
            'el registro del socio lavandería' => ['/api/socio/registro', ['correo' => self::CORREO]],
            'la entrada con Google' => ['/api/sesion/google', []],
        ];
    }

    /**
     * @param  array<string, mixed>  $datos
     */
    #[DataProvider('entradas')]
    #[TestDox('B8: en $_dataName, un intento más que el límite recibe demasiados intentos y no llega a validar')]
    public function test_b8_un_intento_mas_que_el_limite_recibe_demasiados_intentos(string $ruta, array $datos): void
    {
        for ($intento = 1; $intento <= self::INTENTOS_POR_MINUTO; $intento++) {
            $this->intentar($ruta, $datos)->assertUnprocessable();
        }

        $respuesta = $this->intentar($ruta, $datos);

        $respuesta->assertTooManyRequests();
        $respuesta->assertJsonPath('message', self::DEMASIADOS_INTENTOS);
        $respuesta->assertJsonMissingPath('errors');
        $respuesta->assertHeader('Retry-After');
        $this->assertSame(0, Usuario::count());
    }

    /**
     * @param  array<string, mixed>  $datos
     */
    #[DataProvider('entradas')]
    #[TestDox('B8: en $_dataName, pasado el minuto vuelve a aceptar intentos, y otra dirección sigue entrando')]
    public function test_b8_pasado_el_minuto_o_desde_otra_direccion_vuelve_a_aceptar(string $ruta, array $datos): void
    {
        for ($intento = 1; $intento <= self::INTENTOS_POR_MINUTO; $intento++) {
            $this->intentar($ruta, $datos);
        }
        $this->intentar($ruta, $datos)->assertTooManyRequests();

        $this->intentar($ruta, $datos, '10.0.0.2')->assertUnprocessable();

        $this->travel(61)->seconds();

        $this->intentar($ruta, $datos)->assertUnprocessable();
    }

    #[TestDox('B8: cada entrada tiene su propio contador: agotar el registro no frena el inicio de sesión ni la entrada con Google')]
    public function test_b8_cada_entrada_tiene_su_propio_contador(): void
    {
        for ($intento = 1; $intento <= self::INTENTOS_POR_MINUTO; $intento++) {
            $this->intentar('/api/registro', ['correo' => self::CORREO, 'password' => 'corta']);
        }
        $this->intentar('/api/registro', ['correo' => self::CORREO, 'password' => 'corta'])->assertTooManyRequests();

        $this->intentar('/api/sesion', ['correo' => self::CORREO, 'password' => 'otra-contrasena'])->assertUnprocessable();
        $this->intentar('/api/sesion/google', [])->assertUnprocessable();
        $this->intentar('/api/repartidor/registro', ['correo' => self::CORREO])->assertUnprocessable();
        $this->intentar('/api/socio/registro', ['correo' => self::CORREO])->assertUnprocessable();
    }

    /**
     * @param  array<string, mixed>  $datos
     */
    private function intentar(string $ruta, array $datos, string $direccion = '127.0.0.1'): TestResponse
    {
        return $this->withServerVariables(['REMOTE_ADDR' => $direccion])->postJson($ruta, $datos);
    }
}
