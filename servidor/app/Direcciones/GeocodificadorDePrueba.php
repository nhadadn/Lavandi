<?php

namespace App\Direcciones;

use App\Models\Municipio;

/**
 * La geocodificación de prueba (direcciones-E15): sin la llave de Google y fuera de producción, una dirección escrita en
 * el municipio de Durango cae dentro de la zona de la plaza de prueba de Durango (plazas-E16), una de Torreón, Gómez
 * Palacio, Lerdo o Matamoros, en la de La Laguna (C-359), y cualquier otra no se encuentra, como en direcciones-E03.
 * Sirve para probar desde un teléfono o el emulador mientras no existan las llaves de prueba (DD-072).
 *
 * Decide por la clave del municipio en el catálogo, no por el texto (openspec/changes/direcciones/design.md, decisión
 * 10): "Canatlán, Durango" no se encuentra.
 *
 * El punto no es real: sale del centro de la ciudad más un desplazamiento que depende solo del texto, de modo que la
 * misma dirección cae siempre en el mismo punto y dos direcciones distintas, casi siempre en puntos distintos. El
 * desplazamiento es de hasta 0.015 grados por lado, y las zonas de prueba lo contienen, así que el punto queda dentro.
 */
final class GeocodificadorDePrueba implements Geocodificador
{
    /** El centro de cada ciudad que ubica, por la clave de su municipio. */
    private const CENTROS = [
        '10005' => [24.0277, -104.6532], // Durango
        '10007' => [25.5732, -103.4948], // Gómez Palacio
        '10012' => [25.5366, -103.5252], // Lerdo
        '05035' => [25.5427, -103.4105], // Torreón
        '05017' => [25.5293, -103.2320], // Matamoros
    ];

    private const DESPLAZAMIENTO_MAXIMO = 0.015;

    public function geocodificar(string $texto, Municipio $municipio): ?Punto
    {
        $centro = self::CENTROS[$municipio->codigo] ?? null;

        if ($centro === null) {
            return null;
        }

        $huella = crc32($texto);
        [$latitud, $longitud] = $centro;

        return new Punto(
            round($latitud + $this->desplazamiento($huella), 6),
            round($longitud + $this->desplazamiento(intdiv($huella, 2003)), 6),
        );
    }

    /** Un desplazamiento entre -0.015 y 0.015 grados que sale del número dado. */
    private function desplazamiento(int $numero): float
    {
        return (($numero % 2001) / 1000 - 1) * self::DESPLAZAMIENTO_MAXIMO;
    }
}
