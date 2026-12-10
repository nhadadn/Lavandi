<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Lo que comparten los dos formularios de la portada, el de interés de lavanderías y el de contacto
 * (NSV-2026-001-v8.pdf:15:ANEXO A, Sección A.2, secciones 5 y 11): todos sus campos son obligatorios y el correo tiene
 * que estar bien escrito (landing-E21).
 *
 * - Los campos van dentro del nombre del formulario, interes[nombre] o contacto[correo], para que los errores y los
 *   valores de uno no aparezcan en el otro.
 * - Laravel quita los espacios de los lados y deja vacío lo que queda en blanco: un campo solo con espacios se rechaza
 *   igual que uno vacío.
 * - Rechazado, el envío vuelve a la sección de su formulario en la portada, con el error junto a cada campo que falta.
 * - Los topes de largo protegen el servidor; no los pide la spec.
 * - Qué campos lleva cada formulario es DD-119: mientras tanto, lo mínimo para responder (design.md, lectura 5).
 * - El campo trampa (TRAMPA) no se valida: una persona lo deja vacío, porque no lo ve; si llega lleno, el envío es de un
 *   programa y el controlador no lo entrega (esAutomatico()).
 */
abstract class FormularioDeLaPortadaRequest extends FormRequest
{
    /** El campo trampa contra envíos automáticos, que la portada pone oculto en cada formulario. */
    public const TRAMPA = 'sitio_web';

    /** El nombre del formulario, que agrupa sus campos. */
    abstract public static function formulario(): string;

    /** Cómo se llama el formulario en el correo que lo entrega (landing-E22). */
    abstract public static function nombre(): string;

    /**
     * La etiqueta de cada campo, en el orden del formulario, como la ve quien lo llena.
     *
     * @return array<string, string>
     */
    abstract public static function etiquetas(): array;

    /** La sección de la portada donde vive el formulario, a la que vuelve un envío rechazado. */
    abstract public static function seccion(): string;

    /**
     * Las reglas de cada campo, sin el nombre del formulario.
     *
     * @return array<string, list<string>>
     */
    abstract protected function reglasDeLosCampos(): array;

    /**
     * Los mensajes de cada regla de cada campo, sin el nombre del formulario.
     *
     * @return array<string, string>
     */
    abstract protected function mensajesDeLosCampos(): array;

    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $reglas = [static::formulario() => ['nullable', 'array']];

        foreach ($this->reglasDeLosCampos() as $campo => $deCampo) {
            $reglas[static::formulario().'.'.$campo] = $deCampo;
        }

        return $reglas;
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        $mensajes = [static::formulario().'.array' => 'El formulario no se envió completo.'];

        foreach ($this->mensajesDeLosCampos() as $regla => $mensaje) {
            $mensajes[static::formulario().'.'.$regla] = $mensaje;
        }

        return $mensajes;
    }

    /**
     * Si el envío llenó el campo trampa, que ninguna persona ve: es de un programa.
     */
    public function esAutomatico(): bool
    {
        return filled($this->input(static::formulario().'.'.self::TRAMPA));
    }

    /**
     * Lo que se escribió en cada campo, ya validado, con su etiqueta y en el orden del formulario.
     *
     * @return list<array{etiqueta: string, valor: string}>
     */
    public function campos(): array
    {
        $valores = $this->validated(static::formulario(), []);
        $campos = [];

        foreach (static::etiquetas() as $campo => $etiqueta) {
            $campos[] = ['etiqueta' => $etiqueta, 'valor' => (string) ($valores[$campo] ?? '')];
        }

        return $campos;
    }

    /**
     * Rechazado, el envío vuelve a la sección de su formulario.
     */
    protected function getRedirectUrl(): string
    {
        return route('portada').'#'.static::seccion();
    }
}
