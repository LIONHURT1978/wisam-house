import { ArrowLeft, Bookmark, Calculator, Compass, FolderOpen, Trash2 } from 'lucide-react';
import {
  FINISHING_TIERS,
  GOVERNORATES,
  HERO_IMAGE_PATH,
  HOUSE_TEMPLATES,
  WALL_MATERIALS,
} from '../data/iraqDefaults';
import type {
  AppTab,
  CurrencyMode,
  FinishingTier,
  HouseTemplate,
  ProjectConfig,
  SavedProjectSummary,
} from '../types/project';
import { formatMoney, formatNumber, type ProjectMetrics } from '../utils/costEngine';
import { TemplatesCatalog } from './TemplatesCatalog';

interface OverviewSectionProps {
  config: ProjectConfig;
  metrics: ProjectMetrics;
  currency: CurrencyMode;
  savedProjects: SavedProjectSummary[];
  onChangeCurrency: (mode: CurrencyMode) => void;
  onUpdateConfig: (patch: Partial<ProjectConfig>) => void;
  onApplyTemplate: (template: HouseTemplate) => void;
  onSaveProject: () => void;
  onLoadProject: (summary: SavedProjectSummary) => void;
  onDeleteProject: (id: string) => void;
  onNavigate: (tab: AppTab) => void;
}

export function OverviewSection({
  config,
  metrics,
  currency,
  savedProjects,
  onChangeCurrency,
  onUpdateConfig,
  onApplyTemplate,
  onSaveProject,
  onLoadProject,
  onDeleteProject,
  onNavigate,
}: OverviewSectionProps) {
  const gov = GOVERNORATES.find((g) => g.id === config.governorateId) ?? GOVERNORATES[0];

  return (
    <div className="space-y-12 pb-16">
      {/* Architectural Hero Split */}
      <section className="grid lg:grid-cols-12 gap-8 items-stretch pt-2">
        <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium text-ink-subtle">
              <span>{gov.name}</span>
              <span aria-hidden="true">·</span>
              <span>{FINISHING_TIERS[config.finishingTier].shortLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{WALL_MATERIALS[config.wallMaterial].label}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.22] text-ink [text-wrap:balance]">
              صمّم منزلك في العراق واحسب كلفته الحقيقية بالتفصيل
            </h1>

            <p className="text-[15px] leading-7 text-ink-muted max-w-xl">
              منصة هندسية عملية تتيح لك تخطيط توزيع الغرف على مقاسات أرضك، وحساب الكميات والكلف التقديرية للمواد وأجور العمل بالدينار والدولار مع إمكانية تعديل كل سعر ومادة، ومتابعة مراحل البناء خطوة بخطوة.
            </p>
          </div>

          {/* Primary Actions */}
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('designer')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                <span>ابدأ تصميم المخطط</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('calculator')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-ink bg-white hover:bg-slate-50 border border-line-strong rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Calculator className="w-4 h-4" />
                <span>حاسبة الكلف والمواد</span>
              </button>
            </div>

            {/* Quick project controls bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-line">
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                <button
                  type="button"
                  onClick={() => onChangeCurrency('IQD')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    currency === 'IQD'
                      ? 'bg-white text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  دينار عراقي (د.ع)
                </button>
                <button
                  type="button"
                  onClick={() => onChangeCurrency('USD')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    currency === 'USD'
                      ? 'bg-white text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  دولار أمريكي ($)
                </button>
              </div>

              <label className="flex items-center gap-2 text-xs text-ink-muted">
                <span className="whitespace-nowrap">سعر الصرف (1$ =)</span>
                <input
                  type="number"
                  min={1000}
                  max={2500}
                  step={10}
                  value={config.exchangeRate}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (val > 0) onUpdateConfig({ exchangeRate: val });
                  }}
                  className="w-20 px-2 py-1 text-xs font-mono tabular-nums font-semibold text-ink bg-white border border-line-strong rounded-md text-center"
                />
                <span>د.ع</span>
              </label>
            </div>
          </div>
        </div>

        {/* Hero Visual */}
        <div className="lg:col-span-7 relative min-h-[280px] sm:min-h-[360px] rounded-xl overflow-hidden bg-slate-800">
          <img
            src={HERO_IMAGE_PATH}
            alt="منزل عصري حديث في بغداد بواجهة حجرية وكاسرات شمس"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
          <div className="absolute bottom-0 inset-x-0 p-6 flex flex-wrap items-end justify-between gap-4 text-white">
            <div>
              <p className="text-xs text-slate-200 mb-1">المشروع النشط حالياً</p>
              <p className="font-display text-lg font-semibold">{config.name}</p>
            </div>
            <div className="text-left">
              <p className="text-xs text-slate-200 mb-1">الكلفة التقديرية الشاملة</p>
              <p className="font-mono text-xl sm:text-2xl font-semibold tabular-nums">
                {formatMoney(metrics.grandTotalIqd, currency, config.exchangeRate)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width 4-column Architectural KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border-y border-line bg-white divide-x divide-x-reverse divide-line">
        <div className="p-5 sm:p-6">
          <p className="text-xs text-ink-subtle mb-1.5">المساحة البنائية الكلية</p>
          <p className="font-mono text-2xl font-semibold text-ink tabular-nums">
            {formatNumber(Math.round(metrics.totalBuiltArea))} <span className="text-sm font-sans font-normal text-ink-muted">م²</span>
          </p>
          <p className="text-xs text-ink-subtle mt-1">
            أرض {formatNumber(metrics.plotArea)} م² · نسبة بناء {Math.round(metrics.coverageRatio)}%
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs text-ink-subtle mb-1.5">الكلفة الكلية التقديرية</p>
          <p className="font-mono text-2xl font-semibold text-accent tabular-nums">
            {formatMoney(metrics.grandTotalIqd, currency, config.exchangeRate, { compact: true })}
          </p>
          <p className="text-xs text-ink-subtle mt-1 tabular-nums">
            {currency === 'IQD'
              ? formatMoney(metrics.grandTotalIqd, 'USD', config.exchangeRate)
              : formatMoney(metrics.grandTotalIqd, 'IQD', config.exchangeRate, { compact: true })}
            {' · '}شامل الاحتياط ({config.contingencyPercent}%)
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs text-ink-subtle mb-1.5">كلفة متر البناء الواحد</p>
          <p className="font-mono text-2xl font-semibold text-ink tabular-nums">
            {formatMoney(metrics.costPerSqmBuilt, currency, config.exchangeRate, {
              compact: currency === 'IQD',
            })}
          </p>
          <p className="text-xs text-ink-subtle mt-1">
            {FINISHING_TIERS[config.finishingTier].shortLabel} · {config.floors}{' '}
            {config.floors === 1 ? 'طابق' : 'طوابق'}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs text-ink-subtle mb-1.5">المدة التقديرية للتنفيذ</p>
          <p className="font-mono text-2xl font-semibold text-ink tabular-nums">
            {metrics.estimatedMonths} <span className="text-sm font-sans font-normal text-ink-muted">أشهر</span>
          </p>
          <p className="text-xs text-ink-subtle mt-1">
            حسب مستوى الإنهاء ومساحة البناء
          </p>
        </div>
      </section>

      {/* Quick Finishing Tier Switcher */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">اختر مستوى الإنهاء لمقارنة الكلفة فوراً</h2>
            <p className="text-sm text-ink-muted mt-1">
              يتغير إجمالي الميزانية وكميات المواد مباشرةً عند تبديل مستوى التشطيب أو المحافظة.
            </p>
          </div>
          <button
            type="button"
            onClick={onSaveProject}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-ink bg-white hover:bg-slate-50 border border-line-strong rounded-lg transition-colors cursor-pointer"
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>حفظ المشروع الحالي</span>
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(Object.keys(FINISHING_TIERS) as FinishingTier[]).map((tierKey) => {
            const tier = FINISHING_TIERS[tierKey];
            const active = config.finishingTier === tierKey;
            return (
              <button
                key={tierKey}
                type="button"
                onClick={() => onUpdateConfig({ finishingTier: tierKey })}
                className={`text-right p-5 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'bg-accent-soft border-accent text-ink'
                    : 'bg-white border-line hover:border-line-strong text-ink'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-display font-semibold text-sm">{tier.label}</span>
                  {active && (
                    <span className="text-[11px] font-semibold text-accent">مختار</span>
                  )}
                </div>
                <p className="text-xs leading-5 text-ink-muted mb-2">{tier.description}</p>
                <p className="text-[11px] text-ink-subtle pt-2 border-t border-line/70">
                  {tier.specSummary}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Iraqi Architectural Templates Gallery */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-ink">نماذج وتصاميم منازل عراقية مميزة</h2>
            <p className="text-sm text-ink-muted mt-1">
              اختر نموذجاً جاهزاً أو تصفح المكتبة الكاملة أدناه التي تضم 104 تصاميم مختلفة.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="#templates-library"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-hover cursor-pointer"
            >
              <span>تصفح 104 تصاميم</span>
              <ArrowLeft className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={() => onNavigate('guide')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink cursor-pointer"
            >
              <span>دليل مراحل البناء</span>
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {HOUSE_TEMPLATES.map((template) => {
            const govName =
              GOVERNORATES.find((g) => g.id === template.governorateId)?.name ?? 'العراق';
            return (
              <article
                key={template.id}
                className="group bg-white border border-line rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] overflow-hidden bg-slate-200">
                  <img
                    src={template.imagePath}
                    alt={template.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-4 flex flex-col flex-1 justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-[11px] text-ink-subtle">
                      <span>{govName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{template.styleTag}</span>
                      <span aria-hidden="true">·</span>
                      <span>{template.bedrooms} غرف</span>
                    </div>
                    <h3 className="font-display font-bold text-base text-ink">{template.title}</h3>
                    <p className="text-xs text-ink-muted leading-5">{template.description}</p>
                  </div>
                  <div className="pt-3 border-t border-line flex items-center justify-between gap-2">
                    <span className="text-[11px] text-ink-subtle tabular-nums">
                      {template.plotWidth}×{template.plotLength} م
                    </span>
                    <button
                      type="button"
                      onClick={() => onApplyTemplate(template)}
                      className="text-xs font-semibold text-accent hover:text-accent-hover cursor-pointer whitespace-nowrap"
                    >
                      تحميل النموذج
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Full Searchable Library of 104 Iraqi House Designs */}
      <section id="templates-library" className="scroll-mt-20 pt-2">
        <TemplatesCatalog
          config={config}
          currency={currency}
          onApplyTemplate={onApplyTemplate}
        />
      </section>

      {/* Saved Projects List (from localStorage) */}
      {savedProjects.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="font-display text-lg font-bold text-ink">مشاريعك المحفوظة محلياً</h2>
            <span className="text-xs text-ink-subtle tabular-nums">{savedProjects.length} مشروع</span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedProjects.map((sp) => {
              const gName =
                GOVERNORATES.find((g) => g.id === sp.governorateId)?.name ?? 'بغداد';
              return (
                <div
                  key={sp.id}
                  className="bg-white border border-line rounded-xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-ink truncate">{sp.name}</p>
                    <p className="text-xs text-ink-subtle mt-0.5 tabular-nums">
                      {gName} · {sp.plotArea} م² ·{' '}
                      {formatMoney(sp.totalCostIqd, currency, config.exchangeRate, { compact: true })}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onLoadProject(sp)}
                      title="فتح المشروع"
                      className="p-2 text-accent hover:bg-accent-soft rounded-md transition-colors cursor-pointer"
                    >
                      <FolderOpen className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProject(sp.id)}
                      title="حذف المشروع"
                      className="p-2 text-ink-subtle hover:text-danger hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
