export const ACCOUNT_TYPES = ["passenger", "driver", "both"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];
export type RequestLocale = "en" | "ar" | "fr";

export interface DeletionRequest {
  accountType: AccountType;
  phone: string;
  email: string;
  reason: string;
  locale: RequestLocale;
  confirmDeletion: true;
}

export function normalizePhone(value: string): string {
  return value
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x6f0))
    .replace(/[\s().-]/g, "");
}

export function isEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@<>,;\r\n]+@[^\s@<>,;\r\n]+\.[^\s@<>,;\r\n]+$/.test(value);
}

/** Intake validates contact syntax, not identity or the existence of an account. */
export function parseDeletionRequest(value: unknown): DeletionRequest | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  if (
    !ACCOUNT_TYPES.includes(input.accountType as AccountType) ||
    input.confirmDeletion !== true ||
    typeof input.phone !== "string" || input.phone.length > 60 ||
    (input.email !== undefined && typeof input.email !== "string") ||
    (input.reason !== undefined && typeof input.reason !== "string") ||
    !["en", "ar", "fr"].includes(input.locale as string) ||
    (input.website !== undefined && input.website !== "")
  ) return null;
  const phone = normalizePhone(input.phone);
  const email = ((input.email as string | undefined) ?? "").trim();
  const reason = ((input.reason as string | undefined) ?? "").trim();
  if (!/^\+[1-9]\d{6,14}$/.test(phone) || (email && !isEmail(email)) ||
      reason.length > 2000 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(reason)) return null;
  return {
    accountType: input.accountType as AccountType, phone, email, reason,
    locale: input.locale as RequestLocale, confirmDeletion: true,
  };
}
