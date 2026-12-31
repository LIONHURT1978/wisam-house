import {
  BOQ_PHASES,
  FINISHING_TIERS,
  FOUNDATION_TYPES,
  GOVERNORATES,
  MATERIAL_RATES_DEFAULT,
  ROOM_TYPE_META,
  WALL_MATERIALS,
} from '../data/iraqDefaults';
import type {
  BoqPhaseId,
  ComputedBoqItem,
  CurrencyMode,
  PhaseSummary,
  ProjectConfig,
} from '../types/project';

export interface ProjectMetrics {
  plotArea: number;
  groundBuiltArea: number;
  upperBuiltArea: number;
  penthouseArea: number;
  totalBuiltArea: number;
  openArea: number;
  coverageRatio: number; // % of ground floor built vs plot
  perimeter: number;
  roomCounts: {
    bedrooms: number;
    bathrooms: number;
    kitchens: number;
    totalRooms: number;
  };
  estimatedMonths: number;
  phases: PhaseSummary[];
  allItems: ComputedBoqItem[];
  materialSubtotal: number;
  laborSubtotal: number;
  baseSubtotal: number;
  contingencyAmount: number;
  supervisionAmount: number;
  grandTotalIqd: number;
  costPerSqmBuilt: number;
  costPerSqmPlot: number;
  governorateMultiplier: number;
  overriddenCount: number;
  customCount: number;
}

function getRate(config: ProjectConfig, id: string): number {
  if (typeof config.materialRates[id] === 'number' && config.materialRates[id] >= 0) {
    return config.materialRates[id];
  }
  const found = MATERIAL_RATES_DEFAULT.find((r) => r.id === id);
  return found ? found.defaultPrice : 0;
}

export function formatMoney(
  iqdAmount: number,
  currency: CurrencyMode,
  exchangeRate: number,
  options?: { compact?: boolean }
): string {
  const safeRate = exchangeRate > 0 ? exchangeRate : 1500;
  if (currency === 'USD') {
    const usd = iqdAmount / safeRate;
    if (options?.compact && usd >= 1000) {
      return `$${(usd / 1000).toFixed(usd >= 100000 ? 0 : 1)}k`;
    }
    return `$${Math.round(usd).toLocaleString('en-US')}`;
  }

  // Iraqi Dinar formatting
  if (options?.compact) {
    if (iqdAmount >= 1_000_000) {
      const millions = iqdAmount / 1_000_000;
      return `${millions.toFixed(millions >= 100 ? 0 : 1)} مليون د.ع`;
    }
    if (iqdAmount >= 1000) {
      return `${Math.round(iqdAmount / 1000)} ألف د.ع`;
    }
  }
  return `${Math.round(iqdAmount).toLocaleString('en-US')} د.ع`;
}

export function formatNumber(value: number, decimals = 0): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function calculateProjectMetrics(config: ProjectConfig): ProjectMetrics {
  const plotArea = Math.max(20, config.plotWidth * config.plotLength);
  const perimeter = (config.plotWidth + config.plotLength) * 2;

  const gov = GOVERNORATES.find((g) => g.id === config.governorateId) ?? GOVERNORATES[0];
  const regionalMult = gov.costMultiplier;
  const finishSpec = FINISHING_TIERS[config.finishingTier];
  const wallSpec = WALL_MATERIALS[config.wallMaterial];
  const foundationSpec = FOUNDATION_TYPES[config.foundationType];

  // Derive built area from actual floor plan rooms when available
  const groundRooms = config.rooms.filter((r) => r.floor === 0);
  const firstRooms = config.rooms.filter((r) => r.floor === 1);
  const roofRooms = config.rooms.filter((r) => r.floor === 2);

  const groundBuiltFromRooms = groundRooms.reduce((sum, r) => {
    return ROOM_TYPE_META[r.type]?.isBuiltArea ? sum + r.width * r.height : sum;
  }, 0);

  const firstBuiltFromRooms = firstRooms.reduce((sum, r) => {
    return ROOM_TYPE_META[r.type]?.isBuiltArea ? sum + r.width * r.height : sum;
  }, 0);

  const roofBuiltFromRooms = roofRooms.reduce((sum, r) => {
    return ROOM_TYPE_META[r.type]?.isBuiltArea ? sum + r.width * r.height : sum;
  }, 0);

  // Use a realistic minimum floor footprint so empty canvas doesn't zero out structure
  const groundBuiltArea =
    groundBuiltFromRooms > 20 ? Math.min(groundBuiltFromRooms, plotArea) : plotArea * 0.72;

  let upperBuiltArea = 0;
  if (config.floors >= 2) {
    upperBuiltArea +=
      firstBuiltFromRooms > 15 ? Math.min(firstBuiltFromRooms, plotArea * 1.05) : groundBuiltArea * 0.94;
  }
  if (config.floors >= 3) {
    upperBuiltArea += groundBuiltArea * 0.9;
  }

  const penthouseArea = config.hasPenthouse
    ? roofBuiltFromRooms > 10
      ? roofBuiltFromRooms
      : Math.max(24, Math.min(48, groundBuiltArea * 0.28))
    : 0;

  const totalBuiltArea = groundBuiltArea + upperBuiltArea + penthouseArea;
  const openArea = Math.max(0, plotArea - groundBuiltArea);
  const coverageRatio = Math.min(100, (groundBuiltArea / plotArea) * 100);

  // Count functional spaces
  const bedrooms = config.rooms.filter(
    (r) => r.type === 'bedroom' || r.type === 'master_bedroom'
  ).length;
  const bathrooms = Math.max(
    1,
    config.rooms.filter((r) => r.type === 'bathroom').length
  );
  const kitchens = Math.max(
    1,
    config.rooms.filter((r) => r.type === 'kitchen').length
  );
  const totalRooms = config.rooms.filter((r) => ROOM_TYPE_META[r.type]?.isBuiltArea).length;

  // Quantity Takeoff (حساب الكميات الهندسي)
  const structureHeight = Math.max(2.9, config.ceilingHeight);
  const totalWallLength = Math.max(
    (config.plotWidth + config.plotLength) * 2.1 * config.floors,
    config.rooms.reduce((sum, r) => {
      if (!ROOM_TYPE_META[r.type]?.isBuiltArea) return sum;
      return sum + (r.width + r.height) * 1.25;
    }, 0)
  );
  const wallAreaGross = totalWallLength * (structureHeight - 0.15) + perimeter * 1.2; // incl. parapet & fence allowance
  const wallAreaNet = Math.max(80, wallAreaGross * 0.87); // deduct doors & windows approx 13%

  // Foundation & Concrete
  const excavationM3 = Math.round(groundBuiltArea * (config.foundationType === 'raft' ? 1.15 : 0.85));
  const subbaseM3 = Math.round(groundBuiltArea * 0.45 + openArea * 0.25);
  const foundationConcreteM3 = Math.round(groundBuiltArea * foundationSpec.concretePerSqm);
  const superstructureConcreteM3 = Math.round(totalBuiltArea * 0.24); // slabs, beams, columns, stairs
  const totalConcreteM3 = foundationConcreteM3 + superstructureConcreteM3;

  const rebarTons = Number(
    (
      (groundBuiltArea * foundationSpec.steelKgPerSqm + totalBuiltArea * 46) /
      1000
    ).toFixed(2)
  );

  const cementResistantTons = Number((groundBuiltArea * 0.045 + 3).toFixed(1));
  const bitumenAreaM2 = Math.round(groundBuiltArea * 1.35 + (config.hasPenthouse ? penthouseArea : groundBuiltArea) * 0.9);

  // Masonry quantities
  const brickCountRaw = wallAreaNet * wallSpec.piecesPerSqm;
  const masonryQty =
    config.wallMaterial === 'thermostone'
      ? Math.round(brickCountRaw)
      : Number((brickCountRaw / 1000).toFixed(2)); // in thousands for bricks/blocks
  const masonryUnitLabel =
    config.wallMaterial === 'thermostone'
      ? 'قطعة'
      : config.wallMaterial === 'republic_brick'
      ? 'ألف طابوقة'
      : 'ألف بلوكة';

  const cementNormalTons = Number((wallAreaNet * 0.032 + totalBuiltArea * 0.025).toFixed(1));
  const sandM3 = Math.round(wallAreaNet * 0.08 + totalBuiltArea * 0.14);

  // Plumbing & Electrical
  const plumbingPoints = Math.round(bathrooms * 6 + kitchens * 4 + 4);
  const sanitarySets = bathrooms;
  const electricalPoints = Math.round(totalBuiltArea * 0.48 + 12);
  const dbPanelSets = Math.max(1, config.floors);

  // Finishing tier adjustments for materials (structure-only sets finishing/mep/openings to 0 unless overridden)
  const isStructureOnly = config.finishingTier === 'structure';
  const finishMatFactor = isStructureOnly
    ? 0
    : config.finishingTier === 'economic'
    ? 0.72
    : config.finishingTier === 'standard'
    ? 1.0
    : 1.48;

  const plasterAreaM2 = Math.round(wallAreaNet * 1.95 + totalBuiltArea * 0.7);
  const flooringAreaM2 = Math.round(totalBuiltArea * 0.94 + openArea * 0.65);
  const wallCeramicM2 = Math.round(bathrooms * 22 + kitchens * 18);
  const facadeCladdingM2 = Math.round(config.plotWidth * config.floors * structureHeight * 0.78);
  const falseCeilingM2 = Math.round(totalBuiltArea * (config.finishingTier === 'economic' ? 0.35 : 0.78));
  const paintAreaM2 = Math.round(Math.max(0, plasterAreaM2 - wallCeramicM2) * 1.05);

  const interiorDoors = Math.max(4, totalRooms - 1);
  const windowAreaM2 = Math.round(totalBuiltArea * 0.12);
  const exteriorGates = 1;

  // Build BOQ auto items
  const autoItems: Array<{
    id: string;
    phase: BoqPhaseId;
    name: string;
    unit: string;
    quantity: number;
    unitPrice: number;
    laborTotal: number;
    notes: string;
  }> = [
    // Phase 1: Foundation & Structure
    {
      id: 'excavation',
      phase: 'foundation',
      name: 'أعمال الحفريات ونقل الأنقاض وتعديل الموقع',
      unit: 'م³',
      quantity: excavationM3,
      unitPrice: Math.round(9500 * regionalMult),
      laborTotal: Math.round(excavationM3 * 4000 * regionalMult),
      notes: 'يشمل تهيئة الموقع والليفل وسحب المخلفات.',
    },
    {
      id: 'subbase',
      phase: 'foundation',
      name: 'دفان سبيس (حصى خابط) على طبقات مع الرش والحدل',
      unit: 'م³',
      quantity: subbaseM3,
      unitPrice: getRate(config, 'subbase_m3'),
      laborTotal: Math.round(subbaseM3 * 7500 * regionalMult),
      notes: 'مع نايلون عازل للرطوبة تحت الأسس.',
    },
    {
      id: 'concrete_ready',
      phase: 'foundation',
      name: `خرسانة جاهزة (${foundationSpec.label} + أعمدة + سقوف)`,
      unit: 'م³',
      quantity: totalConcreteM3,
      unitPrice: getRate(config, 'ready_concrete_m3'),
      laborTotal: Math.round(totalBuiltArea * getRate(config, 'labor_formwork_m2') * regionalMult),
      notes: `مقدار ${foundationConcreteM3} م³ للأسس و${superstructureConcreteM3} م³ للهيكل والسقوف.`,
    },
    {
      id: 'rebar',
      phase: 'foundation',
      name: 'حديد تسليح (شيش) للأسس والأعمدة والجسور والسقوف',
      unit: 'طن',
      quantity: rebarTons,
      unitPrice: getRate(config, 'rebar_ton'),
      laborTotal: 0, // formwork/rebar labor included in concrete line to avoid double counting
      notes: 'يشمل التقطيع والتربيط وسيم التربيط والهالك (5%).',
    },
    {
      id: 'cement_resistant',
      phase: 'foundation',
      name: 'سمنت مقاوم للأملاح للبتلو وصب النظافة والأعمال المدفونة',
      unit: 'طن',
      quantity: cementResistantTons,
      unitPrice: getRate(config, 'cement_resistant_ton'),
      laborTotal: Math.round(groundBuiltArea * 5500 * regionalMult),
      notes: 'ضروري لحماية الأسس من الأملاح والرطوبة.',
    },
    {
      id: 'waterproofing',
      phase: 'foundation',
      name: 'عزل رطوبة (زفت فلانكوت للأسس + عزل مائي وحراري للسطح)',
      unit: 'م²',
      quantity: bitumenAreaM2,
      unitPrice: getRate(config, 'bitumen_m2'),
      laborTotal: Math.round(bitumenAreaM2 * 4500 * regionalMult),
      notes: 'يُنفّذ بعد جفاف الخرسانة ومعالجتها بالماء.',
    },

    // Phase 2: Masonry & Walls
    {
      id: 'wall_blocks',
      phase: 'masonry',
      name: `مواد بناء الجدران (${wallSpec.label}) شاملة التقطيع والستارة`,
      unit: masonryUnitLabel,
      quantity: masonryQty,
      unitPrice: getRate(config, wallSpec.rateId),
      laborTotal:
        config.wallMaterial === 'thermostone'
          ? Math.round(wallAreaNet * getRate(config, wallSpec.laborRateId) * regionalMult)
          : Math.round(masonryQty * getRate(config, wallSpec.laborRateId) * regionalMult),
      notes: `مساحة الجدران الصافية تقريباً ${Math.round(wallAreaNet)} م².`,
    },
    {
      id: 'masonry_cement',
      phase: 'masonry',
      name: 'سمنت عادي لمونة البناء والرباطات واللبخ',
      unit: 'طن',
      quantity: cementNormalTons,
      unitPrice: getRate(config, 'cement_normal_ton'),
      laborTotal: 0,
      notes: 'يشمل مونة البناء والأعمال المساعدة.',
    },
    {
      id: 'masonry_sand',
      phase: 'masonry',
      name: 'رمل بناء مغسول للمونة واللبخ وتأسيس الأرضيات',
      unit: 'م³',
      quantity: sandM3,
      unitPrice: getRate(config, 'sand_m3'),
      laborTotal: 0,
      notes: 'رمل نقي خالي من الأملاح والطين.',
    },
  ];

  // Add MEP, Finishing & Openings only when not pure structure (or qty 0 so user can see/override)
  autoItems.push(
    // Phase 3: Plumbing
    {
      id: 'plumbing_rough',
      phase: 'plumbing',
      name: 'تأسيسات مجاري ثقيلة وخفيفة ومياه حار/بارد (PPR + PVC)',
      unit: 'نقطة',
      quantity: isStructureOnly ? 0 : plumbingPoints,
      unitPrice: Math.round(getRate(config, 'plumbing_point') * (isStructureOnly ? 1 : 0.85 + finishMatFactor * 0.15)),
      laborTotal: isStructureOnly ? 0 : Math.round(totalBuiltArea * getRate(config, 'labor_mep_m2') * 0.48 * regionalMult),
      notes: `يشمل المنهولات وربط الخط الرئيسي وفحص الضغط (${bathrooms} حمام، ${kitchens} مطبخ).`,
    },
    {
      id: 'sanitary_sets',
      phase: 'plumbing',
      name: 'أطقم صحية ومغاسل وخلاطات وسخانات وخزان ماء ومضخة',
      unit: 'طقم',
      quantity: isStructureOnly ? 0 : sanitarySets,
      unitPrice: Math.round(getRate(config, 'sanitary_set') * (isStructureOnly ? 1 : finishMatFactor)),
      laborTotal: isStructureOnly ? 0 : Math.round(sanitarySets * 75000 * regionalMult),
      notes: 'يمكن تعديل سعر الطقم حسب الماركة المختارة (تركي، إسباني، صيني، ألماني).',
    },

    // Phase 4: Electrical
    {
      id: 'electrical_points',
      phase: 'electrical',
      name: 'تأسيسات كهرباء وإنارة وسويجات وبلكات وتأسيس سبلت وإنترنت',
      unit: 'نقطة',
      quantity: isStructureOnly ? 0 : electricalPoints,
      unitPrice: Math.round(getRate(config, 'electrical_point') * (isStructureOnly ? 1 : 0.8 + finishMatFactor * 0.2)),
      laborTotal: isStructureOnly ? 0 : Math.round(totalBuiltArea * getRate(config, 'labor_mep_m2') * 0.52 * regionalMult),
      notes: 'بواري دفن، أسلاك نحاسية أصلية، وتأسيسات أجهزة التبريد.',
    },
    {
      id: 'db_panels',
      phase: 'electrical',
      name: 'لوحات قواطع رئيسية (DB) مع تشينج أوفر وتأريض وتأسيس مولد',
      unit: 'مجموعة',
      quantity: isStructureOnly ? 0 : dbPanelSets,
      unitPrice: Math.round(getRate(config, 'db_panel') * (isStructureOnly ? 1 : finishMatFactor)),
      laborTotal: isStructureOnly ? 0 : Math.round(dbPanelSets * 120000 * regionalMult),
      notes: 'قاطع رئيسي، قواطع فرعية، وحماية تسرب أرضي.',
    },

    // Phase 5: Finishing
    {
      id: 'plastering',
      phase: 'finishing',
      name: 'لبخ سمنت داخلي وخارجي مع بياض جص وبورك',
      unit: 'م²',
      quantity: isStructureOnly ? 0 : plasterAreaM2,
      unitPrice: getRate(config, 'plaster_gypsum_m2'),
      laborTotal: isStructureOnly ? 0 : Math.round(plasterAreaM2 * getRate(config, 'labor_plaster_m2') * regionalMult),
      notes: 'يشمل الرش (الطرطشة) والشبك المعدني والزوايا.',
    },
    {
      id: 'flooring',
      phase: 'finishing',
      name:
        config.finishingTier === 'deluxe'
          ? 'أرضيات مرمر وبورسلين فاخر (الداخل والطارمة والدرج)'
          : config.finishingTier === 'economic'
          ? 'أرضيات كاشي موزاييك محلي (الداخل والطارمة والدرج)'
          : 'أرضيات بورسلين نوع جيد (الداخل والطارمة والدرج)',
      unit: 'م²',
      quantity: isStructureOnly ? 0 : flooringAreaM2,
      unitPrice: Math.round(getRate(config, 'flooring_porcelain_m2') * (isStructureOnly ? 1 : finishMatFactor)),
      laborTotal: isStructureOnly ? 0 : Math.round(flooringAreaM2 * getRate(config, 'labor_tiling_m2') * regionalMult),
      notes: 'شامل اللاصق والسمنت والشربتة والكلبسات.',
    },
    {
      id: 'wall_ceramic',
      phase: 'finishing',
      name: 'سيراميك وبورسلين جدران المطابخ والحمامات',
      unit: 'م²',
      quantity: isStructureOnly ? 0 : wallCeramicM2,
      unitPrice: Math.round(getRate(config, 'wall_ceramic_m2') * (isStructureOnly ? 1 : finishMatFactor)),
      laborTotal: isStructureOnly ? 0 : Math.round(wallCeramicM2 * (getRate(config, 'labor_tiling_m2') + 2000) * regionalMult),
      notes: 'يشمل التغليف إلى مستوى السقف الثانوي.',
    },
    {
      id: 'facade_cladding',
      phase: 'finishing',
      name: 'تغليف الواجهة الأمامية (حجر / ترافرتين / نثْر خارجي)',
      unit: 'م²',
      quantity: isStructureOnly ? 0 : facadeCladdingM2,
      unitPrice: Math.round(getRate(config, 'facade_cladding_m2') * (isStructureOnly ? 1 : finishMatFactor)),
      laborTotal: isStructureOnly ? 0 : Math.round(facadeCladdingM2 * 16500 * regionalMult),
      notes: 'مع إنارة واجهة خارجية بسيطة.',
    },
    {
      id: 'false_ceiling',
      phase: 'finishing',
      name: 'سقوف ثانوية (فورسيلنغ / جبسم بورد مع الإنارة المخفية)',
      unit: 'م²',
      quantity: isStructureOnly ? 0 : falseCeilingM2,
      unitPrice: Math.round(getRate(config, 'false_ceiling_m2') * (isStructureOnly ? 1 : Math.max(0.85, finishMatFactor))),
      laborTotal: isStructureOnly ? 0 : Math.round(falseCeilingM2 * 9500 * regionalMult),
      notes: 'مقاوم للرطوبة في المطابخ والحمامات.',
    },
    {
      id: 'painting',
      phase: 'finishing',
      name: 'أعمال الصباغة والدهانات (أساس، معجون، وجهان دهان)',
      unit: 'م²',
      quantity: isStructureOnly ? 0 : paintAreaM2,
      unitPrice: Math.round(getRate(config, 'paint_m2') * (isStructureOnly ? 1 : Math.max(0.8, finishMatFactor))),
      laborTotal: isStructureOnly ? 0 : Math.round(paintAreaM2 * getRate(config, 'labor_paint_m2') * regionalMult),
      notes: 'دهان بلاستك أو أكريليك قابل للغسل.',
    },

    // Phase 6: Openings & Metalwork
    {
      id: 'interior_doors',
      phase: 'openings',
      name: 'أبواب داخلية (خشب / WPC / تركي) مع الأطر والأقفال',
      unit: 'باب',
      quantity: isStructureOnly ? 0 : interiorDoors,
      unitPrice: Math.round(getRate(config, 'door_interior') * (isStructureOnly ? 1 : finishMatFactor)),
      laborTotal: isStructureOnly ? 0 : Math.round(interiorDoors * 35000 * regionalMult),
      notes: 'شامل التثبيت والفوم والسيلكون.',
    },
    {
      id: 'windows',
      phase: 'openings',
      name: 'شبابيك ألمنيوم دبل كلاس أو PVC عازلة للحرارة والغبار',
      unit: 'م²',
      quantity: isStructureOnly ? 0 : windowAreaM2,
      unitPrice: Math.round(getRate(config, 'window_alum_m2') * (isStructureOnly ? 1 : finishMatFactor)),
      laborTotal: isStructureOnly ? 0 : Math.round(windowAreaM2 * 18000 * regionalMult),
      notes: 'مع مشبك ذباب وسيلكون مانع للتسرب.',
    },
    {
      id: 'exterior_gates',
      phase: 'openings',
      name: 'باب كراج ومدخل خارجي حديد + محجر درج وتنظيف وتسليم',
      unit: 'مجموعة',
      quantity: isStructureOnly ? 0 : exteriorGates,
      unitPrice: Math.round(getRate(config, 'door_garage_main') * (isStructureOnly ? 1 : finishMatFactor)),
      laborTotal: isStructureOnly ? 0 : Math.round(650000 * regionalMult),
      notes: 'يشمل الحدادة والصبغ المقاوم للصدأ والتنظيف الختامي.',
    }
  );

  // Merge user overrides
  let overriddenCount = 0;
  const computedAuto: ComputedBoqItem[] = autoItems.map((item) => {
    const ov = config.boqOverrides[item.id];
    const isOverridden = Boolean(
      ov &&
        (ov.quantity !== undefined ||
          ov.unitPrice !== undefined ||
          ov.laborTotal !== undefined)
    );
    if (isOverridden) overriddenCount++;

    const quantity = ov?.quantity !== undefined ? ov.quantity : item.quantity;
    const unitPrice = ov?.unitPrice !== undefined ? ov.unitPrice : item.unitPrice;
    const laborTotal = ov?.laborTotal !== undefined ? ov.laborTotal : item.laborTotal;
    const materialTotal = Math.round(quantity * unitPrice);

    return {
      id: item.id,
      phase: item.phase,
      name: item.name,
      unit: item.unit,
      quantity,
      autoQuantity: item.quantity,
      unitPrice,
      autoUnitPrice: item.unitPrice,
      materialTotal,
      laborTotal: Math.round(laborTotal),
      autoLaborTotal: Math.round(item.laborTotal),
      total: materialTotal + Math.round(laborTotal),
      isCustom: false,
      isOverridden,
      notes: item.notes,
    };
  });

  // Add custom items
  const computedCustom: ComputedBoqItem[] = config.customItems.map((c) => {
    const materialTotal = Math.round(c.quantity * c.unitPrice);
    const laborTotal = Math.round(c.laborTotal);
    return {
      id: c.id,
      phase: c.phase,
      name: c.name,
      unit: c.unit,
      quantity: c.quantity,
      autoQuantity: c.quantity,
      unitPrice: c.unitPrice,
      autoUnitPrice: c.unitPrice,
      materialTotal,
      laborTotal,
      autoLaborTotal: laborTotal,
      total: materialTotal + laborTotal,
      isCustom: true,
      isOverridden: false,
      notes: c.notes ?? 'بند مضاف يدوياً',
    };
  });

  const allItems = [...computedAuto, ...computedCustom];
  const materialSubtotal = allItems.reduce((s, i) => s + i.materialTotal, 0);
  const laborSubtotal = allItems.reduce((s, i) => s + i.laborTotal, 0);
  const baseSubtotal = materialSubtotal + laborSubtotal;
  const contingencyAmount = Math.round(baseSubtotal * (config.contingencyPercent / 100));
  const supervisionAmount = Math.round(baseSubtotal * (config.supervisionPercent / 100));
  const grandTotalIqd = baseSubtotal + contingencyAmount + supervisionAmount;

  const phases: PhaseSummary[] = BOQ_PHASES.map((meta) => {
    const items = allItems.filter((i) => i.phase === meta.id);
    const mat = items.reduce((s, i) => s + i.materialTotal, 0);
    const lab = items.reduce((s, i) => s + i.laborTotal, 0);
    const total = mat + lab;
    return {
      id: meta.id,
      order: meta.order,
      title: meta.title,
      shortTitle: meta.shortTitle,
      materialTotal: mat,
      laborTotal: lab,
      total,
      sharePercent: baseSubtotal > 0 ? (total / baseSubtotal) * 100 : 0,
      items,
    };
  });

  // Estimate timeline based on built area & finishing tier
  const baseMonths = isStructureOnly
    ? 3 + config.floors * 1.2
    : 5 + config.floors * 2.2 + (totalBuiltArea > 320 ? 2 : 0) + (config.finishingTier === 'deluxe' ? 2 : 0);
  const estimatedMonths = Math.max(3, Math.round(baseMonths));

  return {
    plotArea,
    groundBuiltArea,
    upperBuiltArea,
    penthouseArea,
    totalBuiltArea,
    openArea,
    coverageRatio,
    perimeter,
    roomCounts: { bedrooms, bathrooms, kitchens, totalRooms },
    estimatedMonths,
    phases,
    allItems,
    materialSubtotal,
    laborSubtotal,
    baseSubtotal,
    contingencyAmount,
    supervisionAmount,
    grandTotalIqd,
    costPerSqmBuilt: totalBuiltArea > 0 ? grandTotalIqd / totalBuiltArea : 0,
    costPerSqmPlot: plotArea > 0 ? grandTotalIqd / plotArea : 0,
    governorateMultiplier: regionalMult,
    overriddenCount,
    customCount: computedCustom.length,
  };
}
