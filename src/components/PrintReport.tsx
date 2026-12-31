import {
  FINISHING_TIERS,
  FOUNDATION_TYPES,
  GOVERNORATES,
  WALL_MATERIALS,
} from '../data/iraqDefaults';
import type { CurrencyMode, ProjectConfig } from '../types/project';
import { formatMoney, formatNumber, type ProjectMetrics } from '../utils/costEngine';

interface PrintReportProps {
  config: ProjectConfig;
  metrics: ProjectMetrics;
  currency: CurrencyMode;
}

export function PrintReport({ config, metrics, currency }: PrintReportProps) {
  const gov = GOVERNORATES.find((g) => g.id === config.governorateId) ?? GOVERNORATES[0];
  const today = new Date().toLocaleDateString('ar-IQ', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="hidden print-only text-[#0F172A] space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between border-b-2 border-[#0F5C5C] pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F5C5C]">معمار العراق</h1>
          <p className="text-sm text-[#475569] mt-1">
            تقرير الجدوى وتخمين كلفة البناء التفصيلي — {config.name}
          </p>
        </div>
        <div className="text-left text-xs text-[#475569] space-y-1">
          <p>التاريخ: {today}</p>
          <p>المحافظة: {gov.name}</p>
          <p>سعر الصرف المعتمد: 1$ = {formatNumber(config.exchangeRate)} د.ع</p>
        </div>
      </div>

      {/* Specs Summary */}
      <div className="grid grid-cols-4 gap-3 text-xs border border-[#CBD5E1] rounded-lg p-3 bg-[#F8FAFC]">
        <div>
          <span className="text-[#64748B] block">أبعاد القطعة</span>
          <span className="font-bold">
            {config.plotWidth} × {config.plotLength} م ({formatNumber(metrics.plotArea)} م²)
          </span>
        </div>
        <div>
          <span className="text-[#64748B] block">إجمالي مساحة البناء</span>
          <span className="font-bold">{formatNumber(Math.round(metrics.totalBuiltArea))} م²</span>
        </div>
        <div>
          <span className="text-[#64748B] block">الهيكل والجدران</span>
          <span className="font-bold">
            {FOUNDATION_TYPES[config.foundationType].label} · {WALL_MATERIALS[config.wallMaterial].label}
          </span>
        </div>
        <div>
          <span className="text-[#64748B] block">مستوى الإنهاء</span>
          <span className="font-bold">{FINISHING_TIERS[config.finishingTier].label}</span>
        </div>
      </div>

      {/* Totals Summary */}
      <div className="grid grid-cols-3 gap-3 text-sm">
        <div className="border border-[#CBD5E1] rounded-lg p-3">
          <span className="text-xs text-[#64748B] block">كلفة المواد + أجور العمل</span>
          <span className="font-mono font-bold tabular-nums">
            {formatMoney(metrics.baseSubtotal, 'IQD', config.exchangeRate)}
          </span>
        </div>
        <div className="border border-[#CBD5E1] rounded-lg p-3">
          <span className="text-xs text-[#64748B] block">
            إشراف ({config.supervisionPercent}%) + احتياط ({config.contingencyPercent}%)
          </span>
          <span className="font-mono font-bold tabular-nums">
            {formatMoney(
              metrics.supervisionAmount + metrics.contingencyAmount,
              'IQD',
              config.exchangeRate
            )}
          </span>
        </div>
        <div className="border border-[#0F5C5C] bg-[#EBF4F4] rounded-lg p-3">
          <span className="text-xs text-[#0F5C5C] font-bold block">الكلفة الكلية النهائية</span>
          <span className="font-mono font-bold text-[#0F5C5C] tabular-nums">
            {formatMoney(metrics.grandTotalIqd, currency, config.exchangeRate)}
          </span>
          <span className="text-[11px] text-[#475569] block tabular-nums">
            ({formatMoney(metrics.grandTotalIqd, currency === 'IQD' ? 'USD' : 'IQD', config.exchangeRate)})
          </span>
        </div>
      </div>

      {/* Full BOQ Table */}
      <div className="space-y-4">
        {metrics.phases.map((phase) => (
          <div key={phase.id}>
            <div className="flex items-center justify-between bg-[#F1F5F9] px-3 py-1.5 font-bold text-xs border border-[#CBD5E1] border-b-0">
              <span>
                {phase.order}. {phase.title}
              </span>
              <span className="font-mono tabular-nums">
                {formatMoney(phase.total, currency, config.exchangeRate)}
              </span>
            </div>
            <table className="w-full text-[11px] border-collapse border border-[#CBD5E1]">
              <thead>
                <tr className="bg-white border-b border-[#CBD5E1]">
                  <th className="py-1.5 px-2 text-right">البند</th>
                  <th className="py-1.5 px-2 text-center">الكمية</th>
                  <th className="py-1.5 px-2 text-center">سعر المادة (د.ع)</th>
                  <th className="py-1.5 px-2 text-center">أجرة العمل (د.ع)</th>
                  <th className="py-1.5 px-2 text-left">الإجمالي</th>
                </tr>
              </thead>
              <tbody>
                {phase.items.map((item) => (
                  <tr key={item.id} className="border-b border-[#E2E8F0]">
                    <td className="py-1.5 px-2">{item.name}</td>
                    <td className="py-1.5 px-2 text-center font-mono tabular-nums">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="py-1.5 px-2 text-center font-mono tabular-nums">
                      {formatNumber(item.unitPrice)}
                    </td>
                    <td className="py-1.5 px-2 text-center font-mono tabular-nums">
                      {formatNumber(item.laborTotal)}
                    </td>
                    <td className="py-1.5 px-2 text-left font-mono font-semibold tabular-nums">
                      {formatMoney(item.total, currency, config.exchangeRate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>

      {/* Footer note */}
      <div className="pt-4 border-t border-[#CBD5E1] text-[11px] text-[#64748B] flex justify-between">
        <span>ملاحظة: الأسعار تقديرية وقابلة للتعديل حسب السوق المحلي وتفاصيل المخطط الإنشائي المعتمد.</span>
        <span>منصة معمار العراق</span>
      </div>
    </div>
  );
}
