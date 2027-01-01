---
estado: vigente
grado: B
fuente: sesión de Arthur Naranjo del 2026-12-28; acta-2026-12-28-unir-mi-lavanderia.md (C-354 a C-359)
fecha: 2026-12-28
dueño: Arthur Naranjo
rama: feat/registro-de-lavanderia
situacion: terminada
toca: openspec/changes/alta-de-lavanderias/, openspec/changes/direcciones/, openspec/changes/administracion-en-la-app/, openspec/changes/registro-e-inicio-de-sesion/, servidor/app/Direcciones/, movil/src/direcciones/, movil/src/alta-lavanderias/, vault/arquitectura/adr/ADR-0009-mapas.md, vault/meta/deuda/DD-137.md, servidor/app/Http/Controllers/Api/RegistroDeSocioController.php, movil/app/registro-de-lavanderia.tsx, movil/src/acceso/
---
# Unir mi lavandería desde el registro

**Para qué.** Que una lavandería cree su cuenta desde la app, sin esperar un correo ([[acta-2026-12-28-unir-mi-lavanderia]]).
La rama sale del `main` de Nadir, que ya trae el PR #15.

**Cómo quedó.** El registro pregunta "¿Qué quieres hacer?" y suma "Unir mi lavandería". La cuenta nace con el rol de
socio lavandería y la app abre el registro del negocio, que queda pendiente hasta su alta en la administración.

**Cómo se comprobó.** Con todos los cambios de la rama: la app completa, 3,073 de 3,073, con tipos y estilo limpios; el
servidor completo, 2,161 de 2,161, con el análisis estático y el estilo limpios.

**La dirección del negocio, con ayuda (C-358 y C-359).** Sugerencias mientras se escribe la calle, las colonias y el
municipio con el código postal, en el registro y en el perfil (alta-lavanderias-E42 y E43). Sin un punto cercano, la lista
empieza por La Laguna y Durango (direcciones-E32), y el servidor de prueba también ubica esas ciudades. La revisión encontró
que al cambiar el código postal podía quedar el municipio anterior, y que "Hidalgo 120" dejaba la lista vacía: los dos se
corrigieron con su prueba. Quedan dos casos raros en la tarea 5.6 de `openspec/changes/direcciones/tasks.md`.

**Los registros, más seguros (C-355).** Un límite por dirección de internet en las entradas públicas y el rechazo de
contraseñas fáciles (registro-E39 y E40; [[ADR-0018-sesion-y-recuperacion]], adenda del 2026-12-28).
La revisión del código, antes del PR, encontró que un correo escrito a propósito reiniciaba el tope por hora, que en IPv6 no
frenaba y que la ruta de los repartidores de una lavandería quedaba fuera: los tres se corrigieron con su prueba.

**El recorrido completo, en el servidor de prueba.** Por la API y con datos inventados: la cuenta se crea, el negocio se
registra en Durango y queda pendiente, el cliente no lo ve, la administración lo aprueba y entonces el cliente lo ve. Al
terminar se dio de baja. Salió un hueco del entorno, no del código: a esa base le faltaba el catálogo del territorio y sin él
ninguna lavandería puede elegir municipio. Se cargó con `direcciones:cargar-catalogo`; producción también lo necesita, y
usarlo ahí espera la licencia (DD-138). Falta tocar las pantallas de este recorrido en el celular.

**La prueba en el celular.** Arthur autorizó un túnel de Cloudflare hacia un servidor de prueba en su PC, con una base
aparte y datos inventados (C-357). En su Wi-Fi la app no conectaba, y con una APK que usa IPv4 primero, sí. Ese ajuste **no
está en el proyecto**: se decide en [[DD-162]].

**El PR.** [#16](https://github.com/nhadadn/Lavandi/pull/16), abierto por Arthur el 2026-12-29.

**Falta.** Que Nadir lo acepte y confirme DD-053. Quedan abiertas [[DD-161]], [[DD-162]] y [[DD-163]].
