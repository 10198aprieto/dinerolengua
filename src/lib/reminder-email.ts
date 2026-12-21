const BRAND_LOGO_URL = "https://dinerolengua.lovable.app/android-chrome-512x512.png";

const money = (cents: number) => `${(cents / 100).toFixed(2).replace(".", ",")} €`;

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character] ?? character;
  });

export const SITE_URL = "https://dinerolengua.es";
export const studentLink = (token: string) => `${SITE_URL}/alumno#${token}`;

// Mirrors the site's liquid-glass look: violet primary, soft lavender-to-aqua glass card, rounded corners.
const shell = (greeting: string, content: string, footer: string) => `
<!doctype html>
<html lang="es">
  <body style="margin:0;background:#ffffff;font-family:'Nunito Sans',Arial,Helvetica,sans-serif;color:#1f1b33;">
    <div style="max-width:640px;margin:0 auto;padding:32px 18px 40px;line-height:1.5;">
      <div style="background:linear-gradient(135deg,#efe9ff 0%,#e6f7fb 100%);border:1px solid #e2dbff;border-radius:28px;padding:30px 26px;box-shadow:0 10px 40px -12px rgba(98,64,214,0.28);">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:26px;">
          <tr>
            <td style="width:76px;vertical-align:middle;">
              <img src="${BRAND_LOGO_URL}" width="64" alt="La Hucha de Lengua" style="display:block;width:64px;height:auto;border:0;border-radius:14px;background:#ffffff;" />
            </td>
            <td style="vertical-align:middle;">
              <p style="margin:0;color:#6240d6;font-size:12px;font-weight:700;letter-spacing:.08em;">CURSO 2026 · 2027</p>
              <h1 style="margin:2px 0 0;color:#1f1b33;font-family:'Bricolage Grotesque',Arial,sans-serif;font-size:24px;line-height:1.2;font-weight:800;">La Hucha de Lengua</h1>
            </td>
          </tr>
        </table>
        <div style="background:#ffffff;border-radius:20px;padding:24px 22px;border:1px solid #ece8fb;">
          <p style="margin:0 0 18px;font-size:16px;">${greeting}</p>
          <div style="font-size:16px;">${content}</div>
        </div>
        <p style="margin:18px 0 0;color:#7a7494;font-size:13px;text-align:center;">Centro Cultural Vallisoletano · 3.º/4.º ESO</p>
      </div>
      <p style="margin:28px 6px 0;color:#a3a0b5;font-size:12px;line-height:1.45;">${footer}</p>
    </div>
  </body>
</html>`;

const amountPill = (text: string) => `<span style="display:inline-block;background:#6240d6;color:#ffffff;border-radius:999px;padding:4px 14px;font-weight:800;">${text}</span>`;

const automatedNotice =
  "Este correo se envía desde un sistema automatizado mediante <em>ReSend for Developers</em>, conectado con registros DNS al dominio dinerolengua.es. Este correo lleva incluida una trazabilidad mediante la cual el administrador del dominio puede ver a quién se envía y qué contiene dicho correo. <strong>Por favor, no responda este correo electrónico, ya que el remitente no acepta respuestas. Gracias.</strong>";

export function studentReminderEmail(studentName: string, className: string, owedCents: number, linkUrl?: string) {
  const safeName = escapeHtml(studentName);
  const safeClass = escapeHtml(className);
  return shell(
    `Hola, <strong>${safeName}</strong>:`,
    `<p style="margin:0 0 14px;">Te recordamos que tienes pendiente ${amountPill(money(owedCents))} en la hucha de Lengua de <strong>${safeClass}</strong>.</p>
     <p style="margin:0 0 18px;">Recuerda que, si no lo pagas en la última clase de Lengua de la semana, se te sumarán <strong>0,10 €</strong> en concepto de demora.</p>
     ${linkUrl ? `<p style="margin:0 0 20px;text-align:center;"><a href="${escapeHtml(linkUrl)}" style="display:inline-block;background:#6240d6;color:#ffffff;text-decoration:none;font-weight:700;border-radius:14px;padding:12px 22px;">Ver mis multas e insignias</a></p>` : ""}
     <p style="margin:0;color:#6240d6;"><strong>¡Cada palabra cuenta!</strong></p>`,
    `Has recibido este correo por estar inscrito en la lista de alumnos de “La Hucha de Lengua” en la clase ${safeClass}. ${automatedNotice}`,
  );
}

export function holidayGreetingEmail() {
  return shell(
    "¡Felices fiestas!",
    `<h2 style="margin:0 0 16px;color:#6240d6;font-size:23px;">¡Feliz Navidad y próspero 2027!</h2>
     <p style="margin:0 0 16px;">Desde La Hucha de Lengua te deseamos unas felices fiestas y un descanso lleno de buenos momentos junto a tus seres queridos.</p>
     <p style="margin:0 0 16px;">Durante estas vacaciones, los recordatorios estarán pausados hasta el <strong>10 de enero de 2027, incluido</strong>. Después volverán en su horario habitual.</p>
     <p style="margin:0;color:#6240d6;"><strong>¡Disfruta del descanso y nos vemos a la vuelta!</strong></p>`,
    `Recibes esta felicitación por formar parte de La Hucha de Lengua. ${automatedNotice}`,
  );
}

export type TeacherClassSummary = {
  className: string;
  students: Array<{ name: string; owed: number }>;
};

export function teacherSummaryEmail(teacherName: string, summaries: TeacherClassSummary[]) {
  const sections = summaries
    .map(({ className, students }) => {
      const total = students.reduce((sum, student) => sum + student.owed, 0);
      const list = students.length
        ? `<ul style="margin:8px 0 10px;padding-left:22px;">${students.map((student) => `<li style="margin:4px 0;">${escapeHtml(student.name)}: <strong>${money(student.owed)}</strong></li>`).join("")}</ul><p style="margin:0 0 18px;">Total pendiente: <strong>${money(total)}</strong></p>`
        : `<p style="margin:8px 0 18px;">Nadie debe dinero.</p>`;
      return `<h2 style="margin:20px 0 0;color:#6240d6;font-size:19px;">${escapeHtml(className)}</h2>${list}`;
    })
    .join("");

  return shell(
    `Hola, <strong>${escapeHtml(teacherName)}</strong>:`,
    `<p style="margin:0 0 14px;">Aquí tiene el resumen semanal de “La Hucha de Lengua”:</p>
     ${sections}
     <p style="margin:28px 0 18px;"><strong>Recuerde añadir 0,10 € a quien hoy no abone su deuda (este añadido es en concepto de demora).</strong></p>
     <p style="margin:0;"><strong>¡Cada palabra cuenta!</strong></p>`,
    `Has recibido este correo por estar inscrito como profesor/administrador en “La Hucha de Lengua”. ${automatedNotice}`,
  );
}