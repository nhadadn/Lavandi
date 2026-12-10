<?php

namespace App\Http\Controllers;

use App\Http\Requests\FormularioDeContactoRequest;
use App\Http\Requests\FormularioDeInteresRequest;
use App\Http\Requests\FormularioDeLaPortadaRequest;
use App\Landing\CorreoDelFormulario;
use App\Models\EnvioFormulario;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Mail;
use Throwable;

/**
 * Los formularios de la portada: el de interés de lavanderías, de "Lavanderías partner", y el de contacto, de
 * "Contacto & Soporte" (NSV-2026-001-v8.pdf:15:ANEXO A, Sección A.2, secciones 5 y 11).
 *
 * Un envío incompleto o con el correo mal escrito lo rechaza su validación, que vuelve a la sección del formulario con
 * el error junto a cada campo (landing-E21). Un envío completo vuelve a su sección con el aviso de cómo terminó, que la
 * portada dice con texto (resources/views/components/portada/formulario.blade.php):
 *
 * - entregado: con la dirección del formulario en la configuración (landing.formularios.destinos), el envío queda
 *   guardado para verlo en el panel (EnvioFormulario; landing-E27; C-269) y sale por correo a esa dirección, con el
 *   nombre del formulario y lo que se escribió (CorreoDelFormulario; landing-E22). El correo es la recomendación de
 *   DD-119, con el proveedor de ADR-0014. Si una de las dos vías falla, se reporta y el envío cuenta como entregado por
 *   la otra: no se pierde, y pedir que se mande otra vez lo duplicaría (landing-E30);
 * - sin destino: sin dirección válida, mientras EL CLIENTE no la diga (DD-119), no se entrega, no se guarda ni se
 *   registra, y la portada dice que no se entregó, en vez de una confirmación que no sería cierta (landing-E22 y E27);
 * - no entregado: si no se pudo guardar ni poner el correo en la cola, se reportan las dos fallas, y la portada lo dice
 *   y conserva lo escrito (landing-E30);
 * - con el campo trampa lleno, el envío es de un programa: recibe la misma confirmación que uno entregado, para no
 *   enseñarle a esquivar la trampa, y no se entrega, no se guarda ni se mide (landing-E28).
 *
 * Los envíos seguidos de una misma conexión tienen tope (throttle:formularios-de-la-portada, en routes/web.php): pasado
 * el tope, el envío no llega aquí, así que tampoco se guarda (landing-E29).
 *
 * Escenarios: landing-E10, landing-E21, landing-E22, landing-E23 y landing-E27 a landing-E30 · Spec:
 * openspec/changes/landing/specs/landing/spec.md · Tareas 2.4, 5.1, 5.2, 5.3 y 5.5
 */
class FormularioDeLaPortadaController extends Controller
{
    /**
     * POST /formularios/interes: el formulario de interés de lavanderías.
     */
    public function interes(FormularioDeInteresRequest $request): RedirectResponse
    {
        return $this->recibir($request);
    }

    /**
     * POST /formularios/contacto: el formulario de contacto.
     */
    public function contacto(FormularioDeContactoRequest $request): RedirectResponse
    {
        return $this->recibir($request);
    }

    /**
     * Con formulario_enviado, la portada de vuelta pone en la medición el evento del formulario, con solo su nombre
     * (medicion-E05; resources/views/publico/medicion.blade.php): con un envío completo de una persona, se entregue o
     * no tenga destino todavía. Un envío rechazado no llega aquí, así que no lo pone; tampoco uno que no se pudo guardar
     * ni mandar.
     */
    private function recibir(FormularioDeLaPortadaRequest $request): RedirectResponse
    {
        $formulario = $request::formulario();

        if ($request->esAutomatico()) {
            return $this->volver($request, 'entregado');
        }

        $destino = self::destino($formulario);

        if ($destino === null) {
            return $this->volver($request, 'sin_destino')->with('formulario_enviado', $formulario);
        }

        $campos = $request->validated($formulario, []);

        $guardado = $this->guardar($formulario, $campos);
        $mandado = $this->mandar($request, $destino, $campos);

        if (! $guardado && ! $mandado) {
            return $this->volver($request, 'no_entregado')->withInput();
        }

        return $this->volver($request, 'entregado')->with('formulario_enviado', $formulario);
    }

    /**
     * Guarda el envío para verlo en el panel (landing-E27; C-269). Si no se puede, se reporta y el envío sigue: sale por
     * correo de todos modos (landing-E30).
     *
     * @param  array<string, mixed>  $campos  Lo que se escribió, ya validado.
     */
    private function guardar(string $formulario, array $campos): bool
    {
        try {
            EnvioFormulario::create(['formulario' => $formulario, ...$campos]);
        } catch (Throwable $error) {
            report($error);

            return false;
        }

        return true;
    }

    /**
     * Pone en la cola el correo que entrega el envío a la dirección de su formulario (landing-E22). Si no se puede, se
     * reporta; si el envío quedó guardado, no se pierde (landing-E30).
     *
     * @param  array<string, mixed>  $campos  Lo que se escribió, ya validado.
     */
    private function mandar(FormularioDeLaPortadaRequest $request, string $destino, array $campos): bool
    {
        try {
            Mail::to($destino)->queue(new CorreoDelFormulario(
                formulario: $request::nombre(),
                campos: $request->campos(),
                correoDeQuienEscribe: (string) $campos['correo'],
                nombreDeQuienEscribe: (string) $campos['nombre'],
            ));
        } catch (Throwable $error) {
            report($error);

            return false;
        }

        return true;
    }

    /**
     * De vuelta a la sección del formulario, con el aviso de cómo terminó el envío.
     */
    private function volver(FormularioDeLaPortadaRequest $request, string $estado): RedirectResponse
    {
        return redirect()
            ->to(route('portada').'#'.$request::seccion())
            ->with('envio_de_la_portada', ['formulario' => $request::formulario(), 'estado' => $estado]);
    }

    /**
     * El correo al que llega el formulario, si la configuración trae una dirección válida; si no, ninguno.
     */
    private static function destino(string $formulario): ?string
    {
        $destino = config("landing.formularios.destinos.{$formulario}");
        $destino = is_string($destino) ? trim($destino) : '';

        return filter_var($destino, FILTER_VALIDATE_EMAIL) === false ? null : $destino;
    }
}
