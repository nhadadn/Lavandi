<?php

namespace Tests\Feature\AdministracionEnLaApp;

use App\Models\EstadoPedido;
use App\Models\Pedido;
use App\Pedidos\NombresDelEstado;
use Illuminate\Foundation\Testing\RefreshDatabase;
use LogicException;
use PHPUnit\Framework\Attributes\TestDox;
use Tests\TestCase;

/**
 * Los nombres operativos del estado del pedido, ya fuera de Filament (ADR-0022, decisión 9; design.md, sección 3): la
 * clase de dominio App\Pedidos\NombresDelEstado nombra cada estado como lo nombraba App\Filament\EstadosDelPedido, por
 * su estado operativo (ADR-0021 y su adenda) y no por el paso que ve el usuario. La llaman el monitoreo del panel, sus
 * marcadores y la ficha del usuario, y la llamarán la ficha y el monitoreo de la API (lotes 3 y 4).
 *
 * Que el panel no cambió lo prueban, sin tocarlas, MonitoreoDePedidosTest, MapaDelMonitoreoTest y GestionDeUsuariosTest
 * (tests/Feature/Administracion/).
 *
 * deLosCodigos() nombra una lista de estados con la misma regla, en su orden: con ella el monitoreo de la app dice cuáles
 * son sus estados activos (administracion-app-E69). Que la ruta la usa lo prueba MonitoreoTest.
 *
 * Escenarios: administracion-app-E11 y administracion-app-E69 · Spec:
 * openspec/changes/administracion-en-la-app/specs/administracion-en-la-app/spec.md · Tareas 1.7 y 23.1
 */
class NombresDelEstadoTest extends TestCase
{
    use RefreshDatabase;

    /** Los nombres que daba App\Filament\EstadosDelPedido, estado por estado (ADR-0021 y su adenda). */
    private const LOS_DEL_PANEL = [
        'por_pagar' => 'Por pagar',
        'confirmado' => 'Confirmado',
        'aceptado' => 'Aceptado',
        'rechazado' => 'Rechazado',
        'recolectado' => 'Recolectado',
        'en_proceso' => 'En proceso',
        'listo' => 'Listo',
        'en_entrega' => 'En proceso de entrega',
        'entregado' => 'Entregado',
    ];

    #[TestDox('administracion-app-E11: cada estado del catálogo se nombra como lo nombraba el panel, Aceptado y En proceso de entrega por su estado operativo y no por el paso que ve el usuario')]
    public function test_administracion_app_e11_cada_estado_se_nombra_como_lo_nombraba_el_panel(): void
    {
        $this->assertEquals(self::LOS_DEL_PANEL, NombresDelEstado::NOMBRES);

        // El catálogo tiene justo esos estados: si una migración siembra uno nuevo, esta lista se revisa.
        $this->assertEqualsCanonicalizing(array_keys(self::LOS_DEL_PANEL), EstadoPedido::query()->pluck('codigo')->all());

        foreach (self::LOS_DEL_PANEL as $codigo => $nombre) {
            $estado = EstadoPedido::query()->where('codigo', $codigo)->firstOrFail();

            $this->assertSame($nombre, NombresDelEstado::nombre($estado), $codigo);
        }
    }

    #[TestDox('administracion-app-E11: un estado sin nombre operativo propio se nombra como lo ve el usuario, como lo nombraba el panel')]
    public function test_administracion_app_e11_un_estado_sin_nombre_propio_se_nombra_como_lo_ve_el_usuario(): void
    {
        $estado = new EstadoPedido(['codigo' => 'sin_nombre_propio', 'nombre_usuario' => 'Como lo ve el usuario']);

        $this->assertSame('Como lo ve el usuario', NombresDelEstado::nombre($estado));
    }

    #[TestDox('administracion-app-E69: deLosCodigos() da cada estado de la lista con su código y el nombre que nombre() le da a un pedido en ese estado, en el orden de la lista y no en el del catálogo')]
    public function test_administracion_app_e69_los_estados_de_una_lista_se_nombran_en_su_orden(): void
    {
        $this->assertSame([
            ['codigo' => 'confirmado', 'nombre' => 'Confirmado'],
            ['codigo' => 'aceptado', 'nombre' => 'Aceptado'],
            ['codigo' => 'rechazado', 'nombre' => 'Rechazado'],
            ['codigo' => 'recolectado', 'nombre' => 'Recolectado'],
            ['codigo' => 'en_proceso', 'nombre' => 'En proceso'],
            ['codigo' => 'listo', 'nombre' => 'Listo'],
            ['codigo' => 'en_entrega', 'nombre' => 'En proceso de entrega'],
        ], NombresDelEstado::deLosCodigos(Pedido::ESTADOS_ACTIVOS_DEL_MONITOREO));

        // El orden es el de la lista que recibe.
        $this->assertSame(
            [['codigo' => 'entregado', 'nombre' => 'Entregado'], ['codigo' => 'por_pagar', 'nombre' => 'Por pagar']],
            NombresDelEstado::deLosCodigos([EstadoPedido::ENTREGADO, EstadoPedido::POR_PAGAR]),
        );
        $this->assertSame([], NombresDelEstado::deLosCodigos([]));
    }

    #[TestDox('administracion-app-E69: un estado del catálogo sin nombre operativo propio se nombra en deLosCodigos() como lo ve el usuario, igual que con nombre(); un código que no está en el catálogo es una falla del código')]
    public function test_administracion_app_e69_un_estado_de_la_lista_sin_nombre_propio_se_nombra_como_lo_ve_el_usuario(): void
    {
        $estado = EstadoPedido::query()->create([
            'codigo' => 'sin_nombre_propio',
            'nombre_usuario' => 'Como lo ve el usuario',
            'orden' => 98,
            'visible_usuario' => false,
        ]);

        $this->assertSame(
            [
                ['codigo' => 'confirmado', 'nombre' => 'Confirmado'],
                ['codigo' => 'sin_nombre_propio', 'nombre' => 'Como lo ve el usuario'],
            ],
            NombresDelEstado::deLosCodigos([EstadoPedido::CONFIRMADO, 'sin_nombre_propio']),
        );
        $this->assertSame('Como lo ve el usuario', NombresDelEstado::nombre($estado));

        $this->expectException(LogicException::class);
        NombresDelEstado::deLosCodigos([EstadoPedido::CONFIRMADO, 'fuera_del_catalogo']);
    }
}
