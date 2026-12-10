<?php

namespace Tests\Feature\HistorialLavanderia;

use App\Models\Calificacion;
use App\Models\Pedido;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\TestDox;
use Tests\Feature\Agenda\Soporte\AgendaDePrueba;
use Tests\Feature\Confirmacion\Soporte\PedidosDePrueba;
use Tests\Feature\Estados\Soporte\EstadosDePrueba;
use Tests\Feature\Historial\Soporte\HistorialDePrueba;
use Tests\Feature\HistorialLavanderia\Soporte\HistorialDeLaLavanderiaDePrueba;
use Tests\Feature\PedidosLavanderia\Soporte\PedidosDeLaLavanderiaDePrueba;
use Tests\Feature\PerfilLavanderia\Soporte\LavanderiasDePrueba;
use Tests\Feature\Plazas\Soporte\PlazasDePrueba;
use Tests\Feature\Repartidor\Soporte\RepartidorDePrueba;
use Tests\TestCase;

/**
 * La calificación que recibe cada socio: la lavandería y el repartidor ven en su historial la de cada pedido entregado y
 * en sus estadísticas el promedio, cada uno solo la suya (NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #4 y
 * #5; :18:Módulo C #4). El usuario califica a los dos (C-200, que responde DD-052); se construye con el hallazgo M12 de la
 * auditoría del 2026-12-07 (C-263). El monto sigue esperando DD-012 y DD-013.
 *
 * Escenarios: historial-lavanderia-E04 y E08, repartidor-E27 · Auditoría: M12
 */
class CalificacionRecibidaTest extends TestCase
{
    use AgendaDePrueba;
    use EstadosDePrueba;
    use HistorialDeLaLavanderiaDePrueba;
    use HistorialDePrueba;
    use LavanderiasDePrueba;
    use PedidosDeLaLavanderiaDePrueba;
    use PedidosDePrueba;
    use PlazasDePrueba;
    use RefreshDatabase;
    use RepartidorDePrueba;

    protected function setUp(): void
    {
        parent::setUp();

        $this->prepararPedido();
    }

    #[TestDox('historial-lavanderia-E04: la lavandería ve en su historial la calificación de cada pedido calificado, sin quién la dio; la del repartidor del mismo pedido no es suya')]
    public function test_historial_lavanderia_e04_ve_la_calificacion_que_recibio(): void
    {
        $repartidor = $this->repartidorActivo();
        $cuenta = $this->cuentaDeUsuario();
        $calificado = $this->entregaDe($repartidor, $this->pedidoConfirmadoEl($cuenta, '2026-12-01'), '2026-12-01 13:00');
        $sinCalificar = $this->entregarEl($this->pedidoConfirmadoEl($cuenta, '2026-12-02'), '2026-12-02 12:45');
        $this->calificarA($calificado, 4, 'La ropa llegó limpia.', lavanderia: true);
        $this->calificarA($calificado, 2, 'Llegó tarde.', repartidor: $repartidor->getKey());

        $respuesta = $this->historialDeLaLavanderia($this->lavanderia->administrador)->assertOk();

        $respuesta->assertJsonPath('pedidos.0.id_publico', $sinCalificar->id_publico)
            ->assertJsonPath('pedidos.0.calificacion', null)
            ->assertJsonPath('pedidos.1.id_publico', $calificado->id_publico)
            ->assertJsonPath('pedidos.1.calificacion', ['estrellas' => 4, 'comentario' => 'La ropa llegó limpia.']);
        $this->assertStringNotContainsString($cuenta->correo, $respuesta->getContent());
        $this->assertStringNotContainsString('Llegó tarde.', $respuesta->getContent());
    }

    #[TestDox('historial-lavanderia-E08: las estadísticas de la lavandería traen el promedio de sus calificaciones con dos decimales y cuántas son; las de otra lavandería no cuentan')]
    public function test_historial_lavanderia_e08_ve_su_calificacion_promedio(): void
    {
        $this->calificar($this->lavanderia, [5, 4, 4]);
        $otra = $this->lavanderiaConHorario($this->plaza, []);
        $this->calificar($otra, [1]);

        $this->estadisticasDeLaLavanderia($this->lavanderia->administrador)
            ->assertOk()
            ->assertJsonPath('calificacion_promedio', 4.33)
            ->assertJsonPath('numero_de_calificaciones', 3);
    }

    #[TestDox('repartidor-E27: el repartidor ve en su historial la calificación que recibió él por cada entrega, y en sus estadísticas su promedio; la de la lavandería no es suya')]
    public function test_repartidor_e27_ve_la_calificacion_que_recibio(): void
    {
        $repartidor = $this->repartidorActivo();
        $cuenta = $this->cuentaDeUsuario();
        $primera = $this->entregaDe($repartidor, $this->pedidoConfirmadoEl($cuenta, '2026-12-01'), '2026-12-01 13:00');
        $segunda = $this->entregaDe($repartidor, $this->pedidoConfirmadoEl($cuenta, '2026-12-02'), '2026-12-02 13:00');
        $this->calificarA($primera, 5, null, repartidor: $repartidor->getKey());
        $this->calificarA($primera, 1, 'Mal lavado.', lavanderia: true);
        $this->calificarA($segunda, 4, 'Amable.', repartidor: $repartidor->getKey());

        $historial = $this->historialDelRepartidor($repartidor)->assertOk();

        $historial->assertJsonPath('pedidos.0.id_publico', $segunda->id_publico)
            ->assertJsonPath('pedidos.0.calificacion', ['estrellas' => 4, 'comentario' => 'Amable.'])
            ->assertJsonPath('pedidos.1.calificacion', ['estrellas' => 5, 'comentario' => null]);
        $this->assertStringNotContainsString('Mal lavado.', $historial->getContent());

        $this->estadisticasDelRepartidor($repartidor)
            ->assertOk()
            ->assertJsonPath('calificacion_promedio', 4.5)
            ->assertJsonPath('numero_de_calificaciones', 2);
    }

    /**
     * Una calificación del pedido: de su lavandería, o del repartidor que se pase.
     */
    private function calificarA(
        Pedido $pedido,
        int $estrellas,
        ?string $comentario,
        bool $lavanderia = false,
        ?int $repartidor = null,
    ): void {
        // id_repartidores no es asignable: la calificación del repartidor todavía no tiene su flujo (historial-E14).
        Calificacion::query()->forceCreate([
            'id_pedidos' => $pedido->getKey(),
            'id_plazas' => $pedido->id_plazas,
            'id_usuarios' => $pedido->id_usuarios,
            'id_lavanderias' => $lavanderia ? $pedido->id_lavanderias : null,
            'id_repartidores' => $repartidor,
            'estrellas' => $estrellas,
            'comentario' => $comentario,
        ]);
    }
}
