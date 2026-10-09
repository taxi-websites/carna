"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { DELETE_ACCOUNT, type Language } from "@/lib/constant";
import { API } from "@/lib/apis";
import { ACCOUNT_TYPES, parseDeletionRequest, type AccountType } from "@/lib/account-deletion/contract";
import { DELETION_TIMELINE } from "@/lib/account-deletion/policy";

export function DeleteAccountForm({ lang }: { lang: Language }) {
  const t = DELETE_ACCOUNT[lang];
  const ar = lang === "ar";
  const searchParams = useSearchParams();
  const busy = useRef(false);
  const [loading, setLoading] = useState(false);
  const [availability, setAvailability] = useState<"checking" | "ready" | "unavailable">("checking");
  const [accountType, setAccountType] = useState<AccountType>(() => {
    const app = searchParams.get("app") as AccountType;
    return ACCOUNT_TYPES.includes(app) ? app : "passenger";
  });
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<{ requestId: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(API.USER.ACCOUNT_DELETION_REQUESTS, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        const body = await response.json();
        if (!controller.signal.aborted) setAvailability(response.ok && body.status === "SUCCESS" && body.data?.available === true ? "ready" : "unavailable");
      })
      .catch(() => { if (!controller.signal.aborted) setAvailability("unavailable"); });
    return () => controller.abort();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || receipt || availability !== "ready") return;
    const website = new FormData(event.currentTarget).get("website") || "";
    const payload = { accountType, phone, email, reason, locale: lang, confirmDeletion: confirmed, website };
    if (!parseDeletionRequest(payload)) {
      setError(ar ? "تحقق من رقم الهاتف والبريد والموافقة على طلب الحذف." : "Check your phone number, email, and deletion confirmation.");
      return;
    }
    busy.current = true;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(API.USER.ACCOUNT_DELETION_REQUESTS, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload), signal: AbortSignal.timeout(45_000),
      });
      const body = await response.json();
      if (response.status === 202 && body.status === "SUCCESS" && body.data?.state === "REQUESTED" &&
          typeof body.data.requestId === "string" && /^[0-9a-f-]{36}$/.test(body.data.requestId)) {
        setReceipt({ requestId: body.data.requestId });
        setPhone(""); setEmail(""); setReason("");
      } else {
        setError(response.status === 429
          ? (ar ? "طلبات كثيرة. يرجى الانتظار 15 دقيقة قبل المحاولة مجدداً." : "Too many requests. Please wait 15 minutes before trying again.")
          : t.errorMessage);
      }
    } catch { setError(t.errorMessage); }
    finally { busy.current = false; setLoading(false); }
  }

  if (receipt) return (
    <div role="status" className="space-y-4 rounded-lg border p-5">
      <h2 className="text-xl font-semibold">{ar ? "تم إرسال طلب الحذف" : "Deletion request submitted"}</h2>
      <p>{t.successMessage}</p>
      <p>{ar ? "الرقم المرجعي:" : "Reference:"} <strong dir="ltr" className="block break-all select-all">{receipt.requestId}</strong></p>
      <p>{DELETION_TIMELINE[lang]}</p>
      <p className="text-sm text-muted-foreground">{ar ? "سنستخدم وسيلة اتصال مرتبطة مسبقاً بحسابك للتحقق من الملكية وإبلاغك بالنتيجة." : "We use contact details already linked to your account to verify ownership and notify you of the outcome."}</p>
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <p className="text-sm">{DELETION_TIMELINE[lang]}</p>
      {availability === "checking" && <p role="status">{ar ? "جارٍ التحقق من توفر الإرسال…" : "Checking submission availability…"}</p>}
      {availability === "unavailable" && <div role="alert" className="space-y-2 text-sm text-destructive">
        <p>{ar ? "خدمة إرسال الطلبات غير متاحة حالياً. لم يُرسل أي طلب. أعد تحميل الصفحة للمحاولة مجدداً، أو تواصل عبر info@carnaapp.com إذا استمرت المشكلة." : "Request submission is currently unavailable. No request has been sent. Reload to try again, or contact info@carnaapp.com if the problem continues."}</p>
        <Button type="button" variant="outline" onClick={() => window.location.reload()}>{ar ? "إعادة المحاولة" : "Try again"}</Button>
      </div>}
      <fieldset disabled={loading || availability !== "ready"} className="space-y-6 disabled:opacity-60">
        <div className="space-y-2">
          <Label htmlFor="account-type">{ar ? "الحساب المطلوب حذفه" : "Account to delete"}</Label>
          <select id="account-type" value={accountType} onChange={(event) => setAccountType(event.target.value as AccountType)} className="w-full rounded-md border bg-background px-3 py-2">
            <option value="passenger">Carna Passenger — {ar ? "الراكب" : "Passenger"}</option>
            <option value="driver">Carna Driver — {ar ? "السائق" : "Driver"}</option>
            <option value="both">{ar ? "كلاهما — الراكب والسائق" : "Both — Passenger and Driver"}</option>
          </select>
          <p className="text-xs text-muted-foreground">{ar ? "إذا كان الحساب مشتركاً بين التطبيقين، سنوضح أثر الحذف على كليهما أثناء التحقق." : "If your account is shared across both apps, we will clarify the effect on both during verification."}</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">{t.phoneLabel}</Label>
          <Input id="phone" name="phone" type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder={t.phonePlaceholder} required maxLength={60} dir="ltr" className="text-left" aria-describedby="phone-help" />
          <p id="phone-help" className="text-xs text-muted-foreground">{t.phoneError}</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">{t.emailLabel} ({t.emailOptional})</Label>
          <Input id="email" name="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder={t.emailPlaceholder} maxLength={254} dir="ltr" className="text-left" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="reason">{t.reasonLabel}</Label>
          <Textarea id="reason" name="reason" value={reason} onChange={(event) => setReason(event.target.value)} placeholder={t.reasonPlaceholder} maxLength={2000} rows={4} className="resize-none" />
          <p className="text-xs text-muted-foreground">{ar ? "لا ترسل كلمات مرور أو رموز تحقق أو صور وثائق هنا." : "Do not include passwords, verification codes, or identity documents here."}</p>
        </div>
        <div hidden aria-hidden="true"><label htmlFor="website">Website</label><input id="website" name="website" tabIndex={-1} autoComplete="off" /></div>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} required className="mt-1" />
          <span>{ar ? "أنا صاحب الحساب وأطلب حذفه وبياناته الشخصية المرتبطة به بشكل دائم، مع مراعاة الاستثناءات القانونية الموضحة في سياسة الخصوصية." : "I own this account and request permanent deletion of it and its associated personal data, subject to the legal exceptions described in the Privacy Policy."}</span>
        </label>
        <div className="flex gap-4 text-sm underline">
          <Link href={`/${lang}/privacy-policy#account-deletion`}>{ar ? "سياسة الخصوصية والحذف" : "Privacy and deletion policy"}</Link>
          <Link href={`/${lang}/terms#account-deletion`}>{ar ? "الشروط" : "Terms"}</Link>
        </div>
        <Button type="submit" className="w-full" size="lg" variant="destructive">{loading ? t.submitting : t.submitButton}</Button>
      </fieldset>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </form>
  );
}
