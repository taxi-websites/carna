import Link from "next/link";
import type { Language } from "@/lib/constant";
import { DELETION_TIMELINE } from "@/lib/account-deletion/policy";

export function AccountDeletionPolicy({ lang, kind }: { lang: Language; kind: "privacy" | "terms" }) {
  const ar = lang === "ar";
  return (
    <section id="account-deletion" dir={ar ? "rtl" : "ltr"} className="mx-auto max-w-4xl scroll-mt-24 space-y-5 border-b p-8">
      <h1 className="text-3xl font-bold">{ar ? "إلغاء التنشيط وحذف الحساب" : "Deactivation and account deletion"}</h1>
      <p className="text-sm text-muted-foreground">{ar ? "آخر تحديث لهذا القسم: 15 سبتمبر 2026" : "Section updated: September 15, 2026"}</p>
      <p>{ar
        ? "تنطبق هذه الأحكام على Carna Passenger وCarna Driver. إلغاء التنشيط يعطّل الوصول ويسجّل خروجك، لكنه يُبقي الحساب والبيانات محفوظين ولا يقدّم طلب حذف. حذف التطبيق من هاتفك لا يحذف الحساب أيضاً."
        : "These provisions cover Carna Passenger and Carna Driver. Deactivation disables access and signs you out, but retains your account and data and does not submit a deletion request. Uninstalling the app does not delete your account either."}</p>
      <p>{ar
        ? "يمكنك طلب الحذف الدائم للحساب والبيانات الشخصية المرتبطة به باستخدام النموذج أدناه، حتى دون تسجيل الدخول أو إعادة تثبيت التطبيق. تقديم الطلب لا يتطلب اتصالاً هاتفياً أو رسالة بريد منفصلة. إذا كان لديك حساب مشترك بين التطبيقين، نوضح أثر الحذف على كليهما أثناء التحقق."
        : "You can request permanent deletion of your account and associated personal data using the form below, even without signing in or reinstalling the app. Starting a request does not require a phone call or separate email. If your account is shared across both apps, we clarify the effect on both during verification."}</p>
      <Link href={`/${lang}/delete-account`} className="inline-block rounded-md bg-primary px-5 py-3 font-semibold text-primary-foreground">{ar ? "تقديم طلب حذف الحساب" : "Submit an account deletion request"}</Link>
      {kind === "privacy" ? <>
        <h2 className="text-xl font-semibold">{ar ? "الطلب والتحقق والمدة" : "Request, verification and timing"}</h2>
        <p>{ar
          ? "نستقبل نوع الحساب ورقم هاتفه والبريد الاختياري والسبب الاختياري وتأكيد طلب الحذف. تُحفظ هذه المعلومات مع رقم مرجعي ووقت الطلب في تخزين خاص لدى مزود الاستضافة وتُعرض في لوحة إدارة كارنا، مع إشعار بريدي للإدارة حيث يتوفر. يقتصر الوصول عليها على المخولين. البيانات المقدّمة وحدها لا تثبت ملكية الحساب؛ نتحقق باستخدام وسيلة اتصال مرتبطة مسبقاً به. لا نستخدم طلبات الحذف للتسويق."
          : "We collect the account type, account phone, optional email, optional reason and deletion confirmation. This information, a reference and the request time are saved in private storage with our hosting provider and displayed in Carna’s administration dashboard, with an email notification where available. Access is limited to authorized personnel. Submitted details alone do not prove ownership; we verify using contact details already associated with the account. Deletion requests are not used for marketing."}</p>
        <p>{DELETION_TIMELINE[lang]}</p>
        <p>{ar
          ? "رسالة استلام الطلب ليست تأكيداً للحذف. عند اكتماله نرسل تأكيداً منفصلاً إلى وسيلة اتصال جرى التحقق منها. للمساعدة أو متابعة الطلب يمكنك التواصل عبر info@carnaapp.com مع ذكر الرقم المرجعي."
          : "A request receipt is not confirmation of deletion. On completion, we send a separate confirmation to a verified contact. For help or to follow up, contact info@carnaapp.com with your reference."}</p>
        <h2 className="text-xl font-semibold">{ar ? "نطاق الحذف والاحتفاظ" : "Deletion scope and retention"}</h2>
        <p>{ar
          ? "يشمل الحذف سجل الحساب والبيانات الشخصية المرتبطة به، بما فيها معلومات الملف الشخصي وبيانات الاتصال والصور والأماكن المحفوظة وبيانات الموقع والرحلات والمستندات المرتبطة بحساب السائق حيث تنطبق، مع مراعاة الاحتفاظ الذي يفرضه القانون. يشمل الإجراء الأنظمة ذات الصلة وطلبات الحذف إلى مزودي الخدمة الذين يعالجون هذه البيانات لحسابنا."
          : "Deletion covers the account record and associated personal data, including profile and contact information, photos, saved places, location and trip data, and documents associated with a driver account where applicable, subject to legally required retention. The process includes relevant systems and deletion requests to service providers processing that data for us."}</p>
        <p>{ar
          ? "لا يُعد إلغاء التنشيط بديلاً للحذف. إذا أوجب القانون الاحتفاظ ببيانات محددة، مثل سجل معاملة واجب الاحتفاظ به، نوضح لك الفئات المحددة والأساس والغرض ومدة الاحتفاظ أو معيار تحديدها. نقيّد الوصول والاستخدام لهذا الغرض، ونحذف البيانات عند انتهاء مبرر الاحتفاظ. لا يشكّل وجود رحلة أو مبلغ مستحق منعاً من تقديم طلب الحذف."
          : "Deactivation is not a substitute for deletion. If the law requires specific data to be kept, such as a transaction record subject to a retention obligation, we explain the particular categories, basis, purpose and retention period or criteria to you. Access and use are restricted to that purpose, and the data is deleted when the basis for retention ends. An ongoing trip or outstanding balance does not prevent you from submitting a deletion request."}</p>
        <p>{ar
          ? "نحتفظ بسجل طلب الحذف ومراسلات التحقق بقدر ما يلزم لمعالجة الطلب وإثبات التعامل معه وفق الالتزامات المعمول بها؛ ويشمل بيان أي احتفاظ متبقٍ هذه السجلات أيضاً."
          : "We retain the deletion request and verification correspondence only as needed to process the request and evidence its handling under applicable obligations; any remaining retention disclosure also covers these records."}</p>
      </> : <>
        <p>{ar
          ? "تقديم الطلب يبدأ المراجعة والتحقق ولا ينهي الحساب فوراً. لا يمكن التراجع عن الحذف الدائم بعد اكتماله. لا يلغي إلغاء التنشيط أو الحذف التزامات نشأت بالفعل، مثل تسوية رحلة أو مبلغ مستحق؛ وتُعالج هذه الالتزامات دون منعك من تقديم طلب الحذف أو الاحتفاظ بالبيانات دون أساس مشروع."
          : "Submission starts review and verification and does not immediately terminate the account. Permanent deletion cannot be undone once completed. Deactivation or deletion does not cancel obligations already incurred, such as settling a trip or outstanding amount; these are handled without preventing a deletion request or retaining data without a lawful basis."}</p>
        <p>{DELETION_TIMELINE[lang]}</p>
        <p>{ar
          ? "توضح سياسة الخصوصية التحقق ونطاق البيانات التي تُحذف والاستثناءات ومدد الاحتفاظ والإبلاغ بالإكمال. لا نَعِد بإعادة تنشيط الحساب أو استعادة البيانات المحذوفة."
          : "The Privacy Policy explains verification, data deletion scope, exceptions, retention and completion notices. We do not promise reactivation or restoration of deleted data."}</p>
        <Link href={`/${lang}/privacy-policy#account-deletion`} className="underline">{ar ? "تفاصيل الخصوصية وحذف البيانات" : "Privacy and data deletion details"}</Link>
      </>}
    </section>
  );
}
