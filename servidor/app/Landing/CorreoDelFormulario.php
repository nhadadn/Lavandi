<?php

namespace App\Landing;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/**
 * El correo que entrega un envío completo de un formulario de la portada, el de interés de lavanderías o el de contacto,
 * a la dirección de la configuración (landing.formularios.destinos): con el nombre del formulario del que viene y lo que
 * se escribió en cada campo, con su etiqueta (NSV-2026-001-v8.pdf:15:ANEXO A, Sección A.2; landing-E22). Es la
 * recomendación de DD-119: por correo, con el proveedor de ADR-0014. Desde C-269 el envío además queda guardado para
 * verlo en el panel (App\Models\EnvioFormulario; landing-E27).
 *
 * - Responder el correo le escribe a quien llenó el formulario: va como dirección de respuesta, con su nombre.
 * - El asunto no lleva nada de lo que se escribió, solo el nombre del producto (APP_NAME) y el del formulario.
 * - Va en cola, como el correo de confirmación del pedido (App\Avisos\CorreoDeConfirmacion): si el proveedor falla, se
 *   reintenta con espera creciente, y después del último intento queda en failed_jobs. Resend responde 429 al pasar de
 *   100 correos al día (ADR-0014); por eso los formularios tienen tope de intentos.
 * - Las vistas son propias, en español; el texto de la persona se escapa en la versión HTML.
 */
class CorreoDelFormulario extends Mailable implements ShouldQueue
{
    use Queueable;

    /** Los intentos de envío antes de dejarlo en failed_jobs. */
    public int $tries = 5;

    /**
     * La espera, en segundos, antes de cada reintento.
     *
     * @var list<int>
     */
    public array $backoff = [60, 300, 900, 3600];

    /**
     * @param  list<array{etiqueta: string, valor: string}>  $campos
     */
    public function __construct(
        public readonly string $formulario,
        public readonly array $campos,
        public readonly string $correoDeQuienEscribe,
        public readonly string $nombreDeQuienEscribe,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            replyTo: [new Address($this->correoDeQuienEscribe, $this->nombreDeQuienEscribe)],
            subject: config('app.name').': '.$this->formulario,
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'correo.formulario-de-la-portada',
            text: 'correo.formulario-de-la-portada-texto',
            with: [
                'producto' => (string) config('app.name'),
                'formulario' => $this->formulario,
                'campos' => $this->campos,
            ],
        );
    }
}
