<?php

namespace Tests\Feature\Repartidor;

use App\Models\Repartidor;
use App\Models\Rol;
use App\Models\Usuario;
use App\Repartidores\EstadoDelRepartidor;
use Database\Factories\RepartidorFactory;
use Illuminate\Contracts\Filesystem\Filesystem as Disco;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Illuminate\Validation\ValidationException;
use PHPUnit\Framework\Attributes\TestDox;
use Tests\Feature\Agenda\Soporte\AgendaDePrueba;
use Tests\Feature\Confirmacion\Soporte\PedidosDePrueba;
use Tests\Feature\Estados\Soporte\EstadosDePrueba;
use Tests\Feature\PedidosLavanderia\Soporte\PedidosDeLaLavanderiaDePrueba;
use Tests\Feature\PerfilLavanderia\Soporte\DiscoLocalDeFotos;
use Tests\Feature\PerfilLavanderia\Soporte\LavanderiasDePrueba;
use Tests\Feature\Plazas\Soporte\PlazasDePrueba;
use Tests\Feature\Repartidor\Soporte\RepartidorDePrueba;
use Tests\TestCase;

/**
 * La lavandería ve a sus repartidores y registra a uno, que espera el alta de la administración (C-320, opción B de
 * DD-152; fuera del contrato, y conserva NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3, Módulo C #1).
 *
 * Escenarios: repartidor-E50 a repartidor-E52 · Spec: openspec/changes/repartidor/specs/repartidor/spec.md
 */
class RepartidoresDeLaLavanderiaTest extends TestCase
{
    use AgendaDePrueba;
    use DiscoLocalDeFotos;
    use EstadosDePrueba;
    use LavanderiasDePrueba;
    use PedidosDeLaLavanderiaDePrueba;
    use PedidosDePrueba;
    use PlazasDePrueba;
    use RefreshDatabase;
    use RepartidorDePrueba;

    private Disco $disco;

    private Usuario $socio;

    protected function setUp(): void
    {
        parent::setUp();

        $this->disco = $this->usarDiscoLocalDeFotos();
        $this->prepararPedido();
        $this->socio = Usuario::query()->findOrFail($this->lavanderia->id_usuarios);
    }

    #[TestDox('repartidor-E50: la lavandería registra a su repartidor; queda pendiente, ligado a ella y en su plaza, entra con su correo y su contraseña, y no se le asignan pedidos hasta que la administración lo da de alta')]
    public function test_repartidor_e50_lo_registra_y_queda_pendiente_del_alta(): void
    {
        $this->registrarloComoLaLavanderia()
            ->assertCreated()
            ->assertJsonPath('repartidor.nombre', 'Repartidor de prueba')
            ->assertJsonPath('repartidor.estado', Repartidor::PENDIENTE)
            ->assertJsonMissingPath('token');

        $repartidor = Repartidor::query()->sole();
        $this->assertSame($this->lavanderia->getKey(), $repartidor->id_lavanderias);
        $this->assertSame($this->lavanderia->id_plazas, $repartidor->id_plazas);
        $this->assertNull($repartidor->aprobado_en);
        $this->assertSame([Rol::REPARTIDOR], $repartidor->cuenta->roles->pluck('codigo')->all());

        $this->app['auth']->forgetGuards();
        $this->postJson('/api/sesion', ['correo' => 'repartidor.prueba@ejemplo.com', 'password' => 'contrasena-de-prueba'])
            ->assertOk()
            ->assertJsonPath('usuario.rol', Rol::REPARTIDOR);
        $this->comoRepartidor($repartidor)->getJson('/api/repartidor/pedidos')->assertForbidden();

        $pedido = $this->pedidoAceptadoDe($this->cuentaDeUsuario());
        $deSuPedido = "/api/lavanderia/pedidos/{$pedido->id_publico}/repartidores";
        $this->comoElSocio()->getJson($deSuPedido)->assertOk()->assertJsonCount(0, 'repartidores');

        app(EstadoDelRepartidor::class)->darDeAlta($repartidor, $this->plaza);

        $this->comoElSocio()->getJson($deSuPedido)
            ->assertOk()
            ->assertJsonPath('repartidores.0.id_publico', $repartidor->id_publico);
    }

    #[TestDox('repartidor-E50: el alta del que registró una lavandería solo vale en la plaza de ella; en otra no cambia nada')]
    public function test_repartidor_e50_el_alta_en_otra_plaza_no_vale(): void
    {
        $this->registrarloComoLaLavanderia()->assertCreated();
        $repartidor = Repartidor::query()->sole();
        [$otraPlaza] = $this->otraPlazaConLavanderia();

        try {
            app(EstadoDelRepartidor::class)->darDeAlta($repartidor, $otraPlaza);
            $this->fail('El alta en otra plaza no debía pasar.');
        } catch (ValidationException $error) {
            $this->assertSame(['plaza' => [EstadoDelRepartidor::OTRA_PLAZA]], $error->errors());
        }

        $this->assertSame(Repartidor::PENDIENTE, $repartidor->fresh()->estado);
    }

    #[TestDox('repartidor-E51: la lavandería ve solo a los suyos, por nombre y con su estado; no los de baja, los de otra lavandería ni los independientes')]
    public function test_repartidor_e51_ve_solo_a_los_suyos(): void
    {
        $suyo = Repartidor::factory()->deLaLavanderia($this->lavanderia);
        $beto = $this->llamado('Beto', $suyo->suspendido());
        $ana = $this->llamado('ana', $suyo);
        $this->llamado('De baja', $suyo->deBaja());
        $this->llamado('Independiente', Repartidor::factory()->en($this->plaza));
        $this->llamado('De otra', Repartidor::factory()->deLaLavanderia($this->otraLavanderia()));

        $this->comoElSocio()->getJson($this->ruta())->assertOk()->assertExactJson(['repartidores' => [
            ['id_publico' => $ana->id_publico, 'nombre' => 'ana', 'telefono' => '6180000000', 'tipo_vehiculo' => 'Motocicleta', 'estado' => 'activo'],
            ['id_publico' => $beto->id_publico, 'nombre' => 'Beto', 'telefono' => '6180000000', 'tipo_vehiculo' => 'Motocicleta', 'estado' => 'suspendido'],
        ]]);
    }

    #[TestDox('repartidor-E52: sin uno de los datos, o con un correo que ya tiene cuenta, responde 422 en su campo y no crea nada')]
    public function test_repartidor_e52_los_datos_se_validan(): void
    {
        $cuentas = Usuario::query()->count();

        $this->registrarloComoLaLavanderia(['nombre' => null, 'foto' => null])
            ->assertUnprocessable()
            ->assertJsonPath('errors.nombre.0', 'Escribe su nombre.')
            ->assertJsonPath('errors.foto.0', 'Toma o elige su foto de perfil.');
        $this->registrarloComoLaLavanderia(['correo' => $this->socio->correo])
            ->assertUnprocessable()
            ->assertJsonPath('errors.correo.0', 'Ese correo ya tiene una cuenta.');
        $this->registrarloComoLaLavanderia(['tipo_vehiculo' => null])
            ->assertUnprocessable()
            ->assertJsonPath('errors.tipo_vehiculo', ['Elige su tipo de vehículo.']);
        // repartidor-E58: la lavandería elige de la misma lista.
        $this->registrarloComoLaLavanderia(['tipo_vehiculo' => 'auto'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.tipo_vehiculo', ['Elige un tipo de vehículo de la lista.']);

        $this->assertSame($cuentas, Usuario::query()->count());
        $this->assertSame(0, Repartidor::query()->count());
        $this->assertSame([], $this->disco->allFiles());
    }

    #[TestDox('repartidor-E52: la lavandería de otra cuenta responde 404 al ver y al registrar, y quien no es socio lavandería, 403; un estado o una lavandería en el cuerpo se ignoran')]
    public function test_repartidor_e52_solo_en_su_lavanderia(): void
    {
        $ajena = "/api/socio/lavanderias/{$this->otraLavanderia()->id_publico}/repartidores";
        $this->comoElSocio()->getJson($ajena)->assertNotFound();
        $this->comoElSocio()->postJson($ajena, [])->assertNotFound();

        $this->comoRepartidor($this->cuentaDeUsuario())->getJson($this->ruta())->assertForbidden();
        $this->comoRepartidor($this->repartidorActivo())->postJson($this->ruta(), $this->datosDelRegistro())->assertForbidden();

        $this->registrarloComoLaLavanderia(['estado' => 'activo', 'id_lavanderias' => 999])->assertCreated();
        $nuevo = Repartidor::query()->latest('id_repartidores')->first();
        $this->assertSame(Repartidor::PENDIENTE, $nuevo->estado);
        $this->assertSame($this->lavanderia->getKey(), $nuevo->id_lavanderias);
    }

    #[TestDox('repartidor-E52: una cuenta no puede probar correos sin límite: tras 10 registros en un minuto responde 429, aunque el correo cambie')]
    public function test_repartidor_e52_tiene_limite_por_cuenta(): void
    {
        foreach (range(1, 10) as $numero) {
            $this->registrarloComoLaLavanderia(['correo' => "prueba{$numero}@ejemplo.com", 'nombre' => null])->assertUnprocessable();
        }

        $this->registrarloComoLaLavanderia(['correo' => 'otro@ejemplo.com'])->assertTooManyRequests();
    }

    /**
     * @param  array<string, mixed>  $datos
     */
    #[TestDox('registro-E39: los repartidores que registra una lavandería cuentan en el tope de cuentas nuevas de su dirección')]
    public function test_registro_e39_los_repartidores_de_la_lavanderia_cuentan_en_el_tope_de_cuentas(): void
    {
        config(['acceso.cuentas_nuevas_por_direccion_por_hora' => 1]);

        $this->registrarloComoLaLavanderia()->assertCreated();
        $this->registrarloComoLaLavanderia(['correo' => 'otro.repartidor@ejemplo.com'])->assertTooManyRequests();

        $this->assertSame(1, Repartidor::query()->count());
    }

    private function registrarloComoLaLavanderia(array $datos = []): TestResponse
    {
        return $this->comoElSocio()->postJson($this->ruta(), $this->datosDelRegistro($datos));
    }

    private function comoElSocio(): static
    {
        $this->app['auth']->forgetGuards();

        return $this->withToken($this->socio->createToken('app')->plainTextToken);
    }

    private function ruta(): string
    {
        return "/api/socio/lavanderias/{$this->lavanderia->id_publico}/repartidores";
    }

    private function llamado(string $nombre, RepartidorFactory $fabrica): Repartidor
    {
        $repartidor = $fabrica->create();
        $repartidor->cuenta->forceFill(['nombre' => $nombre])->save();

        return $repartidor;
    }
}
