<?php

namespace App\Landing;

/**
 * Los textos de EL CLIENTE en la portada (NSV-2026-001-v8.pdf:15:ANEXO A, Sección A.2; DD-117), cada uno por su clave
 * de config/landing.php, como "encabezado.tagline" o "beneficios_usuarios.precio".
 *
 * - Con el texto de EL CLIENTE cargado, ese texto.
 * - Sin él, y con los textos provisionales encendidos (landing.textos_provisionales), el de landing.provisional con la
 *   misma clave, marcado como provisional: la vista lo marca con data-de-prueba, así que landing-E03 no se acredita con
 *   él.
 * - Sin ninguno de los dos, nada: la vista muestra su marcador de contenido de prueba, o no muestra nada si el lugar es
 *   opcional.
 *
 * Un texto vacío o hecho solo de espacios cuenta como no cargado.
 */
final class ContenidoDeLaPortada
{
    /**
     * @return array{texto: string, provisional: bool}|null
     */
    public function texto(string $clave): ?array
    {
        $final = self::limpio(config("landing.{$clave}"));

        if ($final !== null) {
            return ['texto' => $final, 'provisional' => false];
        }

        $provisional = $this->conProvisionales() ? self::limpio(config("landing.provisional.{$clave}")) : null;

        return $provisional === null ? null : ['texto' => $provisional, 'provisional' => true];
    }

    /**
     * Si los lugares sin texto de EL CLIENTE muestran el provisional o su marcador. Lo mismo decide si van las
     * ilustraciones provisionales o los marcadores de las imágenes.
     */
    public function conProvisionales(): bool
    {
        return (bool) config('landing.textos_provisionales');
    }

    private static function limpio(mixed $texto): ?string
    {
        if (! is_string($texto)) {
            return null;
        }

        $texto = trim($texto);

        return $texto === '' ? null : $texto;
    }
}
