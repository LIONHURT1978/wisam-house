import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, Search, X } from 'lucide-react';
import {
  FINISHING_TIERS,
  FOUNDATION_TYPES,
  GOVERNORATES,
  HOUSE_TEMPLATES,
  WALL_MATERIALS,
} from '../data/iraqDefaults';
import { EXTRA_HOUSE_TEMPLATES } from '../data/extraTemplates';
import type { CurrencyMode, HouseTemplate, ProjectConfig } from '../types/project';
import { calculateProjectMetrics, formatMoney, formatNumber } from '../utils/costEngine';
import { MiniFloorPlanSvg } from './MiniFloorPlanSvg';

interface TemplatesCatalogProps {
  config: ProjectConfig;
  currency: CurrencyMode;
  onApplyTemplate: (template: HouseTemplate) => void;
  onClose?: () => void;
}

const ALL_TEMPLATES: HouseTemplate[] = [...HOUSE_TEMPLATES, ...EXTRA_HOUSE_TEMPLATES];
const PAGE_SIZE = 12;

type AreaBucket = 'all' | 'small' | 'medium' | 'large' | 'villa';
type SortMode = 'default' | 'area_asc' | 'area_desc' | 'cost_asc' | 'cost_desc';

export function TemplatesCatalog({
  config,
  currency,
  onApplyTemplate,
  onClose,
}: TemplatesCatalogProps) {
  const [search, setSearch] = useState('');
  const [areaBucket, setAreaBucket] = useState<AreaBucket>('all');
  const [floorFilter, setFloorFilter] = useState<'all' | '1' | '2' | '3'>('all');
  const [govFilter, setGovFilter] = useState<string>('all');
  const [styleFilter, setStyleFilter] = useState<string>('all');
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [page, setPage] = useState(1);
  const [previewTemplate, setPreviewTemplate] = useState<HouseTemplate | null>(null);

  const uniqueStyles = useMemo(() => {
    const s = new Set<string>();
    for (const t of ALL_TEMPLATES) s.add(t.styleTag);
    return Array.from(s);
  }, []);

  // Precompute approximate total IQD cost for each template using active material rates
  const enrichedTemplates = useMemo(() => {
    return ALL_TEMPLATES.map((template) => {
      const area = template.plotWidth * template.plotLength;
      const estimatedTotalIqd = calculateProjectMetrics({
        ...config,
        governorateId: template.governorateId,
        plotWidth: template.plotWidth,
        plotLength: template.plotLength,
        floors: template.floors,
        hasPenthouse: template.hasPenthouse,
        finishingTier: template.finishingTier,
        wallMaterial: template.wallMaterial,
        foundationType: template.foundationType,
        rooms: template.rooms,
        boqOverrides: {},
        customItems: [],
      }).grandTotalIqd;

      return { template, area, estimatedTotalIqd };
    });
  }, [
    config.exchangeRate,
    config.contingencyPercent,
    config.supervisionPercent,
    config.ceilingHeight,
    config.materialRates,
  ]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = enrichedTemplates.filter(({ template, area }) => {
      if (areaBucket === 'small' && area > 125) return false;
      if (areaBucket === 'medium' && (area <= 125 || area > 200)) return false;
      if (areaBucket === 'large' && (area <= 200 || area > 300)) return false;
      if (areaBucket === 'villa' && area <= 300) return false;

      if (floorFilter !== 'all' && String(template.floors) !== floorFilter) return false;
      if (govFilter !== 'all' && template.governorateId !== govFilter) return false;
      if (styleFilter !== 'all' && template.styleTag !== styleFilter) return false;

      if (q) {
        const govName =
          GOVERNORATES.find((g) => g.id === template.governorateId)?.name ?? '';
        const haystack =
          `${template.title} ${template.subtitle} ${template.styleTag} ${govName} ${template.description} ${area}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    const sorted = [...list];
    if (sortMode === 'area_asc') sorted.sort((a, b) => a.area - b.area);
    else if (sortMode === 'area_desc') sorted.sort((a, b) => b.area - a.area);
    else if (sortMode === 'cost_asc') sorted.sort((a, b) => a.estimatedTotalIqd - b.estimatedTotalIqd);
    else if (sortMode === 'cost_desc') sorted.sort((a, b) => b.estimatedTotalIqd - a.estimatedTotalIqd);

    return sorted;
  }, [enrichedTemplates, search, areaBucket, floorFilter, govFilter, styleFilter, sortMode]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  const resetFilters = () => {
    setSearch('');
    setAreaBucket('all');
    setFloorFilter('all');
    setGovFilter('all');
    setStyleFilter('all');
    setSortMode('default');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">
            مكتبة التصاميم والمخططات العراقية ({ALL_TEMPLATES.length} تصميم)
          </h2>
          <p className="text-sm text-ink-muted mt-1">
            اختر من بين 4 تصاميم مميزة و100 مخطط هندسي متنوع بمقاسات الأراضي العراقية — كل تصميم يملك توزيع غرف فريد وكلفة محسوبة تلقائياً.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink bg-white border border-line rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>إغلاق المكتبة</span>
          </button>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-line rounded-xl p-4 space-y-3">
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-ink-subtle absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="ابحث بالمساحة (مثل 150 أو 200) أو الطراز أو المحافظة..."
              className="w-full pr-9 pl-3 py-2 text-xs bg-slate-50 border border-line-strong rounded-lg text-ink"
            />
          </div>

          <select
            value={govFilter}
            onChange={(e) => {
              setGovFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs bg-slate-50 border border-line-strong rounded-lg text-ink"
          >
            <option value="all">جميع المحافظات</option>
            {GOVERNORATES.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>

          <select
            value={styleFilter}
            onChange={(e) => {
              setStyleFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs bg-slate-50 border border-line-strong rounded-lg text-ink"
          >
            <option value="all">جميع الطرز المعمارية</option>
            {uniqueStyles.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            value={sortMode}
            onChange={(e) => {
              setSortMode(e.target.value as SortMode);
              setPage(1);
            }}
            className="px-3 py-2 text-xs bg-slate-50 border border-line-strong rounded-lg text-ink"
          >
            <option value="default">الترتيب الافتراضي</option>
            <option value="area_asc">المساحة: الأصغر أولاً</option>
            <option value="area_desc">المساحة: الأكبر أولاً</option>
            <option value="cost_asc">الكلفة: الأقل أولاً</option>
            <option value="cost_desc">الكلفة: الأعلى أولاً</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-line">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'كل المساحات' },
                { id: 'small', label: '75–125 م²' },
                { id: 'medium', label: '150–200 م²' },
                { id: 'large', label: '240–300 م²' },
                { id: 'villa', label: 'فلل +350 م²' },
              ] as Array<{ id: AreaBucket; label: string }>
            ).map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setAreaBucket(b.id);
                  setPage(1);
                }}
                className={`px-3 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                  areaBucket === b.id
                    ? 'bg-accent text-white border-accent'
                    : 'bg-slate-50 text-ink-muted border-line hover:border-line-strong'
                }`}
              >
                {b.label}
              </button>
            ))}

            <span className="text-line-strong mx-1">|</span>

            {(
              [
                { id: 'all', label: 'كل الطوابق' },
                { id: '1', label: 'طابق' },
                { id: '2', label: 'طابقان' },
                { id: '3', label: '3 طوابق' },
              ] as Array<{ id: 'all' | '1' | '2' | '3'; label: string }>
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setFloorFilter(f.id);
                  setPage(1);
                }}
                className={`px-3 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                  floorFilter === f.id
                    ? 'bg-ink text-white border-ink'
                    : 'bg-slate-50 text-ink-muted border-line hover:border-line-strong'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs text-ink-subtle tabular-nums">
            <span>
              النتائج: {filtered.length} من {ALL_TEMPLATES.length}
            </span>
            {(search ||
              areaBucket !== 'all' ||
              floorFilter !== 'all' ||
              govFilter !== 'all' ||
              styleFilter !== 'all') && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-accent font-medium hover:underline cursor-pointer"
              >
                مسح التصفية
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Templates Grid */}
      {pageItems.length === 0 ? (
        <div className="bg-white border border-line rounded-xl p-12 text-center space-y-3">
          <p className="font-display font-bold text-ink">لا توجد تصاميم مطابقة للبحث</p>
          <p className="text-sm text-ink-muted">جرّب تغيير المساحة أو المحافظة أو مسح خيارات التصفية.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 text-xs font-semibold text-white bg-accent rounded-lg cursor-pointer"
          >
            إظهار جميع التصاميم ({ALL_TEMPLATES.length})
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {pageItems.map(({ template, area, estimatedTotalIqd }) => {
            const govName =
              GOVERNORATES.find((g) => g.id === template.governorateId)?.name ?? 'العراق';
            const hasPhoto = Boolean(template.imagePath);

            return (
              <article
                key={template.id}
                className="group bg-white border border-line rounded-xl overflow-hidden flex flex-col hover:border-line-strong transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setPreviewTemplate(template)}
                  className="aspect-[4/3] overflow-hidden bg-slate-100 relative text-right cursor-pointer"
                >
                  {hasPhoto ? (
                    <img
                      src={template.imagePath}
                      alt={template.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  ) : (
                    <MiniFloorPlanSvg template={template} floor={0} showLabels={false} />
                  )}
                </button>

                <div className="p-4 flex flex-col flex-1 justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] text-ink-subtle truncate">
                      <span>{govName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{template.styleTag}</span>
                      <span aria-hidden="true">·</span>
                      <span>{FINISHING_TIERS[template.finishingTier].shortLabel}</span>
                    </div>
                    <h3 className="font-display font-bold text-sm text-ink truncate">
                      {template.title}
                    </h3>
                    <p className="text-[11px] text-ink-muted tabular-nums">
                      {formatNumber(area)} م² ({template.plotWidth}×{template.plotLength} م) ·{' '}
                      {template.bedrooms} غرف · {template.bathrooms} حمام
                    </p>
                  </div>

                  <div className="pt-3 border-t border-line flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-accent tabular-nums">
                      {formatMoney(estimatedTotalIqd, currency, config.exchangeRate, {
                        compact: currency === 'IQD',
                      })}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewTemplate(template)}
                        title="معاينة المخطط"
                        className="p-1.5 text-ink-subtle hover:text-ink hover:bg-slate-100 rounded-md cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onApplyTemplate(template)}
                        className="text-xs font-semibold text-accent hover:text-accent-hover cursor-pointer whitespace-nowrap"
                      >
                        تحميل
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-line">
          <p className="text-xs text-ink-subtle tabular-nums">
            عرض {startIdx + 1}–{Math.min(startIdx + PAGE_SIZE, filtered.length)} من أصل{' '}
            {filtered.length} تصميم
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-white border border-line rounded-lg disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-3.5 h-3.5" />
              <span>السابق</span>
            </button>

            <span className="px-3 py-1.5 text-xs font-mono font-semibold text-ink tabular-nums">
              {safePage} / {totalPages}
            </span>

            <button
              type="button"
              disabled={safePage === totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-white border border-line rounded-lg disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <span>التالي</span>
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Blueprint Preview Modal */}
      {previewTemplate && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setPreviewTemplate(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-ink-subtle mb-1">
                  <span>
                    {GOVERNORATES.find((g) => g.id === previewTemplate.governorateId)?.name ??
                      'العراق'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{previewTemplate.styleTag}</span>
                  <span aria-hidden="true">·</span>
                  <span>{WALL_MATERIALS[previewTemplate.wallMaterial].label}</span>
                  <span aria-hidden="true">·</span>
                  <span>{FOUNDATION_TYPES[previewTemplate.foundationType].label}</span>
                </div>
                <h3 className="font-display text-xl font-bold text-ink">
                  {previewTemplate.title}
                </h3>
                <p className="text-sm text-ink-muted mt-1">{previewTemplate.description}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTemplate(null)}
                className="p-2 text-ink-subtle hover:text-ink hover:bg-slate-100 rounded-lg cursor-pointer"
                aria-label="إغلاق المعاينة"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div
              className={`grid gap-4 ${
                previewTemplate.floors >= 2 ? 'md:grid-cols-2' : 'grid-cols-1 max-w-md mx-auto'
              }`}
            >
              <div className="space-y-2">
                <p className="text-xs font-semibold text-ink">مخطط الطابق الأرضي</p>
                <div className="border border-line rounded-xl overflow-hidden aspect-[4/3]">
                  <MiniFloorPlanSvg template={previewTemplate} floor={0} showLabels />
                </div>
              </div>
              {previewTemplate.floors >= 2 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-ink">مخطط الطابق الأول</p>
                  <div className="border border-line rounded-xl overflow-hidden aspect-[4/3]">
                    <MiniFloorPlanSvg template={previewTemplate} floor={1} showLabels />
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-line">
              <div className="text-xs text-ink-muted tabular-nums">
                {previewTemplate.plotWidth} × {previewTemplate.plotLength} م ·{' '}
                {previewTemplate.bedrooms} غرف نوم · {previewTemplate.bathrooms} حمام ·{' '}
                {FINISHING_TIERS[previewTemplate.finishingTier].label}
              </div>
              <button
                type="button"
                onClick={() => {
                  const chosen = previewTemplate;
                  setPreviewTemplate(null);
                  onApplyTemplate(chosen);
                }}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
              >
                تحميل هذا التصميم للمصمم والحاسبة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
