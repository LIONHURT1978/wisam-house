/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { ConstructionGuide } from './components/ConstructionGuide';
import { CostCalculator } from './components/CostCalculator';
import { FloorPlanDesigner } from './components/FloorPlanDesigner';
import { Header } from './components/Header';
import { OverviewSection } from './components/OverviewSection';
import { PrintReport } from './components/PrintReport';
import { createInitialProject, MATERIAL_RATES_DEFAULT } from './data/iraqDefaults';
import type {
  AppTab,
  CurrencyMode,
  CustomBoqItem,
  HouseTemplate,
  ProjectConfig,
  SavedProjectSummary,
} from './types/project';
import { calculateProjectMetrics } from './utils/costEngine';

const STORAGE_ACTIVE_KEY = 'mimar_iraq_active_project_v1';
const STORAGE_SAVED_KEY = 'mimar_iraq_saved_projects_v1';
const STORAGE_CURRENCY_KEY = 'mimar_iraq_currency_v1';

function loadActiveProject(): ProjectConfig {
  try {
    const raw = localStorage.getItem(STORAGE_ACTIVE_KEY);
    if (!raw) return createInitialProject();
    const parsed = JSON.parse(raw) as Partial<ProjectConfig>;
    const base = createInitialProject();
    return {
      ...base,
      ...parsed,
      materialRates: { ...base.materialRates, ...(parsed.materialRates ?? {}) },
      boqOverrides: parsed.boqOverrides ?? {},
      customItems: parsed.customItems ?? [],
      checkedGuideTasks: parsed.checkedGuideTasks ?? [],
      rooms: Array.isArray(parsed.rooms) && parsed.rooms.length > 0 ? parsed.rooms : base.rooms,
    };
  } catch {
    return createInitialProject();
  }
}

function loadSavedProjects(): SavedProjectSummary[] {
  try {
    const raw = localStorage.getItem(STORAGE_SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('overview');
  const [config, setConfig] = useState<ProjectConfig>(loadActiveProject);
  const [savedProjects, setSavedProjects] = useState<SavedProjectSummary[]>(loadSavedProjects);
  const [currency, setCurrency] = useState<CurrencyMode>(() => {
    try {
      const val = localStorage.getItem(STORAGE_CURRENCY_KEY);
      return val === 'USD' ? 'USD' : 'IQD';
    } catch {
      return 'IQD';
    }
  });
  const [notice, setNotice] = useState<string | null>(null);

  const metrics = useMemo(() => calculateProjectMetrics(config), [config]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(savedProjects));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedProjects]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CURRENCY_KEY, currency);
    } catch {
      // Ignore storage quota errors
    }
  }, [currency]);

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((prev) => (prev === message ? null : prev));
    }, 2800);
  };

  const handleUpdateConfig = (patch: Partial<ProjectConfig>) => {
    setConfig((prev) => ({
      ...prev,
      ...patch,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleApplyTemplate = (template: HouseTemplate) => {
    setConfig((prev) => ({
      ...prev,
      id: `proj-${Date.now()}`,
      name: template.title,
      governorateId: template.governorateId,
      plotWidth: template.plotWidth,
      plotLength: template.plotLength,
      floors: template.floors,
      hasPenthouse: template.hasPenthouse,
      finishingTier: template.finishingTier,
      wallMaterial: template.wallMaterial,
      foundationType: template.foundationType,
      rooms: template.rooms.map((r) => ({ ...r })),
      boqOverrides: {},
      updatedAt: new Date().toISOString(),
    }));
    setActiveTab('designer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showNotice(`تم تحميل نموذج: ${template.title}`);
  };

  const handleSaveProject = () => {
    const id = config.id || `proj-${Date.now()}`;
    const snapshot: SavedProjectSummary = {
      id,
      name: config.name.trim() || 'مشروع بدون اسم',
      plotArea: metrics.plotArea,
      totalCostIqd: metrics.grandTotalIqd,
      governorateId: config.governorateId,
      updatedAt: new Date().toISOString(),
      config: { ...config, id },
    };

    setSavedProjects((prev) => {
      const exists = prev.some((p) => p.id === id);
      if (exists) {
        return prev.map((p) => (p.id === id ? snapshot : p));
      }
      return [snapshot, ...prev];
    });
    showNotice('تم حفظ المشروع في قائمة مشاريعك المحلية');
  };

  const handleLoadProject = (summary: SavedProjectSummary) => {
    setConfig({ ...summary.config });
    setActiveTab('designer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showNotice(`تم فتح المشروع: ${summary.name}`);
  };

  const handleDeleteProject = (id: string) => {
    setSavedProjects((prev) => prev.filter((p) => p.id !== id));
    showNotice('تم حذف المشروع من القائمة');
  };

  const handleUpdateMaterialRate = (rateId: string, price: number) => {
    setConfig((prev) => ({
      ...prev,
      materialRates: {
        ...prev.materialRates,
        [rateId]: price,
      },
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleResetAllRates = () => {
    const defaults: Record<string, number> = {};
    for (const r of MATERIAL_RATES_DEFAULT) {
      defaults[r.id] = r.defaultPrice;
    }
    setConfig((prev) => ({
      ...prev,
      materialRates: defaults,
      updatedAt: new Date().toISOString(),
    }));
    showNotice('تمت استعادة أسعار السوق الافتراضية');
  };

  const handleOverrideBoqItem = (
    itemId: string,
    field: 'quantity' | 'unitPrice' | 'laborTotal',
    value: number
  ) => {
    setConfig((prev) => {
      const isCustom = prev.customItems.some((c) => c.id === itemId);
      if (isCustom) {
        return {
          ...prev,
          customItems: prev.customItems.map((c) =>
            c.id === itemId ? { ...c, [field]: value } : c
          ),
          updatedAt: new Date().toISOString(),
        };
      }
      return {
        ...prev,
        boqOverrides: {
          ...prev.boqOverrides,
          [itemId]: {
            ...(prev.boqOverrides[itemId] ?? {}),
            [field]: value,
          },
        },
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleResetBoqItem = (itemId: string) => {
    setConfig((prev) => {
      const nextOverrides = { ...prev.boqOverrides };
      delete nextOverrides[itemId];
      return {
        ...prev,
        boqOverrides: nextOverrides,
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleAddCustomItem = (item: Omit<CustomBoqItem, 'id'>) => {
    const created: CustomBoqItem = {
      ...item,
      id: `custom-${Date.now()}`,
    };
    setConfig((prev) => ({
      ...prev,
      customItems: [...prev.customItems, created],
      updatedAt: new Date().toISOString(),
    }));
    showNotice(`تمت إضافة البند: ${item.name}`);
  };

  const handleDeleteCustomItem = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      customItems: prev.customItems.filter((c) => c.id !== id),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleToggleGuideTask = (taskId: string) => {
    setConfig((prev) => {
      const exists = prev.checkedGuideTasks.includes(taskId);
      const next = exists
        ? prev.checkedGuideTasks.filter((t) => t !== taskId)
        : [...prev.checkedGuideTasks, taskId];
      return {
        ...prev,
        checkedGuideTasks: next,
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleSelectTab = (tab: AppTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenPrint={handleOpenPrint}
      />

      {/* Non-intrusive inline confirmation notice */}
      {notice && (
        <div
          role="status"
          className="fixed bottom-5 left-5 z-50 no-print bg-ink text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-md"
        >
          {notice}
        </div>
      )}

      <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 no-print">
        {activeTab === 'overview' && (
          <OverviewSection
            config={config}
            metrics={metrics}
            currency={currency}
            savedProjects={savedProjects}
            onChangeCurrency={setCurrency}
            onUpdateConfig={handleUpdateConfig}
            onApplyTemplate={handleApplyTemplate}
            onSaveProject={handleSaveProject}
            onLoadProject={handleLoadProject}
            onDeleteProject={handleDeleteProject}
            onNavigate={handleSelectTab}
          />
        )}

        {activeTab === 'designer' && (
          <FloorPlanDesigner
            config={config}
            metrics={metrics}
            currency={currency}
            onUpdateConfig={handleUpdateConfig}
            onGoToCalculator={() => handleSelectTab('calculator')}
            onApplyTemplate={handleApplyTemplate}
          />
        )}

        {activeTab === 'calculator' && (
          <CostCalculator
            config={config}
            metrics={metrics}
            currency={currency}
            onChangeCurrency={setCurrency}
            onUpdateConfig={handleUpdateConfig}
            onUpdateMaterialRate={handleUpdateMaterialRate}
            onResetAllRates={handleResetAllRates}
            onOverrideBoqItem={handleOverrideBoqItem}
            onResetBoqItem={handleResetBoqItem}
            onAddCustomItem={handleAddCustomItem}
            onDeleteCustomItem={handleDeleteCustomItem}
          />
        )}

        {activeTab === 'guide' && (
          <ConstructionGuide
            config={config}
            metrics={metrics}
            currency={currency}
            onToggleTask={handleToggleGuideTask}
          />
        )}

        {activeTab === 'about' && (
          <AboutSection onNavigate={handleSelectTab} />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-line bg-white no-print">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-ink-subtle">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-ink">معمار العراق</span>
            <span aria-hidden="true">·</span>
            <span>التقديرات المالية إرشادية وتُعتمد المخططات الإنشائية عبر مهندس مجاز.</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => handleSelectTab('designer')}
              className="hover:text-ink transition-colors cursor-pointer"
            >
              مصمم المخطط
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('calculator')}
              className="hover:text-ink transition-colors cursor-pointer"
            >
              حاسبة التكاليف
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('guide')}
              className="hover:text-ink transition-colors cursor-pointer"
            >
              مراحل البناء
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('about')}
              className="hover:text-ink transition-colors cursor-pointer"
            >
              عن المنصة
            </button>
          </div>
        </div>
      </footer>

      {/* Printable A4 Feasibility & BOQ Report */}
      <PrintReport config={config} metrics={metrics} currency={currency} />
    </div>
  );
}
