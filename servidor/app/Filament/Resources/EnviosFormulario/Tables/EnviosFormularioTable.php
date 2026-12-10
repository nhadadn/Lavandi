<?php

namespace App\Filament\Resources\EnviosFormulario\Tables;

use App\Filament\Resources\EnviosFormulario\Actions\MarcarComoAtendido;
use App\Filament\Resources\EnviosFormulario\EnvioFormularioResource;
use Filament\Actions\DeleteAction;
use Filament\Actions\ViewAction;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

/**
 * La lista de envíos de los formularios, del más reciente al más antiguo, de solo lectura: cuándo llegó, de qué
 * formulario viene, el nombre y el correo de quien escribió y si ya está atendido (landing-E31). Cada uno se abre, se
 * marca como atendido o se borra (landing-E32 y E33).
 */
class EnviosFormularioTable
{
    public static function configure(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('created_at')
                    ->label('Llegó')
                    ->dateTime('d/m/Y H:i')
                    ->sortable(),
                TextColumn::make('formulario')
                    ->label('Formulario')
                    ->badge()
                    ->formatStateUsing(fn (string $state): string => EnvioFormularioResource::nombreDelFormulario($state)),
                TextColumn::make('nombre')->label(EnvioFormularioResource::etiqueta('nombre'))->searchable(),
                TextColumn::make('correo')->label(EnvioFormularioResource::etiqueta('correo'))->searchable(),
                TextColumn::make('atendido_en')
                    ->label('Atendido')
                    ->dateTime('d/m/Y H:i')
                    ->placeholder('Sin atender'),
            ])
            ->defaultSort('created_at', 'desc')
            ->recordActions([
                ViewAction::make()->label('Abrir'),
                MarcarComoAtendido::make(),
                DeleteAction::make()->label('Borrar'),
            ])
            ->emptyStateHeading('Todavía no llega ningún envío de los formularios.');
    }
}
