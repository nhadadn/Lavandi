<?php

namespace Tests\Feature\Administracion;

use App\Comisiones\PorcentajesDeComision;
use App\Filament\Pages\ComisionGlobal;
use App\Models\Comision;
use App\Models\Lavanderia;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;
use PHPUnit\Framework\Attributes\TestDox;
use Tests\Feature\AdministracionEnLaApp\Soporte\SesionesDeLaApp;
use Tests\Feature\AltaLavanderias\Soporte\PanelDePrueba;
use Tests\Feature\Plazas\Soporte\PlazasDePrueba;
use Tests\TestCase;

/**
 * El porcentaje de comisión global de fábrica: 20 %, sembrado por la migración
 * 2026_12_07_100000_sembrar_la_comision_global_de_fabrica, y modificable como cualquier otro (C-258; hallazgo M10 de la
 * auditoría del 2026-12-07; NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #5). Sobre qué se calcula la comisión
 * de un pedido sigue en DD-020: aquí solo se prueba el porcentaje.
 *
 * Auditoría: vault/evidencias/auditoria/auditoria-de-la-app-2026-12-07.md, M10
 */
class ComisionDeFabricaTest extends TestCase
{
    use PanelDePrueba;
    use PlazasDePrueba;
    use RefreshDatabase;
    use SesionesDeLaApp;

    private const MIGRACION = 'database/migrations/2026_12_07_100000_sembrar_la_comision_global_de_fabrica.php';

    #[TestDox('M10: la migración siembra el global de fábrica, 20 %, sin plaza ni lavandería y vigente desde el inicio del contrato')]
    public function test_m10_la_migracion_siembra_el_global_de_fabrica(): void
    {
        $global = Comision::sole();

        $this->assertSame(
            [null, null, '20.00', '2026-09-07T00:00:00Z', null],
            [
                $global->id_plazas,
                $global->id_lavanderias,
                $global->porcentaje,
                $global->vigente_desde->toIso8601ZuluString(),
                $global->vigente_hasta,
            ],
        );
    }

    #[TestDox('M10: sin porcentaje propio, a toda lavandería le aplica el de fábrica, y el panel y la API lo muestran')]
    public function test_m10_a_toda_lavanderia_le_aplica_el_de_fabrica(): void
    {
        $lavanderia = Lavanderia::factory()->en($this->plazaDePrueba())->create();

        $this->assertSame('20.00', $this->porcentajes()->queAplica($lavanderia)?->porcentaje);

        $this->comoAdministracion();
        Livewire::test(ComisionGlobal::class)->assertSeeText('20.00 %');

        $this->llamarConToken($this->tokenDeLaApp($this->cuentaDeAdministracion()), 'GET', '/api/administracion/comisiones')
            ->assertOk()
            ->assertJsonPath('global.porcentaje', '20.00')
            ->assertJsonPath('lavanderias.0.aplica', ['porcentaje' => '20.00', 'origen' => 'global']);
    }

    #[TestDox('M10: el de fábrica se cambia como cualquier otro: queda como historial')]
    public function test_m10_el_de_fabrica_se_cambia_y_queda_como_historial(): void
    {
        $this->travelTo(CarbonImmutable::parse('2026-12-07 12:00:00', 'UTC'));

        $this->porcentajes()->fijarGlobal('15');

        $this->assertSame('15.00', $this->porcentajes()->globalVigente()?->porcentaje);
        $this->assertSame('20.00', $this->porcentajes()->globalVigente(CarbonImmutable::parse('2026-12-01', 'UTC'))?->porcentaje);
        $this->assertSame(2, Comision::count());
    }

    #[TestDox('M10: la migración no reemplaza la global que ya capturó la administración')]
    public function test_m10_la_migracion_no_reemplaza_la_global_capturada(): void
    {
        DB::table('comisiones')->delete();
        $this->porcentajes()->fijarGlobal('12.5');
        $migracion = require base_path(self::MIGRACION);

        $migracion->up();

        $this->assertSame('12.50', Comision::sole()->porcentaje);
    }

    private function porcentajes(): PorcentajesDeComision
    {
        return app(PorcentajesDeComision::class);
    }
}
