<?php

namespace Tests\Feature\Landing;

use App\Http\Requests\FormularioDeLaPortadaRequest;
use App\Landing\CorreoDelFormulario;
use App\Models\EnvioFormulario;
use DOMElement;
use DOMXPath;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Mail;
use Illuminate\Testing\TestResponse;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\TestDox;
use RuntimeException;
use Tests\Feature\Landing\Soporte\Portada;
use Tests\TestCase;

/**
 * Los envíos de los formularios de interés de lavanderías y de contacto que quedan guardados para verlos en el panel,
 * además de salir por correo (C-269; NSV-2026-001-v8.pdf:15:ANEXO A, Sección A.2, secciones 5 y 11): el entregado se
 * guarda (landing-E27); el automático, el que topa el límite y el que no tiene dirección no (landing-E27 a E29); y si el
 * correo falla, el envío no se pierde (landing-E30).
 *
 * Las direcciones y los datos de aquí son inventados.
 *
 * Escenarios: landing-E27 a landing-E30 · Spec: openspec/changes/landing/specs/landing/spec.md · Tarea 5.5
 */
class EnviosGuardadosTest extends TestCase
{
    use Portada;
    use RefreshDatabase;

    /** Un envío completo de cada formulario, con datos inventados. */
    private const COMPLETOS = [
        'interes' => [
            'nombre' => 'Persona de prueba',
            'lavanderia' => 'Lavandería de prueba',
            'correo' => 'persona.de.prueba@ejemplo.test',
        ],
        'contacto' => [
            'nombre' => 'Persona de prueba',
            'correo' => 'persona.de.prueba@ejemplo.test',
            'mensaje' => "Un mensaje de prueba,\ncon dos renglones.",
        ],
    ];

    /** El destino inventado de cada formulario. */
    private const DESTINOS = [
        'interes' => 'lavanderias.de.prueba@ejemplo.test',
        'contacto' => 'contacto.de.prueba@ejemplo.test',
    ];

    /** La sección de la portada de cada formulario. */
    private const SECCION = ['interes' => 'lavanderias', 'contacto' => 'contacto'];

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
        Mail::fake();
        config(['landing.formularios.destinos' => self::DESTINOS]);
    }

    /**
     * @return array<string, array{string}>
     */
    public static function formularios(): array
    {
        return ['interés' => ['interes'], 'contacto' => ['contacto']];
    }

    /**
     * @param  array<string, mixed>  $campos
     */
    private function enviar(string $formulario, array $campos): TestResponse
    {
        return $this->from(route('portada'))->post(route("portada.{$formulario}"), [$formulario => $campos]);
    }

    private function formulario(DOMXPath $portada, string $formulario): DOMElement
    {
        $encontrado = $this->en($portada, self::SECCION[$formulario], sprintf('.//form[@data-formulario="%s"]', $formulario));
        $this->assertCount(1, $encontrado);

        return $encontrado[0];
    }

    /**
     * Si la portada de vuelta dice, en el formulario, el aviso con ese atributo.
     */
    private function avisa(string $formulario, string $aviso): bool
    {
        $portada = $this->documento((string) $this->get(route('portada'))->getContent());

        return $portada->query(sprintf('.//*[@%s][@role="status"]', $aviso), $this->formulario($portada, $formulario))->length === 1;
    }

    #[DataProvider('formularios')]
    #[TestDox('landing-E27: el envío entregado queda guardado, con su formulario, la hora en que llegó y lo que se escribió, sin atender; el correo sale igual y quien lo envió ve la confirmación')]
    public function test_landing_e27_el_envio_entregado_queda_guardado(string $formulario): void
    {
        Carbon::setTestNow('2026-12-09 18:30:00');

        $this->enviar($formulario, self::COMPLETOS[$formulario])
            ->assertRedirect(route('portada').'#'.self::SECCION[$formulario])
            ->assertSessionHasNoErrors()
            ->assertSessionHas('formulario_enviado', $formulario);

        $envio = EnvioFormulario::sole();
        $this->assertSame($formulario, $envio->formulario);
        $this->assertSame('2026-12-09 18:30:00', $envio->created_at?->toDateTimeString());
        $this->assertNull($envio->atendido_en);
        $this->assertFalse($envio->estaAtendido());

        $esperados = ['lavanderia' => null, 'mensaje' => null, ...self::COMPLETOS[$formulario]];
        foreach ($esperados as $campo => $valor) {
            $this->assertSame($valor, $envio->{$campo}, $campo);
        }

        Mail::assertQueuedCount(1);
        Mail::assertQueued(CorreoDelFormulario::class, fn (CorreoDelFormulario $correo): bool => $correo->hasTo(self::DESTINOS[$formulario]));
        $this->assertTrue($this->avisa($formulario, 'data-envio-entregado'));
    }

    #[TestDox('landing-E27: cada envío entregado se guarda aparte, aunque sea igual a otro')]
    public function test_landing_e27_cada_envio_se_guarda_aparte(): void
    {
        $this->enviar('contacto', self::COMPLETOS['contacto']);
        $this->enviar('contacto', self::COMPLETOS['contacto']);
        $this->enviar('interes', self::COMPLETOS['interes']);

        $this->assertSame(['contacto', 'contacto', 'interes'], EnvioFormulario::query()->orderBy('id_envios_formulario')->pluck('formulario')->all());
        Mail::assertQueuedCount(3);
    }

    #[TestDox('landing-E27: sin dirección de correo en la configuración, el envío no se entrega y tampoco se guarda')]
    public function test_landing_e27_sin_destino_no_se_guarda(): void
    {
        config(['landing.formularios.destinos.contacto' => null]);

        $this->enviar('contacto', self::COMPLETOS['contacto'])->assertSessionHasNoErrors();

        $this->assertSame(0, EnvioFormulario::count());
        Mail::assertNothingOutgoing();
        $this->assertTrue($this->avisa('contacto', 'data-envio-sin-destino'));
    }

    #[TestDox('landing-E21: un envío incompleto no se guarda')]
    public function test_landing_e21_un_envio_incompleto_no_se_guarda(): void
    {
        $this->enviar('interes', [...self::COMPLETOS['interes'], 'lavanderia' => '   '])
            ->assertSessionHasErrors(['interes.lavanderia']);

        $this->assertSame(0, EnvioFormulario::count());
    }

    #[DataProvider('formularios')]
    #[TestDox('landing-E28: el envío que llena el campo trampa no se guarda ni sale por correo, y recibe la misma confirmación')]
    public function test_landing_e28_el_envio_automatico_no_se_guarda(string $formulario): void
    {
        $campos = [...self::COMPLETOS[$formulario], FormularioDeLaPortadaRequest::TRAMPA => 'https://sitio.ejemplo.test'];

        $this->enviar($formulario, $campos)->assertSessionMissing('formulario_enviado');

        $this->assertSame(0, EnvioFormulario::count());
        Mail::assertNothingOutgoing();
        $this->assertTrue($this->avisa($formulario, 'data-envio-entregado'));
    }

    #[TestDox('landing-E29: pasado el tope de envíos, el envío no se guarda ni sale por correo, y vuelve con lo escrito y el aviso de que espere')]
    public function test_landing_e29_pasado_el_tope_no_se_guarda(): void
    {
        config(['landing.formularios.intentos.por_minuto' => 2]);

        $this->enviar('contacto', self::COMPLETOS['contacto']);
        $this->enviar('contacto', self::COMPLETOS['contacto']);
        $this->assertSame(2, EnvioFormulario::count());

        $this->enviar('contacto', [...self::COMPLETOS['contacto'], 'mensaje' => 'El tercero, pasado el tope.'])
            ->assertRedirect(route('portada').'#contacto')
            ->assertSessionHasInput('contacto.mensaje', 'El tercero, pasado el tope.');

        $this->assertSame(2, EnvioFormulario::count());
        $this->assertSame(0, EnvioFormulario::query()->where('mensaje', 'El tercero, pasado el tope.')->count());
        Mail::assertQueuedCount(2);
        $this->assertTrue($this->avisa('contacto', 'data-envio-limitado'));
    }

    #[TestDox('landing-E29: también pasado el tope por hora, el envío no se guarda')]
    public function test_landing_e29_pasado_el_tope_por_hora_no_se_guarda(): void
    {
        config(['landing.formularios.intentos.por_minuto' => 100, 'landing.formularios.intentos.por_hora' => 1]);

        $this->enviar('interes', self::COMPLETOS['interes']);
        $this->enviar('interes', self::COMPLETOS['interes']);

        $this->assertSame(1, EnvioFormulario::count());
    }

    #[TestDox('landing-E30: si el correo no se puede mandar, el envío queda guardado igual, la falla se reporta y quien lo envió ve la confirmación')]
    public function test_landing_e30_si_el_correo_falla_el_envio_queda_guardado(): void
    {
        Exceptions::fake();
        Mail::shouldReceive('to')->andThrow(new RuntimeException('El servicio de correo de prueba no responde.'));

        $this->enviar('contacto', self::COMPLETOS['contacto'])
            ->assertRedirect(route('portada').'#contacto')
            ->assertSessionHasNoErrors()
            ->assertSessionHas('formulario_enviado', 'contacto');

        $envio = EnvioFormulario::sole();
        $this->assertSame(['contacto', 'Persona de prueba'], [$envio->formulario, $envio->nombre]);
        Exceptions::assertReported(fn (RuntimeException $falla): bool => $falla->getMessage() === 'El servicio de correo de prueba no responde.');
        $this->assertTrue($this->avisa('contacto', 'data-envio-entregado'));
    }

    #[TestDox('landing-E30: si el envío no se puede guardar pero el correo sale, la falla se reporta y quien lo envió ve la confirmación')]
    public function test_landing_e30_si_no_se_guarda_pero_el_correo_sale(): void
    {
        Exceptions::fake();
        EnvioFormulario::creating(fn () => throw new RuntimeException('La base de prueba no guarda.'));

        $this->enviar('interes', self::COMPLETOS['interes'])
            ->assertSessionHas('formulario_enviado', 'interes');

        $this->assertSame(0, EnvioFormulario::count());
        Mail::assertQueuedCount(1);
        Exceptions::assertReported(fn (RuntimeException $falla): bool => $falla->getMessage() === 'La base de prueba no guarda.');
        $this->assertTrue($this->avisa('interes', 'data-envio-entregado'));
    }

    #[TestDox('landing-E30: si no se puede guardar ni mandar, quien lo envió ve que no se entregó, conserva lo que escribió y no se mide como enviado')]
    public function test_landing_e30_si_fallan_las_dos_vias_no_se_entrega(): void
    {
        Exceptions::fake();
        EnvioFormulario::creating(fn () => throw new RuntimeException('La base de prueba no guarda.'));
        Mail::shouldReceive('to')->andThrow(new RuntimeException('El servicio de correo de prueba no responde.'));

        $this->enviar('contacto', self::COMPLETOS['contacto'])
            ->assertRedirect(route('portada').'#contacto')
            ->assertSessionMissing('formulario_enviado')
            ->assertSessionHasInput('contacto.nombre', 'Persona de prueba');

        $this->assertSame(0, EnvioFormulario::count());
        Exceptions::assertReportedCount(2);
        $this->assertTrue($this->avisa('contacto', 'data-envio-no-entregado'));
    }
}
