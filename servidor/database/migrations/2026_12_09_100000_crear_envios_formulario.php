<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * La tercera tabla de landing: envios_formulario (openspec/changes/landing/design.md, "Tablas y migración", tarea 5.4;
 * ADR-0016). Entra a vault/arquitectura/modelo-de-datos.md, sección "Landing", desde la sesión principal.
 *
 * Cada envío entregado de los formularios de la portada, el de interés de lavanderías y el de contacto
 * (NSV-2026-001-v8.pdf:15:ANEXO A, Sección A.2, secciones 5 y 11), guardado para verlo en el panel además de mandarlo por
 * correo: lo decidió Arthur (C-269). Lleva el formulario del que viene, lo que se escribió en cada campo y cuándo lo
 * marcó atendido la administración; created_at es cuándo llegó.
 *
 * - Una columna por campo, no un jsonb: cada campo es un dato con su regla (ADR-0016, tercera forma normal). El nombre y
 *   el correo son de los dos formularios; la lavandería, solo del de interés, y el mensaje, solo del de contacto, y un
 *   CHECK lo cuida. Si DD-119 cambia los campos, entra una columna opcional y se ajusta el CHECK.
 * - Los largos son los de la validación (App\Http\Requests\FormularioDeInteresRequest y FormularioDeContactoRequest).
 * - Sin id_plazas: la portada es una para todo el sitio, y la tabla está en la lista sin_plaza de config/modelo.php
 *   (modelo-E05). Sin el trigger impedir_cambio(): se marca atendido y se borra desde el panel. Sin borrado suave.
 * - Nace vacía.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('envios_formulario', function (Blueprint $tabla) {
            $tabla->id('id_envios_formulario');
            $tabla->string('formulario');
            $tabla->string('nombre');
            $tabla->string('correo');
            $tabla->string('lavanderia')->nullable();
            $tabla->text('mensaje')->nullable();
            $tabla->timestampTz('atendido_en')->nullable();
            $tabla->timestampsTz();
            $tabla->index('created_at');
        });

        DB::statement("alter table envios_formulario add constraint envios_formulario_formulario_check check (formulario in ('interes', 'contacto'))");
        DB::statement("alter table envios_formulario add constraint envios_formulario_nombre_check check (btrim(nombre) <> '')");
        DB::statement("alter table envios_formulario add constraint envios_formulario_correo_check check (btrim(correo) <> '')");
        // Con coalesce, porque un CHECK que da null pasa: sin él, el de interés entraría sin lavandería.
        DB::statement(<<<'SQL'
            alter table envios_formulario add constraint envios_formulario_campos_check check (
                (formulario = 'interes' and coalesce(btrim(lavanderia), '') <> '' and mensaje is null)
                or (formulario = 'contacto' and coalesce(btrim(mensaje), '') <> '' and lavanderia is null)
            )
            SQL);
    }

    /**
     * Solo hacia adelante (ADR-0016, regla 9).
     */
    public function down(): void
    {
        //
    }
};
