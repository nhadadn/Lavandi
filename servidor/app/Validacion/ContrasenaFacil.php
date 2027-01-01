<?php

namespace App\Validacion;

use Closure;
use Illuminate\Contracts\Validation\DataAwareRule;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Support\Str;

/**
 * Rechaza una contraseña fácil de adivinar (registro-E40; ADR-0018, adenda del 2026-12-28): la que está entre las más
 * usadas, la de pocos caracteres repetidos, la de números, letras o teclas seguidas, y la que solo es una palabra común,
 * la marca, el nombre o el correo de la persona, con o sin números y signos alrededor.
 *
 * Todo se revisa en el servidor, con una lista del proyecto: la contraseña no se consulta con ningún servicio externo.
 */
final class ContrasenaFacil implements DataAwareRule, ValidationRule
{
    /** Las palabras en español que la lista, hecha sobre todo en inglés, no trae. Sin acentos ni eñes. */
    private const PALABRAS = [
        'acceso', 'administrador', 'bienvenido', 'bienvenida', 'clave', 'coahuila', 'contrasena', 'lavado', 'lavanderia',
        'matamoros', 'miamor', 'miclave', 'micontrasena', 'princesa', 'repartidor', 'ropa', 'teamo', 'tequiero', 'torreon',
        'usuario',
    ];

    private const SERIES = [
        '01234567890123456789', '98765432109876543210', 'abcdefghijklmnopqrstuvwxyz', 'zyxwvutsrqponmlkjihgfedcba',
        'qwertyuiop', 'poiuytrewq', 'asdfghjkl', 'lkjhgfdsa',
    ];

    /** Los signos y los números que la gente escribe en lugar de una letra: P@ssw0rd es password. */
    private const LETRAS_DISFRAZADAS = ['@' => 'a', '4' => 'a', '3' => 'e', '1' => 'i', '0' => 'o', '$' => 's', '5' => 's', '7' => 't'];

    /** Una palabra más corta que esto no se compara: "Ana" con números ya es otra cosa. */
    private const LETRAS_MINIMAS = 4;

    /** Con tan pocos caracteres distintos, como 78787878 o 19901990, se adivina. */
    private const CARACTERES_DISTINTOS_MINIMOS = 5;

    /** Una serie cuenta desde seis caracteres, y con hasta tres de más: a123456789 o 12345678910. */
    private const SERIE_MINIMA = 6;

    private const CARACTERES_FUERA_DE_LA_SERIE = 3;

    /** El máximo del nombre y del correo en los registros. De ahí en adelante ya los rechaza su regla: no se comparan. */
    private const LARGO_MAXIMO = 255;

    private const NOMBRES_MAXIMOS = 8;

    /** @var array<string, mixed> */
    private array $datos = [];

    /**
     * @param  array<string, mixed>  $data
     */
    public function setData(array $data): static
    {
        $this->datos = $data;

        return $this;
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        // De la que es corta ya avisa la regla del mínimo: un solo error a la vez.
        if (! is_string($value) || mb_strlen($value) < (int) config('acceso.contrasena_minima') || strlen($value) > self::LARGO_MAXIMO) {
            return;
        }

        $password = mb_strtolower(trim($value));

        if (self::esRepetidaOSeguida($password) || $this->esUnaPalabraConocida($password)) {
            $fail('Esa contraseña es muy fácil de adivinar. Elige otra.');
        }
    }

    private static function esRepetidaOSeguida(string $password): bool
    {
        if (count(array_unique(mb_str_split($password))) < self::CARACTERES_DISTINTOS_MINIMOS) {
            return true;
        }

        $texto = Str::ascii($password);
        $largo = strlen($texto);
        $minimo = max(self::SERIE_MINIMA, $largo - self::CARACTERES_FUERA_DE_LA_SERIE);

        for ($inicio = 0; $inicio + $minimo <= $largo; $inicio++) {
            if (Str::contains(implode(' ', self::SERIES), substr($texto, $inicio, $minimo))) {
                return true;
            }
        }

        return false;
    }

    private function esUnaPalabraConocida(string $password): bool
    {
        $lista = self::lasMasUsadas();

        if (in_array($password, $lista, true)) {
            return true;
        }

        $palabra = self::palabra($password);

        return strlen($palabra) >= self::LETRAS_MINIMAS
            && (in_array($palabra, self::PALABRAS, true)
                || in_array($palabra, $lista, true)
                || in_array($palabra, $this->palabrasDeLaPersona(), true));
    }

    /**
     * La marca, el correo con y sin su dominio, y el nombre: cada palabra y las que van juntas, como "joseluis".
     *
     * @return list<string>
     */
    private function palabrasDeLaPersona(): array
    {
        $correo = $this->dato('correo');
        $nombres = array_slice(preg_split('/\s+/u', $this->dato('nombre'), -1, PREG_SPLIT_NO_EMPTY) ?: [], 0, self::NOMBRES_MAXIMOS);
        $palabras = [(string) config('app.name'), $correo, Str::before($correo, '@')];

        foreach (array_keys($nombres) as $primero) {
            for ($cuantos = 1; $primero + $cuantos <= count($nombres); $cuantos++) {
                $palabras[] = implode('', array_slice($nombres, $primero, $cuantos));
            }
        }

        return array_map(self::palabra(...), $palabras);
    }

    private function dato(string $campo): string
    {
        $dato = $this->datos[$campo] ?? null;

        return is_string($dato) && strlen($dato) <= self::LARGO_MAXIMO ? $dato : '';
    }

    /**
     * El texto como una sola palabra, sin acentos, sin los números y signos de las orillas ni los separadores. Lo que lleva
     * otra cosa en medio no es una palabra: "9M4$a7R" no es "mar".
     */
    private static function palabra(string $texto): string
    {
        $orillas = (string) preg_replace('/^[^a-z]+|[^a-z]+$/', '', Str::lower(Str::ascii($texto)));
        $palabra = (string) preg_replace('/[\s._-]+/', '', strtr($orillas, self::LETRAS_DISFRAZADAS));

        return ctype_alpha($palabra) ? $palabra : '';
    }

    /**
     * @return list<string>
     */
    private static function lasMasUsadas(): array
    {
        return file(resource_path('contrasenas/comunes.txt'), FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];
    }
}
