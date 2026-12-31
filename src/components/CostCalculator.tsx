import { useMemo, useState } from 'react';
import { Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import {
  BOQ_PHASES,
  FINISHING_TIERS,
  MATERIAL_RATES_DEFAULT,
} from '../data/iraqDefaults';
import type {
  BoqPhaseId,
  CurrencyMode,
  CustomBoqItem,
  ProjectConfig,
} from '../types/project';
import { formatMoney, formatNumber, type ProjectMetrics } from '../utils/costEngine';

interface CostCalculatorProps {
  config: ProjectConfig;
  metrics: ProjectMetrics;
  currency: CurrencyMode;
  onChangeCurrency: (mode: CurrencyMode) => void;
  onUpdateConfig: (patch: Partial<ProjectConfig>) => void;
  onUpdateMaterialRate: (rateId: string, price: number) => void;
  onResetAllRates: () => void;
  onOverrideBoqItem: (
    itemId: string,
    field: 'quantity' | 'unitPrice' | 'laborTotal',
    value: number
  ) => void;
  onResetBoqItem: (itemId: string) => void;
  onAddCustomItem: (item: Omit<CustomBoqItem, 'id'>) => void;
  onDeleteCustomItem: (id: string) => void;
}

type CalcSubTab = 'boq' | 'rates' | 'breakdown';

const RATE_CATEGORY_LABELS: Record<string, string> = {
  all: 'الكل',
  structure: 'الخرسانة والهيكل',
  masonry: 'الطابوق والبلوك',
  mep: 'الكهرباء والصحيات',
  finishing: 'الإنهاءات والأبواب',
  labor: 'أجور العمل والأسطى',
};

export function CostCalculator({
  config,
  metrics,
  currency,
  onChangeCurrency,
  onUpdateConfig,
  onUpdateMaterialRate,
  onResetAllRates,
  onOverrideBoqItem,
  onResetBoqItem,
  onAddCustomItem,
  onDeleteCustomItem,
}: CostCalculatorProps) {
  const [subTab, setSubTab] = useState<CalcSubTab>('boq');
  const [phaseFilter, setPhaseFilter] = useState<'all' | BoqPhaseId>('all');
  const [rateCategory, setRateCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Add custom item form state
  const [newPhase, setNewPhase] = useState<BoqPhaseId>('finishing');
  const [newName, setNewName] = useState('');
  const [newUnit, setNewUnit] = useState('مقطوعية');
  const [newQty, setNewQty] = useState(1);
  const [newUnitPrice, setNewUnitPrice] = useState(500000);
  const [newLabor, setNewLabor] = useState(0);

  const visiblePhases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return metrics.phases
      .filter((p) => phaseFilter === 'all' || p.id === phaseFilter)
      .map((p) => ({
        ...p,
        items: q
          ? p.items.filter(
              (i) =>
                i.name.toLowerCase().includes(q) ||
                i.notes.toLowerCase().includes(q) ||
                i.unit.toLowerCase().includes(q)
            )
          : p.items,
      }))
      .filter((p) => p.items.length > 0 || !q);
  }, [metrics.phases, phaseFilter, searchQuery]);

  const filteredRates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MATERIAL_RATES_DEFAULT.filter((r) => {
      const catOk = rateCategory === 'all' || r.category === rateCategory;
      const qOk =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.unit.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [rateCategory, searchQuery]);

  const handleSubmitCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddCustomItem({
      phase: newPhase,
      name: newName.trim(),
      unit: newUnit.trim() || 'مقطوعية',
      quantity: Math.max(0, Number(newQty) || 0),
      unitPrice: Math.max(0, Number(newUnitPrice) || 0),
      laborTotal: Math.max(0, Number(newLabor) || 0),
      notes: 'بند مخصص مضاف يدوياً',
    });
    setNewName('');
    setNewQty(1);
    setNewUnitPrice(0);
    setNewLabor(0);
    setShowAddForm(false);
  };

  const materialShare =
    metrics.baseSubtotal > 0 ? (metrics.materialSubtotal / metrics.baseSubtotal) * 100 : 0;
  const laborShare =
    metrics.baseSubtotal > 0 ? (metrics.laborSubtotal / metrics.baseSubtotal) * 100 : 0;

  return (
    <div className="space-y-6 pb-16">
      {/* Header Summary */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            حاسبة التكاليف وجدول الكميات التفصيلي
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            يمكنك تعديل أي كمية أو سعر وحدة أو أجرة عمل مباشرة في الجدول أو إضافة بنود إضافية مخصصة.
          </p>
        </div>

        {/* Currency Switcher & Exchange Rate */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => onChangeCurrency('IQD')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                currency === 'IQD' ? 'bg-white text-ink shadow-xs' : 'text-ink-muted'
              }`}
            >
              دينار (د.ع)
            </button>
            <button
              type="button"
              onClick={() => onChangeCurrency('USD')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                currency === 'USD' ? 'bg-white text-ink shadow-xs' : 'text-ink-muted'
              }`}
            >
              دولار ($)
            </button>
          </div>
          <label className="flex items-center gap-1.5 text-xs text-ink-muted bg-white border border-line rounded-lg px-3 py-1.5">
            <span>1$ =</span>
            <input
              type="number"
              min={1000}
              max={2500}
              step={10}
              value={config.exchangeRate}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (v > 0) onUpdateConfig({ exchangeRate: v });
              }}
              className="w-16 font-mono font-semibold text-ink text-center tabular-nums"
            />
            <span>د.ع</span>
          </label>
        </div>
      </div>

      {/* Live Cost Totals Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 bg-white border border-line rounded-xl divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-line overflow-hidden">
        <div className="p-4">
          <p className="text-[11px] text-ink-subtle">كلفة المواد</p>
          <p className="font-mono text-lg font-bold text-ink tabular-nums mt-1">
            {formatMoney(metrics.materialSubtotal, currency, config.exchangeRate, { compact: currency === 'IQD' })}
          </p>
          <p className="text-[11px] text-ink-subtle tabular-nums">{Math.round(materialShare)}% من الأساس</p>
        </div>
        <div className="p-4">
          <p className="text-[11px] text-ink-subtle">أجور العمل (الأسطى)</p>
          <p className="font-mono text-lg font-bold text-ink tabular-nums mt-1">
            {formatMoney(metrics.laborSubtotal, currency, config.exchangeRate, { compact: currency === 'IQD' })}
          </p>
          <p className="text-[11px] text-ink-subtle tabular-nums">{Math.round(laborShare)}% من الأساس</p>
        </div>
        <div className="p-4">
          <p className="text-[11px] text-ink-subtle">الإشراف ({config.supervisionPercent}%)</p>
          <p className="font-mono text-lg font-bold text-ink tabular-nums mt-1">
            {formatMoney(metrics.supervisionAmount, currency, config.exchangeRate, { compact: currency === 'IQD' })}
          </p>
          <p className="text-[11px] text-ink-subtle">مهندس / إدارة</p>
        </div>
        <div className="p-4">
          <p className="text-[11px] text-ink-subtle">الاحتياط ({config.contingencyPercent}%)</p>
          <p className="font-mono text-lg font-bold text-brass tabular-nums mt-1">
            {formatMoney(metrics.contingencyAmount, currency, config.exchangeRate, { compact: currency === 'IQD' })}
          </p>
          <p className="text-[11px] text-ink-subtle">طوارئ وتذبذب أسعار</p>
        </div>
        <div className="p-4 bg-accent-soft col-span-2 lg:col-span-1">
          <p className="text-[11px] font-semibold text-accent">الإجمالي النهائي الكلي</p>
          <p className="font-mono text-xl font-bold text-accent tabular-nums mt-1">
            {formatMoney(metrics.grandTotalIqd, currency, config.exchangeRate)}
          </p>
          <p className="text-[11px] text-ink-muted tabular-nums">
            {currency === 'IQD'
              ? formatMoney(metrics.grandTotalIqd, 'USD', config.exchangeRate)
              : formatMoney(metrics.grandTotalIqd, 'IQD', config.exchangeRate, { compact: true })}
            {' · '}
            {FINISHING_TIERS[config.finishingTier].shortLabel}
          </p>
        </div>
      </div>

      {/* Contingency & Supervision Sliders */}
      <div className="grid md:grid-cols-2 gap-4 bg-white border border-line rounded-xl p-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-ink">هامش الاحتياط والطوارئ (تذبذب الأسعار)</span>
            <span className="font-mono font-bold text-accent tabular-nums">{config.contingencyPercent}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={25}
            step={1}
            value={config.contingencyPercent}
            onChange={(e) => onUpdateConfig({ contingencyPercent: Number(e.target.value) })}
            className="w-full accent-[#0F5C5C]"
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-ink">أتعاب الإشراف الهندسي وإدارة المشروع</span>
            <span className="font-mono font-bold text-accent tabular-nums">{config.supervisionPercent}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={15}
            step={1}
            value={config.supervisionPercent}
            onChange={(e) => onUpdateConfig({ supervisionPercent: Number(e.target.value) })}
            className="w-full accent-[#0F5C5C]"
          />
        </div>
      </div>

      {/* Sub-navigation Tabs & Search Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
          <button
            type="button"
            onClick={() => setSubTab('boq')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'boq' ? 'bg-white text-accent shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            جدول الكميات والكلف (BOQ)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('rates')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'rates' ? 'bg-white text-accent shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            أسعار المواد وأجور العمل
          </button>
          <button
            type="button"
            onClick={() => setSubTab('breakdown')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'breakdown' ? 'bg-white text-accent shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            توزيع الميزانية
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {subTab !== 'breakdown' && (
            <div className="relative">
              <Search className="w-4 h-4 text-ink-subtle absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث في البنود والمواد..."
                className="pr-9 pl-3 py-2 text-xs bg-white border border-line-strong rounded-lg w-52 text-ink"
              />
            </div>
          )}

          {subTab === 'boq' && (
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة بند مخصص</span>
            </button>
          )}

          {subTab === 'rates' && (
            <button
              type="button"
              onClick={onResetAllRates}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-ink bg-white hover:bg-slate-50 border border-line-strong rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إرجاع أسعار السوق الافتراضية</span>
            </button>
          )}
        </div>
      </div>

      {/* Add Custom Item Drawer Form */}
      {subTab === 'boq' && showAddForm && (
        <form
          onSubmit={handleSubmitCustomItem}
          className="bg-white border border-accent rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-line pb-2.5">
            <h3 className="font-display font-bold text-sm text-ink">
              إضافة بند جديد إلى حساب الكلفة (مثل: مصعد، منظومة شمسية، حديقة، مسبح)
            </h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs text-ink-subtle hover:text-ink cursor-pointer"
            >
              إلغاء
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="lg:col-span-2">
              <label className="block text-[11px] text-ink-muted mb-1">اسم البند</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="مثال: منظومة طاقة شمسية 10kW"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-line-strong rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] text-ink-muted mb-1">المرحلة</label>
              <select
                value={newPhase}
                onChange={(e) => setNewPhase(e.target.value as BoqPhaseId)}
                className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-line-strong rounded-lg"
              >
                {BOQ_PHASES.map((ph) => (
                  <option key={ph.id} value={ph.id}>
                    {ph.shortTitle}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-ink-muted mb-1">الكمية × الوحدة</label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={newQty}
                  onChange={(e) => setNewQty(Number(e.target.value))}
                  className="w-16 px-2 py-2 text-xs font-mono tabular-nums bg-slate-50 border border-line-strong rounded-lg"
                />
                <input
                  type="text"
                  value={newUnit}
                  onChange={(e) => setNewUnit(e.target.value)}
                  className="w-full px-2 py-2 text-xs bg-slate-50 border border-line-strong rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] text-ink-muted mb-1">سعر الوحدة (د.ع)</label>
              <input
                type="number"
                min={0}
                step={1000}
                value={newUnitPrice}
                onChange={(e) => setNewUnitPrice(Number(e.target.value))}
                className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 border border-line-strong rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] text-ink-muted mb-1">أجرة العمل الكلية (د.ع)</label>
              <input
                type="number"
                min={0}
                step={10000}
                value={newLabor}
                onChange={(e) => setNewLabor(Number(e.target.value))}
                className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 border border-line-strong rounded-lg"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
            >
              حفظ البند وإضافته للميزانية
            </button>
          </div>
        </form>
      )}

      {/* Sub-view 1: Detailed Editable BOQ Table */}
      {subTab === 'boq' && (
        <div className="space-y-5">
          {/* Phase Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setPhaseFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap cursor-pointer ${
                phaseFilter === 'all'
                  ? 'bg-accent text-white border-accent'
                  : 'bg-white text-ink-muted border-line hover:border-line-strong'
              }`}
            >
              جميع المراحل
            </button>
            {BOQ_PHASES.map((ph) => (
              <button
                key={ph.id}
                type="button"
                onClick={() => setPhaseFilter(ph.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap cursor-pointer ${
                  phaseFilter === ph.id
                    ? 'bg-accent text-white border-accent'
                    : 'bg-white text-ink-muted border-line hover:border-line-strong'
                }`}
              >
                {ph.order}. {ph.shortTitle}
              </button>
            ))}
          </div>

          {metrics.overriddenCount > 0 && (
            <div className="text-xs text-ink-muted flex items-center justify-between bg-brass-soft border border-amber-200 rounded-lg px-4 py-2.5">
              <span>
                لديك {metrics.overriddenCount} بند معدّل يدوياً — القيم المعدلة تُحفظ تلقائياً في متصفحك.
              </span>
            </div>
          )}

          {visiblePhases.map((phase) => (
            <section
              key={phase.id}
              className="bg-white border border-line rounded-xl overflow-hidden"
            >
              <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-b border-line flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display font-bold text-sm sm:text-base text-ink">
                  {phase.order}. {phase.title}
                </h2>
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-ink-subtle tabular-nums">
                    {Math.round(phase.sharePercent)}% من الأساس
                  </span>
                  <span className="font-mono font-bold text-accent tabular-nums">
                    {formatMoney(phase.total, currency, config.exchangeRate)}
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right border-collapse min-w-[820px]">
                  <thead>
                    <tr className="border-b border-line text-[11px] font-semibold text-ink-subtle bg-white">
                      <th className="py-2.5 px-4 w-[32%]">البند والمواصفات</th>
                      <th className="py-2.5 px-2 w-[9%]">الوحدة</th>
                      <th className="py-2.5 px-2 w-[11%]">الكمية</th>
                      <th className="py-2.5 px-2 w-[14%]">سعر المادة (د.ع)</th>
                      <th className="py-2.5 px-2 w-[14%]">أجرة العمل (د.ع)</th>
                      <th className="py-2.5 px-4 w-[14%] text-left">الإجمالي</th>
                      <th className="py-2.5 px-2 w-[6%]" aria-label="إجراءات" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line text-xs">
                    {phase.items.map((item) => (
                      <tr
                        key={item.id}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          item.isOverridden ? 'bg-amber-50/35' : ''
                        }`}
                      >
                        <td className="py-2.5 px-4">
                          <div className="font-medium text-ink">{item.name}</div>
                          <div className="text-[11px] text-ink-subtle mt-0.5 leading-4">
                            {item.notes}
                            {item.isOverridden && (
                              <span className="text-brass font-medium"> · معدّل يدوياً</span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-ink-muted whitespace-nowrap">
                          {item.unit}
                        </td>
                        <td className="py-2.5 px-2">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={item.quantity}
                            onChange={(e) =>
                              onOverrideBoqItem(item.id, 'quantity', Math.max(0, Number(e.target.value) || 0))
                            }
                            className="w-20 px-2 py-1 font-mono text-xs tabular-nums bg-white border border-line-strong rounded-md text-ink"
                          />
                        </td>
                        <td className="py-2.5 px-2">
                          <input
                            type="number"
                            min={0}
                            step={500}
                            value={item.unitPrice}
                            onChange={(e) =>
                              onOverrideBoqItem(item.id, 'unitPrice', Math.max(0, Number(e.target.value) || 0))
                            }
                            className="w-28 px-2 py-1 font-mono text-xs tabular-nums bg-white border border-line-strong rounded-md text-ink"
                          />
                        </td>
                        <td className="py-2.5 px-2">
                          <input
                            type="number"
                            min={0}
                            step={10000}
                            value={item.laborTotal}
                            onChange={(e) =>
                              onOverrideBoqItem(item.id, 'laborTotal', Math.max(0, Number(e.target.value) || 0))
                            }
                            className="w-28 px-2 py-1 font-mono text-xs tabular-nums bg-white border border-line-strong rounded-md text-ink"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-left font-mono font-semibold text-ink tabular-nums whitespace-nowrap">
                          {formatMoney(item.total, currency, config.exchangeRate)}
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          {item.isCustom ? (
                            <button
                              type="button"
                              onClick={() => onDeleteCustomItem(item.id)}
                              title="حذف البند المخصص"
                              className="p-1.5 text-ink-subtle hover:text-danger rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ) : item.isOverridden ? (
                            <button
                              type="button"
                              onClick={() => onResetBoqItem(item.id)}
                              title="إرجاع الحساب التلقائي"
                              className="p-1.5 text-brass hover:text-ink rounded cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Sub-view 2: Editable Iraqi Market Prices Sheet */}
      {subTab === 'rates' && (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {Object.keys(RATE_CATEGORY_LABELS).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setRateCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap cursor-pointer ${
                  rateCategory === cat
                    ? 'bg-accent text-white border-accent'
                    : 'bg-white text-ink-muted border-line hover:border-line-strong'
                }`}
              >
                {RATE_CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          <div className="bg-white border border-line rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-50 border-b border-line">
              <p className="text-xs text-ink-muted">
                أي تعديل على سعر السوق هنا (مثلاً سعر طن الحديد أو السمنت أو ألف الطابوق) يعيد احتساب جميع البنود المرتبطة به في جدول الكميات تلقائياً. الأسعار مُدخلة بالدينار العراقي (د.ع).
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-line text-[11px] font-semibold text-ink-subtle bg-white">
                    <th className="py-2.5 px-4 w-[32%]">المادة / الأجرة</th>
                    <th className="py-2.5 px-3 w-[16%]">الفئة</th>
                    <th className="py-2.5 px-3 w-[14%]">الوحدة</th>
                    <th className="py-2.5 px-3 w-[18%]">السعر المعتمد (د.ع)</th>
                    <th className="py-2.5 px-4 w-[12%] text-left">المعادل ($)</th>
                    <th className="py-2.5 px-3 w-[8%]" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-xs">
                  {filteredRates.map((rate) => {
                    const currentVal = config.materialRates[rate.id] ?? rate.defaultPrice;
                    const modified = currentVal !== rate.defaultPrice;
                    return (
                      <tr
                        key={rate.id}
                        className={`hover:bg-slate-50/80 ${modified ? 'bg-amber-50/35' : ''}`}
                      >
                        <td className="py-3 px-4">
                          <div className="font-medium text-ink">{rate.name}</div>
                          <div className="text-[11px] text-ink-subtle mt-0.5">{rate.description}</div>
                        </td>
                        <td className="py-3 px-3 text-ink-muted whitespace-nowrap">
                          {RATE_CATEGORY_LABELS[rate.category]}
                        </td>
                        <td className="py-3 px-3 text-ink-muted whitespace-nowrap">{rate.unit}</td>
                        <td className="py-3 px-3">
                          <input
                            type="number"
                            min={0}
                            step={500}
                            value={currentVal}
                            onChange={(e) =>
                              onUpdateMaterialRate(rate.id, Math.max(0, Number(e.target.value) || 0))
                            }
                            className="w-32 px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums bg-white border border-line-strong rounded-md text-ink"
                          />
                        </td>
                        <td className="py-3 px-4 text-left font-mono text-ink-muted tabular-nums whitespace-nowrap">
                          ${(currentVal / Math.max(1, config.exchangeRate)).toFixed(1)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {modified && (
                            <button
                              type="button"
                              onClick={() => onUpdateMaterialRate(rate.id, rate.defaultPrice)}
                              title={`إرجاع السعر الافتراضي (${rate.defaultPrice.toLocaleString('en-US')})`}
                              className="p-1.5 text-brass hover:text-ink rounded cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Sub-view 3: Budget Visual Breakdown */}
      {subTab === 'breakdown' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-line rounded-xl p-6 space-y-5">
            <div className="border-b border-line pb-3">
              <h2 className="font-display font-bold text-base text-ink">توزيع الميزانية حسب مراحل البناء</h2>
              <p className="text-xs text-ink-muted mt-0.5">
                النسبة المئوية لكل مرحلة من إجمالي كلفة البناء الأساسية (قبل الإشراف والاحتياط).
              </p>
            </div>
            <div className="space-y-4">
              {metrics.phases.map((phase) => {
                const matPct = phase.total > 0 ? (phase.materialTotal / phase.total) * 100 : 0;
                return (
                  <div key={phase.id} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-ink">
                        {phase.order}. {phase.shortTitle}
                      </span>
                      <div className="flex items-center gap-3 tabular-nums">
                        <span className="text-ink-subtle">{formatNumber(phase.sharePercent, 1)}%</span>
                        <span className="font-mono font-bold text-ink">
                          {formatMoney(phase.total, currency, config.exchangeRate)}
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
                      <div
                        className="h-full bg-accent transition-all duration-300"
                        style={{ width: `${(phase.sharePercent * matPct) / 100}%` }}
                        title={`مواد: ${formatMoney(phase.materialTotal, currency, config.exchangeRate)}`}
                      />
                      <div
                        className="h-full bg-amber-600/80 transition-all duration-300"
                        style={{ width: `${(phase.sharePercent * (100 - matPct)) / 100}%` }}
                        title={`أجور عمل: ${formatMoney(phase.laborTotal, currency, config.exchangeRate)}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="pt-3 border-t border-line flex items-center gap-6 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-accent inline-block" />
                <span>المواد الإنشائية والإنهائية</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-amber-600/80 inline-block" />
                <span>أجور العمل والخلفات</span>
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-line rounded-xl p-6 space-y-5">
            <div className="border-b border-line pb-3">
              <h2 className="font-display font-bold text-base text-ink">ملخص الجدوى المالية للمشروع</h2>
              <p className="text-xs text-ink-muted mt-0.5">
                مقارنة شاملة بالدينار العراقي والدولار الأمريكي.
              </p>
            </div>
            <dl className="divide-y divide-line text-sm">
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-ink-muted">كلفة المواد الكلية</dt>
                <dd className="font-mono font-semibold text-ink tabular-nums">
                  {formatMoney(metrics.materialSubtotal, 'IQD', config.exchangeRate)}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-ink-muted">أجور العمل والأسطى</dt>
                <dd className="font-mono font-semibold text-ink tabular-nums">
                  {formatMoney(metrics.laborSubtotal, 'IQD', config.exchangeRate)}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-ink-muted">الإشراف الهندسي ({config.supervisionPercent}%)</dt>
                <dd className="font-mono font-semibold text-ink tabular-nums">
                  {formatMoney(metrics.supervisionAmount, 'IQD', config.exchangeRate)}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-ink-muted">هامش الاحتياط ({config.contingencyPercent}%)</dt>
                <dd className="font-mono font-semibold text-brass tabular-nums">
                  {formatMoney(metrics.contingencyAmount, 'IQD', config.exchangeRate)}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="font-bold text-ink">الإجمالي بالدينار</dt>
                <dd className="font-mono font-bold text-accent tabular-nums">
                  {formatMoney(metrics.grandTotalIqd, 'IQD', config.exchangeRate)}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="font-bold text-ink">الإجمالي بالدولار</dt>
                <dd className="font-mono font-bold text-accent tabular-nums">
                  {formatMoney(metrics.grandTotalIqd, 'USD', config.exchangeRate)}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-ink-muted">معدل كلفة المتر المربع (بناء)</dt>
                <dd className="font-mono font-semibold text-ink tabular-nums">
                  {formatMoney(metrics.costPerSqmBuilt, currency, config.exchangeRate)}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-ink-muted">معدل كلفة المتر المربع (أرض)</dt>
                <dd className="font-mono font-semibold text-ink tabular-nums">
                  {formatMoney(metrics.costPerSqmPlot, currency, config.exchangeRate)}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
