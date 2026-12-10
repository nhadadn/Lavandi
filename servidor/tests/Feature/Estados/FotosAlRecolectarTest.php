<?php

namespace Tests\Feature\Estados;

use App\Models\EstadoPedido;
use App\Models\Evidencia;
use App\Models\Pedido;
use App\Models\PedidoEvento;
use App\Models\Usuario;
use App\Pedidos\CambioDeEstado;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Filesystem\Filesystem as Disco;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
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
use Tests\TestCase;

/**
 * Las fotos de la lavandería al marcar Recolectado: POST /api/lavanderia/pedidos/{id_publico}/estado con "recolectado"
 * y las fotos, en multipart como fotos[0], fotos[1]… La lavandería no marca Recolectado sin ellas; con ellas, las fotos
 * quedan en el almacenamiento privado, ligadas al pedido en evidencias con tipo recoleccion, y el pedido pasa a
 * Recolectado en la misma operación, como las del repartidor (repartidor-E34 a E36).
 *
 * Lo decidió Arthur el 2026-12-07 (C-263, acta-2026-12-07-stripe-y-papeles.md, hallazgo A1 de la auditoría de la app),
 * que con C-257 cierra DD-110. El botón es del contrato (NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #3); la
 * foto, no: la regla es grado C. Usa el disco local privado de desarrollo, que solo sirve un archivo con URL firmada,
 * como el de producción.
 *
 * Escenarios: estados-E25 y estados-E26 · Spec: openspec/changes/estados-del-pedido/specs/estados/spec.md · Tarea 2.2
 */
class FotosAlRecolectarTest extends TestCase
{
    use AgendaDePrueba;
    use DiscoLocalDeFotos;
    use EstadosDePrueba;
    use LavanderiasDePrueba;
    use PedidosDeLaLavanderiaDePrueba;
    use PedidosDePrueba;
    use PlazasDePrueba;
    use RefreshDatabase;

    private Disco $disco;

    private Pedido $pedido;

    private Usuario $socio;

    protected function setUp(): void
    {
        parent::setUp();

        $this->disco = $this->usarDiscoLocalDeFotos();
        $this->prepararPedido();
        $this->pedido = $this->pedidoAceptadoDe($this->cuentaDeUsuario());
        $this->socio = $this->cuentaDeLaLavanderia($this->pedido);
    }

    #[TestDox('estados-E25: el pedido aceptado ofrece Recolectado con cuántas fotos pide, de una al máximo de config/fotos.php')]
    public function test_estados_e25_recolectado_dice_cuantas_fotos_pide(): void
    {
        config(['fotos.maximo_por_recoleccion' => 3]);

        $this->pedidoComoLavanderia($this->socio, $this->pedido->id_publico)
            ->assertOk()
            ->assertJsonPath('pedido.siguiente', [
                'estado' => EstadoPedido::RECOLECTADO,
                'boton' => 'Recolectado',
                'fotos' => ['minimo' => 1, 'maximo' => 3],
            ]);
    }

    #[TestDox('estados-E25: con dos fotos, la lavandería marca Recolectado con su evento y su cuenta; las fotos quedan en el almacenamiento privado, ligadas al pedido como evidencia de recolección con quién las tomó y cuándo, y sin URL pública')]
    public function test_estados_e25_las_fotos_se_guardan_y_el_pedido_pasa_a_recolectado(): void
    {
        $fotos = [$this->foto('bolsas.jpg'), $this->foto('acercamiento.jpg')];
        $this->travelTo(CarbonImmutable::parse(self::JUEVES_DE_PRUEBA.' 11:05', self::ZONA_HORARIA));

        $respuesta = $this->recolectar($fotos)
            ->assertOk()
            ->assertJsonPath('pedido.estado.codigo', EstadoPedido::RECOLECTADO)
            ->assertJsonPath('pedido.siguiente', ['estado' => EstadoPedido::EN_PROCESO, 'boton' => 'En proceso']);

        /** @var PedidoEvento $evento */
        $evento = $this->pedido->eventos()->with('estado')->orderByDesc('id_pedido_eventos')->first();
        $this->assertSame(EstadoPedido::RECOLECTADO, $evento->estado->codigo);
        $this->assertSame($this->socio->getKey(), $evento->id_usuarios);

        $evidencias = Evidencia::query()->orderBy('id_evidencias')->get();
        $this->assertCount(2, $evidencias);
        foreach ($evidencias as $lugar => $evidencia) {
            $this->assertTrue($this->pedido->is($evidencia->pedido));
            $this->assertSame(Evidencia::RECOLECCION, $evidencia->tipo);
            $this->assertSame($this->socio->getKey(), $evidencia->id_usuarios);
            $this->assertSame('2026-12-03T17:05:00Z', $evidencia->tomada_en->utc()->toIso8601ZuluString());
            $this->assertStringStartsWith("evidencias/{$this->pedido->id_publico}/", $evidencia->ruta);
            $this->assertSame($fotos[$lugar]->getContent(), $this->disco->get($evidencia->ruta));
            $this->assertStringNotContainsString($evidencia->ruta, $respuesta->getContent());
            $this->get('/archivos/fotos/'.$evidencia->ruta)->assertForbidden();
        }
    }

    #[TestDox('estados-E26: sin fotos, con la lista vacía o con más que el máximo, el Recolectado de la lavandería se rechaza con 422; el pedido sigue en Aceptado, sin evento nuevo, y no se guarda nada')]
    public function test_estados_e26_sin_fotos_no_hay_recolectado(): void
    {
        config(['fotos.maximo_por_recoleccion' => 2]);
        $eventos = $this->eventosDe($this->pedido);

        foreach ([null, []] as $fotos) {
            $this->marcarCon(['estado' => EstadoPedido::RECOLECTADO, 'fotos' => $fotos])
                ->assertUnprocessable()
                ->assertJsonValidationErrors(['fotos' => 'Toma al menos una foto de lo que recolectas.']);
        }
        $this->recolectar([$this->foto('1.jpg'), $this->foto('2.jpg'), $this->foto('3.jpg')])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['fotos' => 'Puedes mandar hasta 2 fotos de lo que recolectas.']);

        $this->assertNadaGuardado($eventos);
    }

    #[TestDox('estados-E26: una foto que no es imagen, o más pesada que el máximo, se rechaza con 422 en esa foto, y tampoco se guardan las demás')]
    public function test_estados_e26_una_foto_que_no_vale(): void
    {
        config(['fotos.peso_maximo_kb' => 100]);
        $eventos = $this->eventosDe($this->pedido);

        $this->recolectar([$this->foto('bolsas.jpg', 50), UploadedFile::fake()->create('nota.pdf', 20, 'application/pdf')])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['fotos.1' => 'La foto debe ser una imagen: jpg, jpeg, png, webp.']);
        $this->recolectar([$this->foto('pesada.jpg', 101)])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['fotos.0' => 'La foto es muy pesada. Toma otra.']);

        $this->assertNadaGuardado($eventos);
    }

    #[TestDox('estados-E26: las fotos solo van con Recolectado: con En proceso se rechazan con 422, sin guardar nada ni mover el pedido')]
    public function test_estados_e26_las_fotos_solo_con_recolectado(): void
    {
        $this->recolectar([$this->foto('bolsas.jpg')])->assertOk();
        $eventos = $this->eventosDe($this->pedido);
        $archivos = $this->disco->allFiles();

        $this->marcarCon(['estado' => EstadoPedido::EN_PROCESO, 'fotos' => [$this->foto('otra.jpg')]])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['fotos' => 'Las fotos de la recolección se toman al marcar Recolectado.']);

        $this->assertPedidoSinCambio($this->pedido, EstadoPedido::RECOLECTADO, $eventos);
        $this->assertSame(1, Evidencia::count());
        $this->assertSame($archivos, $this->disco->allFiles());
    }

    #[TestDox('estados-E26: si Recolectado ya no es el paso siguiente, porque el repartidor ya lo marcó, el 409 no deja las fotos en el almacenamiento ni las evidencias en la base')]
    public function test_estados_e26_si_no_se_recolecta_no_quedan_las_fotos(): void
    {
        $repartidor = $this->repartidorQueLoAcepta($this->pedido);
        app(CambioDeEstado::class)->marcarComoRepartidor(
            $this->pedido,
            $repartidor,
            EstadoPedido::RECOLECTADO,
            $this->evidenciaDePrueba($this->pedido, EstadoPedido::RECOLECTADO),
        );
        $eventos = $this->eventosDe($this->pedido);
        $archivos = $this->disco->allFiles();

        $this->recolectar([$this->foto('bolsas.jpg')])
            ->assertConflict()
            ->assertJsonPath('message', 'Ese no es el paso siguiente del pedido.');

        $this->assertPedidoSinCambio($this->pedido, EstadoPedido::RECOLECTADO, $eventos);
        $this->assertSame(1, Evidencia::count());
        $this->assertSame($archivos, $this->disco->allFiles());
    }

    #[TestDox('estados-E26: el cambio mismo pide las fotos: Recolectado de la lavandería sin la ruta de sus fotos se rechaza en App\Pedidos\CambioDeEstado, venga de donde venga, y el pedido no cambia')]
    public function test_estados_e26_el_cambio_de_estado_pide_las_fotos(): void
    {
        $eventos = $this->eventosDe($this->pedido);

        try {
            app(CambioDeEstado::class)->marcar($this->pedido, $this->socio, EstadoPedido::RECOLECTADO);
            $this->fail('Recolectado sin fotos debió rechazarse.');
        } catch (ValidationException $rechazo) {
            $this->assertSame(['fotos' => ['Toma al menos una foto de lo que recolectas.']], $rechazo->errors());
        }

        $this->assertNadaGuardado($eventos);
    }

    /**
     * Una foto de prueba, como la manda la app ya comprimida.
     */
    private function foto(string $nombre, int $kilobytes = 120): UploadedFile
    {
        return UploadedFile::fake()->image($nombre, 800, 600)->size($kilobytes);
    }

    /**
     * La app de la lavandería marca Recolectado con sus fotos, en multipart.
     *
     * @param  list<UploadedFile>  $fotos
     */
    private function recolectar(array $fotos): TestResponse
    {
        return $this->marcarCon(['estado' => EstadoPedido::RECOLECTADO, 'fotos' => $fotos]);
    }

    /**
     * @param  array<string, mixed>  $datos  Un dato con null no se manda.
     */
    private function marcarCon(array $datos): TestResponse
    {
        $this->app['auth']->forgetGuards();

        return $this->withToken($this->socio->createToken('app')->plainTextToken)->postJson(
            "/api/lavanderia/pedidos/{$this->pedido->id_publico}/estado",
            array_filter($datos, fn (mixed $valor): bool => $valor !== null),
        );
    }

    /**
     * El pedido sigue en Aceptado con los mismos eventos, y no quedó ninguna evidencia ni ningún archivo.
     *
     * @param  list<int>  $eventos
     */
    private function assertNadaGuardado(array $eventos): void
    {
        $this->assertPedidoSinCambio($this->pedido, EstadoPedido::ACEPTADO, $eventos);
        $this->assertSame(0, Evidencia::count());
        $this->assertSame([], $this->disco->allFiles());
    }
}
