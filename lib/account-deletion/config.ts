import { isEmail } from "./contract";
import { DELETION_CONTACT, DELETION_PROCESSING_DAYS } from "./policy";
import { storageConfigured } from "./store";

export function getDeletionConfig(env: NodeJS.ProcessEnv = process.env) {
  const processingDays = DELETION_PROCESSING_DAYS;
  const to = (env.ACCOUNT_DELETION_EMAIL_TO || DELETION_CONTACT).trim();
  const from = (env.EMAIL_USER || "").trim();
  const port = Number(env.EMAIL_PORT);
  // One fixed recipient. Client data can never choose mail recipients or headers.
  const mailReady = Boolean(env.EMAIL_HOST && env.EMAIL_PASS && isEmail(to) && isEmail(from) &&
    Number.isInteger(port) && port > 0 && port <= 65535);
  return { processingDays, to, from, port, mailReady, ready: storageConfigured(env) };
}
