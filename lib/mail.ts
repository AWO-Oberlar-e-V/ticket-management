import nodemailer from "nodemailer";

/** True once an SMTP server and a sender address are configured. */
export function isMailConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.MAIL_FROM);
}

export async function sendMail(to: string, subject: string, text: string): Promise<void> {
  if (!isMailConfigured()) throw new Error("SMTP is not configured (SMTP_HOST, MAIL_FROM)");

  const port = Number(process.env.SMTP_PORT || 587);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    // Port 465 speaks TLS from the start, other ports upgrade with STARTTLS.
    secure: port === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
      : undefined,
  });

  await transport.sendMail({ from: process.env.MAIL_FROM, to, subject, text });
}
