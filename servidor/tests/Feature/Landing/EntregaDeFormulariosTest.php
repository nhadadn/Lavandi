<?php

namespace Tests\Feature\Landing;

use App\Http\Requests\FormularioDeLaPortadaRequest;
use App\Landing\CorreoDelFormulario;
use DOMElement;
use DOMXPath;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Testing\TestResponse;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\TestDox;
use Tests\Feature\Landing\Soporte\Portada;
use Tests\TestCase;

/**
 * La entrega de los formularios de interés de lavanderías y de contacto (NSV-2026-001-v8.pdf:15:ANEXO A, Sección A.2,
 * secciones 5 y 11): un envío completo llega por correo a la dirección de la configuración, con el nombre del
 * formulario del que viene y lo que se escribió, y quien lo envió ve una confirmación (landing-E22). Es la recomendación
 * de DD-119, con el proveedor de ADR-0014; a qué dirección llega cada uno sigue pendiente de EL CLIENTE, así que las
 * direcciones de aquí son inventadas.
 *
 * También el campo trampa contra envíos automáticos y el tope de envíos por conexión, que no pide el contrato.
 *
 * Qué pasa si el correo falla cambió con C-269: el envío además queda guardado para el panel, así que no se pierde y
 * quien lo envió ve la confirmación. Lo prueba EnviosGuardadosTest (landing-E30), con lo demás del guardado.
 *
 * Escenario: landing-E22 · Spec: openspec/changes/landing/specs/landing/spec.md · Tarea 5.2
 */
class EntregaDeFormulariosTest extends TestCase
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
            'mensaje' => "Un mensaje de prueba,\ncon <b>etiquetas</b> y dos renglones.",
        ],
    ];

    /** El destino inventado de cada formulario. */
    private const DESTINOS = [
        'interes' => 'lavanderias.de.prueba@ejemplo.test',
        'contacto' => 'contacto.de.prueba@ejemplo.test',
    ];

    /** La sección de la portada de cada formulario. */
    private const SECCION = ['interes' => 'lavanderias', 'contacto' => 'contacto'];

    /** Cómo se llama cada formulario en el correo. */
    private const NOMBRE = ['interes' => 'Formulario de interés de lavanderías', 'contacto' => 'Formulario de contacto'];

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

    #[DataProvider('formularios')]
    #[TestDox('landing-E22: un envío completo llega por correo a la dirección de su formulario, con el nombre del formulario y lo que se escribió')]
    public function test_landing_e22_el_envio_llega_a_su_destino(string $formulario): void
    {
        $this->enviar($formulario, self::COMPLETOS[$formulario])
            ->assertRedirect(route('portada').'#'.self::SECCION[$formulario])
            ->assertSessionHasNoErrors()
            ->assertSessionHas('formulario_enviado', $formulario);

        Mail::assertQueuedCount(1);
        Mail::assertQueued(CorreoDelFormulario::class, function (CorreoDelFormulario $correo) use ($formulario): bool {
            $this->assertTrue($correo->hasTo(self::DESTINOS[$formulario]));
            $this->assertFalse($correo->hasTo(self::DESTINOS[$formulario === 'interes' ? 'contacto' : 'interes']));
            $this->assertSame(self::NOMBRE[$formulario], $correo->formulario);
            $this->assertSame(array_values(self::COMPLETOS[$formulario]), array_column($correo->campos, 'valor'));

            return true;
        });
    }

    #[DataProvider('formularios')]
    #[TestDox('landing-E22: quien lo envió ve una confirmación, dicha con texto, en el formulario que envió')]
    public function test_landing_e22_quien_lo_envio_ve_una_confirmacion(string $formulario): void
    {
        $respuesta = $this->followingRedirects()->enviar($formulario, self::COMPLETOS[$formulario])->assertOk();
        $portada = $this->documento((string) $respuesta->getContent());

        $confirmacion = $portada->query('.//*[@data-envio-entregado]', $this->formulario($portada, $formulario));
        $this->assertSame(1, $confirmacion->length);
        $this->assertSame('status', $confirmacion->item(0)?->getAttribute('role'));
        $this->assertStringContainsString('recibimos', $this->texto($confirmacion->item(0)));
        $this->assertSame(0, $portada->query('//*[@data-envio-sin-destino]')->length);

        $otro = $formulario === 'interes' ? 'contacto' : 'interes';
        $this->assertSame(0, $portada->query('.//*[@data-envio-entregado]', $this->formulario($portada, $otro))->length, 'Solo en el formulario que se envió.');
    }

    #[TestDox('landing-E22: el correo dice de qué formulario viene, lleva cada campo con su etiqueta y responde a quien lo llenó')]
    public function test_landing_e22_el_correo_lleva_el_formulario_y_los_campos(): void
    {
        config(['app.name' => 'Marca de prueba']);
        $this->enviar('contacto', self::COMPLETOS['contacto']);

        Mail::assertQueued(CorreoDelFormulario::class, function (CorreoDelFormulario $correo): bool {
            $this->assertTrue($correo->hasReplyTo('persona.de.prueba@ejemplo.test', 'Persona de prueba'));
            $this->assertTrue($correo->hasSubject('Marca de prueba: Formulario de contacto'));

            $html = $correo->render();
            $this->assertStringContainsString('formulario de contacto', $html);
            $this->assertStringContainsString('Nombre:', $html);
            $this->assertStringContainsString('Correo electrónico:', $html);
            $this->assertStringContainsString('Mensaje:', $html);
            $this->assertStringContainsString('Persona de prueba', $html);
            $this->assertStringContainsString('&lt;b&gt;etiquetas&lt;/b&gt;', $html, 'Lo que se escribió va escapado.');
            $this->assertStringNotContainsString('<b>etiquetas</b>', $html);

            return true;
        });
    }

    #[TestDox('landing-E22: el asunto del correo no lleva nada de lo que se escribió')]
    public function test_landing_e22_el_asunto_no_lleva_lo_que_se_escribio(): void
    {
        $this->enviar('interes', self::COMPLETOS['interes']);

        Mail::assertQueued(CorreoDelFormulario::class, function (CorreoDelFormulario $correo): bool {
            foreach (self::COMPLETOS['interes'] as $valor) {
                $this->assertStringNotContainsString($valor, (string) $correo->envelope()->subject);
            }

            return true;
        });
    }

    #[TestDox('landing-E22: con una dirección de destino vacía o mal escrita, el envío no se entrega y quien lo envió lo sabe')]
    public function test_landing_e22_sin_destino_valido_no_se_entrega(): void
    {
        foreach ([null, '', '   ', 'no-es-un-correo'] as $destino) {
            config(['landing.formularios.destinos.contacto' => $destino]);

            $respuesta = $this->followingRedirects()->enviar('contacto', self::COMPLETOS['contacto'])->assertOk();
            $portada = $this->documento((string) $respuesta->getContent());

            $this->assertSame(1, $portada->query('.//*[@data-envio-sin-destino]', $this->formulario($portada, 'contacto'))->length);
            $this->assertSame(0, $portada->query('//*[@data-envio-entregado]')->length);
        }

        Mail::assertNothingOutgoing();
    }

    #[TestDox('landing-E21: un envío incompleto no se entrega aunque el formulario tenga destino')]
    public function test_landing_e21_un_envio_incompleto_no_se_entrega_con_destino(): void
    {
        $this->enviar('interes', [...self::COMPLETOS['interes'], 'correo' => 'mal-escrito'])
            ->assertSessionHasErrors(['interes.correo']);

        Mail::assertNothingOutgoing();
    }

    #[DataProvider('formularios')]
    #[TestDox('Campo trampa: cada formulario lo lleva oculto, sin etiqueta visible, fuera del teclado y vacío')]
    public function test_cada_formulario_lleva_su_campo_trampa(string $formulario): void
    {
        $portada = $this->portada();
        $form = $this->formulario($portada, $formulario);

        $trampa = $portada->query(sprintf('.//input[@name="%s[%s]"]', $formulario, FormularioDeLaPortadaRequest::TRAMPA), $form);
        $this->assertSame(1, $trampa->length);
        $campo = $trampa->item(0);
        $this->assertInstanceOf(DOMElement::class, $campo);
        $this->assertSame('-1', $campo->getAttribute('tabindex'));
        $this->assertSame('off', $campo->getAttribute('autocomplete'));
        $this->assertSame('', $campo->getAttribute('value'));
        $this->assertFalse($campo->hasAttribute('required'));
        $this->assertSame('true', $campo->parentNode instanceof DOMElement ? $campo->parentNode->getAttribute('aria-hidden') : null);
    }

    #[DataProvider('formularios')]
    #[TestDox('Campo trampa: un envío que lo llena no se entrega ni se mide, y recibe la misma confirmación que uno entregado')]
    public function test_un_envio_con_la_trampa_llena_no_se_entrega(string $formulario): void
    {
        $campos = [...self::COMPLETOS[$formulario], FormularioDeLaPortadaRequest::TRAMPA => 'https://sitio.ejemplo.test'];

        $this->enviar($formulario, $campos)
            ->assertRedirect(route('portada').'#'.self::SECCION[$formulario])
            ->assertSessionMissing('formulario_enviado');

        $portada = $this->documento((string) $this->get(route('portada'))->getContent());
        $this->assertSame(1, $portada->query('.//*[@data-envio-entregado]', $this->formulario($portada, $formulario))->length);

        Mail::assertNothingOutgoing();
    }

    #[TestDox('Tope de envíos: pasado el tope por minuto, el envío no se entrega, vuelve a su sección con lo escrito y dice que espere')]
    public function test_pasado_el_tope_de_envios_no_se_entrega(): void
    {
        config(['landing.formularios.intentos.por_minuto' => 2]);

        $this->enviar('contacto', self::COMPLETOS['contacto']);
        $this->enviar('contacto', self::COMPLETOS['contacto']);
        Mail::assertQueuedCount(2);

        $this->enviar('contacto', self::COMPLETOS['contacto'])
            ->assertRedirect(route('portada').'#contacto')
            ->assertSessionHasInput('contacto.correo', 'persona.de.prueba@ejemplo.test');
        Mail::assertQueuedCount(2);

        $portada = $this->documento((string) $this->get(route('portada'))->getContent());
        $this->assertSame(1, $portada->query('.//*[@data-envio-limitado][@role="status"]', $this->formulario($portada, 'contacto'))->length);

        // El tope es de cada formulario: el de interés sigue entregándose.
        $this->enviar('interes', self::COMPLETOS['interes'])->assertSessionHasNoErrors();
        Mail::assertQueuedCount(3);
    }

    #[TestDox('Tope de envíos: también hay un tope por hora, y los dos salen de la configuración')]
    public function test_hay_tope_por_hora(): void
    {
        config(['landing.formularios.intentos.por_minuto' => 100, 'landing.formularios.intentos.por_hora' => 1]);

        $this->enviar('interes', self::COMPLETOS['interes']);
        $this->enviar('interes', self::COMPLETOS['interes']);

        Mail::assertQueuedCount(1);
    }
}
