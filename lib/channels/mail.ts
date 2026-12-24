export const emailReady = () => !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
/** One plain email. True when the mail service took it. */
export async function sendMail(to: string, subject: string, text: string) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, text }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) console.error('EMAIL', r.status, (await r.text()).slice(0, 300));
  return r.ok;
}
