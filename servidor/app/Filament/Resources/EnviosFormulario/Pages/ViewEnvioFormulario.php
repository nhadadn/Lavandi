<?php

namespace App\Filament\Resources\EnviosFormulario\Pages;

use App\Filament\Resources\EnviosFormulario\Actions\MarcarComoAtendido;
use App\Filament\Resources\EnviosFormulario\EnvioFormularioResource;
use Filament\Actions\Action;
use Filament\Actions\DeleteAction;
use Filament\Resources\Pages\ViewRecord;

/**
 * La ficha de un envío en el panel, de solo lectura (landing-E31), con los botones de marcarlo como atendido y de
 * borrarlo (landing-E32 y E33). Sin botón de edición.
 */
class ViewEnvioFormulario extends ViewRecord
{
    protected static string $resource = EnvioFormularioResource::class;

    /**
     * @return list<Action>
     */
    protected function getHeaderActions(): array
    {
        return [
            MarcarComoAtendido::make(),
            DeleteAction::make()->label('Borrar'),
        ];
    }
}
