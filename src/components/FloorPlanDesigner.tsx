import { useMemo, useRef, useState } from 'react';
import { FolderOpen, Calculator, LayoutGrid, Plus, Trash2 } from 'lucide-react';
import {
  FOUNDATION_TYPES,
  GOVERNORATES,
  ROOM_TYPE_META,
  WALL_MATERIALS,
} from '../data/iraqDefaults';
import type {
  CurrencyMode,
  FoundationType,
  HouseTemplate,
  ProjectConfig,
  Room,
  RoomType,
  WallMaterialType,
} from '../types/project';
import { formatMoney, formatNumber, type ProjectMetrics } from '../utils/costEngine';
import { TemplatesCatalog } from './TemplatesCatalog';

interface FloorPlanDesignerProps {
  config: ProjectConfig;
  metrics: ProjectMetrics;
  currency: CurrencyMode;
  onUpdateConfig: (patch: Partial<ProjectConfig>) => void;
  onGoToCalculator: () => void;
  onApplyTemplate?: (template: HouseTemplate) => void;
}

const SNAP = 0.5; // 0.5 meter grid snap

function snapValue(val: number): number {
  return Math.round(val / SNAP) * SNAP;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function FloorPlanDesigner({
  config,
  metrics,
  currency,
  onUpdateConfig,
  onGoToCalculator,
  onApplyTemplate,
}: FloorPlanDesignerProps) {
  const [showLibrary, setShowLibrary] = useState(false);
  const [activeFloor, setActiveFloor] = useState<number>(0);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(
    config.rooms.find((r) => r.floor === 0)?.id ?? null
  );
  const [newRoomType, setNewRoomType] = useState<RoomType>('bedroom');
  const [dragging, setDragging] = useState<{
    roomId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const availableFloors = useMemo(() => {
    const list: { id: number; label: string }[] = [{ id: 0, label: 'الطابق الأرضي' }];
    if (config.floors >= 2) {
      list.push({ id: 1, label: 'الطابق الأول' });
    }
    if (config.floors >= 3 || config.hasPenthouse) {
      list.push({ id: 2, label: config.floors >= 3 ? 'الطابق الثاني' : 'البيتونة / السطح' });
    }
    return list;
  }, [config.floors, config.hasPenthouse]);

  const effectiveFloor = availableFloors.some((f) => f.id === activeFloor) ? activeFloor : 0;
  const floorRooms = config.rooms.filter((r) => r.floor === effectiveFloor);
  const selectedRoom = config.rooms.find((r) => r.id === selectedRoomId) ?? null;
  const currentGov = GOVERNORATES.find((g) => g.id === config.governorateId) ?? GOVERNORATES[0];

  // SVG coordinate scaling
  const paddingPx = 48;
  const maxCanvasW = 540;
  const maxCanvasH = 620;
  const pxPerMeter = Math.min(
    (maxCanvasW - paddingPx * 2) / Math.max(4, config.plotWidth),
    (maxCanvasH - paddingPx * 2) / Math.max(8, config.plotLength)
  );
  const plotPxW = config.plotWidth * pxPerMeter;
  const plotPxH = config.plotLength * pxPerMeter;
  const svgW = Math.max(360, plotPxW + paddingPx * 2);
  const svgH = Math.max(420, plotPxH + paddingPx * 2 + 28);
  const originX = (svgW - plotPxW) / 2;
  const originY = paddingPx + 18;

  const updateRoom = (roomId: string, patch: Partial<Room>) => {
    const updated = config.rooms.map((r) => {
      if (r.id !== roomId) return r;
      const next = { ...r, ...patch };
      next.width = clamp(snapValue(next.width), 1, config.plotWidth);
      next.height = clamp(snapValue(next.height), 1, config.plotLength);
      next.x = clamp(snapValue(next.x), 0, Math.max(0, config.plotWidth - next.width));
      next.y = clamp(snapValue(next.y), 0, Math.max(0, config.plotLength - next.height));
      return next;
    });
    onUpdateConfig({ rooms: updated });
  };

  const handleAddRoom = () => {
    const meta = ROOM_TYPE_META[newRoomType];
    const defaultW = newRoomType === 'bathroom' || newRoomType === 'lightwell' ? 2.5 : newRoomType === 'stairs' ? 2.5 : 4;
    const defaultH = newRoomType === 'bathroom' || newRoomType === 'lightwell' ? 2.5 : 4;
    const w = Math.min(defaultW, config.plotWidth);
    const h = Math.min(defaultH, config.plotLength);

    const newRoom: Room = {
      id: `room-${Date.now()}`,
      name: meta.label,
      type: newRoomType,
      floor: effectiveFloor,
      x: 0,
      y: clamp(snapValue((config.plotLength - h) / 2), 0, Math.max(0, config.plotLength - h)),
      width: w,
      height: h,
    };

    onUpdateConfig({ rooms: [...config.rooms, newRoom] });
    setSelectedRoomId(newRoom.id);
  };

  const handleDeleteRoom = (roomId: string) => {
    const remaining = config.rooms.filter((r) => r.id !== roomId);
    onUpdateConfig({ rooms: remaining });
    setSelectedRoomId(remaining.find((r) => r.floor === effectiveFloor)?.id ?? null);
  };

  const handleAutoArrangeFloor = () => {
    let cursorX = 0;
    let cursorY = 0;
    let rowMaxH = 0;

    const rearranged = config.rooms.map((room) => {
      if (room.floor !== effectiveFloor) return room;
      const w = clamp(room.width, 1.5, config.plotWidth);
      const h = clamp(room.height, 1.5, config.plotLength);
      if (cursorX + w > config.plotWidth + 0.01) {
        cursorX = 0;
        cursorY += rowMaxH;
        rowMaxH = 0;
      }
      const nextX = snapValue(cursorX);
      const nextY = clamp(snapValue(cursorY), 0, Math.max(0, config.plotLength - h));
      cursorX += w;
      rowMaxH = Math.max(rowMaxH, h);
      return { ...room, width: w, height: h, x: nextX, y: nextY };
    });

    onUpdateConfig({ rooms: rearranged });
  };

  const getSvgPoint = (clientX: number, clientY: number) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = svgW / rect.width;
    const scaleY = svgH / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGGElement>, room: Room) => {
    e.stopPropagation();
    (e.target as Element).setPointerCapture?.(e.pointerId);
    const pt = getSvgPoint(e.clientX, e.clientY);
    setSelectedRoomId(room.id);
    setDragging({
      roomId: room.id,
      startX: pt.x,
      startY: pt.y,
      origX: room.x,
      origY: room.y,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    const pt = getSvgPoint(e.clientX, e.clientY);
    const dxMeters = (pt.x - dragging.startX) / pxPerMeter;
    const dyMeters = (pt.y - dragging.startY) / pxPerMeter;

    const room = config.rooms.find((r) => r.id === dragging.roomId);
    if (!room) return;
    const nextX = clamp(snapValue(dragging.origX + dxMeters), 0, Math.max(0, config.plotWidth - room.width));
    const nextY = clamp(snapValue(dragging.origY + dyMeters), 0, Math.max(0, config.plotLength - room.height));

    if (nextX !== room.x || nextY !== room.y) {
      updateRoom(room.id, { x: nextX, y: nextY });
    }
  };

  const handlePointerUp = () => {
    setDragging(null);
  };

  const floorBuiltArea = floorRooms.reduce((s, r) => {
    return ROOM_TYPE_META[r.type]?.isBuiltArea ? s + r.width * r.height : s;
  }, 0);

  return (
    <div className="space-y-6 pb-16">
      {/* Header & Live Cost Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            مصمم المخطط المعماري ومواصفات البناء
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            اسحب الغرف داخل حدود القطعة، عدّل أبعادها أو أضف مساحات جديدة — تتحدث الكميات والتكاليف تلقائياً.
          </p>
        </div>

        <div className="flex items-center gap-4 bg-white border border-line rounded-xl px-4 py-2.5">
          <div>
            <p className="text-[11px] text-ink-subtle">الكلفة الكلية المحدثة</p>
            <p className="font-mono text-base font-bold text-accent tabular-nums">
              {formatMoney(metrics.grandTotalIqd, currency, config.exchangeRate)}
            </p>
          </div>
          {onApplyTemplate && (
            <button
              type="button"
              onClick={() => setShowLibrary((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-ink bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{showLibrary ? 'إخفاء المكتبة' : 'تبديل التصميم (104)'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onGoToCalculator}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>عرض جدول الكميات</span>
          </button>
        </div>
      </div>

      {showLibrary && onApplyTemplate && (
        <div className="bg-slate-50 border border-line rounded-xl p-4 sm:p-6">
          <TemplatesCatalog
            config={config}
            currency={currency}
            onApplyTemplate={(tpl) => {
              onApplyTemplate(tpl);
              setShowLibrary(false);
            }}
            onClose={() => setShowLibrary(false)}
          />
        </div>
      )}

      {/* Main Workspace Grid */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Right Column (in RTL): Project & Structural Specs */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-line rounded-xl p-5 space-y-4">
            <h2 className="font-display font-bold text-base text-ink border-b border-line pb-2.5">
              بيانات قطعة الأرض والهيكل
            </h2>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">اسم المشروع</label>
              <input
                type="text"
                value={config.name}
                onChange={(e) => onUpdateConfig({ name: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-line-strong rounded-lg text-ink"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">المحافظة / المدينة</label>
              <select
                value={config.governorateId}
                onChange={(e) => onUpdateConfig({ governorateId: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-line-strong rounded-lg text-ink"
              >
                {GOVERNORATES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({g.region})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-ink-subtle mt-1.5 leading-5">{currentGov.soilNote}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">الواجهة (متر)</label>
                <input
                  type="number"
                  min={4}
                  max={30}
                  step={0.5}
                  value={config.plotWidth}
                  onChange={(e) => {
                    const w = clamp(Number(e.target.value) || 10, 4, 30);
                    onUpdateConfig({ plotWidth: w });
                  }}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-line-strong rounded-lg text-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">النزال / العمق (متر)</label>
                <input
                  type="number"
                  min={10}
                  max={40}
                  step={0.5}
                  value={config.plotLength}
                  onChange={(e) => {
                    const l = clamp(Number(e.target.value) || 20, 10, 40);
                    onUpdateConfig({ plotLength: l });
                  }}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-line-strong rounded-lg text-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">عدد الطوابق</label>
                <select
                  value={config.floors}
                  onChange={(e) => onUpdateConfig({ floors: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-line-strong rounded-lg text-ink"
                >
                  <option value={1}>طابق واحد</option>
                  <option value={2}>طابقان</option>
                  <option value={3}>ثلاثة طوابق</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">ارتفاع السقف (متر)</label>
                <input
                  type="number"
                  min={2.8}
                  max={4.5}
                  step={0.1}
                  value={config.ceilingHeight}
                  onChange={(e) =>
                    onUpdateConfig({ ceilingHeight: clamp(Number(e.target.value) || 3.3, 2.8, 4.5) })
                  }
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-line-strong rounded-lg text-ink"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={config.hasPenthouse}
                onChange={(e) => onUpdateConfig({ hasPenthouse: e.target.checked })}
                className="w-4 h-4 accent-[#0F5C5C] rounded"
              />
              <span>تضمين بيتونة (غرفة درج/سطح) فوق الطابق الأخير</span>
            </label>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">مادة بناء الجدران</label>
              <select
                value={config.wallMaterial}
                onChange={(e) =>
                  onUpdateConfig({ wallMaterial: e.target.value as WallMaterialType })
                }
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-line-strong rounded-lg text-ink"
              >
                {(Object.keys(WALL_MATERIALS) as WallMaterialType[]).map((wk) => (
                  <option key={wk} value={wk}>
                    {WALL_MATERIALS[wk].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">نوع الأساس</label>
              <select
                value={config.foundationType}
                onChange={(e) =>
                  onUpdateConfig({ foundationType: e.target.value as FoundationType })
                }
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-line-strong rounded-lg text-ink"
              >
                {(Object.keys(FOUNDATION_TYPES) as FoundationType[]).map((fk) => (
                  <option key={fk} value={fk}>
                    {FOUNDATION_TYPES[fk].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Selected Room Inspector */}
          <div className="bg-white border border-line rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-2.5">
              <h2 className="font-display font-bold text-base text-ink">تعديل الفضاء المحدد</h2>
              {selectedRoom && (
                <button
                  type="button"
                  onClick={() => handleDeleteRoom(selectedRoom.id)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-danger hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف</span>
                </button>
              )}
            </div>

            {selectedRoom ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-ink-muted mb-1">اسم الغرفة / الفضاء</label>
                  <input
                    type="text"
                    value={selectedRoom.name}
                    onChange={(e) => updateRoom(selectedRoom.id, { name: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-line-strong rounded-lg text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-muted mb-1">النوع</label>
                  <select
                    value={selectedRoom.type}
                    onChange={(e) => updateRoom(selectedRoom.id, { type: e.target.value as RoomType })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-line-strong rounded-lg text-ink"
                  >
                    {(Object.keys(ROOM_TYPE_META) as RoomType[]).map((rt) => (
                      <option key={rt} value={rt}>
                        {ROOM_TYPE_META[rt].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-ink-muted mb-1">العرض (متر)</label>
                    <input
                      type="number"
                      min={1}
                      max={config.plotWidth}
                      step={0.5}
                      value={selectedRoom.width}
                      onChange={(e) =>
                        updateRoom(selectedRoom.id, { width: Number(e.target.value) || 2 })
                      }
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-line-strong rounded-lg text-ink"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-ink-muted mb-1">الطول (متر)</label>
                    <input
                      type="number"
                      min={1}
                      max={config.plotLength}
                      step={0.5}
                      value={selectedRoom.height}
                      onChange={(e) =>
                        updateRoom(selectedRoom.id, { height: Number(e.target.value) || 2 })
                      }
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-line-strong rounded-lg text-ink"
                    />
                  </div>
                </div>
                <div className="pt-2 border-t border-line flex items-center justify-between text-xs text-ink-muted">
                  <span>المساحة الصافية</span>
                  <span className="font-mono font-semibold text-ink tabular-nums">
                    {formatNumber(selectedRoom.width * selectedRoom.height, 1)} م²
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-ink-subtle py-4 text-center">
                اضغط على أي غرفة في المخطط لتعديل أبعادها أو اسمها أو موقعها.
              </p>
            )}
          </div>
        </div>

        {/* Left Column (in RTL): Interactive Blueprint SVG Canvas */}
        <div className="lg:col-span-8 bg-white border border-line rounded-xl overflow-hidden flex flex-col">
          {/* Canvas Toolbar */}
          <div className="p-4 border-b border-line flex flex-wrap items-center justify-between gap-3 bg-white">
            {/* Floor Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {availableFloors.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setActiveFloor(f.id);
                    const firstOnFloor = config.rooms.find((r) => r.floor === f.id);
                    setSelectedRoomId(firstOnFloor?.id ?? null);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    effectiveFloor === f.id
                      ? 'bg-white text-accent shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Add Room & Auto-arrange */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={newRoomType}
                onChange={(e) => setNewRoomType(e.target.value as RoomType)}
                className="px-2.5 py-1.5 text-xs bg-slate-50 border border-line-strong rounded-lg text-ink"
              >
                {(Object.keys(ROOM_TYPE_META) as RoomType[]).map((rt) => (
                  <option key={rt} value={rt}>
                    {ROOM_TYPE_META[rt].label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddRoom}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة فضاء</span>
              </button>
              <button
                type="button"
                onClick={handleAutoArrangeFloor}
                title="ترتيب الغرف تلقائياً"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>ترتيب تلقائي</span>
              </button>
            </div>
          </div>

          {/* Blueprint SVG Area */}
          <div className="blueprint-grid flex items-center justify-center p-4 sm:p-6 overflow-auto select-none">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full max-w-[600px] h-auto touch-none"
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              onClick={() => setSelectedRoomId(null)}
            >
              {/* Street Indicator */}
              <rect
                x={originX - 18}
                y={10}
                width={plotPxW + 36}
                height={26}
                rx={4}
                fill="#E2E8F0"
              />
              <text
                x={originX + plotPxW / 2}
                y={27}
                textAnchor="middle"
                fill="#334155"
                fontSize={12}
                fontWeight={600}
              >
                الشارع العام (الواجهة {config.plotWidth} م)
              </text>

              {/* North Compass */}
              <g transform={`translate(${svgW - 30}, 28)`}>
                <circle r={13} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1} />
                <path d="M0 -8 L3.5 3 L0 1 L-3.5 3 Z" fill="#0F5C5C" />
                <text y={9} textAnchor="middle" fill="#475569" fontSize={7} fontWeight={700}>
                  ش
                </text>
              </g>

              {/* Plot Boundary */}
              <rect
                x={originX}
                y={originY}
                width={plotPxW}
                height={plotPxH}
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth={2.5}
              />

              {/* Subtle 1-meter interior drafting grid */}
              {Array.from({ length: Math.floor(config.plotWidth) - 1 }).map((_, idx) => {
                const gx = originX + (idx + 1) * pxPerMeter;
                return (
                  <line
                    key={`v-${idx}`}
                    x1={gx}
                    y1={originY}
                    x2={gx}
                    y2={originY + plotPxH}
                    stroke="#E2E8F0"
                    strokeWidth={0.75}
                    strokeDasharray="3 3"
                  />
                );
              })}
              {Array.from({ length: Math.floor(config.plotLength) - 1 }).map((_, idx) => {
                const gy = originY + (idx + 1) * pxPerMeter;
                return (
                  <line
                    key={`h-${idx}`}
                    x1={originX}
                    y1={gy}
                    x2={originX + plotPxW}
                    y2={gy}
                    stroke="#E2E8F0"
                    strokeWidth={0.75}
                    strokeDasharray="3 3"
                  />
                );
              })}

              {/* Rooms */}
              {floorRooms.map((room) => {
                const meta = ROOM_TYPE_META[room.type];
                const isSelected = room.id === selectedRoomId;
                const rx = originX + room.x * pxPerMeter;
                const ry = originY + room.y * pxPerMeter;
                const rw = room.width * pxPerMeter;
                const rh = room.height * pxPerMeter;
                const area = room.width * room.height;
                const small = rw < 62 || rh < 44;

                return (
                  <g
                    key={room.id}
                    onPointerDown={(e) => handlePointerDown(e, room)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedRoomId(room.id);
                    }}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <rect
                      x={rx}
                      y={ry}
                      width={rw}
                      height={rh}
                      fill={meta.fill}
                      stroke={isSelected ? '#0F5C5C' : meta.stroke}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                      strokeDasharray={room.type === 'lightwell' ? '4 3' : undefined}
                    />
                    {/* Room Title */}
                    <text
                      x={rx + rw / 2}
                      y={ry + rh / 2 - (small ? 0 : 7)}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill={meta.text}
                      fontSize={small ? 9.5 : 11.5}
                      fontWeight={700}
                    >
                      {room.name}
                    </text>
                    {!small && (
                      <text
                        x={rx + rw / 2}
                        y={ry + rh / 2 + 10}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="#475569"
                        fontSize={10}
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {formatNumber(room.width, 1)}×{formatNumber(room.height, 1)} ({formatNumber(area, 1)}م²)
                      </text>
                    )}
                    {/* Selected corner markers */}
                    {isSelected && (
                      <>
                        <rect x={rx - 3} y={ry - 3} width={6} height={6} fill="#0F5C5C" />
                        <rect x={rx + rw - 3} y={ry - 3} width={6} height={6} fill="#0F5C5C" />
                        <rect x={rx - 3} y={ry + rh - 3} width={6} height={6} fill="#0F5C5C" />
                        <rect x={rx + rw - 3} y={ry + rh - 3} width={6} height={6} fill="#0F5C5C" />
                      </>
                    )}
                  </g>
                );
              })}

              {/* Depth Dimension Line (Left side) */}
              <g>
                <line
                  x1={originX - 22}
                  y1={originY}
                  x2={originX - 22}
                  y2={originY + plotPxH}
                  stroke="#64748B"
                  strokeWidth={1}
                />
                <line x1={originX - 26} y1={originY} x2={originX - 18} y2={originY} stroke="#64748B" strokeWidth={1} />
                <line
                  x1={originX - 26}
                  y1={originY + plotPxH}
                  x2={originX - 18}
                  y2={originY + plotPxH}
                  stroke="#64748B"
                  strokeWidth={1}
                />
                <text
                  x={originX - 30}
                  y={originY + plotPxH / 2}
                  textAnchor="middle"
                  fill="#475569"
                  fontSize={11}
                  fontWeight={600}
                  transform={`rotate(-90 ${originX - 30} ${originY + plotPxH / 2})`}
                >
                  النزال {config.plotLength} م
                </text>
              </g>

              {/* Bottom Width Dimension Line */}
              <g>
                <line
                  x1={originX}
                  y1={originY + plotPxH + 18}
                  x2={originX + plotPxW}
                  y2={originY + plotPxH + 18}
                  stroke="#64748B"
                  strokeWidth={1}
                />
                <text
                  x={originX + plotPxW / 2}
                  y={originY + plotPxH + 34}
                  textAnchor="middle"
                  fill="#475569"
                  fontSize={11}
                  fontWeight={600}
                >
                  مساحة القطعة {formatNumber(metrics.plotArea)} م² ({config.plotWidth} × {config.plotLength} م)
                </text>
              </g>
            </svg>
          </div>

          {/* Canvas Bottom Summary Strip */}
          <div className="p-4 border-t border-line bg-slate-50 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-ink-subtle block">بناء الطابق الحالي</span>
              <span className="font-mono font-bold text-ink tabular-nums">
                {formatNumber(Math.round(floorBuiltArea))} م²
              </span>
            </div>
            <div>
              <span className="text-ink-subtle block">إجمالي البناء</span>
              <span className="font-mono font-bold text-ink tabular-nums">
                {formatNumber(Math.round(metrics.totalBuiltArea))} م²
              </span>
            </div>
            <div>
              <span className="text-ink-subtle block">نسبة التغطية الأرضية</span>
              <span className="font-mono font-bold text-ink tabular-nums">
                {Math.round(metrics.coverageRatio)}%
              </span>
            </div>
            <div>
              <span className="text-ink-subtle block">الفضاءات المسجلة</span>
              <span className="font-mono font-bold text-ink tabular-nums">
                {metrics.roomCounts.bedrooms} غرف · {metrics.roomCounts.bathrooms} حمام
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
