<?php

namespace Tests\Feature\AdministracionEnLaApp;

use App\Autorizacion\Autorizacion;
use App\Http\Controllers\Api\Administracion\ReportesDeSoporteController;
use App\Models\ReporteSoporte;
use App\Models\Usuario;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use PHPUnit\Framework\Attributes\TestDox;
use Tests\Feature\AdministracionEnLaApp\Soporte\ContratosDeLaApp;
use Tests\Feature\AdministracionEnLaApp\Soporte\SesionesDeLaApp;
use Tests\Feature\PerfilUsuario\Soporte\PerfilDePrueba;
use Tests\Feature\Plazas\Soporte\PlazasDePrueba;
use Tests\TestCase;

/**
 * Los reportes del formulario de Soporte en la app de la administración, por /api/administracion/reportes-de-soporte
 * (NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo A #16; hallazgo M13 de la auditoría del 2026-12-07; ADR-0022,
 * decisión 9): la lista con el filtro por estado, la ficha y "Marcar como atendido", con las mismas piezas del panel
 * (Autorizacion::reportesDeSoporteDelPanel() y App\Soporte\AtencionDeReporte).
 *
 * Es la lectura provisional de DD-108, que sigue abierta: el reporte le llega a la administración. Los reportes nacen
 * como en la app, por POST /api/soporte/reportes con la sesión de la persona; el reloj está fijo. Las sesiones son reales
 * (Soporte\SesionesDeLaApp).
 *
 * Escenarios: administracion-app-E90, administracion-app-E91, administracion-app-E92, administracion-app-E06,
 * administracion-app-E07 y administracion-app-E11 · Spec:
 * openspec/changes/administracion-en-la-app/specs/administracion-en-la-app/spec.md · Tarea 7.5
 */
class ReportesDeSoporteTest extends TestCase
{
    use ContratosDeLaApp;
    use PerfilDePrueba;
    use PlazasDePrueba;
    use RefreshDatabase;
    use SesionesDeLaApp;

    private const ZONA = 'America/Mexico_City';

    private const REPORTES = '/api/administracion/reportes-de-soporte';

    private const PETICION_DE_LA_FICHA = 'GET /api/administracion/reportes-de-soporte/{reporte}';

    private const PETICION_DE_LA_ATENCION = 'POST /api/administracion/reportes-de-soporte/{reporte}/atencion';

    private ReporteSoporte $conPedido;

    private ReporteSoporte $sinPlaza;

    private Usuario $ana;

    protected function setUp(): void
    {
        parent::setUp();
        $this->sinTopeSinUso();

        config(['app.zona_horaria_sin_plaza' => self::ZONA]);
        $plaza = $this->plazaDePrueba('Plaza de prueba Durango');
        $this->ana = $this->cuentaDeUsuario(['correo' => 'ana@ejemplo.com', 'nombre' => 'Ana Pruebas', 'telefono' => '6181234567']);
        $beto = $this->cuentaDeUsuario(['correo' => 'beto@ejemplo.com']);
        $pedido = $this->pedidoDe($this->ana, $plaza);

        $this->conPedido = $this->reportar('2026-12-01 10:00:00', $this->ana, 'La camisa azul llegó con una mancha.', $pedido->id_publico);
        $this->sinPlaza = $this->reportar('2026-12-02 11:30:00', $beto, 'No me llega el correo.');
    }

    #[TestDox('administracion-app-E90 y administracion-app-E11: la lista trae los reportes que da al panel el componente de autorización, del más reciente al más antiguo, cada uno con su cuenta, su pedido, su plaza y su estado, en páginas')]
    public function test_administracion_app_e90_la_lista_de_reportes(): void
    {
        $administracion = $this->cuentaDeAdministracion();
        $token = $this->tokenDeLaApp($administracion);

        $respuesta = $this->llamarConToken($token, 'GET', self::REPORTES)->assertOk();

        $this->assertSame([$this->sinPlaza->id_publico, $this->conPedido->id_publico], array_column($respuesta->json('reportes'), 'id_publico'));
        $this->assertSame([
            'id_publico' => $this->conPedido->id_publico,
            'descripcion' => 'La camisa azul llegó con una mancha.',
            'estado' => 'recibido',
            'recibido_en' => '2026-12-01T16:00:00Z',
            'atendido_en' => null,
            'usuario' => [
                'id_publico' => $this->ana->id_publico,
                'correo' => 'ana@ejemplo.com',
                'nombre' => 'Ana Pruebas',
                'telefono' => '6181234567',
            ],
            'pedido' => ['id_publico' => $this->conPedido->pedido->id_publico, 'folio' => null],
            'plaza' => 'Plaza de prueba Durango',
        ], $respuesta->json('reportes.1'));
        $this->assertNull($respuesta->json('reportes.0.pedido'));
        $this->assertNull($respuesta->json('reportes.0.plaza'));
        $this->assertSame(['actual' => 1, 'ultima' => 1, 'por_pagina' => ReportesDeSoporteController::POR_PAGINA, 'total' => 2], $respuesta->json('pagina'));
        $this->assertNull($respuesta->json('estado'));

        // Los mismos reportes que da al panel el componente de autorización (administracion-app-E11).
        $this->assertEqualsCanonicalizing(
            app(Autorizacion::class)->reportesDeSoporteDelPanel($administracion)->pluck('id_publico')->all(),
            array_column($respuesta->json('reportes'), 'id_publico'),
        );
        $this->assertCumpleSuContrato('reportes-de-soporte.lista', 'GET /api/administracion/reportes-de-soporte', $respuesta);
    }

    #[TestDox('administracion-app-E90: el filtro por estado trae los sin atender o los atendidos y dice cuál aplicó; otro valor no filtra')]
    public function test_administracion_app_e90_el_filtro_por_estado(): void
    {
        $this->sinPlaza->forceFill(['estado' => ReporteSoporte::ATENDIDO, 'atendido_en' => now()])->save();
        $token = $this->tokenDeLaApp($this->cuentaDeAdministracion());
        $ids = fn (array $consulta): array => array_column(
            $this->llamarConToken($token, 'GET', self::REPORTES, $consulta)->assertOk()->json('reportes'),
            'id_publico',
        );

        $this->assertSame([$this->conPedido->id_publico], $ids(['estado' => 'recibido']));
        $this->assertSame([$this->sinPlaza->id_publico], $ids(['estado' => 'atendido']));
        $this->assertCount(2, $ids(['estado' => 'otro']));
        $this->assertSame('atendido', $this->llamarConToken($token, 'GET', self::REPORTES, ['estado' => 'atendido'])->json('estado'));

        $this->sinPlaza->forceFill(['estado' => ReporteSoporte::RECIBIDO, 'atendido_en' => null])->save();
        $vacia = $this->llamarConToken($token, 'GET', self::REPORTES, ['estado' => 'atendido']);
        $this->assertSame([], $vacia->json('reportes'));
        $this->assertCumpleSuContrato('reportes-de-soporte.lista-vacia', 'GET /api/administracion/reportes-de-soporte', $vacia);
    }

    #[TestDox('administracion-app-E91: la ficha trae el reporte completo; uno que no existe o un valor que no es ULID responden 404 sin datos')]
    public function test_administracion_app_e91_la_ficha_del_reporte(): void
    {
        $token = $this->tokenDeLaApp($this->cuentaDeAdministracion());

        $ficha = $this->llamarConToken($token, 'GET', self::REPORTES.'/'.Str::upper($this->conPedido->id_publico))->assertOk();
        $this->assertSame($this->conPedido->id_publico, $ficha->json('reporte.id_publico'));
        $this->assertSame('ana@ejemplo.com', $ficha->json('reporte.usuario.correo'));
        $this->assertCumpleSuContrato('reportes-de-soporte.ficha', self::PETICION_DE_LA_FICHA, $ficha);

        $noExiste = $this->llamarConToken($token, 'GET', self::REPORTES.'/'.Str::lower((string) Str::ulid()));
        $this->assertSame(['message' => 'No existe el reporte.'], $noExiste->assertNotFound()->json());
        $this->assertCumpleSuContrato('reportes-de-soporte.no-existe', self::PETICION_DE_LA_FICHA, $noExiste, 404);
        $this->llamarConToken($token, 'GET', self::REPORTES.'/'.$this->conPedido->getKey())->assertNotFound();
    }

    #[TestDox('administracion-app-E92: "Marcar como atendido" guarda la hora de ahora y responde la ficha; uno ya atendido se queda con su hora')]
    public function test_administracion_app_e92_marcar_como_atendido(): void
    {
        $token = $this->tokenDeLaApp($this->cuentaDeAdministracion());
        $this->travelTo(CarbonImmutable::parse('2026-12-04 16:45:00', self::ZONA));

        $atendido = $this->llamarConToken($token, 'POST', self::REPORTES.'/'.$this->conPedido->id_publico.'/atencion')->assertOk();

        $this->assertSame('atendido', $atendido->json('reporte.estado'));
        $this->assertSame('2026-12-04T22:45:00Z', $atendido->json('reporte.atendido_en'));
        $this->assertCumpleSuContrato('reportes-de-soporte.atencion', self::PETICION_DE_LA_ATENCION, $atendido);

        $this->travelTo(CarbonImmutable::parse('2026-12-05 09:00:00', self::ZONA));
        $otraVez = $this->llamarConToken($token, 'POST', self::REPORTES.'/'.$this->conPedido->id_publico.'/atencion')->assertOk();
        $this->assertSame('2026-12-04T22:45:00Z', $otraVez->json('reporte.atendido_en'));
        $this->assertSame('La camisa azul llegó con una mancha.', $this->conPedido->fresh()->mensaje);

        $this->llamarConToken($token, 'POST', self::REPORTES.'/no-es-un-ulid/atencion')->assertNotFound();
        $this->assertSame(ReporteSoporte::RECIBIDO, $this->sinPlaza->fresh()->estado);
    }

    #[TestDox('administracion-app-E06 y administracion-app-E07: la lista, la ficha y la atención solo las abre la administración con su token, y nada cambia')]
    public function test_administracion_app_e06_y_e07_solo_entra_la_administracion(): void
    {
        $ficha = self::REPORTES.'/'.$this->conPedido->id_publico;

        $this->assertSoloEntraLaAdministracion('GET', self::REPORTES);
        $this->assertSoloEntraLaAdministracion('GET', $ficha);
        $this->assertSoloEntraLaAdministracion('POST', "{$ficha}/atencion");

        $this->assertSame(ReporteSoporte::RECIBIDO, $this->conPedido->fresh()->estado);
    }

    /**
     * Un reporte que la cuenta manda desde la app a esa hora de la zona de referencia, como lo hace su formulario.
     */
    private function reportar(string $fechaYHora, Usuario $cuenta, string $descripcion, ?string $pedido = null): ReporteSoporte
    {
        $this->travelTo(CarbonImmutable::parse($fechaYHora, self::ZONA));

        $this->comoCuenta($cuenta)
            ->postJson('/api/soporte/reportes', ['descripcion' => $descripcion, 'pedido' => $pedido])
            ->assertCreated();

        return ReporteSoporte::query()->latest('id_reportes_soporte')->firstOrFail();
    }
}
