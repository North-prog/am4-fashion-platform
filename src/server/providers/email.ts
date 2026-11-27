import "server-only";

export type EmailMessage = { to: string; subject: string; text: string; replyTo?: string };

export interface EmailProvider {
  readonly name: string;
  send(msg: EmailMessage): Promise<{ ok: boolean; error?: string }>;
}

/** Logs instead of sending. Default until a real provider is configured. */
class ConsoleEmailProvider implements EmailProvider {
  readonly name = "console";
  async send(msg: EmailMessage) {
    console.log(`[email:console] to=${msg.to} subject="${msg.subject}"\n${msg.text}`);
    return { ok: true };
  }
}

/** Resend HTTP API (works on Cloudflare Workers via fetch). Requires RESEND_API_KEY + EMAIL_FROM. */
class ResendEmailProvider implements EmailProvider {
  readonly name = "resend";
  constructor(private apiKey: string, private from: string) {}
  async send(msg: EmailMessage) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: this.from, to: [msg.to], subject: msg.subject, text: msg.text, reply_to: msg.replyTo }),
    });
    if (!res.ok) return { ok: false, error: `Resend ${res.status}: ${await res.text()}` };
    return { ok: true };
  }
}

export function getEmailProvider(env: CloudflareEnv): EmailProvider {
  if ((env.EMAIL_PROVIDER as string) === "resend") {
    if (env.RESEND_API_KEY && env.EMAIL_FROM) return new ResendEmailProvider(env.RESEND_API_KEY, env.EMAIL_FROM);
    console.warn("[email] EMAIL_PROVIDER=resend but RESEND_API_KEY / EMAIL_FROM missing; using console.");
  }
  return new ConsoleEmailProvider();
}
