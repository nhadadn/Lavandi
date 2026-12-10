<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Vuelve a admitir el tipo 'recoleccion' en el CHECK de evidencias.tipo (ADR-0016, regla 9: hacia adelante, sin editar
 * la migración que lo quitó, 2026_11_26_300000_quitar_del_esquema_lo_que_no_tiene_respaldo, que alguien ya pudo correr).
 *
 * Ya tiene respaldo: Arthur pidió el 2026-12-07 fotos al recolectar, solo con la cámara, guardadas antes de que el pedido
 * pase a Recolectado, primero del repartidor (C-257, acta-2026-12-07-stripe-y-papeles.md; repartidor-E32 a E36) y luego
 * también de la lavandería (C-263, que cierra DD-110; estados-E25 y E26). Las filas que ya existen son de entrega y
 * cumplen el CHECK nuevo, que es más amplio.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('alter table evidencias drop constraint evidencias_tipo_check');
        DB::statement("alter table evidencias add constraint evidencias_tipo_check check (tipo in ('recoleccion', 'entrega'))");
    }

    /**
     * Solo hacia adelante (ADR-0016, regla 9).
     */
    public function down(): void
    {
        //
    }
};
