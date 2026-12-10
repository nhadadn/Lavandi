<?php

namespace App\Http\Resources;

use App\Models\Pedido;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Un pedido en el historial de la lavandería o del repartidor: su folio, cuándo se entregó y la calificación que recibió
 * por él (historial-lavanderia-E01 y E04; repartidor-E25 y E27; openspec/changes/historial-de-la-lavanderia/specs/
 * historial-lavanderia/spec.md). La forma exacta está en App\Http\Controllers\Api\HistorialDeLaLavanderiaController.
 *
 * La fecha es la del paso a Entregado en la hora de la plaza (design.md, decisiones 1 y 3). La calificación es la de
 * quien ve el historial: el usuario califica a la lavandería y al repartidor (C-200; M12 de la auditoría del
 * 2026-12-07, C-263). No lleva el monto, que espera DD-013, DD-020 y DD-012 (historial-lavanderia-E03), ni datos del
 * usuario ni quién calificó, ni la llave interna ni la plaza.
 *
 * Espera el pedido leído con Pedido::entregados(), que trae entregado_en, su plaza cargada y sus calificaciones cargadas
 * solo con las de quien ve el historial (calificacionesDe() en cada controlador).
 *
 * @mixin Pedido
 */
class PedidoEntregadoResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id_publico' => $this->id_publico,
            'folio' => $this->folio,
            'entregado_en' => $this->entregado_en->toIso8601ZuluString(),
            'fecha' => $this->plaza->horaLocal($this->entregado_en)->toDateString(),
            'calificacion' => ($recibida = $this->calificaciones->first()) === null ? null : [
                'estrellas' => $recibida->estrellas,
                'comentario' => $recibida->comentario,
            ],
        ];
    }
}
