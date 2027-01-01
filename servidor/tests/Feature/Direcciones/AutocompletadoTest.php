<?php

namespace Tests\Feature\Direcciones;

use App\Direcciones\Autocompletado;
use App\Direcciones\AutocompletadoDeGoogle;
use App\Direcciones\AutocompletadoDePhoton;
use App\Direcciones\DireccionDelServicio;
use App\Direcciones\GeocodificacionNoDisponible;
use App\Direcciones\LugarSugerido;
use App\Direcciones\Punto;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Sleep;
use PHPUnit\Framework\Attributes\TestDox;
use Tests\TestCase;

/**
 * Los servicios de las sugerencias mientras se escribe la calle (C-292; ADR-0009, adenda del 2026-12-14 sobre las
 * sugerencias al escribir), detrás de App\Direcciones\Autocompletado: Google Places Autocomplete (New), encendido y con
 * su llave, y Photon con los datos de OpenStreetMap si no. Aquí los dos se imitan con Http::fake y ninguna prueba sale a
 * la red ni gasta consultas.
 *
 * Las respuestas de Photon son las reales del 2026-12-14 en Torreón y Durango, guardadas en
 * tests/Fixtures/openstreetmap/ (vault/evidencias/direcciones/consultas-a-nominatim-y-photon.md). Las de Google son de su
 * documentación (grado E): no hay llave para consultarlo (DD-072).
 *
 * Escenarios: direcciones-E21, E22 y E23 · Spec: openspec/changes/direcciones/specs/direcciones/spec.md · Tareas 3.2 y
 * 3.3
 */
class AutocompletadoTest extends TestCase
{
    private const PHOTON = 'https://photon.prueba.test';

    private const PLACES = 'https://places.prueba.test/v1';

    private const LLAVE_DE_PRUEBA = 'llave-de-prueba-de-places';

    private const SESION = '6f1c2a9e-3b7d-4c5e-9a1f-2d8b7e4c6a10';

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'app.name' => 'Nombre de prueba',
            'app.url' => 'https://app.prueba.test',
            'services.openstreetmap.activo' => true,
            'services.openstreetmap.photon' => self::PHOTON,
            'services.google_places.activo' => false,
            'services.google_places.llave' => null,
            'services.google_places.direccion' => self::PLACES,
        ]);

        Http::preventStrayRequests();
        Sleep::fake(syncWithCarbon: true);
    }

    protected function tearDown(): void
    {
        Sleep::fake(false);
        Carbon::setTestNow();

        parent::tearDown();
    }

    #[TestDox('direcciones-E21: sin Google Places encendido, las sugerencias salen de Photon; encendido y con su llave, de Google; apagado o sin llave, de Photon')]
    public function test_direcciones_e21_el_servicio_segun_el_entorno(): void
    {
        $casos = [
            'apagado y sin llave' => [false, null, 'openstreetmap'],
            'encendido sin llave' => [true, null, 'openstreetmap'],
            'apagado con llave' => [false, self::LLAVE_DE_PRUEBA, 'openstreetmap'],
            'encendido y con llave' => [true, self::LLAVE_DE_PRUEBA, 'google'],
        ];

        foreach ($casos as $caso => [$activo, $llave, $fuente]) {
            config(['services.google_places.activo' => $activo, 'services.google_places.llave' => $llave]);

            $this->assertSame($fuente, app(Autocompletado::class)->fuente(), $caso);
        }
    }

    #[TestDox('direcciones-E23: sin Google Places y con OpenStreetMap apagado, no hay servicio: la fuente es nula y Photon no se consulta')]
    public function test_direcciones_e23_sin_ningun_servicio_no_hay_fuente(): void
    {
        config(['services.openstreetmap.activo' => false]);
        Http::fake();

        $this->assertNull(app(Autocompletado::class)->fuente());

        try {
            app(AutocompletadoDePhoton::class)->sugerencias('Avenida Allende', self::SESION, null);
            $this->fail('Apagado debió decir que el servicio no está disponible.');
        } catch (GeocodificacionNoDisponible) {
            Http::assertNothingSent();
        }
    }

    #[TestDox('direcciones-E21: Photon recibe lo escrito, solo calles y casas, la caja del territorio, el idioma local, el punto cercano y el User-Agent de la configuración, en una sola consulta')]
    public function test_direcciones_e21_photon_recibe_lo_que_pide_su_politica(): void
    {
        Http::fake([self::PHOTON.'/*' => Http::response($this->respuestaDePhoton('torreon-avenida-allende'))]);

        app(AutocompletadoDePhoton::class)->sugerencias('  Avenida   ALLENDE ', self::SESION, new Punto(25.54281, -103.40679));

        Http::assertSentCount(1);
        Http::assertSent(function (Request $peticion): bool {
            $consulta = (string) parse_url($peticion->url(), PHP_URL_QUERY);

            return $peticion->method() === 'GET'
                && str_starts_with($peticion->url(), self::PHOTON.'/api?')
                && $consulta === 'q=avenida%20allende&limit=50&lang=default&layer=street&layer=house'
                    .'&bbox=-107.3%2C22.3%2C-102.4%2C26.9&lat=25.54&lon=-103.41'
                && $peticion->header('User-Agent') === ['Nombre-de-prueba/1.0 (+https://app.prueba.test)'];
        });
    }

    #[TestDox('direcciones-E21: Photon en Torreón da cada calle con su municipio, su estado, su código postal y su punto, y su id de OpenStreetMap')]
    public function test_direcciones_e21_photon_en_torreon(): void
    {
        Http::fake([self::PHOTON.'/*' => Http::response($this->respuestaDePhoton('torreon-avenida-allende'))]);

        $lugares = app(AutocompletadoDePhoton::class)->sugerencias('Avenida Allende', self::SESION, null);

        $this->assertCount(5, $lugares);
        $this->assertEquals(new LugarSugerido(
            idLugar: 'W1111811399',
            principal: 'Avenida Allende',
            direccion: new DireccionDelServicio(
                fuente: 'openstreetmap',
                calle: 'Avenida Allende',
                codigoPostal: '27289',
                municipios: ['Torreón', 'Torreón'],
                estado: 'Coahuila',
                punto: new Punto(25.5409487, -103.4053929),
            ),
        ), $lugares[0]);
    }

    #[TestDox('direcciones-E21: Photon en Durango da la colonia de "district", y una casa sale con su calle y su número; un lugar fuera de México no sale')]
    public function test_direcciones_e21_photon_colonia_casa_y_fuera_de_mexico(): void
    {
        $respuesta = $this->respuestaDePhoton('durango-20-de-noviembre');
        $respuesta['features'][] = ['geometry' => ['coordinates' => [-104.66, 24.02]], 'properties' => [
            'osm_type' => 'N', 'osm_id' => 99, 'type' => 'house', 'name' => 'Edificio de prueba', 'street' => 'Calle de prueba',
            'housenumber' => '123', 'county' => 'Municipio de Durango', 'state' => 'Durango', 'countrycode' => 'MX',
        ]];
        $respuesta['features'][] = ['geometry' => ['coordinates' => [-117.16, 32.71]], 'properties' => [
            'osm_type' => 'W', 'osm_id' => 98, 'type' => 'street', 'name' => 'Broadway', 'countrycode' => 'US',
        ]];
        Http::fake([self::PHOTON.'/*' => Http::response($respuesta)]);

        $lugares = app(AutocompletadoDePhoton::class)->sugerencias('20 de Noviembre', self::SESION, null);
        $porId = collect($lugares)->keyBy('idLugar');

        $this->assertSame('Zona Centro', $porId['W1475013265']->direccion?->colonia);
        $this->assertSame(['Municipio de Durango', 'Durango'], $porId['W1475013265']->direccion?->municipios);
        $this->assertSame('Calle de prueba 123', $porId['N99']->principal);
        $this->assertSame('Calle de prueba', $porId['N99']->direccion?->calle);
        $this->assertSame('123', $porId['N99']->direccion?->numeroExterior);
        $this->assertArrayNotHasKey('W98', $porId);
    }

    #[TestDox('direcciones-E21: lo mismo escrito, con el mismo punto cercano, no vuelve a consultar Photon en un día')]
    public function test_direcciones_e21_photon_con_cache(): void
    {
        Http::fake([self::PHOTON.'/*' => Http::response($this->respuestaDePhoton('torreon-avenida-allende'))]);
        $photon = app(AutocompletadoDePhoton::class);

        $primera = $photon->sugerencias('Avenida Allende', self::SESION, new Punto(25.5428, -103.4068));
        $segunda = $photon->sugerencias('avenida  allende', 'otra-sesion', new Punto(25.5401, -103.4111));
        $photon->sugerencias('Avenida Allende', self::SESION, null);

        $this->assertEquals($primera, $segunda);
        // La tercera, sin punto cercano, es otra consulta.
        Http::assertSentCount(2);
    }

    #[TestDox('direcciones-E21: el número de la casa escrito después de la calle no deja la lista vacía')]
    public function test_direcciones_e21_photon_con_el_numero_de_la_casa(): void
    {
        $busquedas = [];
        Http::fake(function (Request $peticion) use (&$busquedas) {
            parse_str((string) parse_url($peticion->url(), PHP_URL_QUERY), $consulta);
            $busquedas[] = $consulta['q'];

            // Photon no encuentra una sola palabra con un número.
            return Http::response($consulta['q'] === 'allende 120'
                ? ['type' => 'FeatureCollection', 'features' => []]
                : $this->respuestaDePhoton('torreon-avenida-allende'));
        });
        $photon = app(AutocompletadoDePhoton::class);

        $this->assertNotEmpty($photon->sugerencias('Allende 120', self::SESION, null));
        $this->assertNotEmpty($photon->sugerencias('Avenida Allende #45-A', self::SESION, null));
        $this->assertNotEmpty($photon->sugerencias('Calle 5', self::SESION, null));
        $this->assertSame(['allende 120', 'allende', 'avenida allende #45', 'calle 5'], $busquedas);

        // La que se repitió sin el número también queda en la caché.
        $photon->sugerencias('Allende 120', self::SESION, null);
        $this->assertCount(4, $busquedas);
    }

    #[TestDox('direcciones-E23: si Photon falla o no hay red, el servicio no está disponible')]
    public function test_direcciones_e23_si_photon_falla_no_esta_disponible(): void
    {
        foreach (['error 500' => Http::response('Error', 500), 'sin red' => fn () => throw new ConnectionException('Sin red')] as $caso => $respuesta) {
            Http::fake([self::PHOTON.'/*' => $respuesta]);
            Cache::flush();

            try {
                app(AutocompletadoDePhoton::class)->sugerencias('Avenida Allende', self::SESION, null);
                $this->fail("Con {$caso} debió decir que el servicio no está disponible.");
            } catch (GeocodificacionNoDisponible) {
                $this->addToAssertionCount(1);
            }
        }
    }

    #[TestDox('direcciones-E22: Photon no tiene detalle del lugar: el lugar completo viene en la lista')]
    public function test_direcciones_e22_photon_no_tiene_detalle(): void
    {
        Http::fake();

        $this->assertNull(app(AutocompletadoDePhoton::class)->lugar('W1111811399', self::SESION));
        Http::assertNothingSent();
    }

    #[TestDox('direcciones-E21: Google Places recibe lo escrito con el token de la sesión, solo México y la caja del territorio, con la llave en su encabezado y solo los campos que se usan')]
    public function test_direcciones_e21_google_places_recibe_la_sesion_y_el_territorio(): void
    {
        $this->encenderPlaces();
        Http::fake([self::PLACES.'/places:autocomplete' => Http::response(['suggestions' => [
            ['placePrediction' => [
                'placeId' => 'ChIJ-prueba-1',
                'text' => ['text' => 'Avenida de prueba 123, Torreón, Coah., México'],
                'structuredFormat' => [
                    'mainText' => ['text' => 'Avenida de prueba 123'],
                    'secondaryText' => ['text' => 'Torreón, Coah., México'],
                ],
            ]],
            ['placePrediction' => ['placeId' => 'ChIJ-prueba-2', 'text' => ['text' => 'Solo texto, Durango']]],
            ['queryPrediction' => ['text' => ['text' => 'una búsqueda']]],
        ]])]);

        $lugares = app(Autocompletado::class)->sugerencias('Avenida de prueba', self::SESION, null);

        $this->assertEquals([
            new LugarSugerido('ChIJ-prueba-1', 'Avenida de prueba 123', 'Torreón, Coah., México'),
            new LugarSugerido('ChIJ-prueba-2', 'Solo texto, Durango'),
        ], $lugares);
        Http::assertSentCount(1);
        Http::assertSent(fn (Request $peticion): bool => $peticion->method() === 'POST'
            && $peticion->url() === self::PLACES.'/places:autocomplete'
            && $peticion->header('X-Goog-Api-Key') === [self::LLAVE_DE_PRUEBA]
            && $peticion->header('X-Goog-FieldMask') === [
                'suggestions.placePrediction.placeId,suggestions.placePrediction.text,suggestions.placePrediction.structuredFormat',
            ]
            && $peticion->data() === [
                'input' => 'Avenida de prueba',
                'sessionToken' => self::SESION,
                'includedRegionCodes' => ['mx'],
                'languageCode' => 'es',
                'locationRestriction' => ['rectangle' => [
                    'low' => ['latitude' => 22.3, 'longitude' => -107.3],
                    'high' => ['latitude' => 26.9, 'longitude' => -102.4],
                ]],
            ]);
    }

    #[TestDox('direcciones-E22: el lugar elegido de Google sale de su detalle, con el mismo token y solo sus partes y su punto, que son del nivel Essentials')]
    public function test_direcciones_e22_google_places_da_el_detalle_del_lugar(): void
    {
        $this->encenderPlaces();
        Http::fake([self::PLACES.'/places/*' => Http::response([
            'location' => ['latitude' => 25.5401, 'longitude' => -103.4111],
            'addressComponents' => [
                ['longText' => '123', 'shortText' => '123', 'types' => ['street_number']],
                ['longText' => 'Avenida de prueba', 'shortText' => 'Av. de prueba', 'types' => ['route']],
                ['longText' => 'Colonia de prueba Torreón', 'shortText' => 'Col. de prueba', 'types' => ['sublocality_level_1', 'sublocality', 'political']],
                ['longText' => 'Torreón', 'shortText' => 'Torreón', 'types' => ['locality', 'political']],
                ['longText' => 'Coahuila de Zaragoza', 'shortText' => 'Coah.', 'types' => ['administrative_area_level_1', 'political']],
                ['longText' => 'México', 'shortText' => 'MX', 'types' => ['country', 'political']],
                ['longText' => '27000', 'shortText' => '27000', 'types' => ['postal_code']],
            ],
        ])]);

        $direccion = app(Autocompletado::class)->lugar('ChIJ-prueba-1', self::SESION);

        $this->assertEquals(new DireccionDelServicio(
            fuente: 'google',
            calle: 'Avenida de prueba',
            numeroExterior: '123',
            colonia: 'Colonia de prueba Torreón',
            codigoPostal: '27000',
            municipios: ['Torreón'],
            estado: 'Coahuila de Zaragoza',
            punto: new Punto(25.5401, -103.4111),
        ), $direccion);
        Http::assertSentCount(1);
        Http::assertSent(function (Request $peticion): bool {
            parse_str((string) parse_url($peticion->url(), PHP_URL_QUERY), $parametros);

            return $peticion->method() === 'GET'
                && str_starts_with($peticion->url(), self::PLACES.'/places/ChIJ-prueba-1?')
                && $parametros === ['sessionToken' => self::SESION, 'languageCode' => 'es']
                && $peticion->header('X-Goog-FieldMask') === ['addressComponents,location'];
        });
    }

    #[TestDox('direcciones-E22: un lugar que Google ya no conoce (404) no da dirección')]
    public function test_direcciones_e22_un_lugar_que_google_no_conoce(): void
    {
        $this->encenderPlaces();
        Http::fake([self::PLACES.'/places/*' => Http::response(['error' => ['code' => 404, 'status' => 'NOT_FOUND']], 404)]);

        $this->assertNull(app(Autocompletado::class)->lugar('ChIJ-viejo', self::SESION));
    }

    #[TestDox('direcciones-E23: si Google Places niega la llave, pasa su límite, falla o no hay red, el servicio no está disponible, y el mensaje no lleva la llave')]
    public function test_direcciones_e23_si_google_places_falla_no_esta_disponible(): void
    {
        $this->encenderPlaces();
        $respuestas = [
            'llave negada' => Http::response(['error' => ['code' => 403, 'status' => 'PERMISSION_DENIED']], 403),
            'límite' => Http::response(['error' => ['code' => 429, 'status' => 'RESOURCE_EXHAUSTED']], 429),
            'error 500' => Http::response('Error', 500),
            'sin red' => fn () => throw new ConnectionException('Sin red'),
        ];

        foreach ($respuestas as $caso => $respuesta) {
            Http::fake([self::PLACES.'/*' => $respuesta]);

            foreach (['sugerencias', 'lugar'] as $que) {
                try {
                    $que === 'sugerencias'
                        ? app(AutocompletadoDeGoogle::class)->sugerencias('Avenida', self::SESION, null)
                        : app(AutocompletadoDeGoogle::class)->lugar('ChIJ-prueba-1', self::SESION);
                    $this->fail("Con {$caso}, {$que} debió decir que el servicio no está disponible.");
                } catch (GeocodificacionNoDisponible $error) {
                    $this->assertStringNotContainsString(self::LLAVE_DE_PRUEBA, $error->getMessage(), $caso);
                }
            }
        }
    }

    #[TestDox('direcciones-E23: sin la llave de Places no se consulta a Google')]
    public function test_direcciones_e23_sin_llave_no_se_consulta_a_google(): void
    {
        Http::fake();

        $this->expectException(GeocodificacionNoDisponible::class);

        try {
            app(AutocompletadoDeGoogle::class)->sugerencias('Avenida', self::SESION, null);
        } finally {
            Http::assertNothingSent();
        }
    }

    private function encenderPlaces(): void
    {
        config(['services.google_places.activo' => true, 'services.google_places.llave' => self::LLAVE_DE_PRUEBA]);
    }

    /**
     * La respuesta real de Photon guardada en tests/Fixtures/openstreetmap/.
     *
     * @return array<string, mixed>
     */
    private function respuestaDePhoton(string $busqueda): array
    {
        return json_decode(
            (string) file_get_contents(base_path("tests/Fixtures/openstreetmap/photon-{$busqueda}.json")),
            true,
            flags: JSON_THROW_ON_ERROR,
        );
    }
}
