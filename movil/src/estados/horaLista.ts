// El día y la hora en que la lavandería dice, al aceptar un pedido, que estará lista la ropa (Orden de Cambio 3, punto I;
// pedidos-lavanderia-E24 a E28 y estados-E37). Los da el servidor en la hora de la plaza, y así se muestran: la app no
// los pasa a la hora del teléfono. También lee desde cuándo y hasta qué día la lavandería los puede poner, y arma con
// eso los días y las horas en punto que ofrece su pantalla.
import { diasEntre } from '../agenda/fechas';
import { esObjeto } from '../configuracion/lectura';

export interface HoraLista {
  /** AAAA-MM-DD, el día en la plaza. */
  fecha: string;
  /** "17:00", en la hora de la plaza. */
  hora: string;
}

/** Lo que se puede elegir: desde esa hora en punto y hasta ese día, completo (pedidos-lavanderia-E26). */
export interface LimitesDeLaHora {
  desde: HoraLista;
  hasta: string;
}

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const HORA = /^\d{2}:\d{2}$/;

/** La hora que puso la lavandería; null si no la hay, como en un pedido aceptado antes de este cambio. */
export function leerHoraLista(datos: unknown): HoraLista | null {
  return esObjeto(datos) &&
    typeof datos.fecha === 'string' &&
    FECHA.test(datos.fecha) &&
    typeof datos.hora === 'string' &&
    HORA.test(datos.hora)
    ? { fecha: datos.fecha, hora: datos.hora }
    : null;
}

/** Lo que se puede elegir; null si el pedido ya no espera respuesta. */
export function leerLimitesDeLaHora(datos: unknown): LimitesDeLaHora | null {
  const desde = esObjeto(datos) ? leerHoraLista(datos.desde) : null;
  return esObjeto(datos) && desde && typeof datos.hasta === 'string' && FECHA.test(datos.hasta)
    ? { desde, hasta: datos.hasta }
    : null;
}

/** Los días que se pueden elegir, AAAA-MM-DD. */
export function diasParaElegir({ desde, hasta }: LimitesDeLaHora): string[] {
  return diasEntre(desde.fecha, hasta);
}

// Las partes del día, en el orden en que se ofrecen: la madrugada al final, porque casi nunca se usa.
const PARTES_DEL_DIA = [
  { nombre: 'Mañana', de: 6, a: 11 },
  { nombre: 'Tarde', de: 12, a: 18 },
  { nombre: 'Noche', de: 19, a: 23 },
  { nombre: 'Madrugada', de: 0, a: 5 },
] as const;

/** Las horas en punto que se pueden elegir ese día, por parte del día; una parte sin horas no sale. */
export function horasParaElegir({ desde }: LimitesDeLaHora, fecha: string): { parte: string; horas: string[] }[] {
  return PARTES_DEL_DIA.map(({ nombre, de, a }) => ({
    parte: nombre,
    horas: Array.from({ length: a - de + 1 }, (_, indice) => `${String(de + indice).padStart(2, '0')}:00`).filter(
      (hora) => fecha > desde.fecha || hora >= desde.hora,
    ),
  })).filter(({ horas }) => horas.length > 0);
}
