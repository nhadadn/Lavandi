<?php

namespace Tests\Feature\Landing;

use App\Landing\PreguntasFrecuentes;
use DOMElement;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\TestDox;
use Tests\Feature\Landing\Soporte\Portada;
use Tests\Feature\TextosLegales\Soporte\TextosLegalesDePrueba;
use Tests\TestCase;

/**
 * Los textos provisionales de la portada (config/landing.php, 'provisional'; App\Landing\ContenidoDeLaPortada): con
 * LANDING_TEXTOS_PROVISIONALES encendido, que es lo de omisión, cada lugar de texto que EL CLIENTE no ha llenado muestra
 * un texto provisional en vez del marcador "Contenido de prueba: …", y las dos imágenes, una ilustración provisional.
 *
 * Siguen marcados con data-de-prueba, así que landing-E03 no se acredita con ninguno (DD-117); el texto de EL CLIENTE
 * gana siempre; lo que espera una decisión abierta conserva su marcador (DD-013); y ninguno inventa una cifra, un precio
 * o una hora (CLAUDE.md, regla 3 de evidencia). Las demás pruebas de la portada corren con los provisionales apagados
 * (phpunit.xml).
 *
 * Escenarios: landing-E03 a landing-E11, landing-E16, landing-E18, landing-E20 y landing-E22 · Spec:
 * openspec/changes/landing/specs/landing/spec.md
 */
class TextosProvisionalesTest extends TestCase
{
    use Portada;
    use RefreshDatabase;
    use TextosLegalesDePrueba;

    /** Los lugares de texto con provisional: su sección y cómo se encuentran. */
    private const LUGARES = [
        'tagline' => ['encabezado', './/*[contains(@class, "encabezado__tagline")]'],
        'subtítulo' => ['encabezado', './/*[contains(@class, "encabezado__subtitulo")]'],
        'pasos' => ['como-funciona', './/*[@data-paso]/p'],
        'pilares para usuarios' => ['beneficios-usuarios', './/*[@data-pilar]/p'],
        'entrada de descarga' => ['descarga', './/*[contains(@class, "seccion__entrada")]'],
        'tiendas sin enlace' => ['descarga', './/*[@data-tienda]//*[contains(@class, "tienda__previo")]'],
        'invitación' => ['lavanderias', './/*[contains(@class, "seccion__entrada")]'],
        'pilares para socios' => ['beneficios-socios', './/*[@data-pilar="mas_clientes" or @data-pilar="pagos_seguros"]/p'],
        'marcador de testimonio' => ['testimonios', './/*[@data-marcador]/p'],
        'prensa sin logos' => ['prensa', './/*[contains(@class, "prensa__sin-logos")]'],
        'entrada de contacto' => ['contacto', './/*[contains(@class, "seccion__entrada")]'],
        'aviso de los formularios' => ['contacto', './/*[contains(@class, "formulario__aviso")]'],
    ];

    protected function setUp(): void
    {
        parent::setUp();

        config(['landing.textos_provisionales' => true]);
    }

    #[TestDox('Sin el contenido de EL CLIENTE, cada lugar de texto muestra su texto provisional, marcado con data-de-prueba y sin la etiqueta "Contenido de prueba"')]
    public function test_sin_contenido_cada_lugar_muestra_su_texto_provisional(): void
    {
        $portada = $this->portada();

        foreach (self::LUGARES as $lugar => [$seccion, $expresion]) {
            $elementos = $this->en($portada, $seccion, $expresion);
            $this->assertNotSame([], $elementos, "El lugar {$lugar} existe.");

            foreach ($elementos as $elemento) {
                $this->assertTrue($elemento->hasAttribute('data-de-prueba'), "{$lugar} va marcado como contenido de prueba.");
                $this->assertTrue($elemento->hasAttribute('data-provisional'), "{$lugar} va marcado como provisional.");
                $this->assertStringNotContainsString('Contenido de prueba', $this->texto($elemento), "{$lugar} no muestra la etiqueta del marcador.");
                $this->assertNotSame('', $this->texto($elemento));
            }
        }
    }

    #[TestDox('El tagline provisional es la línea de la marca de EL CLIENTE (C-99), que va en la configuración, no en la vista')]
    public function test_el_tagline_provisional_es_la_linea_de_la_marca(): void
    {
        $tagline = $this->en($this->portada(), 'encabezado', './/*[contains(@class, "encabezado__tagline")]');

        $this->assertSame([config('landing.provisional.encabezado.tagline')], [$this->texto($tagline[0])]);
        $this->assertStringContainsString('de tu cel a tu closet', $this->texto($tagline[0]));
    }

    #[TestDox('El texto de EL CLIENTE gana al provisional y no lleva marca de contenido de prueba')]
    public function test_el_texto_de_el_cliente_gana_al_provisional(): void
    {
        config([
            'landing.encabezado.tagline' => 'Un tagline de prueba',
            'landing.lavanderias.invitacion' => 'Una invitación de prueba',
            'landing.beneficios_usuarios.precio' => 'Un texto de prueba del precio',
        ]);
        $portada = $this->portada();

        $this->assertSame(['Un tagline de prueba'], $this->textos($portada, 'encabezado', './/*[@data-tagline]'));
        $this->assertSame(['Una invitación de prueba'], $this->textos($portada, 'lavanderias', './/*[@data-invitacion]'));
        $this->assertSame([], $this->en($portada, 'lavanderias', './/*[@data-invitacion-de-prueba]'));

        $precio = $this->en($portada, 'beneficios-usuarios', './/*[@data-pilar="precio"]/p');
        $this->assertSame('Un texto de prueba del precio', $this->texto($precio[0]));
        $this->assertFalse($precio[0]->hasAttribute('data-de-prueba'));
    }

    #[TestDox('"Cero gestión de cobranza" no lleva texto provisional: conserva su marcador mientras DD-013 siga abierta')]
    public function test_cero_gestion_de_cobranza_conserva_su_marcador(): void
    {
        $pilar = $this->en($this->portada(), 'beneficios-socios', './/*[@data-pilar="cero_gestion_de_cobranza"]');

        $this->assertStringContainsString('Contenido de prueba', $this->texto($pilar[0]));
        $this->assertNull(config('landing.provisional.beneficios_socios.cero_gestion_de_cobranza'));
    }

    #[TestDox('Ningún texto provisional lleva una cifra, un precio o una hora: no se inventan datos del negocio')]
    public function test_ningun_texto_provisional_lleva_cifras(): void
    {
        $textos = [];
        $provisional = config('landing.provisional');
        array_walk_recursive($provisional, function ($texto) use (&$textos): void {
            $textos[] = (string) $texto;
        });
        foreach (app(PreguntasFrecuentes::class)->provisionales() as $pregunta) {
            $textos[] = $pregunta['pregunta'];
            $textos[] = $pregunta['respuesta'];
        }

        $this->assertNotSame([], $textos);
        foreach ($textos as $texto) {
            if (str_ends_with($texto, '.json')) {
                continue;
            }
            $this->assertDoesNotMatchRegularExpression('/[0-9$%]/', $texto, "Sin cifras: «{$texto}».");
        }

        $precio = $this->en($this->portada(), 'beneficios-usuarios', './/*[@data-pilar="precio"]');
        $this->assertDoesNotMatchRegularExpression('/[0-9$]/', $this->texto($precio[0]), 'Sin cifras mientras DD-010 siga abierta.');
    }

    #[TestDox('landing-E20: sin el archivo de EL CLIENTE, el acordeón muestra de 6 a 8 preguntas provisionales, marcadas; con él, las suyas')]
    public function test_landing_e20_preguntas_provisionales(): void
    {
        config(['landing.preguntas_frecuentes' => null]);
        $portada = $this->portada();

        $preguntas = $this->en($portada, 'preguntas-frecuentes', './/details[@data-pregunta]');
        $this->assertGreaterThanOrEqual(6, count($preguntas));
        $this->assertLessThanOrEqual(8, count($preguntas));
        $this->assertCount(1, $this->en($portada, 'preguntas-frecuentes', './/*[@data-de-prueba][@data-provisional][.//details]'));
        $this->assertCount(count($preguntas), $this->en($portada, 'preguntas-frecuentes', './/*[@data-provisional]//details'), 'Todas van marcadas.');
        foreach ($preguntas as $pregunta) {
            $this->assertFalse($pregunta->hasAttribute('open'), 'Empiezan plegadas.');
        }

        config(['landing.preguntas_frecuentes' => 'tests/Browser/Soporte/preguntas-frecuentes-de-prueba.json']);
        $portada = $this->portada();
        $this->assertSame('¿Pregunta de prueba 1?', $this->textos($portada, 'preguntas-frecuentes', './/details/summary')[0]);
        $this->assertSame([], $this->en($portada, 'preguntas-frecuentes', './/*[@data-de-prueba]'));
    }

    #[TestDox('landing-E04 y landing-E08: sin las imágenes de EL CLIENTE, el encabezado y la descarga muestran una ilustración provisional, marcada y sin pedir ningún archivo')]
    public function test_las_imagenes_provisionales_son_ilustraciones_marcadas(): void
    {
        config(['landing.encabezado.imagen' => null, 'landing.descarga.imagen' => null]);
        $portada = $this->portada();

        foreach (['encabezado', 'descarga'] as $seccion) {
            $ilustracion = $this->en($portada, $seccion, './/*[contains(@class, "ilustracion")][@data-de-prueba]');
            $this->assertCount(1, $ilustracion, "La ilustración de {$seccion}.");
            $this->assertSame('img', $ilustracion[0]->getAttribute('role'));
            $this->assertStringContainsString('provisional', $ilustracion[0]->getAttribute('aria-label'));
            $this->assertSame(1, $portada->query('./svg[@aria-hidden="true"]', $ilustracion[0])->length);
            $this->assertSame([], $this->en($portada, $seccion, './/img[not(@data-logo)]'), "Sin imagen rota en {$seccion}.");
        }

        config(['landing.encabezado.imagen' => 'marca/mockup-de-prueba.png']);
        $this->assertSame([], $this->en($this->portada(), 'encabezado', './/*[contains(@class, "ilustracion")]'));
    }

    #[TestDox('landing-E09: sin enlace, cada tienda dice su texto provisional, sin enlace ni dirección vacía')]
    public function test_landing_e09_las_tiendas_sin_enlace_dicen_su_texto_provisional(): void
    {
        config(['landing.tiendas.app_store.enlace' => null, 'landing.tiendas.google_play.enlace' => null]);
        $portada = $this->portada();

        foreach (['app_store', 'google_play'] as $tienda) {
            $boton = $this->en($portada, 'descarga', sprintf('.//*[@data-tienda="%s"]', $tienda))[0];
            $this->assertNotSame('a', $boton->tagName);
            $this->assertFalse($boton->hasAttribute('href'));
            $this->assertStringContainsString((string) config("landing.provisional.tiendas.{$tienda}.texto_sin_enlace"), $this->texto($boton));
        }
    }

    #[TestDox('Con los textos provisionales apagados, cada lugar vuelve a su marcador y los lugares opcionales no muestran nada')]
    public function test_apagados_vuelven_los_marcadores(): void
    {
        config(['landing.textos_provisionales' => false]);
        $portada = $this->portada();

        $this->assertSame(0, $portada->query('//*[@data-provisional]')->length);
        $this->assertSame([], $this->en($portada, 'encabezado', './/*[contains(@class, "encabezado__subtitulo")]'));
        $this->assertSame([], $this->en($portada, 'descarga', './/*[contains(@class, "seccion__entrada")]'));
        $this->assertStringContainsString('Contenido de prueba', $this->texto($this->en($portada, 'encabezado', './/*[contains(@class, "encabezado__tagline")]')[0]));
    }

    #[TestDox('textos-legales-E02: en producción, con los provisionales encendidos, las páginas de los documentos no llevan contenido de prueba')]
    public function test_las_paginas_legales_no_llevan_provisionales_en_produccion(): void
    {
        $this->almacenamientoVacio();
        $this->app->detectEnvironment(fn (): string => 'production');
        config(['app.solo_https' => false]);

        foreach (['/aviso-de-privacidad', '/terminos', '/borrado-de-cuenta'] as $pagina) {
            $this->withoutVite();
            $html = $this->documento((string) $this->get($pagina)->assertOk()->getContent());

            $this->assertSame(0, $html->query('//*[@data-de-prueba]')->length, "Sin contenido de prueba en {$pagina}.");
            $this->assertSame(0, $html->query('//*[@data-provisional]')->length, "Sin provisionales en {$pagina}.");
            $this->assertInstanceOf(DOMElement::class, $html->query('//a[@href="'.route('textos-legales.borrado-de-cuenta').'"]')->item(0), "El pie enlaza al borrado de la cuenta en {$pagina}.");
        }
    }
}
