import { createDeletionHandlers } from "@/lib/account-deletion/handler";
import { getDeletionConfig } from "@/lib/account-deletion/config";
import { sendDeletionRequest } from "@/lib/account-deletion/mail";
import { createDeletionRateLimit } from "@/lib/account-deletion/rate-limit";
import { connection } from "next/server";
import { saveDeletionRequest } from "@/lib/account-deletion/store";

// Node.js is the default runtime. Explicit segment config is incompatible with
// this project's Cache Components setting.
const handlers = createDeletionHandlers({
  config: getDeletionConfig,
  send: sendDeletionRequest,
  save: saveDeletionRequest,
  allow: createDeletionRateLimit(),
});

export async function GET() {
  await connection(); // Read deployment configuration per request, never at build time.
  return handlers.GET();
}

export const POST = handlers.POST;
