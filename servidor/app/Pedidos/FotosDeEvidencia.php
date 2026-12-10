<?php

namespace App\Pedidos;

use App\Fotos\AlmacenDeFotos;
use App\Fotos\ReglasDeLaFoto;
use App\Models\EstadoPedido;
use App\Models\Pedido;
use Illuminate\Http\UploadedFile;
use Throwable;

/**
 * Las fotos de evidencia con que un socio marca un paso del pedido (C-257 y C-263, que cierran DD-110; ADR-0006): las de
 * lo que se recolecta al marcar Recolectado, la lavandería o el repartidor, de una al máximo de config/fotos.php
 * (estados-E25 y E26, repartidor-E32 a E36), y la de la entrega al marcar Entregado, una, del repartidor
 * (repartidor-E23 y E24). El contrato guarda "las evidencias de entrega" (NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3);
 * que también se tomen al recolectar y que sean obligatorias lo decidió Arthur, grado C.
 *
 * Guarda las fotos en el almacenamiento privado de fotos del entorno, en la carpeta del pedido (evidencias/<id_publico>/),
 * y marca el paso con sus rutas: App\Pedidos\CambioDeEstado crea sus filas de evidencias en la misma transacción que el
 * cambio, y rechaza el paso sin ellas. Si el paso no se marca (409, 422 o cualquier falla), borra los archivos: no queda
 * ninguna foto suelta y el pedido no cambia. Ninguna respuesta trae la ruta ni una URL.
 */
final class FotosDeEvidencia
{
    /** Cuántas fotos pide Recolectado, como mínimo: sin una, no hay Recolectado (C-257). */
    public const MINIMO_AL_RECOLECTAR = 1;

    /** El 422 de Recolectado sin fotos (estados-E26 y repartidor-E35). */
    public const SIN_FOTOS_AL_RECOLECTAR = 'Toma al menos una foto de lo que recolectas.';

    /** El 422 de Entregado sin foto (C-263; repartidor-E24). */
    public const SIN_FOTO_AL_ENTREGAR = 'Toma la foto de la entrega.';

    /** El 422 de las fotos de la recolección con otro botón. */
    public const FOTOS_EN_OTRO_PASO = 'Las fotos de la recolección se toman al marcar Recolectado.';

    public function __construct(private readonly AlmacenDeFotos $almacen) {}

    /**
     * Cuántas fotos puede llevar Recolectado, como máximo (config/fotos.php; repartidor-E33).
     */
    public static function maximoAlRecolectar(): int
    {
        return (int) config('fotos.maximo_por_recoleccion');
    }

    /**
     * Cuántas fotos pide el paso a ese estado, para el "siguiente" de las respuestas; null si no pide ninguna. La app
     * no deja terminar sin el mínimo ni ofrece tomar más que el máximo (estados-E25 y repartidor-E33).
     *
     * @return array{minimo: int, maximo: int}|null
     */
    public static function quePide(string $estado): ?array
    {
        return $estado === EstadoPedido::RECOLECTADO
            ? ['minimo' => self::MINIMO_AL_RECOLECTAR, 'maximo' => self::maximoAlRecolectar()]
            : null;
    }

    /**
     * Las reglas de las fotos de Recolectado en una petición: obligatorias con Recolectado y solo con él, en multipart
     * como fotos[0], fotos[1]…, de una al máximo, cada una con las reglas de toda foto (App\Fotos\ReglasDeLaFoto). Las
     * usan el botón de la lavandería y el del repartidor.
     *
     * @return array<string, mixed>
     */
    public static function reglasAlRecolectar(): array
    {
        return [
            'fotos' => [
                'bail',
                'prohibited_unless:estado,'.EstadoPedido::RECOLECTADO,
                'required_if:estado,'.EstadoPedido::RECOLECTADO,
                'array',
                'list',
                'max:'.self::maximoAlRecolectar(),
            ],
            'fotos.*' => ReglasDeLaFoto::reglas(),
        ];
    }

    /**
     * Los mensajes de reglasAlRecolectar(), para la persona que toma las fotos.
     *
     * @return array<string, string>
     */
    public static function mensajesAlRecolectar(): array
    {
        $tipos = implode(', ', ReglasDeLaFoto::tipos());

        return [
            'fotos.prohibited_unless' => self::FOTOS_EN_OTRO_PASO,
            'fotos.required_if' => self::SIN_FOTOS_AL_RECOLECTAR,
            'fotos.array' => 'Las fotos van en una lista.',
            'fotos.list' => 'Las fotos van en una lista.',
            'fotos.max' => 'Puedes mandar hasta :max fotos de lo que recolectas.',
            'fotos.*.required' => "La foto debe ser una imagen: {$tipos}.",
            'fotos.*.file' => "La foto debe ser una imagen: {$tipos}.",
            'fotos.*.image' => "La foto debe ser una imagen: {$tipos}.",
            'fotos.*.mimes' => "La foto debe ser una imagen: {$tipos}.",
            'fotos.*.max' => 'La foto es muy pesada. Toma otra.',
        ];
    }

    /**
     * Guarda las fotos en la carpeta del pedido y marca el paso con sus rutas; sin fotos, lo marca igual, y el paso que
     * las pide lo rechaza App\Pedidos\CambioDeEstado. Si marcar falla, borra las fotos que guardó y deja pasar la falla.
     *
     * @param  list<UploadedFile>  $fotos  Ya validadas, en el orden en que las mandó la app.
     * @param  callable(list<string>): Pedido  $marcar  El cambio de estado, con las rutas de las fotos.
     */
    public function marcarCon(Pedido $pedido, array $fotos, callable $marcar): Pedido
    {
        $rutas = [];

        try {
            foreach ($fotos as $foto) {
                $rutas[] = $this->almacen->guardar($foto, 'evidencias/'.$pedido->id_publico);
            }

            return $marcar($rutas);
        } catch (Throwable $error) {
            $this->almacen->borrar($rutas);

            throw $error;
        }
    }
}
