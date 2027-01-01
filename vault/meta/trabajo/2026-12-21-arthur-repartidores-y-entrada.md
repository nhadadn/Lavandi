---
estado: vigente
grado: B
fuente: sesión de Arthur Naranjo del 2026-12-21; acta-2026-12-21-repartidores-y-entrada.md (C-320 a C-329)
fecha: 2026-12-21
dueño: Arthur Naranjo
rama: feat/lavanderia-sus-repartidores
situacion: terminada
toca: openspec/changes/repartidor/, openspec/changes/registro-e-inicio-de-sesion/, servidor/app/Repartidores/, servidor/app/Http/Controllers/Api/RepartidoresDeLaLavanderiaController.php, movil/app/lavanderia/, movil/src/repartidores-lavanderia/, movil/src/piezas/
---
# Los repartidores de la lavandería, el ojo de la contraseña y el reintento

**Para qué.** Lo que Arthur pidió mientras probaba la app en su celular ([[acta-2026-12-21-repartidores-y-entrada]]).
La rama sale de `feat/asuetos-borrado-y-tableta` ([[2026-12-19-arthur-asuetos-y-borrado]]).

| Qué | Cómo quedó |
|---|---|
| La lavandería y sus repartidores (C-320) | "Mis repartidores", desde sus pedidos: los ve con su estado y registra a uno, que queda pendiente del alta (repartidor-E50 a E52). Fuera del contrato: [[DD-159]] |
| Asignar un pedido | Ya existía: "Asignar repartidor" en cada pedido aceptado (repartidor-E38 a E42) |
| El ojo de la contraseña (C-321) | En todos los campos de contraseña de la app (registro-E37) |
| Reintentar la conexión (C-321) | "Intentar de nuevo" en las pantallas que no lo tenían (registro-E38) |
| Las confirmaciones (C-322) | Un diálogo de la app en lugar del de Android, en todos los módulos (estados-E35) |
| Más amigable (C-323) | Íconos y tarjetas en los módulos de la lavandería y del repartidor; ADR-0013, adenda del 2026-12-21 |
| De quién es cada repartidor (C-324) | "Tus repartidores" y "De tu lavandería" al asignar; "Independiente" en la administración (repartidor-E53) |
| El estilo de los mocks (C-325) | La Propuesta 04 en los módulos de la lavandería y del repartidor; faltan la administración y lo demás del usuario |
| El rechazo del repartidor (C-327) | El pedido dice "Falta repartidor", quién lo rechazó y "Asignar a otro" (repartidor-E54) |
| Asignar varios (C-327) | Varios pedidos a un repartidor con una confirmación (repartidor-E55) |
| Filtros y orden (C-327 y C-328) | Con conteo en la lavandería y el repartidor; lo nuevo hasta arriba (pedidos-lavanderia-E22 y E23; repartidor-E56 y E57) |
| El usuario (C-329) | La barra de avance en "Mis pedidos" y el inicio (historial-E24), y la pantalla principal nueva con barra inferior (cercanas-E28) |

**Falta.** El estilo nuevo en lo demás del usuario y en la administración, según lo que Arthur opine de este. Que la lavandería dé de baja o desligue a un repartidor sigue siendo de la administración: no se pidió.

**Comprobado (C-327 a C-329).** El servidor completo pasa: 2,101 de 2,101. La app completa pasa: 3,047 de 3,047 (corrida
del 2026-12-25, después de corregir las 7 fallas de la primera). Se vio en el emulador: los filtros, "Asignar varios",
"Mis pedidos" y la pantalla principal. Falta mandar una asignación de varios contra el servidor real desde la app.

**Presentación para lavanderías (2026-12-25, a petición de Arthur).** Se rehízo en PowerPoint editable y PDF la
presentación corregida de 17 láminas (C-308), con el texto que se ve en ella. Vive fuera del repositorio, en
`notas-locales/presentacion-lavanderias-2026-12-25/`. No se ha enviado. Conserva "0.005 %" para fundadoras y "5 %" regular,
que siguen sin confirmarse (DD-153, en la rama `repartidores-de-la-lavanderia/lavandi`).

En la misma carpeta quedaron actualizadas las tres del 2026-12-07 (C-262: normal, de barrio y con reparto propio), con lo
que Nadir respondió en su rama `cliente/reunion-2026-12-03` (C-269 a C-273 y C-275). Dicen 20 % regular y 10 % por tres
años para fundadoras, que no coincide con la corregida (DD-153). Sigue por definir qué recibe la lavandería por el envío
cuando reparte su gente (DD-019).

**Presentación de avance para el cliente (2026-12-25).** Arthur la pidió en PowerPoint porque el cliente entiende mejor así
que en PDF. Son 14 láminas con pantallas reales de la app y de la página, en `notas-locales/presentacion-avance-2026-12-25/`.
No se ha enviado: falta que Nadir la apruebe (`CLAUDE.md` §5). Usa el conteo del 2026-12-19 (16, 57 y 3 de 76) y enseña la
Propuesta 08 como diseño sin construir. No menciona la fecha del contrato.

**Enviadas a Nadir (2026-12-25).** Arthur dijo que ya le mandó todo a Nadir. Falta su respuesta: si aprueba mandarlas al
cliente, y qué comisión vale (DD-153).

**Comprobado (C-322 a C-325).** La suite completa de la app pasa: 3,029 de 3,029, con tipos y estilo limpios. Falta verlo en
un teléfono.

**Comprobado (C-320 y C-321).** Las suites completas del servidor y de la app corrieron. En la app fallaron 2 pruebas de 3,023: pedían que
no hubiera botón para ver la contraseña. Se actualizaron por C-321 y su archivo pasa (33 de 33). En el servidor falló 1 de 2,097:
el barrido contra fugas topó con el límite de intentos del registro nuevo, sin fuga de datos. El límite pasó a contar por
cuenta; después corrieron solo esas pruebas y las de autorización (48 de 48), no la suite completa. Falta la APK y ver las
pantallas nuevas en un teléfono.

**Para el PR (2026-12-27).** Arthur pidió subirlo. A la rama se le unieron `ci/analisis-estatico` (parches de seguridad y
análisis estático) y `repartidores-de-la-lavanderia/lavandi` (acta del 2026-12-18 y DD-152 a DD-154). Se actualizaron 4
paquetes más de PHP con avisos de seguridad y `composer audit` queda sin avisos. El servidor completo pasa, 2,101 de
2,101; después se quitó un filtro sobrante en las fotos del repartidor y se repitieron solo sus pruebas (132 de 132). El
análisis estático y el estilo pasan. La app no cambió desde su corrida del 2026-12-25 (3,047 de 3,047). Queda fuera
`kit/presentaciones-lavandi`, que choca con el PR #8 de Nadir. "Asignar varios" (C-327) no está literal en el contrato:
falta decírselo a Nadir.

**Vista previa de la landing (2026-12-27).** Arthur pidió subirla y la autorizó. Es una copia fija en su cuenta de Cloudflare
(Workers, sin costo), con los formularios desactivados, el mapa marcado como de ejemplo y fuera de los buscadores. No
es la publicación del contrato: no usa `lavandi.mx` ni la cuenta de EL CLIENTE, y no cierra DD-070 ni DD-023. La copia y
su configuración están en `notas-locales/landing-vista-previa-2026-12-27/`. Falta corregir en el servidor: el texto de
"Pagos seguros" todavía nombra a Conekta (`servidor/config/landing.php:246`).

**Lo que pidió el cliente en audio (2026-12-28).** Requisitos para entrar y hora de entrega
([[acta-2026-12-28-requisitos-de-las-lavanderias]]). Hecho: la app dice qué mostrar en las fotos (alta-lavanderias-E39) y las
cuatro presentaciones explican los requisitos; la versión anterior quedó en `version-2026-12-25/`. Pasan las 155 pruebas de
la app de esa parte, con tipos y estilo limpios; no se repitió la suite completa. La hora de entrega está fuera del
contrato y espera a Nadir (DD-151).

**PR (2026-12-28).** <https://github.com/nhadadn/Lavandi/pull/15>, abierto por Arthur hacia el `main` de Nadir.
