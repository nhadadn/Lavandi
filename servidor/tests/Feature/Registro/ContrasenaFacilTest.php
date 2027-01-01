<?php

namespace Tests\Feature\Registro;

use App\Models\Rol;
use App\Models\Usuario;
use App\Validacion\Contrasena;
use Database\Factories\UsuarioFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\TestDox;
use Tests\TestCase;

/**
 * La contraseña fácil de adivinar se rechaza en toda entrada que crea una (C-355; ADR-0018, adenda del 2026-12-28;
 * NSV-2026-001-v8.pdf:10:Cláusula X, medidas de seguridad técnicas razonables).
 *
 * Spec: openspec/changes/registro-e-inicio-de-sesion/specs/registro/spec.md
 */
class ContrasenaFacilTest extends TestCase
{
    use RefreshDatabase;

    private const FACIL = 'Esa contraseña es muy fácil de adivinar. Elige otra.';

    protected function setUp(): void
    {
        parent::setUp();

        config(['app.name' => 'Marca Ejemplo']);
    }

    /**
     * @return array<string, array{string}>
     */
    public static function faciles(): array
    {
        return [
            'de la lista de las más usadas' => ['baseball'],
            'de la lista, con mayúsculas' => ['BaseBall'],
            'números seguidos' => ['12345678'],
            'números seguidos hasta el cero' => ['1234567890'],
            'números hacia atrás' => ['987654321'],
            'letras seguidas' => ['abcdefghij'],
            'números seguidos hasta el diez' => ['12345678910'],
            'números seguidos y una letra' => ['a123456789'],
            'las teclas seguidas' => ['asdfghjklñ'],
            'el mismo año dos veces' => ['19901990'],
            'una de las más usadas con el año' => ['qwerty2026'],
            'una de las más usadas con signos por letras' => ['P@ssw0rd'],
            'una palabra de cariño con número' => ['princesa1'],
            'un carácter repetido' => ['zzzzzzzzzz'],
            'dos caracteres repetidos' => ['7878787878'],
            'una palabra común en español con números' => ['contraseña2026'],
            'la misma palabra sin eñe' => ['Contrasena123!'],
            'el servicio con números' => ['lavanderia1'],
            'el nombre de la marca' => ['marcaejemplo1'],
            'su nombre' => ['Marta1990'],
            'su nombre completo' => ['martainespruebas'],
            'sus dos nombres' => ['martaines88'],
            'su correo' => ['mpruebas7@ejemplo.com'],
            'lo de antes de la arroba' => ['mpruebas7'],
        ];
    }

    #[DataProvider('faciles')]
    #[TestDox('registro-E40: el registro rechaza una contraseña fácil: $_dataName')]
    public function test_registro_e40_el_registro_rechaza_una_contrasena_facil(string $password): void
    {
        $respuesta = $this->postJson('/api/registro', $this->datos($password));

        $respuesta->assertUnprocessable();
        $this->assertSame(['password' => [self::FACIL]], $respuesta->json('errors'));
        $this->assertSame(0, Usuario::count());
    }

    /**
     * @return array<string, array{string}>
     */
    public static function queValen(): array
    {
        return [
            'una frase' => ['tres gatos en la azotea'],
            'una palabra común dentro de otra cosa' => ['contrasena-de-prueba'],
            'su nombre dentro de otra cosa' => ['marta-come-sandia'],
            'letras y números sin orden' => ['k7wq29xb'],
            'una sin orden que esconde su nombre' => ['9M4$a7R!2t#0A8'],
        ];
    }

    #[DataProvider('queValen')]
    #[TestDox('registro-E40: el registro acepta $_dataName')]
    public function test_registro_e40_el_registro_acepta_una_que_no_es_facil(string $password): void
    {
        $this->postJson('/api/registro', $this->datos($password))->assertCreated();
    }

    #[TestDox('registro-E40: los otros dos registros también la rechazan')]
    public function test_registro_e40_los_otros_dos_registros_tambien_la_rechazan(): void
    {
        foreach (['/api/socio/registro', '/api/repartidor/registro'] as $ruta) {
            $this->postJson($ruta, $this->datos('12345678'))->assertJsonValidationErrors(['password' => self::FACIL]);
        }
        $this->assertSame(0, Usuario::count());
    }

    #[TestDox('registro-E40: una contraseña corta solo dice que es corta, y los datos que no son texto no rompen la regla')]
    public function test_registro_e40_una_corta_solo_dice_que_es_corta(): void
    {
        $this->assertSame(
            ['La contraseña debe tener al menos 8 caracteres.'],
            $this->postJson('/api/registro', $this->datos('1234567'))->json('errors.password'),
        );
        $this->postJson('/api/registro', ['nombre' => ['x'], 'correo' => ['x'], 'password' => 'k7wq29xb'])
            ->assertUnprocessable()
            ->assertJsonMissingPath('errors.password');
    }

    #[TestDox('registro-E40: la recuperación también la rechaza y deja la contraseña de antes')]
    public function test_registro_e40_la_recuperacion_tambien_la_rechaza(): void
    {
        $usuario = Usuario::factory()->conRol(Rol::USUARIO)->create(['correo' => 'mpruebas7@ejemplo.com']);
        $token = $this->app['auth.password']->broker()->createToken($usuario);

        foreach (['12345678', 'mpruebas7'] as $password) {
            $this->post(route('contrasena.restablecer'), [
                'token' => $token,
                'correo' => 'mpruebas7@ejemplo.com',
                'password' => $password,
                'password_confirmation' => $password,
            ])->assertSessionHasErrors(['password' => self::FACIL]);
        }

        $this->assertTrue(Hash::check(UsuarioFactory::CONTRASENA, $usuario->fresh()->password));
    }

    #[TestDox('registro-E40: el comando de la administración también la rechaza, con su correo')]
    public function test_registro_e40_el_comando_de_la_administracion_tambien_la_rechaza(): void
    {
        foreach (['12345678', 'duenio2026'] as $password) {
            $this->artisan('administracion:crear-cuenta', ['correo' => 'duenio@ejemplo.com'])
                ->expectsQuestion('Contraseña', $password)
                ->expectsQuestion('Repite la contraseña', $password)
                ->expectsOutputToContain(self::FACIL)
                ->assertFailed();
        }

        $this->assertSame(0, Usuario::count());
    }

    #[TestDox('registro-E40: un nombre enorme se rechaza por largo, sin gastar la memoria al compararlo')]
    public function test_registro_e40_un_nombre_enorme_no_gasta_la_memoria(): void
    {
        $antes = memory_get_peak_usage();
        $errores = Validator::make(
            ['nombre' => str_repeat('ñ a', 700_000), 'password' => 'k7wq29xb'],
            ['password' => Contrasena::reglas()],
        )->errors();

        $this->assertSame([], $errores->all());
        $this->assertLessThan(20 * 1024 * 1024, memory_get_peak_usage() - $antes);
    }

    #[TestDox('registro-E40: la regla vale igual sin nombre ni correo')]
    public function test_registro_e40_la_regla_vale_sin_nombre_ni_correo(): void
    {
        $errores = Validator::make(['password' => 'password1'], ['password' => Contrasena::reglas()])->errors();

        $this->assertSame([self::FACIL], $errores->get('password'));
    }

    /**
     * @return array<string, string>
     */
    private function datos(string $password): array
    {
        return ['nombre' => 'Marta Inés Pruebas', 'correo' => 'mpruebas7@ejemplo.com', 'password' => $password];
    }
}
