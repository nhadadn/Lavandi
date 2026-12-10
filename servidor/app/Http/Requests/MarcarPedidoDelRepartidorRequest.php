<?php

namespace App\Http\Requests;

use App\Fotos\ReglasDeLaFoto;
use App\Models\EstadoPedido;
use App\Pedidos\CambioDeEstado;
use App\Pedidos\FotosDeEvidencia;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\Rule;

/**
 * El botón que toca el repartidor: uno de los tres de su módulo, "Recolectado → En tránsito → Entregado"
 * (NSV-2026-001-v8.pdf:18:ANEXO A, Sección A.3, Módulo C #3), por el código del estado al que lleva: recolectado,
 * en_entrega (En tránsito) o entregado. Cualquier otro valor, como confirmado, aceptado o los botones de la lavandería, no
 * es un botón del repartidor (repartidor-E20). Si es el paso siguiente del pedido lo decide App\Pedidos\CambioDeEstado.
 *
 * Con Entregado va la foto de la entrega, obligatoria, en multipart (C-263; repartidor-E23 y E24; ADR-0006), con las
 * reglas de toda foto (App\Fotos\ReglasDeLaFoto). Con Recolectado van las fotos de lo que recolecta, obligatorias, en
 * multipart como fotos[0], fotos[1]…, de una al máximo de config/fotos.php (C-257; repartidor-E35). Con otro botón, las
 * fotos se rechazan. Todo se valida antes de buscar el pedido, y un 422 no guarda nada.
 */
class MarcarPedidoDelRepartidorRequest extends FormRequest
{
    private const NO_ES_UN_BOTON = 'Ese no es un botón del repartidor.';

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
            'estado' => ['required', 'string', Rule::in(CambioDeEstado::BOTONES_DEL_REPARTIDOR)],
            'foto' => [
                'bail',
                'prohibited_unless:estado,'.EstadoPedido::ENTREGADO,
                'required_if:estado,'.EstadoPedido::ENTREGADO,
                ...ReglasDeLaFoto::opcional(),
            ],
            ...FotosDeEvidencia::reglasAlRecolectar(),
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        $tipos = implode(', ', ReglasDeLaFoto::tipos());

        return [
            'estado.required' => self::NO_ES_UN_BOTON,
            'estado.string' => self::NO_ES_UN_BOTON,
            'estado.in' => self::NO_ES_UN_BOTON,
            'foto.prohibited_unless' => 'La foto de evidencia se toma al marcar Entregado.',
            'foto.required_if' => FotosDeEvidencia::SIN_FOTO_AL_ENTREGAR,
            'foto.file' => "La foto debe ser una imagen: {$tipos}.",
            'foto.image' => "La foto debe ser una imagen: {$tipos}.",
            'foto.mimes' => "La foto debe ser una imagen: {$tipos}.",
            'foto.max' => 'La foto es muy pesada. Toma otra.',
            ...FotosDeEvidencia::mensajesAlRecolectar(),
        ];
    }

    /**
     * Las fotos de evidencia del botón, en el orden en que las mandó la app: las de la recolección con Recolectado, la
     * de la entrega con Entregado; vacía con En tránsito.
     *
     * @return list<UploadedFile>
     */
    public function fotosDeEvidencia(): array
    {
        $fotos = match ($this->validated('estado')) {
            EstadoPedido::RECOLECTADO => $this->file('fotos'),
            EstadoPedido::ENTREGADO => [$this->file('foto')],
            default => [],
        };

        return is_array($fotos) ? array_values(array_filter($fotos, fn (mixed $foto): bool => $foto instanceof UploadedFile)) : [];
    }
}
