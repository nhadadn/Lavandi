<?php

namespace App\Models;

use App\Models\Concerns\HeredaLaPlazaDelPedido;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Una foto de evidencia del pedido (NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3, Almacenamiento de imágenes, "las
 * evidencias de entrega"; ADR-0006; openspec/changes/repartidor/design.md, "Tablas y migración").
 *
 * La foto vive en el almacenamiento privado de fotos del entorno; aquí, solo su ruta, que nunca sale en JSON
 * (repartidor-E23). id_usuarios es quien la tomó y tomada_en, cuándo. Hay dos tipos, los dos obligatorios (C-257 y
 * C-263, que cierran DD-110): la de recolección, de una al máximo de config/fotos.php, sin la cual ni la lavandería ni
 * el repartidor marcan Recolectado (estados-E25, repartidor-E34), y la de entrega, sin la cual el repartidor no marca
 * Entregado (repartidor-E24). Las filas las crea App\Pedidos\CambioDeEstado, en la transacción del cambio.
 *
 * Toma la plaza de su pedido, y la base rechaza otra (modelo-E06).
 */
class Evidencia extends Modelo
{
    use HeredaLaPlazaDelPedido;

    /** Al marcar Entregado (repartidor-E23). */
    public const ENTREGA = 'entrega';

    /** Al marcar Recolectado, la lavandería o el repartidor (estados-E25 y repartidor-E34). */
    public const RECOLECCION = 'recoleccion';

    protected $table = 'evidencias';

    protected $primaryKey = 'id_evidencias';

    protected $fillable = ['id_pedidos', 'id_plazas', 'tipo', 'ruta', 'id_usuarios', 'tomada_en'];

    /** La foto se ve solo con su URL firmada, nunca por su ruta (ADR-0006). */
    protected $hidden = ['ruta'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'tomada_en' => 'immutable_datetime',
        ];
    }

    /**
     * Quien la tomó.
     *
     * @return BelongsTo<Usuario, $this>
     */
    public function usuario(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'id_usuarios');
    }
}
