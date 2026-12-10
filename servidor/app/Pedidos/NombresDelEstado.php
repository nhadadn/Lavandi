<?php

namespace App\Pedidos;

use App\Models\EstadoPedido;
use LogicException;

/**
 * Cómo nombra la administración cada estado del pedido: por su estado operativo, el que guarda el pedido (ADR-0021 y su
 * adenda), y no por el paso que ve el usuario. Así la administración distingue un pedido que espera la respuesta de la
 * lavandería (Confirmado) de uno aceptado, y Listo de En proceso de entrega. Los nombres son los del contrato: los cinco
 * del usuario (Módulo A #12), la respuesta de la lavandería (Módulo B #2) y su último botón (Módulo B #3).
 *
 * Vivía en el panel (App\Filament\EstadosDelPedido) y se movió aquí sin cambiar ningún nombre, para que el panel y la API
 * de la administración nombren igual (ADR-0022, decisión 9; openspec/changes/administracion-en-la-app/, tarea 1.7). La
 * llaman el monitoreo del panel, sus marcadores (MarcadoresDelMonitoreo), la ficha del usuario (HistorialDelUsuario) y
 * el monitoreo de la app, para sus pedidos y para decir cuáles son sus estados activos (deLosCodigos()).
 *
 * Un estado que no está aquí se nombra como lo ve el usuario.
 */
final class NombresDelEstado
{
    /** @var array<string, string> */
    public const NOMBRES = [
        EstadoPedido::POR_PAGAR => 'Por pagar',
        EstadoPedido::CONFIRMADO => 'Confirmado',
        EstadoPedido::ACEPTADO => 'Aceptado',
        EstadoPedido::RECHAZADO => 'Rechazado',
        EstadoPedido::RECOLECTADO => 'Recolectado',
        EstadoPedido::EN_PROCESO => 'En proceso',
        EstadoPedido::LISTO => 'Listo',
        EstadoPedido::EN_ENTREGA => 'En proceso de entrega',
        EstadoPedido::ENTREGADO => 'Entregado',
    ];

    public static function nombre(EstadoPedido $estado): string
    {
        return self::NOMBRES[$estado->codigo] ?? $estado->nombre_usuario;
    }

    /**
     * Los estados de la lista, en su orden, cada uno con su código y su nombre: el que nombre() le da a un pedido en ese
     * estado, también si su código no está en NOMBRES, que se nombra como lo ve el usuario. Lo usa el monitoreo de la app
     * con Pedido::ESTADOS_ACTIVOS_DEL_MONITOREO para decir cuáles son sus estados activos (administracion-app-E69).
     *
     * Un código que no está en el catálogo estados_pedido es una falla del código, no un dato: ningún pedido puede estar
     * en ese estado.
     *
     * @param  list<string>  $codigos
     * @return list<array{codigo: string, nombre: string}>
     */
    public static function deLosCodigos(array $codigos): array
    {
        $catalogo = EstadoPedido::query()->whereIn('codigo', $codigos)->get()->keyBy('codigo');

        return array_map(function (string $codigo) use ($catalogo): array {
            $estado = $catalogo->get($codigo) ?? throw new LogicException("El estado {$codigo} no está en estados_pedido.");

            return ['codigo' => $codigo, 'nombre' => self::nombre($estado)];
        }, $codigos);
    }
}
