export type UserRole = "family" | "admin";

export type MediaCategory = "gas" | "electricity" | "appliances";

export type GasEventCategory =
  | "recharge"
  | "invoice"
  | "bill_payment"
  | "sms_event"
  | "meter_reading"
  | "registration"
  | "note";

export type GasEventSource =
  | "HCG Portal / App"
  | "Secure Meters SMS"
  | "HCGDL SMS"
  | "Physical Meter"
  | "Manual / AI";

export interface GasEvent {
  id: string;
  date: string; // YYYY-MM-DD
  time?: string;
  category: GasEventCategory;
  title: string;
  source: GasEventSource;
  amount?: number;
  scmUsed?: number;
  meterReading?: number;
  balanceAfter?: number;
  utrnCode?: string;
  a2aSynced?: boolean;
  invoiceNo?: string;
  txnId?: string;
  bankRef?: string;
  dueDate?: string;
  notes: string;
  rawSms?: string;
  images: string[];
  isCapitalCharge?: boolean;
  createdAt: string;
}

export interface MediaItem {
  id: string;
  category: MediaCategory;
  title: string;
  url: string;
  date: string;
  notes?: string;
  createdAt: string;
}

export interface GasAccountInfo {
  provider: string;
  customerName: string;
  bpNumber: string;
  meterNumber: string;
  meterModel: string;
  address: string;
  contactPhone: string;
  contactEmail: string;
  commissioningDate: string;
  tariffPerScm: number;
  vatPercent: number;
  minScmBiMonthly: number;
  portalUrl: string;
  supportPhone: string;
  supportEmails: string[];
  officeAddress: string;
  officeTimings: string;
  officeMapUrl: string;
  balanceCheckCode: string;
  syncRechargeCode: string;
  physicalMeterBalance: number;
  physicalBalanceUpdatedAt: string;
  appBalance: number;
  appBalanceUpdatedAt: string;
}

export interface AiSummaryState {
  content: string;
  visibleToFamily: boolean;
  lastGeneratedAt?: string;
  lastEditedAt?: string;
  editedByAdmin: boolean;
}

export interface HomeInfo {
  society: string;
  sector: string;
  city: string;
  pinCode: string;
  tower: string;
  flat: string;
  towersRange: string;
  biodataAppUrl: string;
}

export interface NeighbourEntry {
  id: string;
  flat: string;
  name: string;
  notes?: string;
}

export interface FlatProjectInfo {
  code: string;
  description: string;
}

export interface HouseSummaryInfo {
  totalArea: string;
  extraDimensions: string[];
  commonArea: string;
  carpetWithBalcony: string;
  carpetWithoutBalcony: string;
  carParking: string;
  twoWheelerParking: string;
  room01Size: string;
  viharaClubWifi: string;
  maintenanceMonthly: string;
  billsSiteUrl: string;
  neighbours: NeighbourEntry[];
  flatProjects: FlatProjectInfo[];
}

export interface MeasurementEntry {
  id: string;
  group: "appliances" | "furniture" | "vents";
  label: string;
  dimensions: string;
  notes?: string;
}

export interface AppliancePurchase {
  id: string;
  brand: string;
  model: string;
  specs: string;
  quantity: number;
  dimensions: string;
  vendor: string;
  invoiceNo: string;
  purchaseDate: string;
  deliveryDate: string;
  unitPrice: number;
  grandTotal: number;
  paymentNotes: string;
  installationDate: string;
  installers: string;
  installationBreakdown: { item: string; amount: number }[];
  installationTotal: number;
  notes: string;
  images: string[];
}

export interface HomeDb {
  homeInfo: HomeInfo;
  houseSummary: HouseSummaryInfo;
  measurements: MeasurementEntry[];
  appliancePurchases: AppliancePurchase[];
  gasAccount: GasAccountInfo;
  gasEvents: GasEvent[];
  mediaItems: MediaItem[];
  aiSummary: AiSummaryState;
}

export interface VaultItem {
  id: string;
  label: string;
  category: "gas" | "electricity" | "internet" | "society" | "other";
  url?: string;
  username: string;
  secret: string;
  notes?: string;
  updatedAt: string;
}

export interface ParsedGasEventDraft {
  date: string;
  time?: string;
  category: GasEventCategory;
  title: string;
  source: GasEventSource;
  amount?: number | null;
  scmUsed?: number | null;
  meterReading?: number | null;
  balanceAfter?: number | null;
  utrnCode?: string | null;
  a2aSynced?: boolean | null;
  invoiceNo?: string | null;
  txnId?: string | null;
  bankRef?: string | null;
  dueDate?: string | null;
  notes: string;
  rawSms?: string | null;
  detectedPhysicalBalance?: number | null;
  detectedAppBalance?: number | null;
  confidenceNote?: string;
}
