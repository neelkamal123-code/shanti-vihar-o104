export type UserRole = "family" | "admin";

export type MediaCategory =
  | "o104"
  | "o102"
  | "gas"
  | "electricity"
  | "appliances"
  | "wagonr";

export type O104RoomTag =
  | "room1"
  | "room2"
  | "drawing_room"
  | "balconies"
  | "kitchen"
  | "bathrooms"
  | "gym_society"
  | "misc"
  | "bills"
  | "car_images";

export type SectionKey =
  | "house104"
  | "house102"
  | "gas"
  | "appliances"
  | "electricity"
  | "wagonr"
  | "other";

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
  roomTag?: O104RoomTag;
  title: string;
  url: string;
  mimeType?: string;
  date: string;
  notes?: string;
  createdAt: string;
}

export interface SectionAttachment {
  url: string;
  name: string;
  mimeType: string;
}

export interface SectionEntry {
  id: string;
  section: SectionKey;
  title: string;
  date: string;
  amount?: number;
  notes: string;
  attachments: SectionAttachment[];
  parsedByAi?: boolean;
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
  copyAddress: string;
  towersRange: string;
  biodataAppUrl: string;
  portfolioAppUrl: string;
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

export interface GymFeeRow {
  memberType: string;
  monthly: string;
  quarterly: string;
  halfYearly: string;
  yearly: string;
}

export interface GymDetailsInfo {
  centreName: string;
  location: string;
  passId: string;
  memberName: string;
  age: number;
  flatNo: string;
  category: string;
  validFrom: string;
  validTo: string;
  issuedDate: string;
  offerHeading: string;
  offerNote: string;
  fees: GymFeeRow[];
  images: string[];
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
  gym: GymDetailsInfo;
  neighbours: NeighbourEntry[];
  flatProjects: FlatProjectInfo[];
}

export interface House102SummaryInfo {
  flatLabel: string;
  status: string;
  shiftedDate: string;
  monthlyRent: string;
  payTo: string;
  paymentWindow: string;
  notes: string;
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

export interface WagonRInsurance {
  id: string;
  label: string;
  provider: string;
  period: string;
  premium: string;
  idv: string;
  active?: boolean;
  documentUrl?: string;
  documentName?: string;
  documentMimeType?: string;
}

export interface WagonRPucInfo {
  certificateNo: string;
  issueDate: string;
  validUpto: string;
  emissionNorms: string;
  fuel: string;
  manufacturing: string;
  pucCode: string;
  centreName: string;
  readingsSummary: string;
  imageUrl?: string;
}

export interface WagonRTimelineEvent {
  id: string;
  date: string;
  displayDate: string;
  category:
    | "purchase"
    | "service"
    | "tyre"
    | "battery"
    | "insurance"
    | "puc"
    | "rc"
    | "maintenance";
  title: string;
  km?: string;
  amount?: string;
  details: string;
  linkUrl?: string;
  linkLabel?: string;
}

export interface WagonRSummaryInfo {
  regNo: string;
  model: string;
  chassisNo: string;
  engineNo: string;
  purchaseDate: string;
  purchasePrice: string;
  purchaseKm: string;
  purchasedFrom: string;
  rcRegDate: string;
  rcValidUpto: string;
  boschName: string;
  boschLocation: string;
  boschUrl: string;
  boschMembershipNo: string;
  boschMembershipStart: string;
  boschFirstServiceDate: string;
  boschValidUpto: string;
  batterySummary: string;
  tyreWarrantyNotes: string[];
  prePurchaseHistoryPdfUrl?: string;
  prePurchaseHistoryPdfName?: string;
  puc: WagonRPucInfo;
  insurances: WagonRInsurance[];
  timeline: WagonRTimelineEvent[];
}

export interface HomeDb {
  homeInfo: HomeInfo;
  houseSummary: HouseSummaryInfo;
  house102Summary: House102SummaryInfo;
  wagonR: WagonRSummaryInfo;
  measurements: MeasurementEntry[];
  appliancePurchases: AppliancePurchase[];
  gasAccount: GasAccountInfo;
  gasEvents: GasEvent[];
  sectionEntries: SectionEntry[];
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

export interface SectionSummaryUpdates {
  changesSummary?: string;
  wagonRTimelineAdd?: Array<Omit<WagonRTimelineEvent, "id">>;
  wagonRInsurancesAdd?: Array<Omit<WagonRInsurance, "id">>;
  wagonRInsurancesUpdate?: Array<{
    id: string;
    patch: Partial<Omit<WagonRInsurance, "id">>;
  }>;
  wagonRPucUpdate?: Partial<WagonRPucInfo>;
  wagonRFields?: Partial<
    Pick<
      WagonRSummaryInfo,
      | "boschValidUpto"
      | "boschFirstServiceDate"
      | "boschMembershipNo"
      | "batterySummary"
      | "rcValidUpto"
      | "purchaseKm"
    >
  >;
  measurementsAdd?: Array<Omit<MeasurementEntry, "id">>;
  house102Fields?: Partial<House102SummaryInfo>;
  houseSummaryFields?: Partial<
    Pick<
      HouseSummaryInfo,
      | "maintenanceMonthly"
      | "viharaClubWifi"
      | "carParking"
      | "twoWheelerParking"
      | "room01Size"
    >
  >;
  gymUpdate?: Partial<GymDetailsInfo>;
  neighboursAdd?: Array<Omit<NeighbourEntry, "id">>;
  gasAccountFields?: Partial<
    Pick<
      GasAccountInfo,
      | "physicalMeterBalance"
      | "physicalBalanceUpdatedAt"
      | "appBalance"
      | "appBalanceUpdatedAt"
    >
  >;
  gasEventsAdd?: Array<Omit<GasEvent, "id" | "createdAt" | "images">>;
  aiSummaryContent?: string;
}

export interface ParsedSectionEntryDraft {
  title: string;
  date: string;
  amount?: number | null;
  notes: string;
  confidenceNote?: string;
  summaryUpdates?: SectionSummaryUpdates | null;
}
