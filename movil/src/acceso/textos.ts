// Los textos de la entrada a la app que no son mensajes de error (esos viven en ./mensajes.ts), juntos para revisarlos
// en un solo lugar. Ninguno trae el nombre del producto ni el dominio (CLAUDE.md §5).
//
// La elección del registro, "¿Qué quieres hacer?" (C-256 y C-354; registro-E35, repartidor-E04 y alta-lavanderias-E40):
// al registrarse, la persona elige si pide el servicio (Módulo A), reparte (Módulo C) o une su lavandería (Módulo B).
//
// Provisional: son textos nuevos de la app, sin imagen en las propuestas de los mocks. Esperan que Arthur los apruebe en
// la spec o en una adenda de los mocks.

export const TEXTOS_DE_LA_ENTRADA = {
  /** La pregunta sobre las pestañas de los dos registros. */
  queQuieresHacer: '¿Qué quieres hacer?',
  /** La pestaña del registro del usuario. */
  pedir: 'Pedir',
  /** La pestaña del registro del repartidor. */
  repartir: 'Repartir',
  /** La pestaña de quien tiene una lavandería y quiere unirla. */
  unir: 'Unir mi lavandería',

  // La cuenta de quien une su lavandería (alta-lavanderias-E40).
  uneTuLavanderia: 'Une tu lavandería',
  queSigueAlUnirla:
    'Primero crea tu cuenta y después registra tu negocio. La administración lo revisa antes de que recibas pedidos.',
  crearCuentaYSeguir: 'Crear cuenta y seguir',

  // El saludo del inicio de sesión (bienvenida-E08): a quien vuelve, el del mock a02-inicio-sesion; a quien llega sin
  // que en el teléfono haya habido una sesión, uno que no dice "de nuevo" y le ofrece primero crear su cuenta.
  holaDeNuevo: 'Hola de nuevo',
  paraQuienVuelve: (nombreDeLaApp: string) => `Entra a ${nombreDeLaApp}.`,
  bienvenida: 'Te damos la bienvenida',
  paraQuienLlega: (nombreDeLaApp: string) =>
    `Crea tu cuenta para pedir en ${nombreDeLaApp}. Si ya tienes una, entra con tu correo.`,
  crearCuenta: 'Crear cuenta',
  oEntra: 'o entra con tu cuenta',

  // El nombre en el registro del usuario (registro-E36): la lavandería y el repartidor necesitan saber a quién recogen.
  nombre: 'Tu nombre',
} as const;
