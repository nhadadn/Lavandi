<?php

namespace Tests\Feature\Administracion\Soporte;

use Illuminate\Support\Facades\DB;

/**
 * Las pruebas de las reglas de las comisiones parten de la tabla vacía, como antes de que la migración sembrara el
 * global de fábrica (20 %, C-258; hallazgo M10 de la auditoría del 2026-12-07). El de fábrica lo prueba
 * Tests\Feature\Administracion\ComisionDeFabricaTest.
 */
trait SinLaComisionDeFabrica
{
    protected function quitarLaComisionDeFabrica(): void
    {
        DB::table('comisiones')->delete();
    }
}
