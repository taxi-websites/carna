import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Header from "@/components/header";
import { Footer } from "@/components/footer";
import { DriverSignupForm } from "@/components/driver-signup-form";
import { signupMessages } from "@/lib/driver-signup/messages";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (lang !== "ar" && lang !== "en") notFound();
  return {
    title: signupMessages[lang].title,
    description: signupMessages[lang].intro,
    alternates: {
      canonical: `https://carnaapp.com/${lang}/driver-signup`,
      languages: {
        ar: "https://carnaapp.com/ar/driver-signup",
        en: "https://carnaapp.com/en/driver-signup",
      },
    },
  };
}
export default async function DriverSignupPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (lang !== "ar" && lang !== "en") notFound();
  const t = signupMessages[lang];
  return (
    <>
      <Header lang={lang} />
      <main
        className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-[.85fr_1fr] lg:gap-20"
        dir={lang === "ar" ? "rtl" : "ltr"}
      >
        <section className="lg:pt-4">
          <h1 className="max-w-xl text-3xl font-semibold leading-tight sm:text-5xl">
            {t.title}
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground">
            {t.intro}
          </p>
          <div className="mt-10 hidden max-w-md border-s-2 border-primary ps-5 lg:block">
            <h2 className="font-semibold">{t.next}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {t.nextBody}
            </p>
          </div>
        </section>
        <section
          aria-label={t.title}
          className="rounded-2xl border border-border p-5 sm:p-8"
        >
          <DriverSignupForm market="SY" locale={lang} />
        </section>
      </main>
      <Footer language={lang} />
    </>
  );
}
