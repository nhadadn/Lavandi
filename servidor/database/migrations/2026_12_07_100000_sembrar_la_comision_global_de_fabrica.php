<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * El porcentaje de comisión global de fábrica: 20 %, que la administración cambia como cualquier otro (C-258, "la
 * comision queda colocada en un 20% definido (obviamente mutable pero inicial ya predeterminado sera el 20%)"; hallazgo
 * M10 de la auditoría del 2026-12-07; NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3, Módulo D #5).
 *
 * - Solo si todavía no hay ninguna global: no reemplaza la que ya capturó la administración.
 * - Rige desde el inicio del calendario del contrato (NSV-2026-001-v8.pdf:5:Cláusula II), antes de cualquier pedido,
 *   para que ninguno quede sin global. Es una decisión técnica: desde cuándo aplica un cambio sigue en DD-020.
 * - Solo el porcentaje: sobre qué se calcula la comisión de un pedido sigue abierto (DD-020) y no se calcula.
 *
 * Solo datos: no cambia ninguna tabla.
 */
return new class extends Migration
{
    /** El porcentaje de fábrica (C-258). */
    private const PORCENTAJE = '20.00';

    /** Desde cuándo rige: el inicio del calendario del contrato. */
    private const VIGENTE_DESDE = '2026-09-07 00:00:00+00';

    public function up(): void
    {
        if (DB::table('comisiones')->whereNull('id_lavanderias')->exists()) {
            return;
        }

        $ahora = now();

        DB::table('comisiones')->insert([
            'id_plazas' => null,
            'id_lavanderias' => null,
            'porcentaje' => self::PORCENTAJE,
            'vigente_desde' => self::VIGENTE_DESDE,
            'vigente_hasta' => null,
            'created_at' => $ahora,
            'updated_at' => $ahora,
        ]);
    }

    /**
     * Quita la de fábrica solo si nadie la cambió: sigue abierta, con su porcentaje y su inicio.
     */
    public function down(): void
    {
        DB::table('comisiones')
            ->whereNull('id_lavanderias')
            ->whereNull('vigente_hasta')
            ->where('porcentaje', self::PORCENTAJE)
            ->where('vigente_desde', self::VIGENTE_DESDE)
            ->delete();
    }
};
