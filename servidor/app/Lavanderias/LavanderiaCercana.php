<?php

namespace App\Lavanderias;

/**
 * Una lavandería de la consulta de cercanas, con lo que lleva su pin y su tarjeta en el mapa (cercanas-E06 y E12): su
 * identificador público, su nombre, su ubicación, su distancia en línea recta al punto de la consulta, el promedio y el
 * número de sus calificaciones, y su foto principal con URL firmada (cercanas-E29).
 */
final readonly class LavanderiaCercana
{
    /**
     * @param  array{url: string, vence_en: string}|null  $foto  La principal; null si no tiene fotos.
     */
    public function __construct(
        public string $idPublico,
        public string $nombre,
        public float $latitud,
        public float $longitud,
        public int $distanciaMetros,
        public ?float $calificacionPromedio,
        public int $numeroDeCalificaciones,
        public ?array $foto,
    ) {}

    /**
     * @return array{
     *     id_publico: string,
     *     nombre: string,
     *     latitud: float,
     *     longitud: float,
     *     distancia_metros: int,
     *     calificacion_promedio: float|null,
     *     numero_de_calificaciones: int,
     *     foto: array{url: string, vence_en: string}|null
     * }
     */
    public function toArray(): array
    {
        return [
            'id_publico' => $this->idPublico,
            'nombre' => $this->nombre,
            'latitud' => $this->latitud,
            'longitud' => $this->longitud,
            'distancia_metros' => $this->distanciaMetros,
            'calificacion_promedio' => $this->calificacionPromedio,
            'numero_de_calificaciones' => $this->numeroDeCalificaciones,
            'foto' => $this->foto,
        ];
    }
}
