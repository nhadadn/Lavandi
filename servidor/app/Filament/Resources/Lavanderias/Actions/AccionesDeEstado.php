<?php

namespace App\Filament\Resources\Lavanderias\Actions;

use App\Lavanderias\EstadoDeLaLavanderia;
use App\Models\Lavanderia;
use Filament\Actions\Action;
use Filament\Support\Icons\Heroicon;

/**
 * Las acciones de estado de la lavandería en el panel, en la lista y en la página de cada una (alta-lavanderias-E11,
 * E14, E15 y E17; ADR-0003: "la suspensión, el levantamiento y la baja son acciones del recurso"). Cada botón solo
 * aparece cuando la transición se puede hacer, y la regla vive en App\Lavanderias\EstadoDeLaLavanderia, no aquí. El
 * alta la da la administración (C-256; A9 de la auditoría del 2026-12-07, C-263).
 */
final class AccionesDeEstado
{
    /**
     * @return list<Action>
     */
    public static function todas(): array
    {
        return [self::darDeAlta(), self::suspender(), self::levantarSuspension(), self::darDeBaja()];
    }

    public static function darDeAlta(): Action
    {
        return Action::make('darDeAlta')
            ->label('Dar de alta')
            ->icon(Heroicon::OutlinedCheckBadge)
            ->color('success')
            ->requiresConfirmation()
            ->modalHeading('Dar de alta la lavandería')
            ->modalDescription('Queda activa: empieza a aparecer a los usuarios y a recibir pedidos.')
            ->modalSubmitActionLabel('Dar de alta')
            ->visible(fn (Lavanderia $record): bool => app(EstadoDeLaLavanderia::class)->puedeDarseDeAlta($record))
            ->action(function (Lavanderia $record, Action $action): void {
                app(EstadoDeLaLavanderia::class)->darDeAlta($record);
                $action->success();
            })
            ->successNotificationTitle('La lavandería quedó dada de alta.');
    }

    public static function darDeBaja(): Action
    {
        return Action::make('darDeBaja')
            ->label('Dar de baja')
            ->icon(Heroicon::OutlinedArchiveBoxXMark)
            // En rojo, como suspender: la baja no se deshace (B9 de la auditoría del 2026-12-07; C-263).
            ->color('danger')
            ->requiresConfirmation()
            ->modalHeading('Dar de baja la lavandería')
            ->modalDescription('Deja de aparecer a los usuarios y de recibir pedidos. Sus datos y sus pedidos pasados se quedan en la base. La baja no se deshace desde el panel.')
            ->modalSubmitActionLabel('Dar de baja')
            ->visible(fn (Lavanderia $record): bool => app(EstadoDeLaLavanderia::class)->puedeDarseDeBaja($record))
            ->action(function (Lavanderia $record, Action $action): void {
                app(EstadoDeLaLavanderia::class)->darDeBaja($record);
                $action->success();
            })
            ->successNotificationTitle('La lavandería quedó dada de baja.');
    }

    public static function suspender(): Action
    {
        return Action::make('suspender')
            ->label('Suspender')
            ->icon(Heroicon::OutlinedPauseCircle)
            ->color('danger')
            ->requiresConfirmation()
            ->modalHeading('Suspender la lavandería')
            // Lo que pasa con los pedidos en curso espera DD-104; el número no sale en pantalla (M17 de la auditoría).
            ->modalDescription('Mientras esté suspendida, no aparece a los usuarios ni recibe pedidos nuevos. Lo que pasa con sus pedidos en curso todavía no está definido.')
            ->modalSubmitActionLabel('Suspender')
            ->visible(fn (Lavanderia $record): bool => app(EstadoDeLaLavanderia::class)->puedeSuspenderse($record))
            ->action(function (Lavanderia $record, Action $action): void {
                app(EstadoDeLaLavanderia::class)->suspender($record);
                $action->success();
            })
            ->successNotificationTitle('La lavandería quedó suspendida.');
    }

    public static function levantarSuspension(): Action
    {
        return Action::make('levantarSuspension')
            ->label('Levantar la suspensión')
            ->icon(Heroicon::OutlinedPlayCircle)
            ->color('success')
            ->requiresConfirmation()
            ->modalHeading('Levantar la suspensión')
            ->modalDescription('La lavandería recupera el estado que tenía: activa si ya tenía alta, pendiente si no.')
            ->modalSubmitActionLabel('Levantar la suspensión')
            ->visible(fn (Lavanderia $record): bool => app(EstadoDeLaLavanderia::class)->puedeLevantarseLaSuspension($record))
            ->action(function (Lavanderia $record, Action $action): void {
                app(EstadoDeLaLavanderia::class)->levantarSuspension($record);
                $action->success();
            })
            ->successNotificationTitle('Se levantó la suspensión de la lavandería.');
    }
}
