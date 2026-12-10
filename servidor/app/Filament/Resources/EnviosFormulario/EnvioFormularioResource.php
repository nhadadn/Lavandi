<?php

namespace App\Filament\Resources\EnviosFormulario;

use App\Autorizacion\Autorizacion;
use App\Filament\Resources\EnviosFormulario\Pages\ListEnviosFormulario;
use App\Filament\Resources\EnviosFormulario\Pages\ViewEnvioFormulario;
use App\Filament\Resources\EnviosFormulario\Schemas\EnvioFormularioInfolist;
use App\Filament\Resources\EnviosFormulario\Tables\EnviosFormularioTable;
use App\Http\Requests\FormularioDeContactoRequest;
use App\Http\Requests\FormularioDeInteresRequest;
use App\Http\Requests\FormularioDeLaPortadaRequest;
use App\Models\EnvioFormulario;
use App\Models\Usuario;
use BackedEnum;
use Filament\Facades\Filament;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * Los envíos guardados de los formularios de la portada en el panel (C-269; openspec/changes/landing/, tarea 5.6): la
 * lista, del más reciente al más antiguo (landing-E31), la ficha de cada envío con cada campo con su etiqueta, "marcar
 * como atendido" (landing-E32) y el borrado (landing-E33). El Módulo D no enumera esta vista
 * (NSV-2026-001-v8.pdf:19:ANEXO A, Sección A.3): la pidió Arthur.
 *
 * - No da de alta ni edita: lo que escribió quien llenó el formulario no se cambia (landing-E33).
 * - Solo la administración entra, ve, marca o borra (landing-E34): lo decide el componente único de autorización
 *   (Autorizacion::puedeAtenderLosFormulariosDeLaPortada() y enviosFormularioDelPanel()), no una Policy de Filament
 *   (ADR-0019, consecuencias), además de que el panel ya no deja entrar a otra cuenta.
 * - El nombre de cada formulario y la etiqueta de cada campo son los del formulario de la portada y los del correo
 *   (FormularioDeInteresRequest y FormularioDeContactoRequest): una sola fuente.
 */
class EnvioFormularioResource extends Resource
{
    protected static ?string $model = EnvioFormulario::class;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedInbox;

    protected static ?string $recordTitleAttribute = 'nombre';

    protected static ?string $modelLabel = 'envío';

    protected static ?string $pluralModelLabel = 'envíos de los formularios';

    protected static ?string $navigationLabel = 'Formularios de la portada';

    protected static ?string $slug = 'formularios-de-la-portada';

    /**
     * La petición de cada formulario, que sabe su nombre y la etiqueta de cada campo.
     *
     * @var array<string, class-string<FormularioDeLaPortadaRequest>>
     */
    private const FORMULARIOS = [
        EnvioFormulario::INTERES => FormularioDeInteresRequest::class,
        EnvioFormulario::CONTACTO => FormularioDeContactoRequest::class,
    ];

    public static function infolist(Schema $schema): Schema
    {
        return EnvioFormularioInfolist::configure($schema);
    }

    public static function table(Table $table): Table
    {
        return EnviosFormularioTable::configure($table);
    }

    /**
     * Cómo se llama el formulario, como en el correo que lo entrega: "Formulario de contacto".
     */
    public static function nombreDelFormulario(string $formulario): string
    {
        $peticion = self::FORMULARIOS[$formulario] ?? null;

        return $peticion === null ? $formulario : $peticion::nombre();
    }

    /**
     * La etiqueta de un campo, como la ve quien llena el formulario: "Correo electrónico".
     */
    public static function etiqueta(string $campo): string
    {
        $etiquetas = [];

        foreach (self::FORMULARIOS as $peticion) {
            $etiquetas = [...$etiquetas, ...$peticion::etiquetas()];
        }

        return $etiquetas[$campo] ?? $campo;
    }

    /**
     * @return Builder<EnvioFormulario>
     */
    public static function getEloquentQuery(): Builder
    {
        return app(Autorizacion::class)->enviosFormularioDelPanel(self::cuenta());
    }

    public static function canAccess(): bool
    {
        return self::puedeAtender();
    }

    public static function canViewAny(): bool
    {
        return self::puedeAtender();
    }

    public static function canView(Model $record): bool
    {
        return self::puedeAtender();
    }

    public static function canCreate(): bool
    {
        return false;
    }

    public static function canEdit(Model $record): bool
    {
        return false;
    }

    public static function canDelete(Model $record): bool
    {
        return self::puedeAtender();
    }

    public static function canDeleteAny(): bool
    {
        return self::puedeAtender();
    }

    public static function getPages(): array
    {
        return [
            'index' => ListEnviosFormulario::route('/'),
            'view' => ViewEnvioFormulario::route('/{record}'),
        ];
    }

    /**
     * Si la cuenta de la sesión ve, marca y borra los envíos.
     */
    public static function puedeAtender(): bool
    {
        $cuenta = Filament::auth()->user();

        return $cuenta instanceof Usuario && app(Autorizacion::class)->puedeAtenderLosFormulariosDeLaPortada($cuenta);
    }

    private static function cuenta(): Usuario
    {
        /** @var Usuario */
        return Filament::auth()->user();
    }
}
