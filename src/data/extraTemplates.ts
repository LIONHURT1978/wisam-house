import {
  FINISHING_TIERS,
  FOUNDATION_TYPES,
  GOVERNORATES,
  WALL_MATERIALS,
} from './iraqDefaults';
import type {
  FinishingTier,
  FoundationType,
  HouseTemplate,
  Room,
  WallMaterialType,
} from '../types/project';

interface LayoutPreset {
  plotWidth: number;
  plotLength: number;
  plotLabel: string;
  bedrooms: number;
  bathrooms: number;
  floors: number;
  hasPenthouse: boolean;
  styleTag: string;
  variantName: string;
  layoutKind:
    | 'narrow_classic'
    | 'narrow_open'
    | 'urban_courtyard'
    | 'urban_corner'
    | 'wide_villa'
    | 'duplex_split'
    | 'garden_front'
    | 'compact_smart';
  description: string;
}

const ARCH_STYLES = [
  'مودرن حضري',
  'عراقي معاصر',
  'نيوكلاسيك',
  'اقتصادي عملي',
  'ركن / واجهتين',
  'مينيمال هادئ',
  'مشربية تراثية',
  'دوبلكس عائلي',
  'فيلا بحديقة',
  'مودرن زجاجي',
] as const;

const PLOT_SPECS: Array<{
  w: number;
  l: number;
  kind: LayoutPreset['layoutKind'];
  label: string;
}> = [
  { w: 5, l: 15, kind: 'compact_smart', label: '75 م²' },
  { w: 5, l: 20, kind: 'narrow_classic', label: '100 م²' },
  { w: 6, l: 20, kind: 'narrow_open', label: '120 م²' },
  { w: 7.5, l: 16, kind: 'narrow_classic', label: '120 م²' },
  { w: 7.5, l: 20, kind: 'narrow_open', label: '150 م²' },
  { w: 8, l: 20, kind: 'urban_courtyard', label: '160 م²' },
  { w: 10, l: 15, kind: 'compact_smart', label: '150 م²' },
  { w: 10, l: 17.5, kind: 'urban_courtyard', label: '175 م²' },
  { w: 10, l: 20, kind: 'urban_courtyard', label: '200 م²' },
  { w: 10, l: 20, kind: 'urban_corner', label: '200 م²' },
  { w: 10, l: 25, kind: 'duplex_split', label: '250 م²' },
  { w: 10, l: 30, kind: 'garden_front', label: '300 م²' },
  { w: 12, l: 20, kind: 'urban_corner', label: '240 م²' },
  { w: 12.5, l: 20, kind: 'duplex_split', label: '250 م²' },
  { w: 12, l: 25, kind: 'wide_villa', label: '300 م²' },
  { w: 15, l: 20, kind: 'wide_villa', label: '300 م²' },
  { w: 15, l: 25, kind: 'garden_front', label: '375 م²' },
  { w: 15, l: 30, kind: 'garden_front', label: '450 م²' },
  { w: 20, l: 20, kind: 'wide_villa', label: '400 م²' },
  { w: 20, l: 25, kind: 'garden_front', label: '500 م²' },
];

const VARIANT_TITLES = [
  'دار البستان',
  'بيت النخيل',
  'دار الزوراء',
  'منزل دجلة',
  'فيلا الفرات',
  'دار الرشيد',
  'بيت السلام',
  'منزل الياسمين',
  'دار القلعة',
  'فيلا الواحة',
  'بيت النور',
  'دار المروة',
  'منزل السنديان',
  'فيلا الشرق',
  'دار الأندلس',
  'بيت الفجر',
  'منزل السكينة',
  'دار الكرادة',
  'فيلا الشمال',
  'بيت النسيم',
];

function roundHalf(n: number): number {
  return Math.max(1.5, Math.round(n * 2) / 2);
}

function buildRoomsForTemplate(
  idPrefix: string,
  w: number,
  l: number,
  floors: number,
  hasPenthouse: boolean,
  kind: LayoutPreset['layoutKind'],
  mirror: boolean
): { rooms: Room[]; bedrooms: number; bathrooms: number } {
  const rooms: Room[] = [];
  let seq = 1;

  const push = (
    floor: number,
    name: string,
    type: Room['type'],
    x: number,
    y: number,
    rw: number,
    rh: number
  ) => {
    const safeW = Math.max(1.5, Math.min(w, Math.round(rw * 2) / 2));
    const safeH = Math.max(1.5, Math.min(l, Math.round(rh * 2) / 2));
    const baseX = Math.max(0, Math.min(w - safeW, Math.round(x * 2) / 2));
    const finalX = mirror ? Math.max(0, Math.round((w - baseX - safeW) * 2) / 2) : baseX;
    const finalY = Math.max(0, Math.min(l - safeH, Math.round(y * 2) / 2));
    rooms.push({
      id: `${idPrefix}-r${seq++}`,
      name,
      type,
      floor,
      x: finalX,
      y: finalY,
      width: safeW,
      height: safeH,
    });
  };

  // Proportional vertical bands along plot depth (l)
  const frontBand = Math.min(5.5, Math.max(3.5, roundHalf(l * 0.22)));
  const recBand = Math.min(6, Math.max(4, roundHalf(l * 0.24)));
  const hallBand = Math.min(5.5, Math.max(3.5, roundHalf(l * 0.23)));
  const backStart = Math.min(l - 4, roundHalf(frontBand + recBand + hallBand));
  const backBand = Math.max(3, roundHalf(l - backStart));

  const isNarrow = w <= 7.5;
  const isWide = w >= 12;

  // Ground floor zoning
  if (kind === 'compact_smart' || isNarrow) {
    // Narrow Iraqi house plan (5m - 7.5m front)
    const garW = w <= 5.5 ? w : roundHalf(w * 0.52);
    push(0, 'كراج ومدخل', 'garage', 0, 0, garW, frontBand);
    if (garW < w) {
      push(0, 'حديقة أمامية', 'garden', garW, 0, w - garW, frontBand - 0.5);
    }

    if (kind === 'narrow_open' && w >= 6) {
      const kW = roundHalf(w * 0.42);
      push(0, 'مطبخ مفتوح', 'kitchen', 0, frontBand, kW, recBand - 0.5);
      push(0, 'استقبال', 'reception', kW, frontBand, w - kW, recBand);
    } else {
      push(0, 'استقبال', 'reception', 0, frontBand, w, recBand);
    }

    const stairW = Math.min(2.5, roundHalf(w * 0.36));
    push(0, 'درج', 'stairs', 0, frontBand + recBand, stairW, Math.min(4.5, hallBand));
    push(
      0,
      kind === 'narrow_open' ? 'هول وصالة' : 'هول عائلي',
      'living',
      stairW,
      frontBand + recBand,
      w - stairW,
      hallBand
    );

    const bathW = Math.min(2.5, roundHalf(w * 0.36));
    const lwH = Math.min(2.5, roundHalf(backBand * 0.42));
    push(0, 'حمام ومرافق', 'bathroom', 0, backStart, bathW, Math.max(2, backBand - lwH));
    push(0, 'منور تهوية', 'lightwell', 0, backStart + Math.max(2, backBand - lwH), bathW, lwH);
    push(
      0,
      kind === 'compact_smart' ? 'مطبخ ونوم' : 'غرفة نوم',
      kind === 'narrow_open' ? 'bedroom' : 'kitchen',
      bathW,
      backStart,
      w - bathW,
      backBand
    );
  } else if (kind === 'urban_corner') {
    // Corner plot with dual street setback feel
    const garW = roundHalf(w * 0.38);
    push(0, 'كراج سيارة', 'garage', 0, 0, garW, frontBand);
    push(0, 'حديقة ركنية', 'garden', garW, 0, w - garW, frontBand - 0.5);

    const recW = roundHalf(w * 0.48);
    push(0, 'استقبال واسع', 'reception', w - recW, frontBand, recW, recBand);
    push(0, 'مطبخ حار/بارد', 'kitchen', 0, frontBand, w - recW - 0.5, recBand - 0.5);

    const stairW = Math.min(3, roundHalf(w * 0.25));
    push(0, 'درج وموزع', 'stairs', 0, frontBand + recBand, stairW, hallBand);
    push(0, 'صالة معيشة', 'living', stairW, frontBand + recBand, w - stairW - 1, hallBand);
    push(0, 'منور جانبي', 'lightwell', w - 1.5, frontBand + recBand, 1.5, hallBand);

    const bW = Math.min(2.5, roundHalf(w * 0.24));
    push(0, 'حمام ضيوف', 'bathroom', 0, backStart, bW, Math.min(3, backBand));
    push(0, 'غرفة نوم أرضية', 'bedroom', bW, backStart, w - bW - 2.5, backBand);
    push(0, 'فسحة خلفية', 'garden', w - 2.5, backStart, 2.5, backBand);
  } else if (kind === 'duplex_split' || isWide) {
    // Wide family villa / duplex layout (10x25, 12x20, 15x20, 20x25)
    const garW = roundHalf(w * 0.38);
    push(0, 'كراج مزدوج', 'garage', 0, 0, garW, frontBand);
    push(0, 'حديقة أمامية', 'garden', garW, 0, w - garW, frontBand);

    const kW = roundHalf(w * 0.36);
    const recW = roundHalf(w * 0.46);
    push(0, 'مطبخ ومخزن', 'kitchen', 0, frontBand, kW, recBand);
    push(0, 'مدخل وصالة استقبال', 'reception', w - recW, frontBand, recW, recBand);
    if (w - kW - recW >= 1.5) {
      push(0, 'مخزن طعام', 'storage', kW, frontBand, w - kW - recW, recBand - 1);
    }

    const stW = Math.min(3.5, roundHalf(w * 0.24));
    push(0, 'درج رئيسي', 'stairs', 0, frontBand + recBand, stW, hallBand);
    push(0, 'هول عائلي رحب', 'living', stW, frontBand + recBand, w - stW, hallBand);

    const bathW = Math.min(3, roundHalf(w * 0.2));
    const lwW = Math.min(3, roundHalf(w * 0.22));
    const bedW = Math.max(3.5, roundHalf((w - bathW - lwW) / (isWide ? 2 : 1)));
    push(0, 'حمام ومرافق', 'bathroom', 0, backStart, bathW, Math.min(3.5, backBand));
    push(0, 'غرفة ضيوف', 'bedroom', bathW, backStart, bedW, backBand);
    if (isWide && bathW + bedW + bedW + lwW <= w + 0.5) {
      push(0, 'غرفة نوم أرضية', 'bedroom', bathW + bedW, backStart, w - bathW - bedW - lwW, backBand);
    }
    push(0, 'منور وحديقة خلفية', 'lightwell', w - lwW, backStart, lwW, backBand);
  } else {
    // Classic urban courtyard layout (8x20, 10x17.5, 10x20)
    const garW = roundHalf(w * 0.44);
    push(0, 'كراج سيارة', 'garage', 0, 0, garW, frontBand);
    push(0, 'حديقة ومدخل', 'garden', garW, 0, w - garW, frontBand - 0.5);

    const kW = roundHalf(w * 0.44);
    push(0, 'مطبخ', 'kitchen', 0, frontBand, kW, recBand - 0.5);
    push(0, 'استقبال (ديوانية)', 'reception', kW, frontBand, w - kW, recBand);

    const stW = Math.min(2.5, roundHalf(w * 0.28));
    push(0, 'درج', 'stairs', 0, frontBand + recBand, stW, hallBand);
    push(0, 'هول وصالة', 'living', stW, frontBand + recBand, w - stW, hallBand);

    const bathW = Math.min(2.5, roundHalf(w * 0.25));
    const lwW = Math.min(2.5, roundHalf(w * 0.25));
    push(0, 'حمام ومرافق', 'bathroom', 0, backStart, bathW, Math.min(3.5, backBand));
    push(0, 'منور خلفي', 'lightwell', bathW, backStart, lwW, backBand);
    push(0, 'غرفة نوم أرضية', 'bedroom', bathW + lwW, backStart, w - bathW - lwW, backBand);
  }

  // First floor layout (when floors >= 2)
  if (floors >= 2) {
    const balconyH = Math.min(2, Math.max(1.5, roundHalf(frontBand * 0.4)));
    const fStart = roundHalf(frontBand - balconyH);
    push(1, 'بلكونة أمامية', 'balcony', 0, fStart, w, balconyH);

    const masterW = isNarrow ? w : roundHalf(w * 0.52);
    push(1, 'ماستر روم', 'master_bedroom', w - masterW, frontBand, masterW, recBand);
    if (!isNarrow) {
      push(1, 'غرفة نوم ٢', 'bedroom', 0, frontBand, w - masterW, recBand - 0.5);
    }

    const stW = Math.min(3, roundHalf(w * 0.26));
    push(1, 'درج', 'stairs', 0, frontBand + recBand, stW, hallBand);
    push(1, 'صالة علوية', 'living', stW, frontBand + recBand, w - stW, hallBand);

    const bathW = Math.min(2.5, roundHalf(w * 0.26));
    push(1, 'حمام مشترك', 'bathroom', 0, backStart, bathW, Math.min(3.5, backBand));
    if (isWide) {
      const remW = w - bathW;
      const half = roundHalf(remW / 2);
      push(1, 'غرفة نوم ٣', 'bedroom', bathW, backStart, half, backBand);
      push(1, 'غرفة نوم ٤', 'bedroom', bathW + half, backStart, w - bathW - half, backBand);
    } else {
      push(1, isNarrow ? 'غرفة نوم ٢' : 'غرفة نوم ٣', 'bedroom', bathW, backStart, w - bathW, backBand);
    }
  }

  // Penthouse / 3rd floor
  if (floors >= 3) {
    push(2, 'درج علوي', 'stairs', 0, frontBand, Math.min(3, roundHalf(w * 0.3)), 4.5);
    push(2, 'صالة الطابق الثاني', 'living', Math.min(3, roundHalf(w * 0.3)), frontBand, w - Math.min(3, roundHalf(w * 0.3)), hallBand);
    push(2, 'جناح إضافي', 'master_bedroom', 0, frontBand + hallBand, w, Math.min(5, backBand + 1));
  } else if (hasPenthouse) {
    const pW = Math.min(w, Math.max(4, roundHalf(w * 0.65)));
    push(2, 'بيتونة ودرج', 'stairs', 0, frontBand, Math.min(3, pW * 0.45), 4);
    push(2, 'مخزن / غرفة سطح', 'storage', Math.min(3, pW * 0.45), frontBand, pW - Math.min(3, pW * 0.45), 4);
    push(2, 'تراس سطح مفتوح', 'balcony', 0, frontBand + 4, w, Math.min(4.5, l - frontBand - 4));
  }

  const bedrooms = Math.max(
    1,
    rooms.filter((r) => r.type === 'bedroom' || r.type === 'master_bedroom').length
  );
  const bathrooms = Math.max(1, rooms.filter((r) => r.type === 'bathroom').length);

  return { rooms, bedrooms, bathrooms };
}

const FINISHING_KEYS: FinishingTier[] = ['economic', 'standard', 'deluxe', 'standard', 'economic', 'deluxe', 'structure'];
const WALL_KEYS: WallMaterialType[] = ['republic_brick', 'thermostone', 'concrete_block'];
const FOUNDATION_KEYS: FoundationType[] = ['raft', 'strip', 'isolated'];

export function generateHundredTemplates(): HouseTemplate[] {
  const templates: HouseTemplate[] = [];

  for (let i = 0; i < 100; i++) {
    const plot = PLOT_SPECS[i % PLOT_SPECS.length];
    const variantIdx = Math.floor(i / PLOT_SPECS.length); // 0..4
    const styleTag = ARCH_STYLES[(i + variantIdx * 3) % ARCH_STYLES.length];
    const gov = GOVERNORATES[(i * 3 + variantIdx) % GOVERNORATES.length];
    const finishingTier = FINISHING_KEYS[(i + variantIdx) % FINISHING_KEYS.length];
    const wallMaterial =
      gov.id === 'basra' || gov.id === 'najaf' || gov.id === 'karbala' || gov.id === 'anbar'
        ? i % 3 === 0
          ? 'republic_brick'
          : 'thermostone'
        : WALL_KEYS[(i + variantIdx) % WALL_KEYS.length];

    const foundationType =
      gov.id === 'erbil' || gov.id === 'sulaymaniyah'
        ? i % 2 === 0
          ? 'isolated'
          : 'strip'
        : gov.id === 'baghdad' || gov.id === 'basra' || gov.id === 'babil'
        ? 'raft'
        : FOUNDATION_KEYS[i % FOUNDATION_KEYS.length];

    const floors =
      plot.w * plot.l <= 100
        ? i % 3 === 0
          ? 2
          : 1
        : i % 9 === 0 && plot.w >= 10
        ? 3
        : i % 5 === 0
        ? 1
        : 2;

    const hasPenthouse = floors === 2 && (i % 2 === 0);
    const mirror = i % 2 === 1;
    const id = `iraq-plan-${String(i + 1).padStart(3, '0')}`;
    const { rooms, bedrooms, bathrooms } = buildRoomsForTemplate(
      id,
      plot.w,
      plot.l,
      floors,
      hasPenthouse,
      plot.kind,
      mirror
    );

    const vName = VARIANT_TITLES[(i + variantIdx * 2) % VARIANT_TITLES.length];
    const modelCode = i + 5; // 5..104 after the 4 featured ones
    const floorsText =
      floors === 1 ? 'طابق واحد' : floors === 2 ? (hasPenthouse ? 'طابقان + بيتونة' : 'طابقان') : 'ثلاثة طوابق';

    const finishLabel = FINISHING_TIERS[finishingTier].shortLabel;
    const wallLabel = WALL_MATERIALS[wallMaterial].label;
    const foundLabel = FOUNDATION_TYPES[foundationType].label;

    templates.push({
      id,
      title: `${vName} ${modelCode} — ${plot.label}`,
      subtitle: `واجهة ${plot.w} م × نزال ${plot.l} م · ${floorsText}`,
      governorateId: gov.id,
      plotWidth: plot.w,
      plotLength: plot.l,
      floors,
      hasPenthouse,
      finishingTier,
      wallMaterial,
      foundationType,
      imagePath: '', // rendered with crisp scaled architectural SVG blueprint preview
      styleTag,
      bedrooms,
      bathrooms,
      description: `تصميم ${styleTag} عملي يناسب ${gov.name} والمدن العراقية، بنظام ${foundLabel} وجدران من ${wallLabel} ومستوى تشطيب ${finishLabel}.`,
      rooms,
    });
  }

  return templates;
}

export const EXTRA_HOUSE_TEMPLATES: HouseTemplate[] = generateHundredTemplates();
