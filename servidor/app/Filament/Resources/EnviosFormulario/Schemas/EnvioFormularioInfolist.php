<?php

namespace App\Filament\Resources\EnviosFormulario\Schemas;

use App\Filament\Resources\EnviosFormulario\EnvioFormularioResource;
use App\Models\EnvioFormulario;
use Filament\Infolists\Components\TextEntry;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Schema;
use Illuminate\Support\HtmlString;

/**
 * La ficha de un envío: de qué formulario viene, cuándo llegó y cuándo se atendió, y cada campo con la etiqueta de su
 * formulario, en el orden del formulario (landing-E31). Solo los campos de su formulario: la lavandería en el de interés,
 * el mensaje en el de contacto, con sus renglones. Es de solo lectura; lo que se escribió se muestra escapado.
 */
class EnvioFormularioInfolist
{
    public static function configure(Schema $schema): Schema
    {
        return $schema->columns(1)->components([
            Section::make('Envío')
                ->columns(3)
                ->schema([
                    TextEntry::make('formulario')
                        ->label('Formulario')
                        ->badge()
                        ->formatStateUsing(fn (string $state): string => EnvioFormularioResource::nombreDelFormulario($state)),
                    TextEntry::make('created_at')->label('Llegó')->dateTime('d/m/Y H:i'),
                    TextEntry::make('atendido_en')->label('Atendido')->dateTime('d/m/Y H:i')->placeholder('Sin atender'),
                ]),
            Section::make('Lo que se escribió')
                ->schema([
                    TextEntry::make('nombre')->label(EnvioFormularioResource::etiqueta('nombre')),
                    TextEntry::make('lavanderia')
                        ->label(EnvioFormularioResource::etiqueta('lavanderia'))
                        ->visible(fn (EnvioFormulario $record): bool => $record->lavanderia !== null),
                    TextEntry::make('correo')->label(EnvioFormularioResource::etiqueta('correo')),
                    // Escapado primero y con sus renglones después: nada de lo que se escribió llega como HTML.
                    TextEntry::make('mensaje')
                        ->label(EnvioFormularioResource::etiqueta('mensaje'))
                        ->visible(fn (EnvioFormulario $record): bool => $record->mensaje !== null)
                        ->formatStateUsing(fn (string $state): HtmlString => new HtmlString(nl2br(e($state), false))),
                ]),
        ]);
    }
}
