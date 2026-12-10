<?php

namespace Tests\Feature\Repartidor;

use App\Models\EstadoPedido;
use App\Models\Evidencia;
use App\Models\Pedido;
use App\Models\PedidoEvento;
use App\Models\Repartidor;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Filesystem\Filesystem as Disco;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Testing\TestResponse;
use PHPUnit\Framework\Attributes\TestDox;
use RuntimeException;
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
 * Las fotos al recolectar: POST /api/repartidor/pedidos/{id_publico}/estado con "recolectado" y las fotos, en multipart
 * como fotos[0], fotos[1]… El repartidor no marca Recolectado sin ellas; con ellas, las fotos quedan en el almacenamiento
 * privado, ligadas al pedido en evidencias con tipo recoleccion, y el pedido pasa a Recolectado en la misma operación.
 *
 * Lo pidió Arthur el 2026-12-07 (C-257, acta-2026-12-07-stripe-y-papeles.md), que responde DD-110 para la recolección.
 * El contrato guarda "las evidencias de entrega" (NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3) y no dice nada de la
 * recolección: la regla es grado C. El Recolectado de la lavandería pide las mismas fotos (C-263): lo prueba
 * tests/Feature/Estados/FotosAlRecolectarTest.php. Usa el disco local privado de desarrollo, que solo sirve un archivo
 * con URL firmada, como el de producción.
 *
 * Escenarios: repartidor-E33 (lo que el servidor le dice a la app), repartidor-E34, repartidor-E35 y repartidor-E36 ·
 * Spec: openspec/changes/repartidor/specs/repartidor/spec.md · Tarea 1.10
 */
class EvidenciaDeRecoleccionTest extends TestCase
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

    private Repartidor $repartidor;

    protected function setUp(): void
    {
        parent::setUp();

        $this->disco = $this->usarDiscoLocalDeFotos();
        $this->prepararPedido();
        $this->repartidor = $this->repartidorActivo();
    }

    #[TestDox('repartidor-E33: el paso siguiente Recolectado dice cuántas fotos pide, de una al máximo de config/fotos.php; ya recolectado, no hay paso siguiente')]
    public function test_repartidor_e33_recolectado_dice_cuantas_fotos_pide(): void
    {
        config(['fotos.maximo_por_recoleccion' => 3]);
        $pedido = $this->pedidoQueAcepto();

        $this->pedidoComoRepartidor($this->repartidor, $pedido->id_publico)
            ->assertOk()
            ->assertJsonPath('pedido.siguiente', [
                'estado' => EstadoPedido::RECOLECTADO,
                'boton' => 'Recolectado',
                'fotos' => ['minimo' => 1, 'maximo' => 3],
            ]);

        $this->recolectar($pedido, $this->fotosDeLaRecoleccion(3))
            ->assertOk()
            ->assertJsonPath('pedido.siguiente', null);
    }

    #[TestDox('repartidor-E34: con dos fotos, el pedido pasa a Recolectado con su evento y la cuenta del repartidor; las fotos quedan en el almacenamiento privado, ligadas al pedido como evidencia de recolección con quién las tomó y cuándo, y sin URL pública')]
    public function test_repartidor_e34_las_fotos_se_guardan_y_el_pedido_pasa_a_recolectado(): void
    {
        $pedido = $this->pedidoQueAcepto();
        $fotos = [$this->fotoDePrueba('bolsas.jpg'), $this->fotoDePrueba('acercamiento.jpg', 200)];
        $this->travelTo(CarbonImmutable::parse(self::JUEVES_DE_PRUEBA.' 11:05', self::ZONA_HORARIA));

        $respuesta = $this->recolectar($pedido, $fotos)
            ->assertOk()
            ->assertJsonPath('pedido.estado.codigo', EstadoPedido::RECOLECTADO)
            ->assertJsonPath('pedido.evidencias', [
                ['tipo' => Evidencia::RECOLECCION, 'tomada_en' => '2026-12-03T17:05:00Z'],
                ['tipo' => Evidencia::RECOLECCION, 'tomada_en' => '2026-12-03T17:05:00Z'],
            ]);

        // El pedido y su evento, con la cuenta del repartidor y su hora.
        $this->assertSame(EstadoPedido::RECOLECTADO, $pedido->fresh()->estado->codigo);
        /** @var PedidoEvento $evento */
        $evento = $pedido->eventos()->with('estado')->orderByDesc('id_pedido_eventos')->first();
        $this->assertSame(EstadoPedido::RECOLECTADO, $evento->estado->codigo);
        $this->assertSame($this->repartidor->id_usuarios, $evento->id_usuarios);
        $this->assertSame('2026-12-03T17:05:00Z', $evento->ocurrido_en->utc()->toIso8601ZuluString());

        // Ligadas al pedido, en su orden, con quién las tomó y cuándo; en la base, solo la ruta.
        $evidencias = Evidencia::query()->orderBy('id_evidencias')->get();
        $this->assertCount(2, $evidencias);
        foreach ($evidencias as $lugar => $evidencia) {
            $this->assertTrue($pedido->is($evidencia->pedido));
            $this->assertSame($pedido->id_plazas, $evidencia->id_plazas);
            $this->assertSame(Evidencia::RECOLECCION, $evidencia->tipo);
            $this->assertSame($this->repartidor->id_usuarios, $evidencia->id_usuarios);
            $this->assertSame('2026-12-03T17:05:00Z', $evidencia->tomada_en->utc()->toIso8601ZuluString());
            $this->assertStringStartsWith("evidencias/{$pedido->id_publico}/", $evidencia->ruta);
            // En el almacenamiento privado, tal como la mandó la app.
            $this->assertSame($fotos[$lugar]->getContent(), $this->disco->get($evidencia->ruta));
            // Sin URL pública: la respuesta no trae la ruta, y el archivo no se sirve sin firma.
            $this->assertStringNotContainsString($evidencia->ruta, $respuesta->getContent());
            $this->get('/archivos/fotos/'.$evidencia->ruta)->assertForbidden();
        }
        $this->assertEqualsCanonicalizing($evidencias->pluck('ruta')->all(), $this->disco->allFiles());
        $this->assertStringNotContainsString('archivos/fotos', $respuesta->getContent());
        $respuesta->assertJsonMissingPath('pedido.evidencias.0.url')->assertJsonMissingPath('pedido.evidencias.0.ruta');
    }

    #[TestDox('repartidor-E35: sin fotos, o con la lista vacía, Recolectado se rechaza con 422; el pedido sigue en Aceptado, sin evento nuevo, y no se guarda nada')]
    public function test_repartidor_e35_sin_fotos_no_hay_recolectado(): void
    {
        $pedido = $this->pedidoQueAcepto();
        $eventos = $this->eventosDe($pedido);

        foreach ([['estado' => EstadoPedido::RECOLECTADO], ['estado' => EstadoPedido::RECOLECTADO, 'fotos' => []]] as $datos) {
            $this->marcar($pedido, $datos)
                ->assertUnprocessable()
                ->assertJsonValidationErrors(['fotos' => 'Toma al menos una foto de lo que recolectas.']);
        }

        $this->assertNadaGuardado($pedido, $eventos);
    }

    #[TestDox('repartidor-E35: con más fotos que el máximo de config/fotos.php, Recolectado se rechaza con 422 con el máximo en el mensaje, y no se guarda ninguna')]
    public function test_repartidor_e35_mas_fotos_que_el_maximo(): void
    {
        config(['fotos.maximo_por_recoleccion' => 2]);
        $pedido = $this->pedidoQueAcepto();
        $eventos = $this->eventosDe($pedido);

        $this->recolectar($pedido, $this->fotosDeLaRecoleccion(3))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['fotos' => 'Puedes mandar hasta 2 fotos de lo que recolectas.']);

        $this->assertNadaGuardado($pedido, $eventos);
    }

    #[TestDox('repartidor-E35: si una de las fotos no es imagen o pesa más que el máximo, Recolectado se rechaza con 422 en esa foto, y tampoco se guardan las que sí valían')]
    public function test_repartidor_e35_una_foto_que_no_vale(): void
    {
        config(['fotos.peso_maximo_kb' => 100]);
        $pedido = $this->pedidoQueAcepto();
        $eventos = $this->eventosDe($pedido);

        $this->recolectar($pedido, [$this->fotoDePrueba(kilobytes: 50), UploadedFile::fake()->create('nota.pdf', 20, 'application/pdf')])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['fotos.1' => 'La foto debe ser una imagen: jpg, jpeg, png, webp.']);
        $this->recolectar($pedido, [$this->fotoDePrueba(kilobytes: 101)])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['fotos.0' => 'La foto es muy pesada. Toma otra.']);

        $this->assertNadaGuardado($pedido, $eventos);
    }

    #[TestDox('repartidor-E35: las fotos de la recolección solo van con Recolectado: con En tránsito o Entregado se rechazan con 422, sin guardar nada ni mover el pedido')]
    public function test_repartidor_e35_las_fotos_solo_con_recolectado(): void
    {
        $pedido = $this->pedidoQueAcepto();
        $this->recolectar($pedido, $this->fotosDeLaRecoleccion())->assertOk();
        foreach ([EstadoPedido::EN_PROCESO, EstadoPedido::LISTO] as $boton) {
            $this->marcarComoLaLavanderia($pedido, $boton);
        }
        $eventos = $this->eventosDe($pedido);
        $archivos = $this->disco->allFiles();

        foreach ([EstadoPedido::EN_ENTREGA, EstadoPedido::ENTREGADO] as $boton) {
            $this->marcar($pedido, ['estado' => $boton, 'fotos' => $this->fotosDeLaRecoleccion()])
                ->assertUnprocessable()
                ->assertJsonValidationErrors(['fotos' => 'Las fotos de la recolección se toman al marcar Recolectado.']);
        }

        $this->assertPedidoSinCambio($pedido, EstadoPedido::LISTO, $eventos);
        $this->assertSame(1, Evidencia::count());
        $this->assertSame($archivos, $this->disco->allFiles());
    }

    #[TestDox('repartidor-E36: si Recolectado ya no es el paso siguiente, porque la lavandería ya lo marcó, el 409 no deja las fotos en el almacenamiento ni las evidencias en la base; tampoco con la oferta sin aceptar')]
    public function test_repartidor_e36_si_no_se_recolecta_no_quedan_las_fotos(): void
    {
        $pedido = $this->pedidoQueAcepto();
        // La lavandería lo marca con su foto (estados-E25): las del repartidor no se suman a ella.
        $this->marcarComoLaLavanderia($pedido, EstadoPedido::RECOLECTADO);
        $eventos = $this->eventosDe($pedido);
        $archivos = $this->disco->allFiles();

        $this->recolectar($pedido, $this->fotosDeLaRecoleccion(2))
            ->assertConflict()
            ->assertJsonPath('message', 'Ese no es el paso siguiente del pedido.');

        $this->assertPedidoSinCambio($pedido, EstadoPedido::RECOLECTADO, $eventos);
        $this->assertSame(1, Evidencia::count());
        $this->assertSame($archivos, $this->disco->allFiles());

        $sinAceptar = $this->pedidoAceptadoDe($this->cuentaDeUsuario());
        $this->ofrecerA($sinAceptar, $this->repartidor);
        $eventos = $this->eventosDe($sinAceptar);

        $this->recolectar($sinAceptar, $this->fotosDeLaRecoleccion())
            ->assertConflict()
            ->assertJsonPath('message', 'Primero acepta el pedido.');

        $this->assertPedidoSinCambio($sinAceptar, EstadoPedido::ACEPTADO, $eventos);
        $this->assertSame(1, Evidencia::count());
        $this->assertSame($archivos, $this->disco->allFiles());
    }

    #[TestDox('repartidor-E36: si algo falla a medio guardar las evidencias, la transacción no deja ni el cambio de estado ni ninguna fila, y se borran los archivos que ya se habían subido')]
    public function test_repartidor_e36_una_falla_a_medias_no_deja_nada(): void
    {
        $pedido = $this->pedidoQueAcepto();
        $eventos = $this->eventosDe($pedido);
        $guardadas = 0;
        Evidencia::creating(function () use (&$guardadas): void {
            if (++$guardadas === 2) {
                throw new RuntimeException('Falla de prueba al guardar la segunda evidencia.');
            }
        });

        $this->recolectar($pedido, $this->fotosDeLaRecoleccion(2))->assertServerError();

        $this->assertSame(2, $guardadas);
        $this->assertNadaGuardado($pedido, $eventos);
    }

    #[TestDox('repartidor-E36: otro repartidor no deja fotos en un pedido que no es suyo: 404 y nada se guarda')]
    public function test_repartidor_e36_otro_repartidor_no_deja_fotos(): void
    {
        $pedido = $this->pedidoQueAcepto();
        $eventos = $this->eventosDe($pedido);

        $this->comoRepartidor($this->repartidorActivo())
            ->postJson("/api/repartidor/pedidos/{$pedido->id_publico}/estado", [
                'estado' => EstadoPedido::RECOLECTADO,
                'fotos' => $this->fotosDeLaRecoleccion(),
            ])
            ->assertNotFound();

        $this->assertNadaGuardado($pedido, $eventos);
    }

    /**
     * Un pedido que la lavandería aceptó, ofrecido al repartidor y aceptado por él: su paso siguiente es Recolectado.
     */
    private function pedidoQueAcepto(): Pedido
    {
        $pedido = $this->pedidoAceptadoDe($this->cuentaDeUsuario());
        $this->repartidorQueLoAcepta($pedido, $this->repartidor);

        return $pedido->fresh();
    }

    /**
     * La app marca Recolectado con sus fotos, en multipart.
     *
     * @param  list<UploadedFile>  $fotos
     */
    private function recolectar(Pedido $pedido, array $fotos): TestResponse
    {
        return $this->marcar($pedido, ['estado' => EstadoPedido::RECOLECTADO, 'fotos' => $fotos]);
    }

    /**
     * @param  array<string, mixed>  $datos
     */
    private function marcar(Pedido $pedido, array $datos): TestResponse
    {
        return $this->comoRepartidor($this->repartidor)->postJson("/api/repartidor/pedidos/{$pedido->id_publico}/estado", $datos);
    }

    /**
     * El pedido sigue en Aceptado con los mismos eventos, y no quedó ninguna evidencia ni ningún archivo.
     *
     * @param  list<int>  $eventos
     */
    private function assertNadaGuardado(Pedido $pedido, array $eventos): void
    {
        $this->assertPedidoSinCambio($pedido, EstadoPedido::ACEPTADO, $eventos);
        $this->assertSame(0, Evidencia::count());
        $this->assertSame([], $this->disco->allFiles());
    }
}
