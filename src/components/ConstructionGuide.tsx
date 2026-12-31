import { useState } from 'react';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { CONSTRUCTION_STAGES, WALL_MATERIALS } from '../data/iraqDefaults';
import type { CurrencyMode, ProjectConfig, WallMaterialType } from '../types/project';
import { formatMoney, type ProjectMetrics } from '../utils/costEngine';

interface ConstructionGuideProps {
  config: ProjectConfig;
  metrics: ProjectMetrics;
  currency: CurrencyMode;
  onToggleTask: (taskId: string) => void;
}

export function ConstructionGuide({
  config,
  metrics,
  currency,
  onToggleTask,
}: ConstructionGuideProps) {
  const [expandedStageId, setExpandedStageId] = useState<string>(CONSTRUCTION_STAGES[0].id);

  const allChecklistIds = CONSTRUCTION_STAGES.flatMap((s) => s.checklist.map((c) => c.id));
  const completedCount = allChecklistIds.filter((id) =>
    config.checkedGuideTasks.includes(id)
  ).length;
  const progressPct =
    allChecklistIds.length > 0 ? Math.round((completedCount / allChecklistIds.length) * 100) : 0;

  return (
    <div className="space-y-10 pb-16">
      {/* Header & Checklist Progress */}
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-6">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            الدليل الشامل لطريقة ومراحل بناء المنزل في العراق
          </h1>
          <p className="text-sm text-ink-muted mt-2 leading-6">
            شرح هندسي تطبيقي من فحص التربة وإجازة البناء وحتى استلام المفاتيح، مصمم خصيصاً لظروف المناخ والتربة وسوق العمل في العراق مع قائمة تحقق تفاعلية لمتابعة مشروعك.
          </p>
        </div>

        <div className="bg-white border border-line rounded-xl px-5 py-4 min-w-[240px]">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-semibold text-ink">تقدم قائمة التحقق الميدانية</span>
            <span className="font-mono font-bold text-accent tabular-nums">
              {completedCount}/{allChecklistIds.length} ({progressPct}%)
            </span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-accent transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* 9 Sequential Construction Stages */}
      <div className="space-y-4">
        {CONSTRUCTION_STAGES.map((stage) => {
          const isOpen = expandedStageId === stage.id;
          const stageDone = stage.checklist.filter((c) =>
            config.checkedGuideTasks.includes(c.id)
          ).length;
          const linkedPhase = stage.linkedPhase
            ? metrics.phases.find((p) => p.id === stage.linkedPhase)
            : undefined;

          return (
            <article
              key={stage.id}
              className="bg-white border border-line rounded-xl overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setExpandedStageId(isOpen ? '' : stage.id)}
                className="w-full text-right px-5 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="font-mono text-sm font-bold text-accent bg-accent-soft w-9 h-9 rounded-lg flex items-center justify-center shrink-0 tabular-nums">
                    {stage.order < 10 ? `0${stage.order}` : stage.order}
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display font-bold text-sm sm:text-base text-ink">
                      {stage.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle mt-1">
                      <span>المدة: {stage.durationRange}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        الإنجاز: {stageDone}/{stage.checklist.length}
                      </span>
                      {linkedPhase && linkedPhase.total > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-accent font-medium tabular-nums">
                            تقدير المرحلة: {formatMoney(linkedPhase.total, currency, config.exchangeRate, { compact: currency === 'IQD' })}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <span className="text-ink-subtle shrink-0">
                  {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </span>
              </button>

              {isOpen && (
                <div className="px-5 pb-6 pt-2 border-t border-line space-y-6">
                  <p className="text-sm text-ink-muted leading-7">{stage.summary}</p>

                  <div className="grid lg:grid-cols-2 gap-6">
                    {/* How to execute */}
                    <div className="space-y-3">
                      <h3 className="font-display font-bold text-sm text-ink">
                        طريقة التنفيذ الصحيحة خطوة بخطوة
                      </h3>
                      <ol className="space-y-2.5 text-sm text-ink-muted leading-6 list-decimal list-inside">
                        {stage.howToSteps.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ol>
                    </div>

                    {/* Engineering tips & common mistakes */}
                    <div className="space-y-5">
                      <div className="space-y-2">
                        <h3 className="font-display font-bold text-sm text-ink">
                          فحوصات ونصائح هندسية مهمة
                        </h3>
                        <ul className="space-y-2 text-xs sm:text-sm text-ink-muted leading-6 list-disc list-inside">
                          {stage.inspectionTips.map((tip, i) => (
                            <li key={i}>{tip}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-2 bg-brass-soft border border-amber-200 rounded-lg p-4">
                        <h3 className="font-display font-bold text-xs text-brass">
                          أخطاء شائعة يجب تجنبها
                        </h3>
                        <ul className="space-y-1.5 text-xs text-ink leading-5 list-disc list-inside">
                          {stage.commonMistakes.map((mistake, i) => (
                            <li key={i}>{mistake}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Materials & Interactive Checklist */}
                  <div className="grid lg:grid-cols-12 gap-6 pt-4 border-t border-line">
                    <div className="lg:col-span-5 space-y-2">
                      <h3 className="font-display font-bold text-xs text-ink-subtle">
                        أهم المواد والمستلزمات في هذه المرحلة
                      </h3>
                      <p className="text-xs text-ink leading-6">
                        {stage.keyMaterials.join(' · ')}
                      </p>
                    </div>

                    <div className="lg:col-span-7 space-y-2.5">
                      <h3 className="font-display font-bold text-xs text-ink">
                        قائمة التحقق الميدانية (اضغط لتحديد المنجز)
                      </h3>
                      <div className="space-y-2">
                        {stage.checklist.map((task) => {
                          const checked = config.checkedGuideTasks.includes(task.id);
                          return (
                            <button
                              key={task.id}
                              type="button"
                              onClick={() => onToggleTask(task.id)}
                              className={`w-full text-right px-3.5 py-2.5 rounded-lg border flex items-center gap-3 text-xs sm:text-sm transition-colors cursor-pointer ${
                                checked
                                  ? 'bg-accent-soft border-accent text-accent font-medium'
                                  : 'bg-slate-50 border-line text-ink hover:border-line-strong'
                              }`}
                            >
                              <span
                                className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                                  checked
                                    ? 'bg-accent border-accent text-white'
                                    : 'bg-white border-line-strong'
                                }`}
                              >
                                {checked && <Check className="w-3.5 h-3.5" />}
                              </span>
                              <span className={checked ? 'line-through opacity-80' : ''}>
                                {task.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Iraqi Wall Materials Comparison Table */}
      <section className="space-y-4 pt-4">
        <div>
          <h2 className="font-display text-xl font-bold text-ink">
            مقارنة مواد بناء الجدران الأكثر شيوعاً في العراق
          </h2>
          <p className="text-sm text-ink-muted mt-1">
            يساعدك هذا الجدول في اختيار المادة الأنسب لحرارة منطقتك وميزانيتك الإجمالية.
          </p>
        </div>

        <div className="bg-white border border-line rounded-xl overflow-hidden overflow-x-auto">
          <table className="w-full text-right border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-slate-50 border-b border-line text-xs font-semibold text-ink-muted">
                <th className="py-3 px-4">المادة</th>
                <th className="py-3 px-3">العزل الحراري</th>
                <th className="py-3 px-3">العزل الصوتي</th>
                <th className="py-3 px-3">الوزن على الهيكل</th>
                <th className="py-3 px-4">أفضل استخدام</th>
                <th className="py-3 px-4">المزايا والسلبيات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-xs">
              {(Object.keys(WALL_MATERIALS) as WallMaterialType[]).map((key) => {
                const mat = WALL_MATERIALS[key];
                const isSelected = config.wallMaterial === key;
                return (
                  <tr key={key} className={isSelected ? 'bg-accent-soft/50' : ''}>
                    <td className="py-3.5 px-4 font-bold text-ink whitespace-nowrap">
                      {mat.label}
                      {isSelected && (
                        <span className="block text-[11px] font-medium text-accent mt-0.5">
                          المختار في مشروعك
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-ink">{mat.thermalRating}</td>
                    <td className="py-3.5 px-3 text-ink">{mat.soundRating}</td>
                    <td className="py-3.5 px-3 text-ink">{mat.weight}</td>
                    <td className="py-3.5 px-4 text-ink-muted">{mat.bestFor}</td>
                    <td className="py-3.5 px-4 text-ink-muted leading-5">
                      <span className="block text-ink">{mat.pros}</span>
                      <span className="block text-ink-subtle mt-1">{mat.cons}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
