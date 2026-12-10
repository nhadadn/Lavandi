<?php

namespace App\Filament\Resources\EnviosFormulario\Pages;

use App\Filament\Resources\EnviosFormulario\EnvioFormularioResource;
use Filament\Resources\Pages\ListRecords;

/**
 * La lista de envíos de los formularios del panel (landing-E31). Sin botón de alta: los envíos solo llegan desde la
 * portada (landing-E33).
 */
class ListEnviosFormulario extends ListRecords
{
    protected static string $resource = EnvioFormularioResource::class;
}
