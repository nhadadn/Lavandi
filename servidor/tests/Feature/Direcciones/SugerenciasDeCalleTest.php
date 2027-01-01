<?php

namespace Tests\Feature\Direcciones;

use App\Direcciones\Autocompletado;
use App\Direcciones\DireccionDelServicio;
use App\Direcciones\LugarSugerido;
use App\Direcciones\Punto;
use App\Models\Direccion;
use App\Models\Lavanderia;
use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Testing\TestResponse;
use PHPUnit\Framework\Attributes\TestDox;
use Tests\Feature\Direcciones\Soporte\AutocompletadoSimulado;
use Tests\Feature\Direcciones\Soporte\CatalogoDePrueba;
use Tests\Feature\Direcciones\Soporte\DireccionesDePrueba;
use Tests\TestCase;

/**
 * Las sugerencias mientras se escribe la calle, como en las apps de viajes y de mapas (C-292; ADR-0009, adenda del
 * 2026-12-14 sobre las sugerencias al escribir): la lista bajo la calle, la sugerencia elegida con todas sus señas y su
 * punto, y la dirección escrita que se guarda con ese punto sin geocodificar. Aquí el servicio es el simulado; Photon y
 * Google se prueban en AutocompletadoTest.
 *
 * Escenarios: direcciones-E21, E22, E23 y E32 · Spec: openspec/changes/direcciones/specs/direcciones/spec.md · Tareas 3.2 y
 * 3.3. Y alta-lavanderias-E42, la dirección del negocio (openspec/changes/alta-de-lavanderias).
 */
class SugerenciasDeCalleTest extends TestCase
{
    use DireccionesDePrueba;
    use RefreshDatabase;

    private const LISTA = '/api/direcciones/sugerencias';

    private const ELEGIDA = '/api/direcciones/sugerencias/elegida';

    private const SESION = '6f1c2a9e-3b7d-4c5e-9a1f-2d8b7e4c6a10';

    private Usuario $cuenta;

    protected function setUp(): void
    {
        parent::setUp();

        CatalogoDePrueba::territorio();
        $this->cuenta = $this->cuentaDeUsuario();
        Http::preventStrayRequests();
    }

    #[TestDox('direcciones-E21: mientras escribe la calle, la lista trae hasta cinco sugerencias del territorio, cada una con su colonia, su municipio y su código postal del catálogo, y la fuente para la atribución')]
    public function test_direcciones_e21_la_lista_de_sugerencias_del_territorio(): void
    {
        $simulado = $this->simular([
            $this->enTorreon('W1', 'Avenida de prueba', 'Colonia de prueba Torreón', null),
            // Fuera del territorio: Matamoros, Tamaulipas, y Saltillo, Coahuila.
            new LugarSugerido('W2', 'Avenida de prueba', direccion: new DireccionDelServicio(
                fuente: 'openstreetmap', calle: 'Avenida de prueba', municipios: ['Matamoros'], estado: 'Tamaulipas',
            )),
            new LugarSugerido('W3', 'Avenida de prueba', direccion: new DireccionDelServicio(
                fuente: 'openstreetmap', calle: 'Avenida de prueba', municipios: ['Saltillo'], estado: 'Coahuila',
            )),
            // La misma calle, con lo mismo debajo: sale una vez.
            $this->enTorreon('W4', 'Avenida de prueba', 'Colonia de prueba Torreón', null),
            $this->enTorreon('W5', 'Avenida de prueba', null, '27440'),
            $this->enTorreon('W6', 'Calle 2', null, null),
            $this->enTorreon('W7', 'Calle 3', null, null),
            $this->enTorreon('W8', 'Calle 4', null, null),
            $this->enTorreon('W9', 'Calle 5', null, null),
        ]);

        $this->pedirLista('Avenida de pru')
            ->assertOk()
            ->assertExactJson([
                'activo' => true,
                'fuente' => 'openstreetmap',
                'sugerencias' => [
                    ['id_lugar' => 'W1', 'principal' => 'Avenida de prueba', 'secundario' => 'Colonia de prueba Torreón, Torreón, 27000'],
                    ['id_lugar' => 'W5', 'principal' => 'Avenida de prueba', 'secundario' => 'Torreón, 27440'],
                    ['id_lugar' => 'W6', 'principal' => 'Calle 2', 'secundario' => 'Torreón'],
                    ['id_lugar' => 'W7', 'principal' => 'Calle 3', 'secundario' => 'Torreón'],
                    ['id_lugar' => 'W8', 'principal' => 'Calle 4', 'secundario' => 'Torreón'],
                ],
            ]);

        $this->assertSame([['texto' => 'Avenida de pru', 'sesion' => self::SESION, 'cerca' => null]], $simulado->consultas);
    }

    #[TestDox('direcciones-E21: con la lavandería del pedido, el servicio ordena primero lo cercano a ella')]
    public function test_direcciones_e21_la_lavanderia_del_pedido_ordena_lo_cercano(): void
    {
        $simulado = $this->simular([]);
        $lavanderia = Lavanderia::factory()->create(['ubicacion' => ['latitud' => 25.5428, 'longitud' => -103.4068]]);

        $this->pedirLista('Avenida', ['lavanderia' => $lavanderia->id_publico])->assertOk();
        // Una que el usuario no ve, o que no existe, no ordena nada: las sugerencias salen igual.
        $this->pedirLista('Avenida', ['lavanderia' => Lavanderia::factory()->suspendida()->create()->id_publico])->assertOk();

        $this->assertEqualsWithDelta(25.5428, $simulado->consultas[0]['cerca']?->latitud, 0.000001);
        $this->assertEqualsWithDelta(-103.4068, $simulado->consultas[0]['cerca']?->longitud, 0.000001);
        $this->assertNull($simulado->consultas[1]['cerca']);
    }

    #[TestDox('direcciones-E32: sin un punto cercano, primero una calle de cada ciudad de La Laguna y de Durango, luego las demás de esas ciudades y al final los otros municipios del territorio')]
    public function test_direcciones_e32_primero_la_laguna_y_durango(): void
    {
        CatalogoDePrueba::municipio('10023', 'Pueblo Nuevo', 'Durango');
        $this->simular([
            $this->en('Pueblo Nuevo', 'Durango', 'W1', 'Hidalgo'),
            $this->en('Durango', 'Durango', 'W2', 'Calle Miguel Hidalgo'),
            $this->en('Durango', 'Durango', 'W3', 'Prolongación Hidalgo'),
            $this->en('Torreón', 'Coahuila', 'W4', 'Avenida Hidalgo'),
            $this->en('Gómez Palacio', 'Durango', 'W5', 'Avenida Hidalgo'),
        ]);

        $this->pedirLista('hidalgo')->assertOk()->assertJsonPath('sugerencias.*.id_lugar', ['W2', 'W4', 'W5', 'W3', 'W1']);
    }

    #[TestDox('direcciones-E32: una calle que no lleva lo escrito no se adelanta por ser de otra ciudad')]
    public function test_direcciones_e32_no_adelanta_lo_que_no_coincide(): void
    {
        $this->simular([
            $this->en('Torreón', 'Coahuila', 'W1', 'Calzada Cristóbal Colón'),
            $this->en('Torreón', 'Coahuila', 'W2', 'Prolongación Calzada Colón'),
            $this->en('Matamoros', 'Coahuila', 'W3', 'Calzada Coahuila'),
        ]);

        $this->pedirLista('calzada colon 120')->assertOk()->assertJsonPath('sugerencias.*.id_lugar', ['W1', 'W2', 'W3']);
    }

    #[TestDox('direcciones-E32: las abreviaturas, los signos y el número de la casa no cambian el orden')]
    public function test_direcciones_e32_con_abreviaturas_y_numero(): void
    {
        $this->simular([
            $this->en('Lerdo', 'Durango', 'W1', 'Avenida Hidalgo'),
            $this->en('Lerdo', 'Durango', 'W2', 'Avenida Miguel Hidalgo'),
            $this->en('Torreón', 'Coahuila', 'W3', 'Avenida Hidalgo'),
        ]);
        CatalogoDePrueba::municipio('10012', 'Lerdo', 'Durango');

        foreach (['Av. Hidalgo', 'av hidalgo #120', 'Avenida Hidalgo, 120-A', 'avenida hidalgo 120 b'] as $texto) {
            $this->pedirLista($texto)->assertOk()->assertJsonPath('sugerencias.*.id_lugar', ['W1', 'W3', 'W2']);
        }
    }

    #[TestDox('direcciones-E32: "Blvd." es un bulevar, y uno de otra calle no se adelanta')]
    public function test_direcciones_e32_blvd_es_boulevard(): void
    {
        $this->simular([
            $this->en('Torreón', 'Coahuila', 'W1', 'Boulevard Independencia'),
            $this->en('Torreón', 'Coahuila', 'W2', 'Prolongación Boulevard Independencia'),
            $this->en('Durango', 'Durango', 'W3', 'Avenida Independencia'),
            $this->en('Gómez Palacio', 'Durango', 'W4', 'Boulevard Independencia'),
        ]);

        $this->pedirLista('Blvd. Independencia 300')
            ->assertOk()
            ->assertJsonPath('sugerencias.*.id_lugar', ['W1', 'W4', 'W2', 'W3']);
    }

    #[TestDox('direcciones-E32: con la lavandería del pedido manda lo cercano, no la ciudad')]
    public function test_direcciones_e32_con_un_punto_cercano_no_cambia_el_orden(): void
    {
        $lavanderia = Lavanderia::factory()->create(['ubicacion' => ['latitud' => 25.5428, 'longitud' => -103.4068]]);
        $this->simular([
            $this->en('Torreón', 'Coahuila', 'W1', 'Calzada Colón'),
            $this->en('Torreón', 'Coahuila', 'W2', 'Prolongación Calzada Colón'),
            $this->en('Gómez Palacio', 'Durango', 'W3', 'Calzada Colón'),
        ]);

        $this->pedirLista('calzada colon', ['lavanderia' => $lavanderia->id_publico])
            ->assertOk()
            ->assertJsonPath('sugerencias.*.id_lugar', ['W1', 'W2', 'W3']);
    }

    #[TestDox('alta-lavanderias-E42: la cuenta de socio lavandería recibe las mismas sugerencias y la elegida con sus señas, para la dirección de su negocio; un repartidor y la administración, no')]
    public function test_alta_lavanderias_e42_la_lavanderia_recibe_sugerencias(): void
    {
        $simulado = $this->simular([$this->enTorreon('W1', 'Avenida de prueba', 'Colonia de prueba Torreón', null)]);
        $this->cuenta = Usuario::factory()->conRol(Rol::LAVANDERIA)->create();

        $this->pedirLista('Avenida')
            ->assertOk()
            ->assertJsonPath('sugerencias.0.secundario', 'Colonia de prueba Torreón, Torreón, 27000');
        $this->pedirElegida('W1')
            ->assertOk()
            ->assertJsonPath('sugerencia.codigo_postal', '27000')
            ->assertJsonPath('sugerencia.municipio.codigo', CatalogoDePrueba::TORREON);

        foreach ([Rol::REPARTIDOR, Rol::ADMINISTRACION] as $rol) {
            $this->cuenta = Usuario::factory()->conRol($rol)->create();
            $this->pedirLista('Avenida')->assertForbidden();
            $this->pedirElegida('W1')->assertForbidden();
        }

        $this->assertCount(1, $simulado->consultas);
    }

    #[TestDox('direcciones-E21: una sugerencia de Google, que solo trae su texto, sale con su texto secundario')]
    public function test_direcciones_e21_una_sugerencia_de_google_sale_con_su_texto(): void
    {
        $this->simular([new LugarSugerido('ChIJ-1', 'Avenida de prueba 123', 'Torreón, Coah., México')], fuente: 'google');

        $this->pedirLista('Avenida')->assertExactJson([
            'activo' => true,
            'fuente' => 'google',
            'sugerencias' => [['id_lugar' => 'ChIJ-1', 'principal' => 'Avenida de prueba 123', 'secundario' => 'Torreón, Coah., México']],
        ]);
    }

    #[TestDox('direcciones-E23: sin ningún servicio en el entorno, responde que está apagado, sin consultar nada')]
    public function test_direcciones_e23_sin_servicio_responde_apagado(): void
    {
        $simulado = $this->simular([], fuente: null);

        $this->pedirLista('Avenida')->assertOk()->assertExactJson(['activo' => false, 'fuente' => null, 'sugerencias' => []]);

        $this->assertSame([], $simulado->consultas);
    }

    #[TestDox('direcciones-E23: si el servicio no responde, la lista viene vacía, sin error, y queda una advertencia en el registro')]
    public function test_direcciones_e23_si_el_servicio_no_responde_la_lista_viene_vacia(): void
    {
        Log::spy();
        $this->app->instance(Autocompletado::class, new AutocompletadoSimulado(disponible: false));

        $this->pedirLista('Avenida')->assertOk()->assertExactJson(['activo' => true, 'fuente' => 'openstreetmap', 'sugerencias' => []]);

        Log::shouldHaveReceived('warning')->once();
    }

    #[TestDox('direcciones-E21: con menos de tres letras o sin sesión responde 422 y no consulta el servicio; sin sesión de la cuenta, 401')]
    public function test_direcciones_e21_lo_que_no_es_valido_no_consulta(): void
    {
        $simulado = $this->simular([]);

        $this->comoCuenta($this->cuenta)->getJson(self::LISTA.'?texto=Av&sesion='.self::SESION)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['texto' => 'Escribe al menos tres letras.']);
        $this->comoCuenta($this->cuenta)->getJson(self::LISTA.'?texto=Avenida&sesion=no-es-uuid')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['sesion' => 'La sesión de la dirección no es válida.']);
        $this->comoCuenta($this->cuenta)->getJson(self::ELEGIDA.'?id_lugar=W%201&sesion='.self::SESION)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['id_lugar' => 'La sugerencia elegida no es válida.']);
        $this->app['auth']->forgetGuards();
        $this->withoutToken()->getJson(self::LISTA.'?texto=Avenida&sesion='.self::SESION)->assertUnauthorized();

        $this->assertSame([], $simulado->consultas);
    }

    #[TestDox('direcciones-E21: una cuenta pide hasta 30 por minuto entre la lista y la elegida; la 31 responde 429 sin consultar el servicio')]
    public function test_direcciones_e21_el_limite_es_por_cuenta(): void
    {
        $simulado = $this->simular([]);

        for ($vez = 1; $vez <= 29; $vez++) {
            $this->pedirLista("Avenida {$vez}")->assertOk();
        }
        $this->pedirElegida('W1')->assertOk();

        $this->pedirLista('Avenida 31')->assertTooManyRequests();
        $this->assertCount(29, $simulado->consultas);
    }

    #[TestDox('direcciones-E22: elegir una sugerencia que la lista trajo completa da todas sus señas y su punto, empatadas con el catálogo, sin otra consulta')]
    public function test_direcciones_e22_elegir_una_sugerencia_completa(): void
    {
        $simulado = $this->simular([$this->enTorreon('W1', 'Avenida de prueba', 'Col. de prueba Torreón', null, numero: '123')]);
        $this->pedirLista('Avenida')->assertOk();

        $this->pedirElegida('W1')
            ->assertOk()
            ->assertExactJson(['sugerencia' => [
                'calle' => 'Avenida de prueba',
                'numero_exterior' => '123',
                'colonia' => 'Colonia de prueba Torreón',
                'codigo_postal' => '27000',
                'municipio' => [
                    'codigo' => CatalogoDePrueba::TORREON,
                    'nombre' => 'Torreón',
                    'estado' => ['codigo' => '05', 'nombre' => 'Coahuila de Zaragoza'],
                ],
                'latitud' => 25.5428,
                'longitud' => -103.4068,
                'fuente' => 'openstreetmap',
            ]]);

        $this->assertSame([], $simulado->lugaresPedidos);
    }

    #[TestDox('direcciones-E22: elegir una sugerencia de Google pide su detalle una sola vez por lugar y sesión, con el mismo token')]
    public function test_direcciones_e22_elegir_una_sugerencia_de_google(): void
    {
        $simulado = $this->simular([], lugar: $this->direccionEnTorreon('Avenida de prueba', null, null), fuente: 'google');

        $this->pedirElegida('ChIJ-1')->assertOk()->assertJsonPath('sugerencia.calle', 'Avenida de prueba');
        $this->pedirElegida('ChIJ-1')->assertOk()->assertJsonPath('sugerencia.latitud', 25.5428);

        $this->assertSame([['id_lugar' => 'ChIJ-1', 'sesion' => self::SESION]], $simulado->lugaresPedidos);
    }

    #[TestDox('direcciones-E23: si el lugar elegido ya no existe o el servicio no responde, la sugerencia viene vacía')]
    public function test_direcciones_e23_un_lugar_que_no_se_encuentra_viene_vacio(): void
    {
        $this->simular([], lugar: null);
        $this->pedirElegida('W404')->assertOk()->assertJsonPath('sugerencia.fuente', null);

        $this->app->instance(Autocompletado::class, new AutocompletadoSimulado(disponible: false));
        $this->pedirElegida('W405')->assertOk()->assertJsonPath('sugerencia.calle', null);
    }

    #[TestDox('direcciones-E22: la dirección escrita con la sugerencia elegida se guarda con su punto, sin geocodificar')]
    public function test_direcciones_e22_guardar_con_el_lugar_elegido_no_geocodifica(): void
    {
        $geocodificacion = $this->simularGeocodificacion();
        $this->simular([$this->enTorreon('W1', 'Avenida de prueba', null, null)]);
        $this->pedirLista('Avenida')->assertOk();
        $this->pedirElegida('W1')->assertOk();

        $guardada = $this->guardar(['lugar' => ['id_lugar' => 'W1', 'sesion' => self::SESION]])->assertCreated();

        $this->assertSame([], $geocodificacion->consultas);
        $this->assertEqualsWithDelta(
            ['latitud' => 25.5428, 'longitud' => -103.4068],
            $this->puntoGuardado($guardada->json('direccion.id_publico')),
            0.000001,
        );
    }

    #[TestDox('direcciones-E22: si el lugar no es de la cuenta, de esa sesión o de ese municipio, la dirección se geocodifica como siempre')]
    public function test_direcciones_e22_un_lugar_ajeno_o_de_otro_municipio_se_geocodifica(): void
    {
        $this->simular([$this->enTorreon('W1', 'Avenida de prueba', null, null)]);
        $this->pedirLista('Avenida')->assertOk();
        $otraCuenta = $this->cuentaDeUsuario();

        $casos = [
            'otra sesión' => [$this->cuenta, ['id_lugar' => 'W1', 'sesion' => '11111111-2222-4333-8444-555555555555'], CatalogoDePrueba::TORREON],
            'otro lugar' => [$this->cuenta, ['id_lugar' => 'W9', 'sesion' => self::SESION], CatalogoDePrueba::TORREON],
            'otra cuenta' => [$otraCuenta, ['id_lugar' => 'W1', 'sesion' => self::SESION], CatalogoDePrueba::TORREON],
            'otro municipio' => [$this->cuenta, ['id_lugar' => 'W1', 'sesion' => self::SESION], CatalogoDePrueba::DURANGO],
        ];

        foreach ($casos as $caso => [$cuenta, $lugar, $municipio]) {
            $geocodificacion = $this->simularGeocodificacion();

            $this->comoCuenta($cuenta)
                ->postJson('/api/direcciones', $this->direccionEscrita(['municipio' => $municipio, 'lugar' => $lugar]))
                ->assertCreated();

            $this->assertCount(1, $geocodificacion->consultas, $caso);
        }
    }

    #[TestDox('direcciones-E22: una dirección del mapa no lleva sugerencia elegida, y una sugerencia sin su sesión no es válida; ninguna se guarda')]
    public function test_direcciones_e22_el_lugar_solo_va_en_la_escrita(): void
    {
        $this->simularGeocodificacion();

        $this->comoCuenta($this->cuenta)->postJson('/api/direcciones', [
            'origen' => 'mapa',
            'latitud' => 25.5428,
            'longitud' => -103.4068,
            'colonia' => 'Colonia de prueba',
            'lugar' => ['id_lugar' => 'W1', 'sesion' => self::SESION],
        ])->assertUnprocessable()->assertJsonValidationErrors(['lugar' => 'Una dirección del mapa no lleva sugerencia elegida.']);

        $this->guardar(['lugar' => ['id_lugar' => 'W1']])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['lugar.sesion' => 'Falta la sesión de la dirección.']);

        $this->assertSame(0, Direccion::query()->count());
    }

    /**
     * @param  list<LugarSugerido>  $sugerencias
     */
    private function simular(array $sugerencias, ?DireccionDelServicio $lugar = null, ?string $fuente = 'openstreetmap'): AutocompletadoSimulado
    {
        $simulado = new AutocompletadoSimulado($sugerencias, $lugar, $fuente);
        $this->app->instance(Autocompletado::class, $simulado);

        return $simulado;
    }

    private function enTorreon(string $id, string $calle, ?string $colonia, ?string $codigoPostal, ?string $numero = null): LugarSugerido
    {
        return new LugarSugerido($id, $calle, direccion: $this->direccionEnTorreon($calle, $colonia, $codigoPostal, $numero));
    }

    private function en(string $municipio, string $estado, string $id, string $calle): LugarSugerido
    {
        return new LugarSugerido($id, $calle, direccion: new DireccionDelServicio(
            fuente: 'openstreetmap', calle: $calle, municipios: [$municipio], estado: $estado,
        ));
    }

    private function direccionEnTorreon(string $calle, ?string $colonia, ?string $codigoPostal, ?string $numero = null): DireccionDelServicio
    {
        return new DireccionDelServicio(
            fuente: 'openstreetmap',
            calle: $calle,
            numeroExterior: $numero,
            colonia: $colonia,
            codigoPostal: $codigoPostal,
            municipios: ['Torreón'],
            estado: 'Coahuila',
            punto: new Punto(25.5428, -103.4068),
        );
    }

    /**
     * @param  array<string, string>  $mas
     */
    private function pedirLista(string $texto, array $mas = []): TestResponse
    {
        return $this->comoCuenta($this->cuenta)
            ->getJson(self::LISTA.'?'.http_build_query(['texto' => $texto, 'sesion' => self::SESION, ...$mas]));
    }

    private function pedirElegida(string $idLugar): TestResponse
    {
        return $this->comoCuenta($this->cuenta)
            ->getJson(self::ELEGIDA.'?'.http_build_query(['id_lugar' => $idLugar, 'sesion' => self::SESION]));
    }

    /**
     * La dirección escrita en Torreón, con lo que se pase encima.
     *
     * @param  array<string, mixed>  $datos
     */
    private function guardar(array $datos): TestResponse
    {
        return $this->comoCuenta($this->cuenta)->postJson('/api/direcciones', $this->direccionEscrita([
            'calle' => 'Avenida de prueba',
            'municipio' => CatalogoDePrueba::TORREON,
            ...$datos,
        ]));
    }
}
