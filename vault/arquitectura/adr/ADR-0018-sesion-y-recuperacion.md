---
estado: vigente
grado: D
fuente: acta-2026-11-20-modelo-y-pasarela.md C-223 (C); ADR-0005 (D); openspec/changes/registro-e-inicio-de-sesion/design.md, preguntas abiertas 1, 2, 4, 5 y 6 (B); adenda del 2026-12-28: acta-2026-12-28-unir-mi-lavanderia.md, C-355 (C); adenda del 2026-12-29: acta-2026-12-29-sesion-sin-uso.md, C-368 (C)
fecha: 2026-11-20
dueño: Arthur Naranjo
adr: ADR-0018
supersede:
---
# ADR-0018 — Dónde guarda la app la sesión y cómo se recupera la contraseña

## Contexto

- **El contrato pide** guardar la sesión "de forma segura" y sin pedir la contraseña cada vez
  (`NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3`, Control de acceso); contraseñas que nadie pueda leer (misma página,
  Protección de contraseñas); el correo "al recuperar una contraseña" (`NSV-2026-001-v8.pdf:30:ANEXO B, Sección B.5`);
  y "medidas de seguridad técnicas razonables" (`NSV-2026-001-v8.pdf:10:Cláusula X`).
- **ADR-0005 decide el mecanismo:** tokens de Sanctum para la app y recuperación por correo con un enlace que vence.
  No decide dónde vive el token en el teléfono, la regla de la contraseña, el límite de intentos ni dónde se abre el
  enlace. Son las preguntas abiertas 1, 2, 4, 5 y 6 del diseño de `registro-e-inicio-de-sesion`.

## Criterios y pesos

Los de la matriz `vigente` (C-142): familiaridad (30), velocidad (25), proveedor (15), tiempo real (10), costo (10) y
multi-plaza (10). Puntajes de 1 a 5; el total es la suma ponderada sobre 100. Los puntajes son de Claude y los aprobó
Arthur (C-223).

## Alternativas evaluadas

**Dónde guarda la app el token:**

| Alternativa | Familiaridad (30) | Velocidad (25) | Proveedor (15) | Tiempo real (10) | Costo (10) | Multi-plaza (10) | **Total** |
|---|---|---|---|---|---|---|---|
| **A. Almacenamiento cifrado del sistema** (Keychain en iPhone, Keystore en Android) con `expo-secure-store` | 4 | 5 | 5 | 5 | 5 | 5 | **94** |
| B. Almacenamiento local sin cifrar (`AsyncStorage`) | 4 | 5 | 4 | 5 | 5 | 5 | **91**, pero se descarta |

**B se descarta** porque guarda el token en texto legible: no es "de forma segura".

**Dónde se abre el enlace de recuperación:**

| Alternativa | Familiaridad (30) | Velocidad (25) | Proveedor (15) | Tiempo real (10) | Costo (10) | Multi-plaza (10) | **Total** |
|---|---|---|---|---|---|---|---|
| **A. Una página web del servidor,** con el formulario de la contraseña nueva | 5 | 5 | 5 | 5 | 5 | 5 | **100** |
| B. Un enlace profundo que abre la app | 3 | 2 | 4 | 5 | 4 | 5 | **69** |

- **B** necesita el dominio comprado (DD-023) y la configuración de enlaces en las dos tiendas, que todavía no existen.
- **A** es Laravel puro, que Arthur ya usa, y funciona desde cualquier buzón.

## Decisión

Lo decidió Arthur el 2026-11-20 (C-223):

1. **El token de la sesión** se guarda en el almacenamiento cifrado del sistema con `expo-secure-store`. Al cerrar la
   sesión, o si el servidor ya no lo reconoce, se borra.
2. **La contraseña** pide un mínimo de **8 caracteres**. El valor vive en la configuración del servidor.
3. **El límite de intentos** es de **5 por minuto**, por correo y por dirección, en el inicio de sesión y al pedir la
   recuperación. Al pasarlo, el servidor responde que hay demasiados intentos. El valor vive en configuración.
4. **El enlace de recuperación** abre una página web del servidor, vence a los **60 minutos** y sirve una sola vez. El
   plazo vive en configuración.
5. **Pedir la recuperación responde igual** exista o no la cuenta. Solo la cuenta que existe recibe el correo.
6. **Crear la contraseña nueva cierra las sesiones abiertas** de la cuenta: se revocan todos sus tokens.

## Consecuencias

- **Positivas:**
  - el token no queda legible en el teléfono;
  - nadie puede averiguar qué correos tienen cuenta a través de la recuperación;
  - quien recupera su contraseña saca a cualquiera que tuviera su sesión.
- **Negativas:**
  - la página de recuperación es web, fuera de la app;
  - mientras no haya dominio ni HTTPS, en local se prueba con el túnel de `cloudflared` (diseño del cambio). SEG-1 se
    acredita en `publicacion`.
- **Condiciona:** registro-E03, E11, E13 y E22 a E25, y los escenarios nuevos registro-E30 y E31 (límite de intentos).

## Criterio de reversión

- **El enlace profundo (B):** se reabre si EL CLIENTE pide que la recuperación ocurra dentro de la app, cuando exista
  el dominio.
- **La contraseña y el límite:** se ajustan en configuración si una revisión de seguridad lo pide. Sin código nuevo.

## Costo estimado de revertir

- **Pasar la recuperación a un enlace profundo:** de 6 a 10 horas, más el dominio y la configuración de las tiendas.
- **Cambiar el almacenamiento del token:** de 1 a 2 horas; las personas tendrían que volver a iniciar sesión una vez.

## Adenda del 2026-12-28: el límite por dirección y las contraseñas fáciles

Arthur la pidió después de una revisión de los tres registros en el servidor de prueba (C-355). Las cifras son técnicas, las
propuso Claude y viven en configuración; ninguna viene del contrato, que en su ANEXO A tampoco nombra estas medidas.

- **Lo que faltaba.** El límite de la decisión 3 cuenta por correo **y** dirección: cambiar de correo en cada intento lo
  esquiva. Y la regla de la decisión 2 solo pide 8 caracteres: aceptaba `12345678`.
- **Límite por dirección** (registro-E39): **30 intentos por minuto** en el inicio de sesión, en la recuperación y en los
  registros, y **20 cuentas nuevas por hora** entre todos los registros, también los repartidores que registra una lavandería.
  En IPv6 cuenta la red /64, porque una sola conexión suele recibirla entera. Son holgados por criterio técnico (SIN
  VERIFICAR): muchas personas pueden salir por una misma dirección, como en un Wi-Fi compartido.
- **Las llaves de los contadores empiezan con `|` y su nombre.** Laravel las junta con el nombre del límite sin separarlos: la
  revisión del código encontró que un correo escrito a propósito reiniciaba el tope por hora.
- **Contraseñas fáciles** (registro-E40): se rechazan las 10 mil más usadas de la lista de SecLists (licencia MIT, incluida en
  `servidor/resources/contrasenas/comunes.txt`; `github.com/danielmiessler/SecLists`, consultada el 2026-12-28), las repetidas o
  seguidas, y las que solo son una palabra común, la marca, el nombre o el correo. No se eligió el servicio que consulta
  contraseñas filtradas por internet: mandaría a un tercero un dato derivado de la contraseña y el registro dependería de él.
- **Lo que no cubre.** No detiene a quien use muchas redes a la vez. Las cuentas creadas con Google no cuentan en el tope por
  hora: ya tienen su límite de 5 intentos por minuto y piden una cuenta real de Google. Y no comprueba que el correo sea de la
  persona: la verificación del correo está fuera del contrato
  (`openspec/changes/registro-e-inicio-de-sesion/proposal.md`).
- **Condición al desplegar:** si el servidor queda detrás de un proxy, se declara de confianza (`trustProxies`). Si no,
  todas las personas cuentan como una sola dirección y el límite las frena juntas.

## Adenda del 2026-12-29: la sesión que nadie usa se cierra sola

Arthur notó que la app sigue con la sesión iniciada al cerrarla y abrirla, sin un punto en que se cierre por seguridad
(C-368). Tenía razón en lo segundo: los tokens de usuario, lavandería y repartidor no vencían nunca.

- **Lo que no cambia.** Cerrar la app no cierra la sesión: el contrato pide mantenerla abierta "de forma segura, sin necesidad
  de que escriba su contraseña cada vez" (`NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3`, Control de acceso).
- **Lo que se agrega** (registro-E42). El servidor deja de reconocer la sesión que pasa su tope sin uso, y la app pide entrar
  otra vez y dice por qué:

  | Papel | Tope sin uso | Por qué |
  |---|---|---|
  | Usuario | 30 días | Solo ve lo suyo, y no todos lavan cada semana |
  | Lavandería y repartidor | 24 horas | Ven el nombre, el teléfono y la dirección de sus clientes |
  | Administración | 24 horas, y a los 30 días aunque la use a diario (ADR-0022, decisión 2) | Ve a todas las personas y el dinero |

- **Las cifras son técnicas,** las propuso Claude y viven en configuración (`acceso.minutos_sin_uso`); ninguna viene del
  contrato. Quien usa la app a diario casi nunca vuelve a escribir su contraseña.
- **Lo que se descartó.** Cerrar la sesión cada vez que se cierra la app: contradice el contrato. Pocos minutos u horas: pide la
  contraseña casi cada vez, y a quien reparte, en la calle. Una fecha fija para todos: saca también a quien sí la usa.
- **Los avisos de pedidos siguen llegando** al teléfono con la sesión cerrada por falta de uso: solo dicen el folio, y sin ellos
  el repartidor no se enteraría de un pedido nuevo.
- **Lo que no cubre.** Un teléfono robado y desbloqueado sirve mientras se use dentro del tope. Para eso están la recuperación de
  la contraseña, que cierra todas las sesiones (decisión 6), y el bloqueo de la cuenta por la administración.
- **Revertir:** subir los minutos en la configuración, sin código ni versión nueva de la app.

## Trazabilidad

Satisface F-T07, F-T09 y F-T13 (`NSV-2026-001-v8.pdf:20:ANEXO A, Sección A.3`; `:30:ANEXO B, Sección B.5`) y la
Cláusula X (p. 10) · Respeta ADR-0005 y ADR-0014 · Dependen de ella `registro-e-inicio-de-sesion` y, para cerrar
sesiones, `perfil-y-soporte`.
