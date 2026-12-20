/**
 * Aviso de privacidad por defecto. Describe lo que el sitio hace de verdad (ver docs/modules/contact.md,
 * analytics y blog): si cambia el tratamiento de datos en el código, hay que cambiar también este texto.
 * El dueño puede reemplazarlo desde Panel › Ajustes del sitio › Privacidad.
 */
export interface PrivacyVars { name: string; email?: string | null }

/** Sustituye {name} y {email} en el texto (por defecto o el escrito en el panel). */
export function fillPrivacy(md: string, { name, email }: PrivacyVars, locale: string): string {
  const fallback = locale === "en" ? "the contact form" : "el formulario de contacto";
  return md.replaceAll("{name}", name).replaceAll("{email}", email ? `[${email}](mailto:${email})` : fallback);
}

const ES = `## Quién es responsable

Este sitio es el portafolio personal de {name}. Para cualquier duda sobre tus datos puedes escribir a {email}.

## Qué datos se recogen y para qué

**Formulario de contacto.** Tu nombre, correo, el motivo y el mensaje. Solo se usan para responderte. No se guarda tu dirección IP. Los mensajes se borran automáticamente al cumplir un año.

**Recomendaciones por invitación.** Si recibiste un enlace para escribir una recomendación: tu nombre, cargo, organización, cómo nos conocemos, el texto y, si lo das, tu perfil de LinkedIn. Se publican solo con tu consentimiento y después de revisarlas. Tu correo **nunca se publica**: solo sirve para contactarte sobre la recomendación. Puedes pedir que se retire en cualquier momento.

[ia]**Asistente de IA.** Las preguntas que escribes en el chat se envían a Google (Gemini) para generar la respuesta. Las preguntas se guardan 180 días, sin datos que te identifiquen, para saber qué interesa y mejorar el portafolio. Te recomiendo no escribir datos personales en el chat.[/ia][sin-ia]**Asistente de IA.** Está desactivado. Las preguntas que se hicieron mientras funcionaba se borran al cumplir 180 días.[/sin-ia]

**Visitas y reacciones del blog.** Se cuentan con un identificador anónimo: una huella irreversible de la IP y el navegador que cambia cada día. No permite saber quién eres ni seguirte de un día a otro, y la IP no se guarda.

**Protección contra abusos.** Los formularios[ia] y el chat[/ia] usan Cloudflare Turnstile para comprobar que eres una persona, y límites de uso con el mismo identificador anónimo diario.

## Cookies y almacenamiento en tu navegador

Este sitio **no usa cookies de seguimiento, analítica de terceros ni publicidad**, por eso no verás un aviso de cookies. Solo guarda en tu navegador:

- tu preferencia de tema claro u oscuro y si pausaste la animación de temporada (almacenamiento local);
- [ia]el identificador de la conversación con el asistente y [/ia]si ya se contó tu visita a un artículo (almacenamiento de sesión: se borra al cerrar la pestaña).
- si el sitio está en varios idiomas, el idioma que elegiste (una cookie de preferencia).

Cloudflare, que protege y entrega el sitio, puede usar cookies técnicas de seguridad necesarias para su funcionamiento.

## Con quién se comparten

Tus datos no se venden ni se ceden. El sitio está autoalojado en un servidor propio y usa estos proveedores:

- **Cloudflare**: red, seguridad (Turnstile) y copias de seguridad, que se conservan 30 días.
[ia]- **Google (Gemini)**: genera las respuestas del asistente a partir de tus preguntas y traduce al inglés los textos publicados, incluidas las recomendaciones.
[/ia]
## Tus derechos

Puedes pedir ver, corregir o borrar tus datos, o retirar una recomendación, escribiendo a {email}.

## Cambios

Si cambia la forma de tratar los datos, se actualizará esta página.
`;

const EN = `## Who is responsible

This site is the personal portfolio of {name}. For any question about your data you can write to {email}.

## What data is collected and why

**Contact form.** Your name, email, reason and message. They are only used to reply to you. Your IP address is not stored. Messages are deleted automatically after one year.

**Recommendations by invitation.** If you received a link to write a recommendation: your name, title, organization, how we know each other, the text and, if you provide it, your LinkedIn profile. It is published only with your consent and after review. Your email is **never published**: it is only used to contact you about the recommendation. You can ask for it to be removed at any time.

[ia]**AI assistant.** The questions you type in the chat are sent to Google (Gemini) to generate the answer. Questions are kept for 180 days, without data that identifies you, to learn what people are interested in. Please don't type personal data in the chat.[/ia][sin-ia]**AI assistant.** It is turned off. Questions asked while it was running are deleted after 180 days.[/sin-ia]

**Blog views and reactions.** They are counted with an anonymous identifier: an irreversible fingerprint of the IP and browser that changes every day. It cannot tell who you are or follow you from one day to the next, and the IP is not stored.

**Abuse protection.** Forms[ia] and the chat[/ia] use Cloudflare Turnstile to check that you are a person, plus usage limits based on the same daily anonymous identifier.

## Cookies and browser storage

This site **does not use tracking cookies, third-party analytics or advertising**, which is why there is no cookie banner. It only stores in your browser:

- your light or dark theme preference and whether you paused the seasonal animation (local storage);
- [ia]the assistant conversation identifier and [/ia]whether your visit to an article was already counted (session storage: cleared when you close the tab).
- if the site is available in several languages, the language you chose (a preference cookie).

Cloudflare, which protects and delivers the site, may use technical security cookies required for it to work.

## Who it is shared with

Your data is not sold or transferred. The site is self-hosted on its own server and uses these providers:

- **Cloudflare**: network, security (Turnstile) and backups, kept for 30 days.
[ia]- **Google (Gemini)**: generates the assistant's answers from your questions and translates the published texts into English, including recommendations.
[/ia]
## Your rights

You can ask to see, correct or delete your data, or to remove a recommendation, by writing to {email}.

## Changes

If the way data is handled changes, this page will be updated.
`;

/** Partes [ia]…[/ia] y [sin-ia]…[/sin-ia]: el aviso solo cuenta lo que ocurre de verdad (AI_ENABLED). */
export function defaultPrivacyMd(locale: string, ai = true): string {
  const [keep, drop] = ai ? ["ia", "sin-ia"] : ["sin-ia", "ia"];
  return (locale === "en" ? EN : ES).replace(new RegExp(`\\[${drop}\\][\\s\\S]*?\\[/${drop}\\]`, "g"), "").replaceAll(`[${keep}]`, "").replaceAll(`[/${keep}]`, "");
}
