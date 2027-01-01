<?php

namespace App\Http\Requests;

use App\Models\Pedido;
use App\Pedidos\HoraLista;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;

/**
 * El día y la hora en que estará lista la ropa, obligatorios al aceptar un pedido (Orden de Cambio 3, punto I: "Sin ese
 * dato no puede aceptarlo"; pedidos-lavanderia-E25). Aquí se revisa su forma; que la hora valga para ese pedido lo revisa
 * App\Pedidos\HoraLista al aceptarlo (pedidos-lavanderia-E26).
 */
class AceptarPedidoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'fecha' => ['bail', 'required', 'string', 'date_format:Y-m-d'],
            'hora' => ['bail', 'required', 'string', 'date_format:H:i'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return ['fecha.*' => HoraLista::SIN_HORA, 'hora.*' => HoraLista::SIN_HORA];
    }

    /**
     * El instante que eligió, en la hora de la plaza de ese pedido.
     */
    public function estaraLista(Pedido $pedido): CarbonImmutable
    {
        return HoraLista::instante($pedido, $this->validated('fecha'), $this->validated('hora'));
    }
}
