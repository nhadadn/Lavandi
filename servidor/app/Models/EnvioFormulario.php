<?php

namespace App\Models;

use Database\Factories\EnvioFormularioFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Support\Carbon;

/**
 * Un envío entregado de un formulario de la portada, el de interés de lavanderías o el de contacto
 * (NSV-2026-001-v8.pdf:15:ANEXO A, Sección A.2, secciones 5 y 11), guardado para verlo en el panel además de mandarlo por
 * correo (C-269; landing-E27). Lo guarda App\Http\Controllers\FormularioDeLaPortadaController; la administración lo
 * lee, lo marca atendido y lo borra en el panel (App\Filament\Resources\EnviosFormulario\EnvioFormularioResource;
 * landing-E31 a E34). Nadie lo edita.
 *
 * Sin plaza: la portada es una para todo el sitio (openspec/changes/landing/design.md, "Tablas y migración").
 *
 * @property string $formulario
 * @property string $nombre
 * @property string $correo
 * @property string|null $lavanderia
 * @property string|null $mensaje
 * @property Carbon|null $atendido_en
 * @property Carbon|null $created_at
 */
class EnvioFormulario extends Modelo
{
    /** @use HasFactory<EnvioFormularioFactory> */
    use HasFactory;

    /** El formulario de interés de lavanderías, de "Lavanderías partner". */
    public const INTERES = 'interes';

    /** El formulario de contacto, de "Contacto & Soporte". */
    public const CONTACTO = 'contacto';

    protected $table = 'envios_formulario';

    protected $primaryKey = 'id_envios_formulario';

    /** Lo que se escribió y de qué formulario viene. atendido_en no: solo lo pone marcarComoAtendido(). */
    protected $fillable = ['formulario', 'nombre', 'correo', 'lavanderia', 'mensaje'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'atendido_en' => 'datetime',
        ];
    }

    public function estaAtendido(): bool
    {
        return $this->atendido_en !== null;
    }

    /**
     * Lo marca atendido ahora (landing-E32). Uno que ya lo estaba conserva su fecha. Lo que se escribió no cambia.
     */
    public function marcarComoAtendido(): void
    {
        if ($this->estaAtendido()) {
            return;
        }

        $this->forceFill(['atendido_en' => now()])->save();
    }
}
