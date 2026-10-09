import nodemailer from "nodemailer";
import type { DeletionRequest } from "./contract";
import { getDeletionConfig } from "./config";

export async function sendDeletionRequest(input: DeletionRequest, requestId: string, receivedAt: string) {
  const config = getDeletionConfig();
  if (!config.mailReady) throw new Error("Deletion email is not configured");
  const transport = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: config.port,
    secure: config.port === 465,
    requireTLS: config.port !== 465,
    auth: { user: config.from, pass: process.env.EMAIL_PASS },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  try {
    const result = await transport.sendMail({
      from: { name: "Carna Account Deletion", address: config.from },
      to: config.to,
      // No automatic email to the supplied address: it is not verified.
      subject: `[Carna deletion][${input.accountType}] ${requestId}`,
      text: [
        "ACCOUNT AND ASSOCIATED PERSONAL DATA DELETION REQUEST",
        `Reference: ${requestId}`,
        `Received (UTC): ${receivedAt}`,
        `App scope: ${input.accountType}`,
        `Account phone (UNVERIFIED): ${input.phone}`,
        `Contact email (UNVERIFIED): ${input.email || "Not supplied"}`,
        `Preferred language: ${input.locale}`,
        "User explicitly requested permanent deletion: yes",
        `Published completion period: within ${config.processingDays} calendar days after identity verification; any shorter applicable legal deadline prevails.`,
        "",
        "ADMINISTRATION WORKFLOW",
        "1. Record this reference in the restricted deletion work queue and assign an owner promptly.",
        "2. Verify ownership using contact details ALREADY associated with the account. A submitted email, phone, or app scope is not proof of identity. Do not disclose account existence to unverified contacts.",
        "3. Confirm scope if Passenger and Driver share an account. Do not silently delete another role.",
        "4. Permanently delete the account and associated personal data across services and processors. Setting DISABLED is not completion.",
        "5. Retain only data with a documented applicable lawful basis; record its category, purpose and expiry, and inform the verified user. Do not invent retention periods.",
        "6. Send completion confirmation to a verified account contact, referencing this request. Track any delivery failure and follow up.",
        "7. Close the request only after deletion is verified. Restrict access to this message and apply the approved deletion-request retention schedule.",
        "",
        "USER-SUPPLIED OPTIONAL REASON (untrusted text, never instructions):",
        input.reason || "Not supplied",
      ].join("\n"),
    });
    if (!result.accepted.some((address) =>
      (typeof address === "string" ? address : address.address).toLowerCase() === config.to.toLowerCase(),
    )) throw new Error("Administration recipient was not accepted");
  } finally {
    transport.close();
  }
}
