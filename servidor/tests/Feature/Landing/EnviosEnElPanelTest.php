<?php

namespace Tests\Feature\Landing;

use App\Autorizacion\Autorizacion;
use App\Filament\Resources\EnviosFormulario\EnvioFormularioResource;
use App\Filament\Resources\EnviosFormulario\Pages\ListEnviosFormulario;
use App\Filament\Resources\EnviosFormulario\Pages\ViewEnvioFormulario;
use App\Models\EnvioFormulario;
use App\Models\Rol;
use App\Models\Usuario;
use Filament\Facades\Filament;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Arr;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Route;
use Livewire\Livewire;
use PHPUnit\Framework\Attributes\TestDox;
use Tests\Feature\AltaLavanderias\Soporte\PanelDePrueba;
use Tests\TestCase;

/**
 * Los envíos guardados de los formularios de la portada en el panel (C-269): la lista, del más reciente al más antiguo,
 * la ficha de cada uno con cada campo con su etiqueta, "marcar como atendido" y el borrado, sin alta ni edición, y solo
 * para quien tenga permiso de administración. El Módulo D no enumera esta vista (NSV-2026-001-v8.pdf:19:ANEXO A,
 * Sección A.3): la pidió Arthur.
 *
 * Quién los ve lo decide el componente único de autorización (App\Autorizacion\Autorizacion), con el rol: los envíos no
 * son de una plaza. Los envíos de aquí son inventados.
 *
 * Escenarios: landing-E31 a landing-E34 · Spec: openspec/changes/landing/specs/landing/spec.md · Tarea 5.6
 */
class EnviosEnElPanelTest extends TestCase
{
    use PanelDePrueba;
    use RefreshDatabase;

    /** La dirección de la lista en el panel. */
    private const LISTA = '/admin/formularios-de-la-portada';

    /** Los roles que no son de administración; repartidor todavía no tiene constante en Rol. */
    private const OTROS_ROLES = [Rol::USUARIO, Rol::LAVANDERIA, 'repartidor'];

    #[TestDox('landing-E31: la administración ve todos los envíos, el más reciente primero, con el formulario, la fecha en que llegó, el nombre, el correo y si ya está atendido')]
    public function test_landing_e31_la_lista_de_envios(): void
    {
        $antiguo = EnvioFormulario::factory()->interes()->create([
            'nombre' => 'Persona antigua',
            'correo' => 'antigua@ejemplo.test',
            'created_at' => '2026-12-01 10:00:00',
        ]);
        $reciente = EnvioFormulario::factory()->create([
            'nombre' => 'Persona reciente',
            'correo' => 'reciente@ejemplo.test',
            'created_at' => '2026-12-09 10:00:00',
        ]);
        $intermedio = EnvioFormulario::factory()->atendido()->create([
            'nombre' => 'Persona intermedia',
            'correo' => 'intermedia@ejemplo.test',
            'created_at' => '2026-12-05 10:00:00',
            'atendido_en' => '2026-12-06 12:30:00',
        ]);
        $this->comoAdministracion();

        $this->get(self::LISTA)->assertOk();

        Livewire::test(ListEnviosFormulario::class)
            ->assertCanSeeTableRecords([$reciente, $intermedio, $antiguo], inOrder: true)
            ->assertTableColumnExists('formulario')
            ->assertTableColumnExists('created_at')
            ->assertTableColumnExists('nombre')
            ->assertTableColumnExists('correo')
            ->assertTableColumnExists('atendido_en')
            ->assertTableColumnFormattedStateSet('formulario', 'Formulario de interés de lavanderías', $antiguo)
            ->assertTableColumnFormattedStateSet('formulario', 'Formulario de contacto', $reciente)
            ->assertTableColumnFormattedStateSet('created_at', '09/12/2026 10:00', $reciente)
            ->assertSeeHtmlInOrder(['Persona reciente', 'reciente@ejemplo.test', 'Persona intermedia', 'intermedia@ejemplo.test', 'Persona antigua', 'antigua@ejemplo.test'])
            ->assertSee('Sin atender')
            ->assertSee('06/12/2026 12:30');
    }

    #[TestDox('landing-E31: al abrir un envío se ve cada campo con su etiqueta, como en su formulario, y solo los de ese formulario')]
    public function test_landing_e31_la_ficha_de_un_envio(): void
    {
        $interes = EnvioFormulario::factory()->interes()->create([
            'nombre' => 'Persona de prueba',
            'correo' => 'persona.de.prueba@ejemplo.test',
            'lavanderia' => 'Lavandería de prueba',
        ]);
        $contacto = EnvioFormulario::factory()->create([
            'nombre' => 'Otra persona de prueba',
            'correo' => 'otra.persona@ejemplo.test',
            'mensaje' => "Primer renglón del mensaje.\nSegundo renglón, con <b>etiquetas</b>.",
        ]);
        $this->comoAdministracion();

        $this->get(self::LISTA."/{$interes->getRouteKey()}")->assertOk();

        Livewire::test(ViewEnvioFormulario::class, ['record' => $interes->getRouteKey()])
            ->assertSeeHtmlInOrder(['Formulario de interés de lavanderías', 'Nombre', 'Persona de prueba', 'Lavandería', 'Lavandería de prueba', 'Correo electrónico', 'persona.de.prueba@ejemplo.test'])
            ->assertSee('Sin atender')
            ->assertDontSee('Mensaje');

        Livewire::test(ViewEnvioFormulario::class, ['record' => $contacto->getRouteKey()])
            ->assertSeeHtmlInOrder(['Formulario de contacto', 'Nombre', 'Otra persona de prueba', 'Correo electrónico', 'otra.persona@ejemplo.test', 'Mensaje', 'Primer renglón del mensaje.'])
            ->assertSee('&lt;b&gt;etiquetas&lt;/b&gt;', escape: false)
            ->assertDontSee('<b>etiquetas</b>', escape: false)
            ->assertDontSee('Lavandería');
    }

    #[TestDox('landing-E32: la administración marca un envío como atendido desde la lista y otro desde su ficha: quedan con la fecha y hora en que se marcaron y lo escrito no cambia')]
    public function test_landing_e32_marcar_como_atendido(): void
    {
        $desdeLaLista = EnvioFormulario::factory()->create(['nombre' => 'Persona de la lista']);
        $desdeLaFicha = EnvioFormulario::factory()->interes()->create(['nombre' => 'Persona de la ficha']);
        $escrito = fn (EnvioFormulario $envio): array => Arr::only(
            $envio->refresh()->getAttributes(),
            ['formulario', 'nombre', 'correo', 'lavanderia', 'mensaje', 'created_at'],
        );
        $antes = [$escrito($desdeLaLista), $escrito($desdeLaFicha)];
        $this->comoAdministracion();

        Carbon::setTestNow('2026-12-09 20:15:00');
        Livewire::test(ListEnviosFormulario::class)
            ->assertTableActionVisible('atender', $desdeLaLista)
            ->callTableAction('atender', $desdeLaLista)
            ->assertHasNoTableActionErrors()
            ->assertTableActionHidden('atender', $desdeLaLista);

        $this->assertSame('2026-12-09 20:15:00', $desdeLaLista->refresh()->atendido_en?->toDateTimeString());
        $this->assertTrue($desdeLaLista->estaAtendido());
        $this->assertNull($desdeLaFicha->refresh()->atendido_en, 'Solo el que se marcó.');

        Carbon::setTestNow('2026-12-09 21:00:00');
        Livewire::test(ViewEnvioFormulario::class, ['record' => $desdeLaFicha->getRouteKey()])
            ->assertActionVisible('atender')
            ->callAction('atender')
            ->assertHasNoActionErrors()
            ->assertActionHidden('atender');

        $this->assertSame('2026-12-09 21:00:00', $desdeLaFicha->refresh()->atendido_en?->toDateTimeString());
        $this->assertSame($antes, [$escrito($desdeLaLista), $escrito($desdeLaFicha)]);
    }

    #[TestDox('landing-E32: marcar como atendido uno que ya lo está no cambia su fecha')]
    public function test_landing_e32_marcar_otra_vez_no_cambia_la_fecha(): void
    {
        $envio = EnvioFormulario::factory()->atendido()->create(['atendido_en' => '2026-12-06 12:30:00']);

        Carbon::setTestNow('2026-12-09 20:15:00');
        $envio->marcarComoAtendido();

        $this->assertSame('2026-12-06 12:30:00', $envio->refresh()->atendido_en?->toDateTimeString());
    }

    #[TestDox('landing-E33: la administración borra un envío desde la lista y otro desde su ficha, y dejan de existir')]
    public function test_landing_e33_borrar_un_envio(): void
    {
        $primero = EnvioFormulario::factory()->create();
        $segundo = EnvioFormulario::factory()->interes()->create();
        $tercero = EnvioFormulario::factory()->create();
        $this->comoAdministracion();

        Livewire::test(ListEnviosFormulario::class)
            ->assertTableActionVisible('delete', $primero)
            ->callTableAction('delete', $primero)
            ->assertHasNoTableActionErrors()
            ->assertCanNotSeeTableRecords([$primero]);
        $this->assertModelMissing($primero);

        Livewire::test(ViewEnvioFormulario::class, ['record' => $segundo->getRouteKey()])
            ->callAction('delete')
            ->assertHasNoActionErrors();
        $this->assertModelMissing($segundo);

        $this->assertModelExists($tercero);
    }

    #[TestDox('landing-E33: el panel no ofrece dar de alta un envío ni editar lo que se escribió en uno')]
    public function test_landing_e33_no_hay_alta_ni_edicion(): void
    {
        $envio = EnvioFormulario::factory()->create();
        $this->comoAdministracion();

        $this->assertSame(['index', 'view'], array_keys(EnvioFormularioResource::getPages()));
        $this->assertFalse(EnvioFormularioResource::canCreate());
        $this->assertFalse(EnvioFormularioResource::canEdit($envio));

        Livewire::test(ListEnviosFormulario::class)
            ->assertActionDoesNotExist('create')
            ->assertTableActionDoesNotExist('edit');
        Livewire::test(ViewEnvioFormulario::class, ['record' => $envio->getRouteKey()])
            ->assertActionDoesNotExist('edit');

        $this->assertFalse(Route::has('filament.admin.resources.formularios-de-la-portada.create'));
        $this->assertFalse(Route::has('filament.admin.resources.formularios-de-la-portada.edit'));
        $this->assertTrue(Route::has('filament.admin.resources.formularios-de-la-portada.view'), 'La ficha sí existe.');
        $this->get(self::LISTA."/{$envio->getRouteKey()}/edit")->assertNotFound();
    }

    #[TestDox('landing-E34: una cuenta con sesión que no es de administración no abre la lista ni la ficha de un envío')]
    public function test_landing_e34_sin_permiso_el_panel_rechaza_las_paginas(): void
    {
        $envio = EnvioFormulario::factory()->create();

        foreach (self::OTROS_ROLES as $rol) {
            $this->actingAs(Usuario::factory()->conRol($rol)->create(), 'web');

            $this->get(self::LISTA)->assertForbidden();
            $this->get(self::LISTA."/{$envio->getRouteKey()}")->assertForbidden();
        }
    }

    #[TestDox('landing-E34: sin permiso de administración no se ve la lista, no se abre, no se marca ni se borra ningún envío, y el envío no cambia')]
    public function test_landing_e34_sin_permiso_no_se_ve_ni_se_cambia(): void
    {
        Filament::setCurrentPanel('admin');
        $envio = EnvioFormulario::factory()->create();

        foreach (self::OTROS_ROLES as $rol) {
            $this->actingAs(Usuario::factory()->conRol($rol)->create(), 'web');

            $this->assertFalse(EnvioFormularioResource::canAccess(), $rol);
            $this->assertFalse(EnvioFormularioResource::canViewAny(), $rol);
            $this->assertFalse(EnvioFormularioResource::canView($envio), $rol);
            $this->assertFalse(EnvioFormularioResource::canDelete($envio), $rol);
            $this->assertFalse(EnvioFormularioResource::canDeleteAny(), $rol);
            Livewire::test(ListEnviosFormulario::class)->assertForbidden();
            // Sin pasar por el panel, la ficha ni siquiera encuentra el envío: la consulta del componente no le da
            // ninguno, y responde como si no existiera (ADR-0019, decisión 3).
            Livewire::test(ViewEnvioFormulario::class, ['record' => $envio->getRouteKey()])->assertNotFound();
        }

        $this->assertModelExists($envio);
        $this->assertNull($envio->refresh()->atendido_en);
    }

    #[TestDox('landing-E34: el componente único de autorización da los envíos de los formularios solo a la administración')]
    public function test_landing_e34_el_componente_da_los_envios_solo_a_la_administracion(): void
    {
        EnvioFormulario::factory()->count(2)->create();
        $autorizacion = app(Autorizacion::class);

        $administracion = Usuario::factory()->conRol(Rol::ADMINISTRACION)->create();
        $this->assertTrue($autorizacion->puedeAtenderLosFormulariosDeLaPortada($administracion));
        $this->assertSame(2, $autorizacion->enviosFormularioDelPanel($administracion)->count());

        foreach (self::OTROS_ROLES as $rol) {
            $cuenta = Usuario::factory()->conRol($rol)->create();
            $this->assertFalse($autorizacion->puedeAtenderLosFormulariosDeLaPortada($cuenta), $rol);
            $this->assertSame(0, $autorizacion->enviosFormularioDelPanel($cuenta)->count(), $rol);
        }

        $bloqueada = Usuario::factory()->conRol(Rol::ADMINISTRACION)->create(['estado' => Usuario::BLOQUEADO]);
        $this->assertFalse($autorizacion->puedeAtenderLosFormulariosDeLaPortada($bloqueada), 'Una cuenta bloqueada no los ve.');
    }
}
