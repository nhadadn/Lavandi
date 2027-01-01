<?php

namespace Tests\Feature\Registro;

use App\Models\Usuario;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\TestDox;
use Tests\TestCase;

/**
 * El límite por dirección de internet de las entradas públicas, aunque cada intento lleve otro correo: sin él, un
 * programa crea cuentas en masa o prueba la misma contraseña con miles de correos (C-355; ADR-0018, adenda del
 * 2026-12-28; NSV-2026-001-v8.pdf:10:Cláusula X, medidas de seguridad técnicas razonables).
 *
 * Spec: openspec/changes/registro-e-inicio-de-sesion/specs/registro/spec.md
 */
class LimitePorDireccionTest extends TestCase
{
    use RefreshDatabase;

    private const INTENTOS = 6;

    private const CUENTAS = 3;

    private const CONTRASENA = 'una-clave-larga';

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'acceso.intentos_por_direccion_por_minuto' => self::INTENTOS,
            'acceso.cuentas_nuevas_por_direccion_por_hora' => self::CUENTAS,
        ]);
    }

    /**
     * @return array<string, array{string}>
     */
    public static function entradas(): array
    {
        return [
            'el registro' => ['/api/registro'],
            'el registro del repartidor' => ['/api/repartidor/registro'],
            'el registro del socio lavandería' => ['/api/socio/registro'],
            'el inicio de sesión' => ['/api/sesion'],
        ];
    }

    #[DataProvider('entradas')]
    #[TestDox('registro-E39: en $_dataName, cambiar de correo no esquiva el límite por dirección')]
    public function test_registro_e39_cambiar_de_correo_no_esquiva_el_limite_por_direccion(string $ruta): void
    {
        for ($intento = 1; $intento <= self::INTENTOS; $intento++) {
            $this->mandar($ruta, ['correo' => "persona{$intento}@ejemplo.com", 'password' => 'corta'])->assertUnprocessable();
        }

        $otro = ['correo' => 'una-mas@ejemplo.com', 'password' => 'corta'];
        $this->mandar($ruta, $otro)
            ->assertTooManyRequests()
            ->assertHeader('Retry-After')
            ->assertJsonPath('message', 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.');

        $this->mandar($ruta, $otro, '10.0.0.2')->assertUnprocessable();

        $this->travel(61)->seconds();
        $this->mandar($ruta, $otro)->assertUnprocessable();
    }

    #[TestDox('registro-E39: pedir la recuperación con otro correo cada vez tampoco esquiva el límite por dirección')]
    public function test_registro_e39_pedir_la_recuperacion_con_otro_correo_tampoco_esquiva_el_limite(): void
    {
        for ($intento = 1; $intento <= self::INTENTOS; $intento++) {
            $this->assertNotSame(429, $this->mandar('/api/contrasena/olvido', ['correo' => "persona{$intento}@ejemplo.com"])->status());
        }

        $this->mandar('/api/contrasena/olvido', ['correo' => 'una-mas@ejemplo.com'])->assertTooManyRequests();
    }

    #[TestDox('registro-E39: las cuentas nuevas de una dirección tienen un tope por hora, sumando los registros')]
    public function test_registro_e39_las_cuentas_nuevas_de_una_direccion_tienen_un_tope_por_hora(): void
    {
        $this->registrar('/api/registro', 'uno@ejemplo.com')->assertCreated();
        $this->registrar('/api/socio/registro', 'dos@ejemplo.com')->assertCreated();
        $this->registrar('/api/registro', 'tres@ejemplo.com')->assertCreated();

        foreach (['/api/registro', '/api/socio/registro', '/api/repartidor/registro'] as $ruta) {
            $this->registrar($ruta, 'cuatro@ejemplo.com')
                ->assertTooManyRequests()
                ->assertJsonPath('message', 'Se crearon muchas cuentas desde esta conexión. Intenta más tarde.');
        }
        $this->assertSame(self::CUENTAS, Usuario::count());

        // Quien ya tiene cuenta sigue entrando desde esa misma conexión.
        $this->mandar('/api/sesion', ['correo' => 'uno@ejemplo.com', 'password' => self::CONTRASENA])->assertOk();

        $this->travel(61)->minutes();
        $this->registrar('/api/registro', 'cuatro@ejemplo.com')->assertCreated();
    }

    #[TestDox('registro-E39: un correo escrito para coincidir con la llave de otro contador no le acorta la hora')]
    public function test_registro_e39_un_correo_no_puede_tocar_el_contador_de_la_direccion(): void
    {
        // Laravel junta el nombre del límite con su llave, sin separarlos: sin un prefijo propio, "registro" con este
        // correo es la misma llave que "registros-por-direccion" con la dirección, y la hora se vuelve un minuto.
        for ($vuelta = 1; $vuelta <= 3; $vuelta++) {
            $this->mandar('/api/registro', ['correo' => 's-por-direccioncuentas', 'password' => 'corta']);
            foreach (range(1, self::CUENTAS) as $cuenta) {
                $this->registrar('/api/registro', "vuelta{$vuelta}-{$cuenta}@ejemplo.com");
            }
            $this->travel(61)->seconds();
        }

        $this->assertSame(self::CUENTAS, Usuario::count());
    }

    #[TestDox('registro-E39: en IPv6 cuenta la red de la conexión y no cada una de sus direcciones; otra red no se frena')]
    public function test_registro_e39_en_ipv6_cuenta_la_red_de_la_conexion(): void
    {
        $datos = fn (int $n): array => ['correo' => "persona{$n}@ejemplo.com", 'password' => 'corta'];
        for ($intento = 1; $intento <= self::INTENTOS; $intento++) {
            $this->mandar('/api/registro', $datos($intento), "2001:db8:1:1::{$intento}")->assertUnprocessable();
        }

        $this->mandar('/api/registro', $datos(90), '2001:db8:1:1:ffff::9')->assertTooManyRequests();
        $this->mandar('/api/registro', $datos(91), '2001:db8:1:2::1')->assertUnprocessable();
    }

    #[TestDox('registro-E39: dos direcciones IPv4 escritas como IPv6 siguen siendo dos direcciones')]
    public function test_registro_e39_dos_ipv4_escritas_como_ipv6_son_dos_direcciones(): void
    {
        for ($intento = 1; $intento <= self::INTENTOS; $intento++) {
            $this->mandar('/api/registro', ['correo' => "persona{$intento}@ejemplo.com", 'password' => 'corta'], '::ffff:10.0.0.1');
        }

        $this->mandar('/api/registro', ['correo' => 'otra@ejemplo.com', 'password' => 'corta'], '10.0.0.1')->assertTooManyRequests();
        $this->mandar('/api/registro', ['correo' => 'otra@ejemplo.com', 'password' => 'corta'], '::ffff:10.0.0.2')->assertUnprocessable();
    }

    #[TestDox('registro-E39: un registro con datos que no valen no gasta el tope de cuentas nuevas')]
    public function test_registro_e39_un_registro_que_no_vale_no_gasta_el_tope_de_cuentas(): void
    {
        for ($intento = 1; $intento <= self::CUENTAS; $intento++) {
            $this->mandar('/api/registro', ['correo' => "mal{$intento}@ejemplo.com", 'password' => 'corta'])->assertUnprocessable();
        }

        $this->registrar('/api/registro', 'persona@ejemplo.com')->assertCreated();
    }

    private function registrar(string $ruta, string $correo): TestResponse
    {
        return $this->mandar($ruta, ['nombre' => 'Marta Pruebas', 'correo' => $correo, 'password' => self::CONTRASENA]);
    }

    /**
     * @param  array<string, mixed>  $datos
     */
    private function mandar(string $ruta, array $datos, string $direccion = '127.0.0.1'): TestResponse
    {
        return $this->withServerVariables(['REMOTE_ADDR' => $direccion])->postJson($ruta, $datos);
    }
}
