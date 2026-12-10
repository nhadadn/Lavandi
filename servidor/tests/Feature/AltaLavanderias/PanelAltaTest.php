<?php

namespace Tests\Feature\AltaLavanderias;

use App\Filament\Resources\Lavanderias\Pages\EditLavanderia;
use App\Filament\Resources\Lavanderias\Pages\ListLavanderias;
use App\Lavanderias\EstadoDeLaLavanderia;
use App\Lavanderias\TransicionNoPermitida;
use App\Models\Lavanderia;
use App\Models\Pedido;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use PHPUnit\Framework\Attributes\TestDox;
use Tests\Feature\Agenda\Soporte\AgendaDePrueba;
use Tests\Feature\AltaLavanderias\Soporte\EfectosParaElUsuario;
use Tests\Feature\AltaLavanderias\Soporte\PanelDePrueba;
use Tests\Feature\Confirmacion\Soporte\PedidosDePrueba;
use Tests\Feature\PerfilLavanderia\Soporte\LavanderiasDePrueba;
use Tests\Feature\Plazas\Soporte\PlazasDePrueba;
use Tests\TestCase;

/**
 * El alta de una lavandería desde el panel, y la lavandería sin alta: solo una lavandería activa aparece al usuario y
 * recibe pedidos (NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #1, "Alta"; :16:Módulo A #3, "lavanderías
 * cercanas activas"). El alta la da la administración, que gestiona y aprueba a las lavanderías (C-256); se construye
 * con el hallazgo A9 de la auditoría del 2026-12-07 (C-263). Cómo obtiene su cuenta el socio sigue en DD-053.
 *
 * Escenarios: alta-lavanderias-E11 y alta-lavanderias-E12 · Tarea 5.2 ·
 * Spec: openspec/changes/alta-de-lavanderias/specs/alta-lavanderias/spec.md
 */
class PanelAltaTest extends TestCase
{
    use AgendaDePrueba;
    use EfectosParaElUsuario;
    use LavanderiasDePrueba;
    use PanelDePrueba;
    use PedidosDePrueba;
    use PlazasDePrueba;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // La lavandería de prueba, con su horario y su precio, registrada y todavía sin alta.
        $this->prepararPedido();
        $this->lavanderia->update(['estado' => Lavanderia::PENDIENTE, 'aprobada_en' => null]);
    }

    #[TestDox('alta-lavanderias-E12: una lavandería sin alta no aparece en la búsqueda, su perfil no abre y el servidor no le crea pedidos')]
    public function test_alta_lavanderias_e12_la_lavanderia_sin_alta_no_aparece_ni_recibe_pedidos(): void
    {
        $usuario = $this->cuentaDeUsuario();

        $this->assertFalse($this->apareceEnLaBusqueda($this->lavanderia, $usuario));
        $this->pedirComoUsuario("/api/lavanderias/{$this->lavanderia->id_publico}", [], $usuario)->assertNotFound();
        $this->pedirA($this->lavanderia, $usuario)->assertNotFound()->assertJsonPath('message', 'No existe la lavandería.');
        $this->assertSame(0, Pedido::count());
    }

    #[TestDox('alta-lavanderias-E11: al darle de alta en el panel, con su confirmación, la lavandería queda activa con la fecha del alta, aparece y recibe pedidos')]
    public function test_alta_lavanderias_e11_la_administracion_da_de_alta_una_lavanderia(): void
    {
        $usuario = $this->cuentaDeUsuario();
        $this->comoAdministracion();

        Livewire::test(ListLavanderias::class)
            ->assertTableActionVisible('darDeAlta', $this->lavanderia)
            ->mountTableAction('darDeAlta', $this->lavanderia)
            ->assertMountedActionModalSee(['Dar de alta la lavandería', 'Queda activa: empieza a aparecer a los usuarios y a recibir pedidos.'])
            ->callMountedTableAction()
            ->assertHasNoTableActionErrors()
            ->assertTableColumnFormattedStateSet('estado', 'Activa', $this->lavanderia)
            ->assertTableActionHidden('darDeAlta', $this->lavanderia);

        $this->lavanderia->refresh();
        $this->assertSame(Lavanderia::ACTIVA, $this->lavanderia->estado);
        $this->assertNotNull($this->lavanderia->aprobada_en);

        $this->assertTrue($this->apareceEnLaBusqueda($this->lavanderia, $usuario));
        $this->pedirComoUsuario("/api/lavanderias/{$this->lavanderia->id_publico}", [], $usuario)->assertOk();
        $this->pedirA($this->lavanderia, $usuario)->assertCreated();
        $this->assertSame(1, Pedido::count());
    }

    #[TestDox('alta-lavanderias-E11: el alta también se da desde la página de la lavandería, y al levantarle una suspensión posterior vuelve a activa')]
    public function test_alta_lavanderias_e11_el_alta_desde_la_pagina_y_la_suspension_posterior(): void
    {
        $this->comoAdministracion();

        Livewire::test(EditLavanderia::class, ['record' => $this->lavanderia->getRouteKey()])
            ->assertActionVisible('darDeAlta')
            ->callAction('darDeAlta')
            ->assertActionHidden('darDeAlta')
            ->callAction('suspender')
            ->callAction('levantarSuspension');

        $this->assertSame(Lavanderia::ACTIVA, $this->lavanderia->fresh()->estado);
    }

    #[TestDox('alta-lavanderias-E11: solo se da de alta una pendiente: activa, suspendida o de baja no ofrecen el botón y la regla la rechaza')]
    public function test_alta_lavanderias_e11_solo_se_da_de_alta_una_pendiente(): void
    {
        $otras = [
            Lavanderia::factory()->en($this->plaza)->create(),
            Lavanderia::factory()->en($this->plaza)->suspendida()->create(),
            Lavanderia::factory()->en($this->plaza)->deBaja()->create(),
        ];
        $this->comoAdministracion();

        foreach ($otras as $lavanderia) {
            Livewire::test(ListLavanderias::class)->assertTableActionHidden('darDeAlta', $lavanderia);

            try {
                app(EstadoDeLaLavanderia::class)->darDeAlta($lavanderia);
                $this->fail("Se dio de alta una lavandería {$lavanderia->estado}.");
            } catch (TransicionNoPermitida $error) {
                $this->assertSame("Una lavandería en estado {$lavanderia->estado} no se puede dar de alta.", $error->getMessage());
            }
        }
    }
}
