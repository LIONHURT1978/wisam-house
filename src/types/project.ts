export type AppTab = 'overview' | 'designer' | 'calculator' | 'guide' | 'about';

export type CurrencyMode = 'IQD' | 'USD';

export type FinishingTier = 'structure' | 'economic' | 'standard' | 'deluxe';

export type WallMaterialType = 'republic_brick' | 'thermostone' | 'concrete_block';

export type FoundationType = 'raft' | 'strip' | 'isolated';

export type RoomType =
  | 'reception'
  | 'living'
  | 'kitchen'
  | 'bedroom'
  | 'master_bedroom'
  | 'bathroom'
  | 'garage'
  | 'garden'
  | 'lightwell'
  | 'stairs'
  | 'balcony'
  | 'storage';

export interface Room {
  id: string;
  name: string;
  type: RoomType;
  floor: number; // 0 = ground, 1 = first, 2 = roof/penthouse (بيتونة)
  x: number; // meters from right/origin edge
  y: number; // meters from top (street edge)
  width: number; // meters
  height: number; // meters (depth)
}

export interface GovernorateInfo {
  id: string;
  name: string;
  region: string;
  costMultiplier: number; // regional logistics/labor multiplier
  soilNote: string;
}

export interface MaterialRate {
  id: string;
  category: 'structure' | 'masonry' | 'mep' | 'finishing' | 'labor';
  name: string;
  unit: string;
  defaultPrice: number; // IQD
  description: string;
}

export type BoqPhaseId =
  | 'foundation'
  | 'masonry'
  | 'plumbing'
  | 'electrical'
  | 'finishing'
  | 'openings';

export interface BoqItemOverride {
  quantity?: number;
  unitPrice?: number;
  laborTotal?: number;
}

export interface CustomBoqItem {
  id: string;
  phase: BoqPhaseId;
  name: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  laborTotal: number;
  notes?: string;
}

export interface ComputedBoqItem {
  id: string;
  phase: BoqPhaseId;
  name: string;
  unit: string;
  quantity: number;
  autoQuantity: number;
  unitPrice: number; // material cost per unit (IQD)
  autoUnitPrice: number;
  materialTotal: number;
  laborTotal: number;
  autoLaborTotal: number;
  total: number;
  isCustom: boolean;
  isOverridden: boolean;
  notes: string;
}

export interface PhaseSummary {
  id: BoqPhaseId;
  order: number;
  title: string;
  shortTitle: string;
  materialTotal: number;
  laborTotal: number;
  total: number;
  sharePercent: number;
  items: ComputedBoqItem[];
}

export interface ProjectConfig {
  id: string;
  name: string;
  governorateId: string;
  plotWidth: number; // meters (الواجهة)
  plotLength: number; // meters (النزال)
  floors: number; // 1, 2, or 3 (where 3 represents 2 + penthouse/بيتونة or 3 full floors)
  hasPenthouse: boolean;
  finishingTier: FinishingTier;
  wallMaterial: WallMaterialType;
  foundationType: FoundationType;
  ceilingHeight: number; // meters (e.g., 3.2, 3.5)
  exchangeRate: number; // IQD per 1 USD (e.g., 1500)
  contingencyPercent: number; // 0 - 25%
  supervisionPercent: number; // 0 - 15%
  rooms: Room[];
  materialRates: Record<string, number>; // overridden material/labor unit prices
  boqOverrides: Record<string, BoqItemOverride>;
  customItems: CustomBoqItem[];
  checkedGuideTasks: string[];
  updatedAt: string;
}

export interface HouseTemplate {
  id: string;
  title: string;
  subtitle: string;
  governorateId: string;
  plotWidth: number;
  plotLength: number;
  floors: number;
  hasPenthouse: boolean;
  finishingTier: FinishingTier;
  wallMaterial: WallMaterialType;
  foundationType: FoundationType;
  imagePath: string;
  styleTag: string;
  bedrooms: number;
  bathrooms: number;
  description: string;
  rooms: Room[];
}

export interface ConstructionStage {
  id: string;
  order: number;
  title: string;
  durationRange: string;
  linkedPhase?: BoqPhaseId;
  summary: string;
  howToSteps: string[];
  inspectionTips: string[];
  commonMistakes: string[];
  keyMaterials: string[];
  checklist: { id: string; label: string }[];
}

export interface SavedProjectSummary {
  id: string;
  name: string;
  plotArea: number;
  totalCostIqd: number;
  governorateId: string;
  updatedAt: string;
  config: ProjectConfig;
}
