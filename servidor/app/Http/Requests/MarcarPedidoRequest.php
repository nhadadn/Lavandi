<?php

namespace App\Http\Requests;

use App\Models\EstadoPedido;
use App\Pedidos\CambioDeEstado;
use App\Pedidos\FotosDeEvidencia;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\Rule;

/**
 * El botón que toca la lavandería: uno de los cuatro de su módulo, "Recolectado → En proceso → Listo → En proceso de
 * entrega" (NSV-2026-001-v8.pdf:17:ANEXO A, Sección A.3, Módulo B #3), por el código del estado al que lleva. Cualquier
 * otro valor, como confirmado, entregado, aceptado o rechazado, no es un botón (estados-E05). Si es el paso siguiente
 * del pedido lo decide App\Pedidos\CambioDeEstado.
 *
 * Con Recolectado van las fotos de lo que recolecta, obligatorias, en multipart como fotos[0], fotos[1]…, de una al
 * máximo de config/fotos.php, con las mismas reglas que las del repartidor (C-263; estados-E26). Con otro botón, se
 * rechazan. Todo se valida antes de buscar el pedido, y un 422 no guarda nada.
 */
class MarcarPedidoRequest extends FormRequest
{
    private const NO_ES_UN_BOTON = 'Ese no es un botón de la lavandería.';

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
            'estado' => ['required', 'string', Rule::in(CambioDeEstado::BOTONES)],
            ...FotosDeEvidencia::reglasAlRecolectar(),
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'estado.required' => self::NO_ES_UN_BOTON,
            'estado.string' => self::NO_ES_UN_BOTON,
            'estado.in' => self::NO_ES_UN_BOTON,
            ...FotosDeEvidencia::mensajesAlRecolectar(),
        ];
    }

    /**
     * Las fotos de lo que recolecta, con Recolectado, en el orden en que las mandó la app; vacía con los demás botones.
     *
     * @return list<UploadedFile>
     */
    public function fotosDeEvidencia(): array
    {
        $fotos = $this->validated('estado') === EstadoPedido::RECOLECTADO ? $this->file('fotos') : [];

        return is_array($fotos) ? array_values(array_filter($fotos, fn (mixed $foto): bool => $foto instanceof UploadedFile)) : [];
    }
}
