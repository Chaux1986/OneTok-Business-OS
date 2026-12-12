import type {
  EmailTransport,
} from "./email-transport.js";

export class OutboundEmailService {

  constructor(
    private readonly transport: EmailTransport,
  ) {}

  async sendPasswordReset(
    to: string,
    resetUrl: string,
  ) {

    await this.transport.send({
      to,
      subject: "Reset your OneTok Business OS password",
      text: [
        "You requested a password reset for your OneTok Business OS account.",
        "",
        `Reset your password here: ${resetUrl}`,
        "",
        "This link expires in 1 hour. If you did not request a password reset, you can safely ignore this email.",
      ].join("\n"),
    });

  }

  async sendInvite(
    to: string,
    inviteUrl: string,
  ) {

    await this.transport.send({
      to,
      subject: "You have been invited to OneTok Business OS",
      text: [
        "You have been invited to join a OneTok Business OS company.",
        "",
        `Accept your invitation here: ${inviteUrl}`,
        "",
        "This invitation expires in 7 days.",
      ].join("\n"),
    });

  }

}
