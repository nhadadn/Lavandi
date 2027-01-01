<?php

namespace Tests\Feature\Cercanas;

use App\Models\Lavanderia;
use App\Models\Plaza;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\TestDox;
use Tests\Feature\PerfilLavanderia\Soporte\DiscoLocalDeFotos;
use Tests\Feature\PerfilLavanderia\Soporte\LavanderiasDePrueba;
use Tests\Feature\Plazas\Soporte\PlazasDePrueba;
use Tests\TestCase;

/**
 * La foto principal de cada lavandería en la consulta de cercanas, para su tarjeta en la pantalla principal: con URL
 * firmada que vence, como las del perfil (NSV-2026-001-v8.pdf:16:ANEXO A, Sección A.3, Módulo A #3 y #5; ADR-0006;
 * C-362).
 *
 * Usan el disco local privado de desarrollo (fotos_local), que firma como el de producción: el falso no firma.
 *
 * Escenario: cercanas-E29 · Spec: openspec/changes/lavanderias-cercanas/specs/cercanas/spec.md
 */
class FotoPrincipalTest extends TestCase
{
    use DiscoLocalDeFotos;
    use LavanderiasDePrueba;
    use PlazasDePrueba;
    use RefreshDatabase;

    private const DIRECCION = '/api/lavanderias/cercanas';

    /** El punto de la consulta, dentro de la zona de prueba 1 Centro. */
    private const PUNTO = ['latitud' => 10.5, 'longitud' => -119.5];

    #[TestDox('cercanas-E29: cada lavandería trae su foto principal, la de menor orden, con URL firmada que vence')]
    public function test_cercanas_e29_cada_lavanderia_trae_su_foto_principal_firmada(): void
    {
        $disco = $this->usarDiscoLocalDeFotos();
        config(['fotos.vigencia_minutos' => 15]);
        $this->travelTo(CarbonImmutable::parse('2026-12-29 18:00:00', 'UTC'));

        $lavanderia = Lavanderia::factory()->en($this->plazaConZona(), latitud: 10.5, longitud: -119.5)->create();
        foreach ([2, 1, 3] as $orden) {
            $ruta = "lavanderias/{$lavanderia->id_publico}/foto-{$orden}.jpg";
            $disco->put($ruta, "contenido de prueba de la foto {$orden}");
            $lavanderia->fotos()->create(['ruta' => $ruta, 'orden' => $orden]);
        }

        $foto = $this->pedirComoUsuario(self::DIRECCION, self::PUNTO)->assertOk()->json('lavanderias.0.foto');

        // Solo la URL y su vencimiento: ni la ruta ni la llave de la foto.
        $this->assertSame(['url', 'vence_en'], array_keys($foto));
        $this->assertSame('2026-12-29T18:15:00Z', $foto['vence_en']);
        $this->assertStringContainsString('signature=', $foto['url']);
        $this->assertSame('contenido de prueba de la foto 1', $this->get($foto['url'])->assertOk()->streamedContent());
        $this->get(strtok($foto['url'], '?'))->assertForbidden();
    }

    #[TestDox('cercanas-E29: una lavandería sin fotos trae la foto en null, sin quitarla de la lista')]
    public function test_cercanas_e29_sin_fotos_la_foto_va_en_null(): void
    {
        $this->usarDiscoLocalDeFotos();
        Lavanderia::factory()->en($this->plazaConZona(), latitud: 10.5, longitud: -119.5)->create();

        $lavanderias = $this->pedirComoUsuario(self::DIRECCION, self::PUNTO)->assertOk()->json('lavanderias');

        $this->assertCount(1, $lavanderias);
        $this->assertArrayHasKey('foto', $lavanderias[0]);
        $this->assertNull($lavanderias[0]['foto']);
    }

    #[TestDox('cercanas-E29: traer las fotos no suma una consulta a la base por cada lavandería')]
    public function test_cercanas_e29_las_fotos_no_suman_una_consulta_por_lavanderia(): void
    {
        $this->usarDiscoLocalDeFotos();
        $plaza = $this->plazaConZona();
        $crear = function () use ($plaza): void {
            $lavanderia = Lavanderia::factory()->en($plaza, latitud: 10.5, longitud: -119.5)->create();
            $lavanderia->fotos()->create(['ruta' => "lavanderias/{$lavanderia->id_publico}/foto-1.jpg", 'orden' => 1]);
        };
        $contar = function (int $lavanderias): int {
            DB::flushQueryLog();
            DB::enableQueryLog();
            $this->pedirComoUsuario(self::DIRECCION, self::PUNTO)->assertOk()->assertJsonCount($lavanderias, 'lavanderias');

            return count(DB::getQueryLog());
        };

        $crear();
        $conUna = $contar(1);
        $crear();
        $crear();

        $this->assertSame($conUna, $contar(3));
    }

    /**
     * Una plaza de prueba con una zona que contiene el punto de la consulta.
     */
    private function plazaConZona(): Plaza
    {
        $plaza = $this->plazaDePrueba();
        $this->zonaDePrueba($plaza, 'Centro', $this->cuadrado(-120.0, 10.0));

        return $plaza;
    }
}
