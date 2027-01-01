<?php

namespace Tests\Feature\AltaLavanderias;

use App\Models\Lavanderia;
use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use PHPUnit\Framework\Attributes\TestDox;
use Tests\Feature\AltaLavanderias\Soporte\AltaDePrueba;
use Tests\Feature\Plazas\Soporte\PlazasDePrueba;
use Tests\TestCase;

/**
 * El socio lavandería crea su cuenta desde la app, POST /api/socio/registro, y con su sesión registra su lavandería, que
 * queda pendiente hasta que la administración la da de alta (NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #1;
 * C-354, que cambia C-256).
 *
 * Escenarios: alta-lavanderias-E40 y E41 · Spec: openspec/changes/alta-de-lavanderias/specs/alta-lavanderias/spec.md
 */
class RegistroDelSocioTest extends TestCase
{
    use AltaDePrueba;
    use PlazasDePrueba;
    use RefreshDatabase;

    private const DATOS = [
        'nombre' => 'Ana de prueba',
        'correo' => 'socio.nuevo@ejemplo.com',
        'password' => 'contrasena-del-socio',
    ];

    #[TestDox('alta-lavanderias-E40: quien se une crea su cuenta de socio lavandería, con su contraseña cifrada y sin lavandería, y la respuesta abre su sesión')]
    public function test_alta_lavanderias_e40_crea_su_cuenta_y_abre_su_sesion(): void
    {
        $respuesta = $this->postJson('/api/socio/registro', self::DATOS)
            ->assertCreated()
            ->assertJsonStructure(['token', 'usuario' => ['id_publico', 'correo', 'rol']])
            ->assertJsonPath('usuario.rol', Rol::LAVANDERIA);

        $cuenta = Usuario::sole();
        $this->assertSame([Rol::LAVANDERIA], $cuenta->roles()->pluck('codigo')->all());
        $this->assertSame(self::DATOS['nombre'], $cuenta->nombre);
        $this->assertTrue(Hash::check(self::DATOS['password'], $cuenta->password));
        $this->assertSame(0, Lavanderia::count());

        $this->withToken($respuesta->json('token'))
            ->getJson('/api/socio/lavanderias')
            ->assertOk()
            ->assertExactJson(['lavanderias' => []]);
    }

    #[TestDox('alta-lavanderias-E40: la lavandería que registra después queda pendiente, y no la ve quien pide')]
    public function test_alta_lavanderias_e40_su_lavanderia_queda_pendiente(): void
    {
        $this->prepararAlta();
        $this->postJson('/api/socio/registro', self::DATOS)->assertCreated();

        $lavanderia = $this->registrada(Usuario::conCorreo(self::DATOS['correo'])->sole());

        $this->assertSame(Lavanderia::PENDIENTE, $lavanderia->estado);
        $this->assertFalse(Lavanderia::visiblesParaElUsuario()->whereKey($lavanderia->getKey())->exists());
    }

    #[TestDox('alta-lavanderias-E40: el registro ignora un rol, un estado o una lavandería que mande la petición')]
    public function test_alta_lavanderias_e40_ignora_lo_que_no_es_del_registro(): void
    {
        $this->postJson('/api/socio/registro', [
            ...self::DATOS,
            'rol' => Rol::ADMINISTRACION,
            'roles' => [Rol::ADMINISTRACION],
            'estado' => 'bloqueado',
        ])->assertCreated()->assertJsonPath('usuario.rol', Rol::LAVANDERIA);

        $cuenta = Usuario::sole();
        $this->assertSame([Rol::LAVANDERIA], $cuenta->roles()->pluck('codigo')->all());
        $this->assertSame('activo', $cuenta->estado);
    }

    #[TestDox('alta-lavanderias-E41: sin alguno de sus datos, o con un correo que ya tiene cuenta, se rechaza en su campo y no se crea nada')]
    public function test_alta_lavanderias_e41_se_rechaza_en_su_campo(): void
    {
        $this->postJson('/api/socio/registro', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['nombre', 'correo', 'password']);
        $this->assertSame(0, Usuario::count());

        Usuario::factory()->conRol(Rol::USUARIO)->create(['correo' => self::DATOS['correo']]);

        $this->postJson('/api/socio/registro', self::DATOS)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['correo' => 'Ese correo ya tiene una cuenta.'])
            ->assertJsonMissingPath('token');
        $this->assertSame(1, Usuario::count());
        $this->assertSame([Rol::USUARIO], Usuario::sole()->roles()->pluck('codigo')->all());
    }
}
