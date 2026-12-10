<?php

namespace Database\Factories;

use App\Models\EnvioFormulario;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Los envíos de los formularios de las pruebas: inventados, nunca de una persona real. Nacen del formulario de contacto y
 * sin atender, como en la base; interes() los hace del de interés de lavanderías y atendido() los marca.
 *
 *     EnvioFormulario::factory()->interes()->create(['nombre' => 'Persona de prueba']);
 *
 * @extends Factory<EnvioFormulario>
 */
class EnvioFormularioFactory extends Factory
{
    protected $model = EnvioFormulario::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $numero = fake()->unique()->numberBetween(1, 999999);

        return [
            'formulario' => EnvioFormulario::CONTACTO,
            'nombre' => "Persona de prueba {$numero}",
            'correo' => "persona.de.prueba.{$numero}@ejemplo.test",
            'lavanderia' => null,
            'mensaje' => "Mensaje de prueba {$numero}.",
        ];
    }

    public function interes(): static
    {
        return $this->state(fn (array $atributos): array => [
            'formulario' => EnvioFormulario::INTERES,
            'lavanderia' => 'Lavandería de prueba',
            'mensaje' => null,
        ]);
    }

    public function atendido(): static
    {
        return $this->state(['atendido_en' => now()]);
    }
}
