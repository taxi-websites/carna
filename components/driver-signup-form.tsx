"use client";
import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { CarFront, Check, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { normalizeMobile, type Market } from "@/lib/driver-signup/phone";
import {
  signupMessages,
  type SignupLocale,
} from "@/lib/driver-signup/messages";

export function DriverSignupForm({
  market,
  locale,
}: {
  market: Market;
  locale: SignupLocale;
}) {
  const t = signupMessages[locale];
  const [firstName, setFirst] = useState("");
  const [lastName, setLast] = useState("");
  const [owns, setOwns] = useState<boolean | null>(null);
  const [category, setCategory] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const submission = useRef<{ id: string; body: string } | null>(null);
  const sending = useRef(false);
  const inputClass =
    "mt-2 min-h-12 w-full rounded-lg border border-border bg-background px-3 py-2 text-base outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";
  const showError = (key: string) =>
    errors[key] && (
      <p
        id={`${key}-error`}
        className="mt-2 text-sm text-destructive"
        role="alert"
      >
        {errors[key]}
      </p>
    );
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending.current || owns !== true) return;
    const next: Record<string, string> = {};
    if (!firstName.trim() || firstName.trim().length > 100)
      next.firstName = t.nameInvalid;
    if (!lastName.trim() || lastName.trim().length > 100)
      next.lastName = t.nameInvalid;
    if (!category) next.vehicleCategory = t.required;
    const normalized = normalizeMobile(phone, market);
    if (!normalized) next.phoneNumber = t.phoneInvalid;
    if (!consent) next.contactConsent = t.consentRequired;
    setErrors(next);
    setFailure("");
    if (Object.keys(next).length) return;
    const payload = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      ownsVehicle: true,
      vehicleCategory: category,
      phoneNumber: normalized,
      locale,
      contactConsent: true,
      website: new FormData(e.currentTarget).get("website") ?? "",
    };
    const body = JSON.stringify(payload);
    if (!submission.current || submission.current.body !== body)
      submission.current = { id: crypto.randomUUID(), body };
    sending.current = true;
    setBusy(true);
    try {
      const response = await fetch("/api/driver-applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          submissionId: submission.current.id,
        }),
        signal: AbortSignal.timeout(20000),
      });
      const data = await response.json();
      if (response.ok && data.received === true) {
        setDone(true);
        return;
      }
      if (data.error === "PHONE_INVALID")
        setErrors({ phoneNumber: t.phoneInvalid });
      else if (response.status === 422 && Array.isArray(data.fields))
        setErrors(
          Object.fromEntries(
            data.fields.map((f: { field: string }) => [f.field, t.required]),
          ),
        );
      else
        setFailure(
          response.status === 429
            ? t.rateLimited
            : response.status === 409
              ? t.retryChanged
              : t.unavailable,
        );
    } catch {
      setFailure(t.unavailable);
    } finally {
      setBusy(false);
      sending.current = false;
    }
  }
  if (done)
    return (
      <div
        className="rounded-2xl border border-primary/20 bg-primary/5 p-8"
        role="status"
      >
        <Check className="mb-6 h-10 w-10 text-primary" />
        <h2 className="text-2xl font-semibold">{t.successTitle}</h2>
        <p className="mt-4 leading-relaxed">{t.success}</p>
        <p className="mt-3 text-sm text-muted-foreground">{t.disclaimer}</p>
        <Link
          className="mt-8 inline-flex text-primary underline"
          href={`/${locale}`}
        >
          {t.back}
        </Link>
      </div>
    );
  return (
    <form
      onSubmit={send}
      noValidate
      className="space-y-7"
      dir={locale === "ar" ? "rtl" : "ltr"}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-medium" htmlFor="firstName">
          {t.firstName}
          <input
            id="firstName"
            name="firstName"
            autoComplete="given-name"
            required
            maxLength={100}
            value={firstName}
            onChange={(e) => setFirst(e.target.value)}
            className={inputClass}
            aria-invalid={!!errors.firstName}
            aria-describedby={errors.firstName ? "firstName-error" : undefined}
          />
          {showError("firstName")}
        </label>
        <label className="block text-sm font-medium" htmlFor="lastName">
          {t.lastName}
          <input
            id="lastName"
            name="lastName"
            autoComplete="family-name"
            required
            maxLength={100}
            value={lastName}
            onChange={(e) => setLast(e.target.value)}
            className={inputClass}
            aria-invalid={!!errors.lastName}
            aria-describedby={errors.lastName ? "lastName-error" : undefined}
          />
          {showError("lastName")}
        </label>
      </div>
      <fieldset>
        <legend className="text-sm font-medium">{t.ownsVehicle}</legend>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {[true, false].map((value) => (
            <label
              key={String(value)}
              className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 ${owns === value ? "border-primary bg-primary/5" : "border-border"}`}
            >
              <input
                type="radio"
                name="ownsVehicle"
                checked={owns === value}
                onChange={() => {
                  setOwns(value);
                  setErrors({});
                  if (!value) {
                    setCategory("");
                    setPhone("");
                    setConsent(false);
                  }
                }}
                required
              />
              {value ? t.yes : t.no}
            </label>
          ))}
        </div>
      </fieldset>
      {owns === false && (
        <p className="rounded-lg bg-muted p-5 leading-relaxed" role="status">
          {t.noVehicle}
        </p>
      )}
      {owns === true && (
        <>
          <fieldset
            aria-describedby={
              errors.vehicleCategory ? "vehicleCategory-error" : undefined
            }
          >
            <legend className="text-sm font-medium">{t.vehicleCategory}</legend>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {(["PRIVATE", "PUBLIC"] as const).map((value) => (
                <label
                  key={value}
                  className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 ${category === value ? "border-primary bg-primary/5" : "border-border"}`}
                >
                  <input
                    type="radio"
                    name="vehicleCategory"
                    value={value}
                    checked={category === value}
                    onChange={() => setCategory(value)}
                    required
                  />
                  <CarFront className="h-4 w-4 text-primary" />
                  {t[value]}
                </label>
              ))}
            </div>
            {showError("vehicleCategory")}
          </fieldset>
          <label htmlFor="phoneNumber" className="block text-sm font-medium">
            {t.phone}
            <span className="ms-2 text-muted-foreground">
              {market === "SY" ? t.countrySY : t.countryTN}
            </span>
            <input
              id="phoneNumber"
              name="phoneNumber"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              dir="ltr"
              required
              maxLength={40}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onBlur={() => {
                if (phone && !normalizeMobile(phone, market))
                  setErrors((v) => ({ ...v, phoneNumber: t.phoneInvalid }));
                else
                  setErrors((v) => {
                    const n = { ...v };
                    delete n.phoneNumber;
                    return n;
                  });
              }}
              className={inputClass}
              aria-invalid={!!errors.phoneNumber}
              aria-describedby="phone-help phoneNumber-error"
            />
            {showError("phoneNumber")}
            <span
              id="phone-help"
              className="mt-2 block text-xs font-normal leading-relaxed text-muted-foreground"
            >
              {t.phoneHelp}
            </span>
          </label>
          <div>
            <label className="flex items-start gap-3 text-sm leading-relaxed">
              <input
                type="checkbox"
                required
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0"
              />
              {t.consent}
            </label>
            {showError("contactConsent")}
            <Link
              href={`/${locale}/privacy-policy`}
              className="ms-7 text-sm text-primary underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              {t.privacy}
            </Link>
          </div>
        </>
      )}
      <div className="hidden" aria-hidden="true">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {failure && (
        <p role="alert" className="text-sm text-destructive">
          {failure}
        </p>
      )}
      <Button
        type="submit"
        disabled={busy || owns !== true}
        className="min-h-12 w-full gap-3 rounded-lg text-base"
      >
        {busy ? t.sending : t.submit}
        <ArrowRight
          className={`h-4 w-4 ${locale === "ar" ? "rotate-180" : ""}`}
        />
      </Button>
      <p className="text-xs leading-relaxed text-muted-foreground">
        {t.disclaimer}
      </p>
    </form>
  );
}
