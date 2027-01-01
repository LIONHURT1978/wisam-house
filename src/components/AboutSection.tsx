import { useState } from 'react';
import {
  BookOpen,
  Calculator,
  Check,
  Compass,
  Copy,
  Mail,
  Phone,
} from 'lucide-react';
import type { AppTab } from '../types/project';

interface AboutSectionProps {
  onNavigate: (tab: AppTab) => void;
}

const CREATOR_IMAGE_PATH =
  '/assets/aistudio/WhatsApp_Image_2026-10-04_at_10.20.28.jpeg_c75d504c_2K_41df7288.jpg';
const PHONE_DISPLAY = '07812636447';
const PHONE_HREF = 'tel:+9647812636447';
const EMAIL_VALUE = 'iipswisam@gmail.com';

export function AboutSection({ onNavigate }: AboutSectionProps) {
  const [copiedField, setCopiedField] = useState<'phone' | 'email' | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const handleCopy = async (value: string, field: 'phone' | 'email') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 2000);
    } catch {
      // Clipboard API may be blocked in some contexts; fallback silently
    }
  };

  return (
    <div className="space-y-12 pb-16">
      {/* Intro & Creator Profile Split */}
      <section className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-stretch pt-2">
        {/* Right Column (in RTL): Platform Mission & Contact */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium text-ink-subtle">
              <span>عن المنصة</span>
              <span aria-hidden="true">·</span>
              <span>التواصل المباشر</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold leading-[1.24] text-ink [text-wrap:balance]">
              منصة عملية لتخطيط المنازل وحساب كلفة البناء في العراق بوضوح
            </h1>

            <p className="text-[15px] leading-8 text-ink-muted max-w-2xl">
              وُلدت منصة <strong className="text-ink font-semibold">معمار العراق</strong> لتمنح صاحب الأرض والعائلة والمقاول أداة عربية موحدة تساعد على تصور المخطط السكني، وتقدير الكميات والكلف الحقيقية حسب أسعار السوق العراقي، ومتابعة مراحل التنفيذ من الحفر حتى استلام المفتاح دون مفاجآت مالية غير محسوبة.
            </p>
            <p className="text-[15px] leading-8 text-ink-muted max-w-2xl">
              تعتمد الحاسبة على مرونة كاملة تتيح لك إدخال وتعديل أسعار المواد وأجور العمل بما يطابق السوق المحلي في محافظتك، مع حفظ مشاريعك محلياً وإمكانية طباعة تقرير تفصيلي واضح للمراجعة مع المهندس أو المقاول.
            </p>
          </div>

          {/* Direct Contact Panel */}
          <div className="bg-white border border-line rounded-xl p-6 space-y-5">
            <div className="border-b border-line pb-3">
              <h2 className="font-display text-base font-bold text-ink">
                تواصل مع إدارة المنصة
              </h2>
              <p className="text-xs text-ink-muted mt-1">
                للاستفسارات أو الملاحظات أو اقتراحات تطوير المنصة، يمكنك التواصل مباشرة عبر الهاتف أو البريد الإلكتروني.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {/* Phone */}
              <div className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-slate-50 border border-line">
                <a
                  href={PHONE_HREF}
                  className="flex items-center gap-3 min-w-0 group"
                >
                  <span className="w-10 h-10 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <span className="block text-[11px] text-ink-subtle">رقم الهاتف</span>
                    <span
                      dir="ltr"
                      className="block font-mono text-sm font-semibold text-ink group-hover:text-accent transition-colors tabular-nums"
                    >
                      {PHONE_DISPLAY}
                    </span>
                  </div>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(PHONE_DISPLAY, 'phone')}
                  title="نسخ رقم الهاتف"
                  aria-label="نسخ رقم الهاتف"
                  className="p-2 text-ink-subtle hover:text-accent hover:bg-white rounded-md transition-colors shrink-0 cursor-pointer"
                >
                  {copiedField === 'phone' ? (
                    <Check className="w-4 h-4 text-accent" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Email */}
              <div className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-slate-50 border border-line">
                <a
                  href={`mailto:${EMAIL_VALUE}`}
                  className="flex items-center gap-3 min-w-0 group"
                >
                  <span className="w-10 h-10 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <span className="block text-[11px] text-ink-subtle">البريد الإلكتروني</span>
                    <span
                      dir="ltr"
                      className="block font-mono text-xs sm:text-[13px] font-semibold text-ink group-hover:text-accent transition-colors truncate"
                    >
                      {EMAIL_VALUE}
                    </span>
                  </div>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(EMAIL_VALUE, 'email')}
                  title="نسخ البريد الإلكتروني"
                  aria-label="نسخ البريد الإلكتروني"
                  className="p-2 text-ink-subtle hover:text-accent hover:bg-white rounded-md transition-colors shrink-0 cursor-pointer"
                >
                  {copiedField === 'email' ? (
                    <Check className="w-4 h-4 text-accent" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {copiedField && (
              <p className="text-xs font-medium text-accent">
                {copiedField === 'phone'
                  ? 'تم نسخ رقم الهاتف إلى الحافظة.'
                  : 'تم نسخ البريد الإلكتروني إلى الحافظة.'}
              </p>
            )}
          </div>
        </div>

        {/* Left Column (in RTL): Integrated Portrait Frame */}
        <div className="lg:col-span-5 flex flex-col">
          <figure className="relative flex-1 min-h-[380px] lg:min-h-[460px] rounded-xl overflow-hidden bg-slate-200 border border-line">
            {!imgFailed ? (
              <img
                src={CREATOR_IMAGE_PATH}
                alt="صورة صاحب منصة معمار العراق"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-ink-muted p-6 text-center">
                <Compass className="w-10 h-10 text-accent mb-3" />
                <p className="font-display font-semibold text-ink">صاحب منصة معمار العراق</p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent" />
            <figcaption className="absolute bottom-0 inset-x-0 p-5 text-white">
              <p className="text-xs text-slate-200">مؤسس المنصة ومشرفها</p>
              <p className="font-display text-lg font-bold mt-0.5">معمار العراق</p>
              <p className="text-xs text-slate-200 mt-1" dir="ltr">
                {PHONE_DISPLAY} · {EMAIL_VALUE}
              </p>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Core Pillars of the Platform */}
      <section className="space-y-6">
        <div className="border-b border-line pb-4">
          <h2 className="font-display text-2xl font-bold text-ink">ماذا توفر لك المنصة؟</h2>
          <p className="text-sm text-ink-muted mt-1">
            ثلاث أدوات متكاملة تعمل معاً لتسهيل التخطيط المالي والفني قبل البدء بالبناء.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white border border-line rounded-xl p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <Compass className="w-6 h-6 text-accent" />
              <h3 className="font-display font-bold text-base text-ink">
                مصمم مخطط تفاعلي
              </h3>
              <p className="text-sm text-ink-muted leading-6">
                وزّع الغرف والفضاءات وفق مقاسات أرضك الحقيقية، واختر نوع الأساس ومادة البناء والمحافظة لتظهر المساحات ونسب التغطية فوراً.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('designer')}
              className="text-xs font-semibold text-accent hover:text-accent-hover text-right cursor-pointer"
            >
              افتح مصمم المخطط
            </button>
          </div>

          <div className="bg-white border border-line rounded-xl p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <Calculator className="w-6 h-6 text-accent" />
              <h3 className="font-display font-bold text-base text-ink">
                حاسبة كميات وأسعار مرنة
              </h3>
              <p className="text-sm text-ink-muted leading-6">
                جدول كميات تفصيلي بالدينار والدولار مع حرية تعديل سعر كل مادة وأجرة كل مرحلة وإضافة بنودك الخاصة، مع تقرير جاهز للطباعة.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calculator')}
              className="text-xs font-semibold text-accent hover:text-accent-hover text-right cursor-pointer"
            >
              افتح حاسبة التكاليف
            </button>
          </div>

          <div className="bg-white border border-line rounded-xl p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <BookOpen className="w-6 h-6 text-accent" />
              <h3 className="font-display font-bold text-base text-ink">
                دليل مراحل البناء العملي
              </h3>
              <p className="text-sm text-ink-muted leading-6">
                شرح مبسط لتسع مراحل تنفيذية تناسب مناخ وتربة العراق، يشمل أهم الفحوصات الهندسية والأخطاء الشائعة وقائمة تحقق تفاعلية.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('guide')}
              className="text-xs font-semibold text-accent hover:text-accent-hover text-right cursor-pointer"
            >
              تصفح مراحل البناء
            </button>
          </div>
        </div>
      </section>

      {/* Transparency / Engineering Notice */}
      <section className="border-t border-line pt-6 grid md:grid-cols-12 gap-6 items-start">
        <div className="md:col-span-4">
          <h2 className="font-display text-lg font-bold text-ink">ملاحظة مهنية مهمة</h2>
        </div>
        <div className="md:col-span-8 space-y-3 text-sm text-ink-muted leading-7">
          <p>
            الأرقام والحسابات الناتجة من المنصة تمثل تقديرات تخطيطية مرنة لمساعدتك على فهم حجم الميزانية المطلوبة ومقارنة خيارات البناء والإنهاء قبل التعاقد.
          </p>
          <p>
            قبل المباشرة بأعمال الحفر أو الصب، يُنصح دائماً بإجراء فحص التربة الموقعي واعتماد المخططات الإنشائية والمعمارية النهائية لدى مهندس أو مكتب هندسي مجاز في محافظتك.
          </p>
        </div>
      </section>
    </div>
  );
}
