---
estado: borrador
grado: E
fuente: búsqueda web (WebSearch y WebFetch) pedida por Arthur el 2026-12-01, consultas del 2026-12-01 y 2026-12-02; cada dato con su URL y fecha
fecha: 2026-12-01
dueño: Arthur Naranjo
---

# Investigación externa: registro, inicio de sesión y papeles en Lavandi

## Cómo leer este documento

- **Todo dato de este documento es grado E, SIN VERIFICAR.** Cada uno lleva su URL abierta y su fecha de
  consulta. Ninguno sube a grado C hasta que Nadir o Arthur lo confirme en un acta.
- La sesión cruzó la medianoche. Las consultas de las secciones 1 a 4 se hicieron el **2026-12-01**. Las de la
  sección 5, y las indicadas como tales en las secciones 1, 3 y 4, se hicieron el **2026-12-02**.
- Lo que está marcado **"Inferencia de Claude"** no es un dato: es una lectura o un cálculo mío sobre los datos
  citados. No tiene fuente propia.
- "No encontrado" quiere decir que lo busqué y no lo hallé en una página que pudiera abrir.
- **Lo que no pude abrir:** la tarifa oficial de Meta en CSV o PDF y la calculadora de precios de
  whatsappbusiness.com (el entorno bloqueó la consulta a su API). La cifra de WhatsApp para México viene de dos
  sitios de terceros que dicen copiarla de la tarifa de Meta. La ficha de "Rappi Partners" en la App Store
  devolvió 404.

---

## 1. Apple: App Store Review Guidelines 4.8 y 5.1.1(v)

### 1.1 Versión vigente

- La página de las guías dice al final **"Last Updated: October 16, 2026"**. Fuente:
  https://developer.apple.com/app-store/review/guidelines/ · consulta 2026-12-01 · grado E, SIN VERIFICAR.
- El aviso de esa revisión (16 de octubre de 2026) cambia las guías 1.2, 2.5.19 y la sección 5 sobre trata y
  explotación infantil. **No menciona 4.8 ni 5.1.1.** Fuente: https://developer.apple.com/news?id=vvzx6cul ·
  consulta 2026-12-01 · grado E, SIN VERIFICAR.

### 1.2 Texto de la 4.8 (Login Services), tal como está hoy

> Apps that use a third-party or social login service (such as Facebook Login, Google Sign-In, Log in with X,
> Sign In with LinkedIn, Login with Amazon, or WeChat Login) to set up or authenticate the user's primary
> account with the app must also offer as an equivalent option another login service with the following
> features:
> - the login service limits data collection to the user's name and email address;
> - the login service allows users to keep their email address private as part of setting up their account; and
> - the login service does not collect interactions with your app for advertising purposes without consent.

Fuente: https://developer.apple.com/app-store/review/guidelines/ · consulta 2026-12-01 · grado E, SIN VERIFICAR.

**Excepciones** (no hace falta otro servicio de inicio si):

1. "Your app exclusively uses your company's own account setup and sign-in systems."
2. La app es una tienda alternativa, o se distribuye desde una, y usa el inicio propio de esa tienda.
3. Es una app educativa, empresarial o de negocio que exige una cuenta educativa o empresarial existente.
4. Usa un sistema de identificación ciudadana del gobierno o de la industria, o una identificación electrónica.
5. Es cliente de un servicio de terceros concreto y el usuario entra a su cuenta de correo, red social u otro
   servicio para ver su propio contenido.

Fuente: la misma URL · consulta 2026-12-01 · grado E, SIN VERIFICAR.

### 1.3 Respuestas

**¿Con "Continuar con Google", Lavandi está obligada a ofrecer Sign in with Apple u otra opción equivalente?**

- Sí: Google Sign-In aparece por nombre en la 4.8. La regla pide "another login service" con los tres rasgos de
  arriba. El texto vigente ya no nombra Sign in with Apple como obligatorio. Fuente: guías citadas ·
  2026-12-01 · grado E, SIN VERIFICAR.
- En la práctica, el mensaje de rechazo que App Review manda dice: *"The app uses a third-party login service
  like Google or Facebook, but does not appear to offer an equivalent login option with Sign in with Apple."*
  También dice que Sign in with Apple cumple la 4.8. Era el caso de una app con correo propio más Google y
  Facebook (octubre de 2024; el hilo no dice cómo se resolvió). Fuente:
  https://developer.apple.com/forums/thread/765145 · consulta 2026-12-02 · grado E, SIN VERIFICAR.
- Si el inicio propio de la app (correo, o teléfono y código) cuenta como "opción equivalente", **no lo
  encontré resuelto.** Un hilo del foro de Apple que lo pregunta exactamente (julio de 2024) tiene cero
  respuestas. Fuente: https://developer.apple.com/forums/thread/760113 · consulta 2026-12-02 · grado E,
  SIN VERIFICAR.
- *Inferencia de Claude:* con Google en la pantalla, lo más seguro ante App Review es añadir Sign in with
  Apple. Defender que el inicio propio es la opción equivalente es posible, pero es una discusión con el
  revisor de resultado incierto.

**¿Aplica la 4.8 si el inicio es solo con teléfono y código, o con correo y contraseña propios, sin Google?**

- La primera excepción cubre la app que "exclusively uses your company's own account setup and sign-in
  systems". Fuente: guías citadas · 2026-12-01 · grado E, SIN VERIFICAR.
- *Inferencia de Claude:* un inicio con teléfono y código propio, aunque use Firebase o Twilio por dentro, es el
  sistema de cuentas de la empresa: el usuario no entra con una cuenta de Google ni de otra red. Con esa lectura,
  la 4.8 no obliga a nada. Apple no lo dice con esas palabras.

### 1.4 Regla 5.1.1(v): cuentas y borrado desde la app

Texto (extracto):

> If your app doesn't include significant account-based features, let people use it without a login. If your
> app supports account creation, you must also offer account deletion within the app. Apps may not require
> users to enter personal information to function, except when directly relevant to the core functionality of
> the app or required by law.

Fuente: https://developer.apple.com/app-store/review/guidelines/ · consulta 2026-12-01 · grado E, SIN VERIFICAR.

Lo que pide Apple para el borrado. Fuente:
https://developer.apple.com/support/offering-account-deletion-in-your-app/ · consulta 2026-12-01 · grado E,
SIN VERIFICAR. La página no muestra fecha.

- Se borra la cuenta completa y los datos personales asociados. Desactivarla temporalmente no basta. Si la ley
  obliga a guardar algo, hay que decir qué se guarda.
- Debe ser fácil de encontrar, típicamente en la configuración de la cuenta.
- Se puede mandar a un sitio web para terminar, con liga directa a la página del borrado.
- Fuera de industrias muy reguladas, no se puede exigir una llamada, un correo ni un chat con soporte.
- Se permiten pasos de confirmación, como volver a autenticarse o meter un código enviado al correo o al
  teléfono. Un flujo que haga el borrado innecesariamente difícil no pasa la revisión.
- El borrado se ofrece a todos los usuarios, no solo a quienes cubren leyes como GDPR o CCPA.
- Si se usa Sign in with Apple, hay que revocar los tokens con la REST API de Sign in with Apple.

**Dato adicional de Android (no preguntado, pero aplica a la misma app).** Google Play pide un camino dentro de la
app para borrar la cuenta y sus datos. También pide una liga web para solicitar el borrado sin tener que
reinstalar la app. Fuente: https://support.google.com/googleplay/android-developer/answer/13327111 · consulta
2026-12-02 · grado E, SIN VERIFICAR.

---

## 2. Precios del inicio con teléfono y código a México

### 2.1 Tabla de precios publicados

| Proveedor y canal | Precio publicado | Nivel gratis | Fecha que muestra la página | Fuente (consulta 2026-12-01) |
|---|---|---|---|---|
| **Firebase Authentication / Identity Platform**, SMS a México | **USD 0.04 por SMS enviado** | "The first ten SMS that you send per day are not billed" | No muestra fecha | https://cloud.google.com/identity-platform/pricing — grado E, SIN VERIFICAR |
| Firebase, plan Spark | Phone Auth "Not applicable"; en Blaze, "Billed per SMS sent" | — | No muestra fecha | https://firebase.google.com/pricing — grado E, SIN VERIFICAR |
| **Twilio Verify**, tarifa base | **USD 0.05 por verificación exitosa**, más la tarifa del canal | Prueba gratis sin tarjeta; no hay nivel gratis permanente | "Pricing current as of October 2026" | https://www.twilio.com/en-us/verify/pricing — grado E, SIN VERIFICAR |
| Twilio, SMS saliente a México (número largo) | **USD 0.1819 por segmento**; USD 0.001 por mensaje que termina en "Failed" | — | "Pricing current as of November 2026" | https://www.twilio.com/en-us/sms/pricing/mx — grado E, SIN VERIFICAR |
| Twilio Verify por **WhatsApp** a México | **No encontrado.** La página solo da precios de EE. UU. y se contradice: USD 0.0034 en la tabla y USD 0.0147 en las preguntas frecuentes | — | "October 2026" | https://www.twilio.com/en-us/verify/pricing — grado E, SIN VERIFICAR |
| Twilio WhatsApp (mensajería normal) | Tarifa de Meta más **USD 0.005 de Twilio por mensaje**; advierte "Higher rates may apply based on Meta's international authentication fees" | Solo menciona nivel gratis en mensajes de servicio | "Pricing current as of September 2026" | https://www.twilio.com/en-us/whatsapp/pricing — grado E, SIN VERIFICAR |
| **Meta, WhatsApp Business (Cloud API directa)**, plantilla de autenticación a México | **USD 0.0085 por mensaje entregado** (MXN 0.1565), vigente desde el 1 de octubre de 2026. Sitio que dice haberla verificado el 17 de septiembre de 2026 | No hay nivel gratis para autenticación | Tarifa vigente desde 2026-10-01 | https://www.goeva.ai/en/resources/whatsapp-business-api-pricing-mexico — grado E, SIN VERIFICAR (tercero, no Meta) |
| Mismo dato, segunda fuente | USD 0.0085 autenticación; USD 0.0085 "authentication-international"; vigente desde 2026-10-01 | — | "Updated Nov 11, 2026" | https://voltade.com/learn/whatsapp/whatsapp-api-pricing-changes-october-2026 — grado E, SIN VERIFICAR (tercero, no Meta) |

Lo que sí dice la documentación de Meta. Fuente:
https://developers.facebook.com/docs/whatsapp/pricing · consulta 2026-12-01 · grado E, SIN VERIFICAR.

- El cobro es por mensaje entregado, no por mensaje enviado.
- Hay niveles de volumen solo para mensajes de utilidad y de autenticación. Se cuentan por mercado y se
  reinician cada mes.
- Hay 1,000 mensajes de servicio gratis al mes por número. Aplican a los mensajes de **servicio**, no a las
  plantillas de autenticación.
- La próxima actualización de tarifas es el 1 de enero de 2027. Para el dólar, solo nombra bajas en India e
  Indonesia.
- En la tarifa de octubre de 2026, el único cambio para México fue una subida en marketing.
- La tabla de tarifas por país no viene en el texto de la página: está en CSV y PDF que no pude abrir.

**Discrepancia:** una búsqueda mostró otros sitios con USD 0.0098 para México (tarifa de enero de 2026). No los
abrí, así que no los uso. Antes de presupuestar hay que ver la tarifa oficial de Meta.

### 2.2 Costo por verificación

*Inferencia de Claude:* son sumas sobre las cifras de arriba, suponiendo que llega al primer intento. Cada reenvío
suma otro mensaje.

| Opción | Costo aproximado por verificación exitosa | Nota |
|---|---|---|
| Firebase SMS | USD 0.04 | Las primeras 10 SMS diarias por proyecto no se cobran. Desde septiembre de 2024 exige cuenta de facturación (ver 3.3) |
| Twilio Verify SMS | ≈ USD 0.23 (0.05 + 0.1819) | La página de Verify remite a "international SMS pricing" y no confirma que la tarifa del canal sea exactamente la de SMS normal. Los intentos de envío se cobran aunque fallen |
| Twilio Verify WhatsApp | ≈ USD 0.06 (0.05 + 0.0085) | Estimado. Twilio no publica el precio del canal para México |
| Meta directo, plantilla de autenticación | ≈ USD 0.0085 | Solo se cobra si se entrega. Hay que construir tú el código, su caducidad y los reintentos. El usuario necesita tener WhatsApp |

Twilio Verify incluye la protección contra bombeo de SMS ("Verify Fraud Guard") en la tarifa base. Fuente:
https://www.twilio.com/en-us/verify/pricing · 2026-12-01 · grado E, SIN VERIFICAR.

---

## 3. Riesgos conocidos del inicio con teléfono

### 3.1 Números reciclados

- **Estudio de Princeton** (Kevin Lee y Arvind Narayanan, 3 de mayo de 2021, operadores de EE. UU.):
  - De 259 números ofrecidos a clientes nuevos, "215 of them were recycled and vulnerable to either account
    hijackings or PII indexing".
  - En una semana, 19 de 200 números de prueba seguían recibiendo comunicaciones sensibles, entre ellas códigos
    de autenticación.

  Fuente:
  https://blog.citp.princeton.edu/2021/05/03/phone-number-recycling-creates-serious-security-and-privacy-risks-to-millions-of-people/
  · consulta 2026-12-02 · grado E, SIN VERIFICAR.
- **México, Telcel prepago (política oficial del ciclo de vida de la línea Amigo):**
  - Fase activa: de 1 a 60 días.
  - Fase de "comunicación entrante": 119 días. Solo recibe llamadas y SMS.
  - Fase de inactividad: 246 días. La línea queda totalmente suspendida.
  - Fase de enfriamiento: 5 días.

  Después, la línea se da de baja para que pueda "ser reutilizada para su posterior asignación a un nuevo
  usuario". Fuente: https://www.telcel.com/personas/politicas-y-codigos/ciclo-vital-linea-amigo-prepago ·
  consulta 2026-12-02 · grado E, SIN VERIFICAR.
- **Otros operadores en México** (Expansión, 8 de abril de 2026):
  - Telcel: cerca de 370 días hasta liberar el número.
  - AT&T: suspensión a los 90 días sin saldo, hasta 365 días si había saldo.
  - Movistar: inactividad a los 180 días, hasta 365.
  - Bait: unos 150 días. Después el número "se recicla y se asigna a un nuevo usuario".

  Fuente:
  https://expansion.mx/empresas/2026/04/08/telcel-at-t-movistar-y-bait-cuanto-tardan-en-quitarte-la-linea-y-reasignar-tu-numero
  · consulta 2026-12-02 · grado E, SIN VERIFICAR.
- **Firebase** advierte: "Authentication using only a phone number, while convenient, is less secure than the
  other available methods, because possession of a phone number can be transferred between users." Fuente:
  https://firebase.google.com/docs/auth/android/phone-auth · consulta 2026-12-01 · grado E, SIN VERIFICAR.

### 3.2 Riesgo nuevo en México: el padrón de telefonía móvil ligado a la CURP

- Las líneas no vinculadas a tiempo se suspenden. No hacen llamadas, no envían SMS y no usan datos. No se
  cancelan ni pierden el número, y se reactivan al vincularse. Fuente: N+, 4 de noviembre de 2026, con cifras de
  la CRT al 2 de noviembre:
  https://www.nmas.com.mx/sociedad/van-mas-100-millones-lineas-vinculadas-mexico-asi-avanza-calendario-registro-celulares/
  · consulta 2026-12-01 · grado E, SIN VERIFICAR. El artículo no dice si una línea suspendida **recibe** SMS.
- La fecha límite depende de la terminación del número: 6 hasta el 15 de noviembre, 7 hasta el 30 de noviembre,
  **8 hasta el 15 de diciembre y 9 hasta el 31 de diciembre de 2026**. Había 100.5 millones de líneas
  vinculadas (83.3 %) de unos 120 millones. Fuente: la misma · 2026-12-01 · grado E, SIN VERIFICAR.
- DiDi avisó a sus usuarios: "No pierdas acceso a tus viajes y entregas de comida". Con la línea suspendida, el
  usuario "podría tener dificultades para recibir el código de verificación mediante SMS o llamada". El mismo
  artículo dice que una sesión de WhatsApp ya abierta puede seguir funcionando con Wi-Fi. Fuente: Expansión, 7 de
  agosto de 2026:
  https://expansion.mx/empresas/2026/08/07/didi-alerta-a-usuarios-sobre-registro-de-lineas-telefonicas ·
  consulta 2026-12-01 · grado E, SIN VERIFICAR.
- *Inferencia de Claude:* el calendario del padrón coincide con la entrega y los 30 días de operación de
  Lavandi. Si el único canal es el SMS, un usuario con la línea suspendida no puede entrar. WhatsApp por Wi-Fi y
  el correo serían caminos de respaldo.

### 3.3 Fraude por bombeo de SMS ("SMS pumping")

- **Qué es.** Bots meten números falsos en formularios públicos que disparan SMS automáticos, como códigos o
  registros. El negocio paga los mensajes y el atacante suele cobrar por ese tráfico. Fuente: Twilio, 10 de
  septiembre de 2026: https://www.twilio.com/en-us/blog/sms-pumping-fraud-solutions · consulta 2026-12-01 ·
  grado E, SIN VERIFICAR.
- **Señales** (misma fuente):
  - volumen inusual hacia países sin clientes;
  - gasto en SMS que sube sin más conversiones;
  - números secuenciales o con prefijos parecidos;
  - formularios con patrones de bot.
- **Medidas** (misma fuente):
  - desactivar los países donde no se opera ("geo permissions");
  - límites por rango de número o prefijo;
  - CAPTCHA en todo formulario que dispare un SMS;
  - retraso entre solicitudes del mismo número o IP;
  - conciliar el gasto en SMS con las conversiones;
  - ofrecer alternativas como código por correo o app autenticadora.
- **Firebase / Identity Platform: política de regiones SMS.** Se usa una lista de países permitidos o una de
  países bloqueados, no las dos. Google recomienda la de permitidos. Una tasa de verificación (verificados entre
  enviados) arriba del 75 % se considera aceptable. Fuente:
  https://docs.cloud.google.com/identity-platform/docs/admin/sms-regions · consulta 2026-12-02 · grado E, SIN
  VERIFICAR. La política se aplica de inmediato al cambiarla.
- **Preguntas frecuentes de Firebase** (fuente: https://firebase.google.com/docs/auth/faq-and-troubleshooting.md.txt
  · consulta 2026-12-01 · grado E, SIN VERIFICAR):
  - una tasa de éxito menor al 50 % es señal común de abuso;
  - recomienda App Check;
  - desde septiembre de 2024 el proyecto debe estar ligado a una cuenta de Cloud Billing para usar el servicio
    de SMS.
- **OWASP:** el envío de llamadas y mensajes cuesta dinero, así que la app debe protegerse de quien dispare
  volúmenes grandes para "exhaust funds". Recomienda límites por cuenta. Fuente:
  https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html · consulta
  2026-12-01 · grado E, SIN VERIFICAR.

### 3.4 SMS que no llegan en México

- **Guía de Twilio para México** (fuente: https://www.twilio.com/en-us/guidelines/mx/sms · consulta 2026-12-01 ·
  grado E, SIN VERIFICAR; la página no muestra fecha):
  - "Delivery from Mexican domestic long codes is handled on a best-effort basis and may be unreliable".
  - La regulación vigente solo permite tráfico de códigos (OTP) desde números largos.
  - Un remitente alfanumérico sin registrar llega con el remitente reemplazado por un código corto.
  - Recomienda no enviar entre las 21:00 y las 9:00.
- **Incidente de ejemplo:** "SMS Delivery Delays to Telcel Mexico", 15 de septiembre de 2022, unas 4.5 horas.
  Fuente: https://status.twilio.com/incidents/hlgttwyw5bkb · consulta 2026-12-01 · grado E, SIN VERIFICAR.
  La búsqueda mostró más incidentes con Telcel (el más reciente, del 30 de abril de 2026), pero no abrí esas
  páginas.
- **Preguntas frecuentes de Firebase:**
  - "not all networks reliably deliver verification messages";
  - algunos operadores no están disponibles en una región por su baja tasa de entrega;
  - "numbers ported between carriers will result in all SMS becoming undeliverable for those end users", sin
    solución.

  Fuente: https://firebase.google.com/docs/auth/faq-and-troubleshooting.md.txt · 2026-12-01 · grado E, SIN
  VERIFICAR. La página no dice que esto aplique a México en particular.
- No encontré datos independientes de tasa de entrega de códigos por operador en México. Un estudio del IFT sobre
  SMS A2P está cifrado y no se pudo leer.

### 3.5 Cambio de número

- **NIST:** "Setting or changing the pre-registered telephone number is considered to be the binding of a new
  authenticator". Es decir, exige el mismo cuidado que dar de alta un factor nuevo. Fuente:
  https://pages.nist.gov/800-63-4/sp800-63b.html · consulta 2026-12-01 · grado E, SIN VERIFICAR.
- **GOV.UK:**
  - En el registro, el usuario puede revisar y corregir el número que escribió.
  - En el inicio de sesión, "Do not allow the user to change the number" y "Do not reveal the mobile number you
    sent it to".

  Fuente: https://design-system.service.gov.uk/patterns/confirm-a-phone-number/ · consulta 2026-12-02 ·
  grado E, SIN VERIFICAR.
- **Uber:**
  - Al cambiar de teléfono, manda un código por SMS al número nuevo.
  - Al cambiar de correo, manda un código al correo nuevo y un aviso al anterior.

  Fuente: https://help.uber.com/h/8a661c77-fd7a-4016-857a-531a50084d42 · consulta 2026-12-02 · grado E, SIN
  VERIFICAR.
- **DiDi (Costa Rica):** "Recuperar cuenta original" desde la pantalla de inicio. Pide la cédula, una
  verificación facial y luego un SMS al número nuevo. Fuente: https://web.didiglobal.com/cr/centro-de-ayuda ·
  consulta 2026-12-02 · grado E, SIN VERIFICAR. No encontré el flujo equivalente de DiDi México.
- **Princeton:** el usuario que cambia de número debe actualizar sus cuentas. Recomienda conservar el número
  viejo como línea secundaria barata. Fuente: blog de CITP citado en 3.1 · 2026-12-02 · grado E, SIN VERIFICAR.
- *Inferencia de Claude:* si el teléfono es el identificador, hace falta un segundo canal verificado, como el
  correo, para recuperar la cuenta cuando se pierde el número. Sin él, la recuperación termina en soporte
  humano.

### 3.6 Qué recomiendan las fuentes serias sobre el SMS como factor

- **NIST SP 800-63B-4** ("Digital Identity Guidelines: Authentication and Authenticator Management"), versión
  final de julio de 2025. Fuente de los metadatos: https://csrc.nist.gov/pubs/sp/800/63/b/4/final · consulta
  2026-12-01 · grado E, SIN VERIFICAR. Texto: https://pages.nist.gov/800-63-4/sp800-63b.html · consulta
  2026-12-01 · grado E, SIN VERIFICAR.
  - El uso de la red telefónica (SMS o voz) para el código es un autenticador **"restricted"**.
  - Quien lo use debe:
    - "Offer subscribers at least one alternative authenticator that is not restricted";
    - avisar al usuario de sus riesgos;
    - cubrirlo en su evaluación de riesgos;
    - tener un plan de migración por si deja de aceptarse.
  - "Verifiers SHOULD consider risk indicators (e.g., device swap, SIM change, number porting, other abnormal
    behavior) before using the PSTN".
  - Usabilidad: permitir al menos 10 intentos de captura del código.
- **OWASP, Multifactor Authentication Cheat Sheet.** Fuente:
  https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html · consulta
  2026-12-01 · grado E, SIN VERIFICAR.
  - El SMS es un factor restringido por "SS7 interception, SIM-swap, and number-porting attacks".
  - "Do not use SMS for high-value or PII-handling applications".
  - Si el SMS es el único factor, recomienda:
    - documentar la aceptación del riesgo;
    - poner límites por cuenta;
    - vigilar señales de cambio de SIM;
    - planear la migración a TOTP, notificaciones push o WebAuthn/FIDO2.
- **GOV.UK** recomienda medidas técnicas contra ataques automatizados, por ejemplo "add a time delay after 10
  incorrect number entries". Fuente: patrón citado en 3.5 · 2026-12-02 · grado E, SIN VERIFICAR.
- *Inferencia de Claude:* las fuentes de seguridad tratan el SMS sobre todo como **segundo factor** y aun así lo
  restringen. Usar solo el teléfono como **único** factor es la opción más débil de las que tratan. Lo que se
  repite en todas: un canal alterno, límites de intentos y de envíos, y cuidado especial al cambiar de número.

---

## 4. Cómo lo resuelven apps parecidas en México

### 4.1 Registro del consumidor

| App | Cómo entra el consumidor | Fuente (consulta 2026-12-01) |
|---|---|---|
| **Rappi** | La página web de acceso ofrece "Continuar con teléfono", "Continuar con correo", "Continuar con Google", "Continuar con Facebook" y "Continuar con Apple". No aparece WhatsApp | https://www.rappi.com.mx/login — grado E, SIN VERIFICAR |
| **Uber / Uber Eats** | Un solo campo: "What's your phone number or email?", más "Continue with Google" y "Continue with Apple". Al seguir con teléfono, el usuario acepta recibir el código "by text or WhatsApp" | https://auth.uber.com/v2/session — grado E, SIN VERIFICAR |
| Uber (ayuda) | "Creating an Uber account requires a valid email address and phone number." También pide contraseña. Código por SMS y confirmación por correo | https://help.uber.com/h/fdfc0273-f67e-4545-9885-f89d0ca0aacf — grado E, SIN VERIFICAR |
| **DiDi Food** | **No encontrado** en fuente oficial de México. Hay indicios de que usa el número (el aviso del padrón, en 3.2), pero no un flujo documentado | — |
| **Cornershop** | Ya no existe como app de pedidos en México: desde septiembre de 2023 se fue apagando y pasó a Uber Eats (ícono "Súper"), con vinculación de cuentas | https://www.uber.com/mx/es/newsroom/cornershop-by-uber-ahora-en-uber-eats (10 de octubre de 2023) — grado E, SIN VERIFICAR |

*Inferencia de Claude:* Rappi y Uber piden **las dos cosas**, teléfono y correo, y ofrecen además inicio con
Google y con Apple. Ninguna de las dos se limita al teléfono.

### 4.2 Repartidores y comercios: ¿app aparte o la misma?

| App | Repartidor | Comercio | Fuente (consulta 2026-12-01) |
|---|---|---|---|
| Rappi | App aparte, **"SoyRappi"**: descargar, datos básicos y documentos | **No verificado.** La búsqueda muestra una app "Rappi Partners" y los nombres "RappiAliado" y "Portal Partners", pero la ficha de la App Store dio 404 | https://www.rappi.com.mx/repartidor — grado E, SIN VERIFICAR |
| DiDi Food | App aparte, **"DiDi Repartidor"**: "Descarga la app DiDi Repartidor y registra tu número telefónico" (página actualizada el 12 de julio de 2023) | Herramienta aparte, **"DiDi Tienda"** | https://web.didiglobal.com/mx/articulos/repartidor-didi y https://web.didiglobal.com/mx/food/restaurantes/preguntas-frecuentes — grado E, SIN VERIFICAR |
| Uber Eats | **"Driver app"**: "If you're a delivery driver, you'll download the same app as rideshare drivers" (aparte de la app del consumidor) | Dos herramientas aparte, **Uber Eats Orders** y **Uber Eats Manager**, con credenciales distintas entre sí ("access credentials are different for the 2 tools") | https://www.uber.com/mx/en/deliver y https://merchants.ubereats.com/mx/en/resources/learning-center/log-in/ — grado E, SIN VERIFICAR |

*Inferencia de Claude:* las tres grandes separan al consumidor, al repartidor y al comercio en apps o
herramientas distintas. Uber junta en **una** app a dos papeles parecidos (chofer y repartidor) y en **una**
cuenta de consumidor a dos servicios (viajes y comida).

### 4.3 Apps con varios papeles en una sola

- **inDrive** (pasajero y conductor en la misma app):
  1. "Select 'Driver mode' in the app and open the side menu".
  2. "Online registration".
  3. Subir los documentos solicitados.
  4. "When the team approves the submitted documents, you can start accepting ride requests."

  Fuente: https://indrive.com/en-br/driver (página de Brasil; la de México, https://indrive.com/es-mx/driver,
  no trae los pasos) · consulta 2026-12-02 · grado E, SIN VERIFICAR.
- **Airbnb** (huésped y anfitrión en la misma app):
  - En la app: "Hold Profile and then tap Hosting" y "Hold Menu and then tap Traveling".
  - En el navegador: "Switch to hosting" junto a la foto de perfil.

  Fuente: https://www.airbnb.com/help/article/3546 · consulta 2026-12-02 · grado E, SIN VERIFICAR.
- *Inferencia de Claude:* las dos usan **un selector de modo en el menú o el perfil**, no una entrada distinta.
  El papel de proveedor se activa solo después de un registro con documentos y una aprobación. No encontré un
  ejemplo de app de entrega en México que junte consumidor, comercio y repartidor en una sola app.

---

## 5. Pautas de usabilidad para usuarios con poca experiencia digital

Todas las consultas de esta sección son del 2026-12-02.

**Contexto medido.** En el estudio de NN/g con adultos de 65 años o más:

- su tasa de éxito fue de 55.3 %, contra 74.5 % de usuarios de 21 a 55 años;
- tardaron 43 % más;
- cometieron 2.4 errores contra 1.1;
- "seniors blamed themselves 90% of the time".

Fuente: Jakob Nielsen, 28 de mayo de 2013, https://www.nngroup.com/articles/usability-seniors-improvements/ ·
grado E, SIN VERIFICAR. La propia página dice que es antiguo.

### Las pautas

1. **Una pregunta por pantalla, con "Atrás" visible y botón "Continuar".**
   - "Start by asking one question per page": ayuda a entender y a concentrarse en una sola respuesta.
   - Poner siempre un enlace "Atrás" arriba, porque "Some users do not trust browser back buttons".
   - El botón dice "Continue", no "Next".

   Fuente: https://design-system.service.gov.uk/patterns/question-pages/ · grado E, SIN VERIFICAR.

2. **Etiquetas visibles fuera del campo, nunca solo el texto de ejemplo dentro.** "The best solution is to have
   clear, visible labels that are placed outside empty form fields". El texto de ejemplo que desaparece cansa la
   memoria, tiene poco contraste y algunos lectores de pantalla no lo leen. Fuente: NN/g, Katie Sherwin, 2014,
   revisado en 2018, https://www.nngroup.com/articles/form-design-placeholders/ · grado E, SIN VERIFICAR.

3. **Código de un solo uso en vez de contraseña, con alternativa de canal.**
   - El código quita la necesidad de crear, recordar y escribir una contraseña. Su costo "can be minimal if the
     OTP is sent through a text message that appears as a suggestion on top of the keyboard".
   - En contra: la espera puede ser larga con mala conexión.
   - Recomienda dejar elegir entre correo y SMS.
   - "Users should not, however, be forced to create a password".
   - Ofrecer biometría después.

   Fuente: NN/g, Raluca Budiu, 25 de junio de 2023, https://www.nngroup.com/articles/passwordless-accounts/ ·
   grado E, SIN VERIFICAR.

4. **Autollenado del código.**
   - **iOS:** poner `textContentType = .oneTimeCode` en el campo. Advertencia: "If you use a custom input view
     for a security code input text field, iOS can't display the necessary AutoFill UI." Fuente:
     https://developer.apple.com/tutorials/data/documentation/security/enabling-password-autofill-on-a-text-input-view.md
     · grado E, SIN VERIFICAR.
   - **Android:** la SMS Retriever API verifica "automatically" y "without requiring any extra app
     permissions". Fuente: https://developers.google.com/identity/sms-retriever/overview · grado E, SIN
     VERIFICAR. El SMS lleva un hash de 11 caracteres de la app. Fuente:
     https://firebase.google.com/docs/auth/android/phone-auth · 2026-12-01 · grado E, SIN VERIFICAR.
   - **WhatsApp:**
     - Las plantillas de autenticación traen un botón "one-tap autofill" en Android.
     - En iOS 26 y posteriores el código aparece como sugerencia del teclado. Las versiones anteriores de iOS
       solo tienen "copy code".
     - "Zero-tap" es solo para Android.
     - El texto es fijo: "<VERIFICATION_CODE> is your verification code", con aviso opcional de seguridad y de
       caducidad (de 1 a 90 minutos).

     Fuente: https://developers.facebook.com/docs/whatsapp/business-management-api/authentication-templates ·
     grado E, SIN VERIFICAR.

5. **Formato del código y del teléfono tolerante, y mensajes de error precisos.**
   - GOV.UK usa un código de 5 dígitos. "Let the user enter the code in whatever format is familiar to them.
     Allow additional spaces, hyphens and dashes."
   - El código caduca a los 15 minutos.
   - Se ofrece un enlace "Not received a text message?" para reenviar.
   - Los errores dicen exactamente qué pasó ("the code must be 5 numbers").
   - Sus ejemplos usan `autocomplete="one-time-code"` e `inputmode="numeric"`.

   Fuente: https://design-system.service.gov.uk/patterns/confirm-a-phone-number/ · grado E, SIN VERIFICAR.
   Para teléfonos, NN/g documenta que los adultos mayores fueron "punished for entering hyphens or parentheses in
   telephone or credit-card numbers". Fuente: Lexie Kane, 8 de septiembre de 2019,
   https://www.nngroup.com/articles/usability-for-senior-citizens/ · grado E, SIN VERIFICAR.
   *Nota:* el patrón de GOV.UK está pensado como segundo factor, después de la contraseña.

6. **Botones grandes y separados.**
   - Apple: tamaño de control por omisión en iOS de 44 × 44 pt (mínimo 28 × 28). Padding de unos 12 pt
     alrededor de elementos con borde y unos 24 pt en los que no lo tienen. Fuente:
     https://developer.apple.com/tutorials/data/design/human-interface-guidelines/accessibility.json · grado E,
     SIN VERIFICAR.
   - Android: "at least 48dpx48dp. Larger is even better." Fuente:
     https://developer.android.com/guide/topics/ui/accessibility/apps · grado E, SIN VERIFICAR.
   - WCAG 2.2: 24 × 24 px en el nivel AA (2.5.8) y 44 × 44 px en el nivel AAA (2.5.5). Fuente:
     https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html · grado E, SIN VERIFICAR.

7. **Texto grande y que crezca con el ajuste del sistema.**
   - Apple: texto de 17 pt por omisión en iOS, y permitir agrandarlo "by at least 200 percent" con Dynamic
     Type. Fuente: Apple HIG citada en la pauta 6 · grado E, SIN VERIFICAR.
   - NN/g: el texto de las apps móviles era "often too small and too faint" para adultos mayores. Fuente:
     artículo de Kane citado en la pauta 5 · grado E, SIN VERIFICAR.

8. **Errores claros y pasos que no cambian.**
   - "Focus on the error, explain it clearly, and make it as easy as possible to fix."
   - La mitad de los adultos mayores del estudio "keep a list of steps" para los sitios que usan seguido. Por
     eso recomienda "maintain consistency in key task steps for as long as possible".

   Fuente: Nielsen, 2013, citado arriba · grado E, SIN VERIFICAR.

9. **Dar confianza justo antes de pedir el teléfono y escribir poco.**
   - El equipo Next Billion Users de Google pone "Your number is safe with us" antes del campo del teléfono, con
     una liga a preguntas frecuentes, porque los usuarios nuevos temían por su información.
   - También recomienda "minimize text-based inputs" y apoyar el texto con íconos.

   Fuente: https://design.google/library/connectivity-culture-and-credit (sin fecha ni autor) · grado E, SIN
   VERIFICAR.

10. **Si hay varios papeles en una app, que el papel activo se vea siempre.**
    - Recomienda "at least two visual indicators" del modo activo y nombres claros.
    - Pide evitar los modos donde un error cuesta caro.
    - Pide confirmaciones solo con moderación.

    Fuente: NN/g, Page Laubheimer, 14 de abril de 2019, https://www.nngroup.com/articles/modes/ · grado E, SIN
    VERIFICAR. Los ejemplos de selector de modo están en 4.3.

*Inferencia de Claude sobre lo encontrado:*

- Para registro e inicio, las fuentes de usabilidad favorecen el código con autollenado y un dato por pantalla.
- Las fuentes de seguridad (sección 3.6) piden un canal alterno. Las dos cosas son compatibles: teléfono con
  código para entrar, y correo verificado como respaldo y para recuperar la cuenta.
- No encontré un estudio sobre registro con teléfono hecho específicamente con usuarios mexicanos de poca
  experiencia digital.
