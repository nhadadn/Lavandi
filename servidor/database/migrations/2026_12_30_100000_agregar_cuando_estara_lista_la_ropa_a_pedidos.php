<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * El día y la hora en que la lavandería dijo, al aceptar el pedido, que estará lista la ropa (pedidos-lavanderia-E24;
 * Orden de Cambio 3, punto I; vault/arquitectura/modelo-de-datos.md, fila de pedidos):
 *
 * - estara_lista_en: el instante, en UTC como toda fecha que se guarda. Vacía mientras la lavandería no acepta.
 *
 * Los pedidos aceptados antes de este cambio se quedan sin ella: no se inventa una hora que nadie prometió
 * (pedidos-lavanderia-E28). Opcional y hacia adelante, como pide ADR-0016, regla 9.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pedidos', function (Blueprint $tabla) {
            $tabla->timestampTz('estara_lista_en')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('pedidos', function (Blueprint $tabla) {
            $tabla->dropColumn('estara_lista_en');
        });
    }
};
