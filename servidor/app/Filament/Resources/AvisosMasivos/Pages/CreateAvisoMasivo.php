<?php

namespace App\Filament\Resources\AvisosMasivos\Pages;

use App\Autorizacion\Autorizacion;
use App\Avisos\CreacionDeAvisoMasivo;
use App\Filament\Resources\AvisosMasivos\AvisoMasivoResource;
use App\Models\AvisoMasivo;
use App\Models\Usuario;
use Filament\Actions\Action;
use Filament\Facades\Filament;
use Filament\Resources\Pages\CreateRecord;
use Illuminate\Database\Eloquent\Model;

/**
 * Escribir y mandar un aviso masivo (administracion-E23). Lo crea App\Avisos\CreacionDeAvisoMasivo, la misma clase que
 * usa la API de la administración (administracion-app-E11): el aviso queda con la cuenta que lo mandó, la hora y sin
 * plaza ni segmento, porque es global, y su salida por FCM va en cola (App\Avisos\MandarAvisoMasivo), así que el panel
 * no espera a Google.
 *
 * "Mandar aviso" pide confirmación con a cuántos teléfonos sale, como la app (M3 de la auditoría del 2026-12-07;
 * C-263): primero revisa el formulario, así el diálogo solo se abre con un aviso que se puede mandar.
 */
class CreateAvisoMasivo extends CreateRecord
{
    protected static string $resource = AvisoMasivoResource::class;

    protected static bool $canCreateAnother = false;

    /**
     * @param  array<string, mixed>  $data
     */
    protected function handleRecordCreation(array $data): Model
    {
        /** @var Usuario $cuenta */
        $cuenta = Filament::auth()->user();

        return app(CreacionDeAvisoMasivo::class)->crear($cuenta, $data['titulo'], $data['mensaje']);
    }

    public function getTitle(): string
    {
        return 'Escribir aviso masivo';
    }

    protected function getCreatedNotificationTitle(): ?string
    {
        return 'El aviso quedó en cola para salir a los teléfonos registrados.';
    }

    /**
     * Sin el <form> alrededor: Enter en un campo no manda el aviso sin la confirmación.
     */
    public function hasFormWrapper(): bool
    {
        return false;
    }

    protected function getCreateFormAction(): Action
    {
        return parent::getCreateFormAction()
            ->label('Mandar aviso')
            // El botón abre la confirmación, y el aviso se crea al confirmar.
            ->mountUsing(fn () => $this->form->validate())
            ->requiresConfirmation()
            ->modalHeading('¿Mandar el aviso?')
            ->modalDescription(fn (): string => self::aCuantosSale())
            ->modalSubmitActionLabel('Mandar')
            ->action(fn () => $this->create());
    }

    /**
     * "Sale a 3 teléfonos registrados.": los que recibirían ahora un aviso global, contados con la misma regla que el
     * envío (Autorizacion::telefonosQueRecibenElAvisoMasivo()). Al salir puede ser otro número, si alguien registra o
     * borra un teléfono entre tanto.
     */
    public static function aCuantosSale(): string
    {
        $cuantos = app(Autorizacion::class)->telefonosQueRecibenElAvisoMasivo(new AvisoMasivo)->count();

        return $cuantos === 1 ? 'Sale a 1 teléfono registrado.' : "Sale a {$cuantos} teléfonos registrados.";
    }
}
