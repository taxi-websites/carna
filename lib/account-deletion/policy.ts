// Confirmed by the product owner on 2026-09-15: 2–7 days. Publish the upper bound.
export const DELETION_PROCESSING_DAYS = 7;
export const DELETION_CONTACT = "info@carnaapp.com";

export const DELETION_TIMELINE = {
  en: `We complete deletion within ${DELETION_PROCESSING_DAYS} calendar days after verifying account ownership, and notify you when it is complete. Any shorter deadline required by applicable law takes precedence. We start verification promptly; this is not a mandatory waiting period.`,
  ar: `نُكمل الحذف خلال ${DELETION_PROCESSING_DAYS} أيام تقويمية كحد أقصى بعد التحقق من ملكية الحساب، ونبلغك عند اكتماله. تسري أي مهلة أقصر يفرضها القانون المعمول به. نبدأ التحقق دون تأخير؛ هذه ليست فترة انتظار إلزامية.`,
} as const;
