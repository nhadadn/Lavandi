<?php

namespace App\Filament\Resources\EnviosFormulario\Actions;

use App\Filament\Resources\EnviosFormulario\EnvioFormularioResource;
use App\Models\EnvioFormulario;
use Filament\Actions\Action;
use Filament\Support\Icons\Heroicon;

/**
 * "Marcar como atendido", en la lista de envíos y en la ficha de cada uno (landing-E32). Solo aparece en un envío sin
 * atender. Guarda la fecha y hora de ahora y no toca lo que se escribió (EnvioFormulario::marcarComoAtendido()). No se
 * desmarca: por eso pide confirmación. Quién puede lo decide el componente de autorización, a través del recurso.
 */
final class MarcarComoAtendido
{
    public static function make(): Action
    {
        return Action::make('atender')
            ->label('Marcar como atendido')
            ->icon(Heroicon::OutlinedCheckCircle)
            ->color('success')
            ->requiresConfirmation()
            ->modalHeading('Marcar como atendido')
            ->modalDescription('El envío queda atendido con la fecha y hora de ahora. No se puede desmarcar.')
            ->modalSubmitActionLabel('Marcar como atendido')
            ->visible(fn (EnvioFormulario $record): bool => ! $record->estaAtendido())
            ->authorize(fn (): bool => EnvioFormularioResource::puedeAtender())
            ->action(function (EnvioFormulario $record, Action $action): void {
                $record->marcarComoAtendido();
                $action->success();
            })
            ->successNotificationTitle('El envío quedó atendido.');
    }
}
