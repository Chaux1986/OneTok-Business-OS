import nodemailer, {
  type Transporter,
} from "nodemailer";

import type {
  EmailMessage,
  EmailTransport,
} from "./email-transport.js";

export interface SmtpTransportConfig {
  host: string;
  port: number;
  user?: string;
  pass?: string;
  from: string;
}

export class SmtpEmailTransport implements EmailTransport {

  private readonly transporter: Transporter;

  constructor(
    private readonly config: SmtpTransportConfig,
  ) {
    this.transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.port === 465,
      auth: config.user
        ? {
            user: config.user,
            pass: config.pass ?? "",
          }
        : undefined,
    });
  }

  async send(message: EmailMessage) {
    await this.transporter.sendMail({
      from: this.config.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
    });
  }

}
