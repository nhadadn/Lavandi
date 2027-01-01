<?php

namespace App\Pedidos;

use App\Models\Pedido;
use Carbon\CarbonImmutable;
use Illuminate\Validation\ValidationException;

/**
 * El día y la hora en que la lavandería dice, al aceptar el pedido, que estará lista la ropa (Orden de Cambio 3, punto
 * I; pedidos-lavanderia-E24 a E28): desde cuándo y hasta cuándo la puede poner, y cómo sale en la API.
 *
 * Va después de que termina la ventana de recolección y después de ahora: antes, la ropa todavía no llega. El último día
 * es un límite técnico, para que un error de captura no prometa una fecha lejana (config/pedidos.php).
 */
final class HoraLista
{
    public const SIN_HORA = 'Elige el día y la hora en que estará lista la ropa.';

    private const MUY_PRONTO = 'Elige una hora que sea después de la recolección y que no haya pasado.';

    private const MUY_LEJOS = 'Ese día está muy lejos. Elige uno más cercano.';

    /**
     * La primera hora en punto que la lavandería puede poner, en la hora de la plaza.
     */
    public static function desde(Pedido $pedido): CarbonImmutable
    {
        return $pedido->plaza->horaLocal(self::minimo($pedido))->startOfHour()->addHour();
    }

    /**
     * El último día que puede poner, completo, en la hora de la plaza.
     */
    public static function hasta(Pedido $pedido): CarbonImmutable
    {
        return self::desde($pedido)->addDays(max(0, (int) config('pedidos.dias_para_estar_lista')))->endOfDay();
    }

    /**
     * El instante de ese día y esa hora de la plaza del pedido.
     *
     * @param  string  $fecha  AAAA-MM-DD
     * @param  string  $hora  HH:MM
     */
    public static function instante(Pedido $pedido, string $fecha, string $hora): CarbonImmutable
    {
        return CarbonImmutable::parse("{$fecha} {$hora}", $pedido->plaza->zona_horaria)->utc();
    }

    /**
     * @throws ValidationException si esa hora no la puede poner (pedidos-lavanderia-E26)
     */
    public static function revisar(Pedido $pedido, CarbonImmutable $estaraLista): void
    {
        $falla = match (true) {
            $estaraLista->lte(self::minimo($pedido)) => self::MUY_PRONTO,
            $estaraLista->gt(self::hasta($pedido)) => self::MUY_LEJOS,
            default => null,
        };

        if ($falla !== null) {
            throw ValidationException::withMessages(['hora' => $falla]);
        }
    }

    /**
     * La que puso la lavandería, con el desfase de la plaza y en su hora; null si el pedido no la tiene. Espera cargada
     * la plaza.
     *
     * @return array{instante: string, fecha: string, hora: string}|null
     */
    public static function paraLaApp(Pedido $pedido): ?array
    {
        if ($pedido->estara_lista_en === null) {
            return null;
        }

        $local = $pedido->plaza->horaLocal($pedido->estara_lista_en);

        return ['instante' => $local->toIso8601String(), 'fecha' => $local->toDateString(), 'hora' => $local->format('H:i')];
    }

    /**
     * Desde qué día y hora y hasta qué día la puede poner, para que la app ofrezca solo esas. Espera cargada la plaza.
     *
     * @return array{desde: array{fecha: string, hora: string}, hasta: string}
     */
    public static function limites(Pedido $pedido): array
    {
        $desde = self::desde($pedido);

        return [
            'desde' => ['fecha' => $desde->toDateString(), 'hora' => $desde->format('H:i')],
            'hasta' => self::hasta($pedido)->toDateString(),
        ];
    }

    private static function minimo(Pedido $pedido): CarbonImmutable
    {
        return $pedido->ventana_fin->max(CarbonImmutable::now());
    }
}
