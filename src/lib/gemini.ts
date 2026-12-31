import { GoogleGenAI } from "@google/genai";
import type {
  GasEvent,
  GasAccountInfo,
  HomeDb,
  ParsedGasEventDraft,
  ParsedSectionEntryDraft,
  SectionKey,
  WagonRInsurance,
  WagonRInsuranceSummary,
} from "./types";

const PRIMARY_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_MODELS = [
  "gemini-3.1-flash-lite",
  "gemini-helium",
  "gemini-4-neon",
];

function getClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || "")
    .replace(/^["']|["']$/g, "")
    .trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in environment variables.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: 18000 },
  });
}

function parseJsonSafely<T>(raw: string): T {
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error("Gemini returned invalid JSON output.");
  }
}

async function generateWithFallback(
  parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  >,
  options?: { responseMimeType?: string; systemInstruction?: string },
): Promise<{ text: string; modelUsed: string }> {
  const ai = getClient();
  const modelsToTry = [PRIMARY_MODEL, ...FALLBACK_MODELS];
  let lastErr: unknown;

  for (const model of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [{ role: "user", parts }],
        config: {
          ...(options?.systemInstruction
            ? { systemInstruction: options.systemInstruction }
            : {}),
          ...(options?.responseMimeType
            ? { responseMimeType: options.responseMimeType }
            : {}),
        },
      });
      const text = response.text?.trim();
      if (text) {
        return { text, modelUsed: model };
      }
    } catch (err) {
      lastErr = err;
    }
  }

  const msg =
    lastErr instanceof Error ? lastErr.message : "Gemini request failed";
  throw new Error(`All Gemini models failed. Last error: ${msg}`);
}

export async function parseGasLogWithGemini(params: {
  rawText?: string;
  imageBase64?: string;
  imageMimeType?: string;
  contextDb: HomeDb;
}): Promise<{ draft: ParsedGasEventDraft; modelUsed: string }> {
  const today = new Date().toISOString().slice(0, 10);
  const prompt = `You are a utility log parser for Tower O, Flat 104, Shanti Vihar, Sector 95, Gurugram.
Account details:
- Provider: ${params.contextDb.gasAccount.provider}
- Customer: ${params.contextDb.gasAccount.customerName}
- BP No: ${params.contextDb.gasAccount.bpNumber}
- Meter No: ${params.contextDb.gasAccount.meterNumber} (${params.contextDb.gasAccount.meterModel})
- Tariff: ₹${params.contextDb.gasAccount.tariffPerScm}/SCM + ${params.contextDb.gasAccount.vatPercent}% VAT, min ${params.contextDb.gasAccount.minScmBiMonthly} SCM bi-monthly.

Analyze the provided image/PDF and/or pasted text.
Extract a single structured JSON object matching this exact shape (no markdown code fences, pure JSON):
{
  "date": "YYYY-MM-DD (default ${today} if not visible)",
  "time": "optional e.g. 11:49 AM",
  "category": "one of: recharge | invoice | bill_payment | sms_event | meter_reading | registration | note",
  "title": "short clear title",
  "source": "one of: HCG Portal / App | Secure Meters SMS | HCGDL SMS | Physical Meter | Manual / AI",
  "amount": number or null,
  "scmUsed": number or null,
  "meterReading": number or null,
  "balanceAfter": number or null,
  "utrnCode": "20-digit top-up code string or null",
  "a2aSynced": boolean or null,
  "invoiceNo": "string or null",
  "txnId": "string or null",
  "bankRef": "string or null",
  "dueDate": "YYYY-MM-DD or null",
  "notes": "clear 1-3 sentence explanation of all extracted details",
  "rawSms": "verbatim SMS text if visible, else null",
  "detectedPhysicalBalance": number or null,
  "detectedAppBalance": number or null,
  "confidenceNote": "brief note on what was read clearly vs estimated"
}

${params.rawText ? `User-pasted text / SMS:\n"""\n${params.rawText}\n"""` : "No extra text provided; rely on the attached file."}`;

  const parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  > = [{ text: prompt }];

  if (params.imageBase64 && params.imageMimeType) {
    parts.push({
      inlineData: {
        mimeType: params.imageMimeType,
        data: params.imageBase64,
      },
    });
  }

  const { text, modelUsed } = await generateWithFallback(parts, {
    responseMimeType: "application/json",
  });

  const draft = parseJsonSafely<ParsedGasEventDraft>(text);
  return { draft, modelUsed };
}

export async function parseSectionEntryWithGemini(params: {
  section: SectionKey;
  rawText?: string;
  files?: Array<{ base64: string; mimeType: string; name: string }>;
  contextDb: HomeDb;
}): Promise<{ draft: ParsedSectionEntryDraft; modelUsed: string }> {
  const today = new Date().toISOString().slice(0, 10);
  const fileCount = params.files?.length || 0;

  const existingSectionData =
    params.section === "wagonr"
      ? params.contextDb.wagonR
      : params.section === "house104"
        ? params.contextDb.houseSummary
        : params.section === "house102"
          ? params.contextDb.house102Summary
          : params.section === "appliances"
            ? {
                measurements: params.contextDb.measurements,
                appliancePurchases: params.contextDb.appliancePurchases,
              }
            : params.section === "gas"
              ? {
                  gasAccount: params.contextDb.gasAccount,
                  gasEvents: params.contextDb.gasEvents,
                }
              : {};

  const prompt = `You are a smart home & vehicle document parser for Tower O (Flats 104 & 102), Shanti Vihar, Sector 95, Gurugram (including Maruti Suzuki WagonR DL12CJ0818).
Target section: "${params.section}".

EXISTING ORIGINAL SUMMARY & RECORDS FOR THIS SECTION (DO NOT duplicate items already recorded here — ONLY extract what is NEW or UPDATED!):
${JSON.stringify(existingSectionData, null, 2)}

Analyze ALL ${fileCount > 0 ? `${fileCount} attached image/PDF file(s)` : "provided text"} and/or pasted notes.
1. Extract every important detail (dates, amounts, odometer KM, PUC/policy validity, invoice numbers, vendor names, measurements, etc.).
2. Compare against the EXISTING ORIGINAL SUMMARY above and populate "summaryUpdates" with ONLY NEW or CHANGED entries/fields so the original summary & chronological timeline get updated automatically!

Return a pure JSON object (no markdown code fences):
{
  "title": "short clear descriptive title",
  "date": "YYYY-MM-DD (default ${today} if not visible)",
  "amount": number or null,
  "notes": "clean, detailed itemized summary of all extracted info from the document(s)",
  "confidenceNote": "brief note on what was read clearly",
  "summaryUpdates": {
    "changesSummary": "1-2 sentences describing what NEW or UPDATED items will be merged into the original summary (or 'No changes needed to existing summary' if everything is already there)",
    "wagonRTimelineAdd": [
      {
        "date": "YYYY-MM-DD",
        "displayDate": "DD MMM YYYY",
        "category": "purchase | service | tyre | battery | insurance | rc | maintenance",
        "title": "concise event title (e.g. PUC Certificate Renewed / Service Bill)",
        "km": "optional e.g. 38200 KM",
        "amount": "optional e.g. ₹100",
        "details": "exact details extracted from the bill/PUC/receipt"
      }
    ],
    "wagonRInsurancesAdd": [
      {
        "label": "e.g. 4th Insurance",
        "provider": "insurer name",
        "period": "DD MMM YYYY – DD MMM YYYY",
        "premium": "₹...",
        "idv": "₹...",
        "active": true
      }
    ],
    "wagonRInsurancesUpdate": [
      {
        "id": "existing insurance id e.g. ins-3",
        "patch": { "provider": "ICICI Lombard", "premium": "₹2,586", "idv": "₹1.15 L", "period": "..." }
      }
    ],
    "wagonRPucUpdate": {
      "certificateNo": "if new/updated PUC",
      "issueDate": "DD MMM YYYY",
      "validUpto": "DD MMM YYYY",
      "centreName": "...",
      "pucCode": "...",
      "readingsSummary": "..."
    },
    "wagonRFields": {
      "boschValidUpto": "only if updated",
      "boschFirstServiceDate": "only if updated",
      "batterySummary": "only if updated",
      "rcValidUpto": "only if updated"
    },
    "measurementsAdd": [
      {
        "group": "appliances | furniture | vents",
        "label": "item name",
        "dimensions": "dimensions string",
        "notes": "optional"
      }
    ],
    "house102Fields": {},
    "houseSummaryFields": {},
    "gymUpdate": {},
    "neighboursAdd": [],
    "gasAccountFields": {},
    "gasEventsAdd": [],
    "aiSummaryContent": "only if admin asked to update the Gas AI summary text"
  }
}

Rules:
- Omit empty arrays/objects inside summaryUpdates if there is nothing new for that field.
- Never duplicate an event that is already present in EXISTING ORIGINAL SUMMARY (same date & same service/tyre/insurance/recharge). If a bill adds new details (like PUC validity, invoice number, exact KM, or new bill item) that are NOT in the original summary, add a clear new timeline entry or update the relevant field!

${params.rawText ? `Admin-provided text/note:\n"""\n${params.rawText}\n"""` : "No extra text provided; extract everything from the attached image/PDF file(s)."}`;

  const parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  > = [{ text: prompt }];

  if (params.files && params.files.length > 0) {
    for (const f of params.files) {
      parts.push({
        inlineData: {
          mimeType: f.mimeType,
          data: f.base64,
        },
      });
    }
  }

  const { text, modelUsed } = await generateWithFallback(parts, {
    responseMimeType: "application/json",
  });

  const draft = parseJsonSafely<ParsedSectionEntryDraft>(text);
  return { draft, modelUsed };
}

export interface AdminAiCommandPlan {
  explanation: string;
  addEvents?: Array<Omit<GasEvent, "id" | "createdAt" | "images">>;
  updateEvents?: Array<{ id: string; patch: Partial<GasEvent> }>;
  deleteEventIds?: string[];
  updateGasAccount?: Partial<GasAccountInfo>;
  updateSummaryContent?: string | null;
  setSummaryVisibleToFamily?: boolean | null;
}

export async function planAdminNaturalLanguageUpdate(
  instruction: string,
  db: HomeDb,
): Promise<{ plan: AdminAiCommandPlan; modelUsed: string }> {
  const today = new Date().toISOString().slice(0, 10);
  const prompt = `You are the Admin Natural-Language Database Controller for Tower O, Flats 104 & 102, Shanti Vihar, Sector 95, Gurugram.
Today's date is ${today}.

Current Home Database JSON:
${JSON.stringify({ gasAccount: db.gasAccount, gasEvents: db.gasEvents, aiSummary: db.aiSummary }, null, 2)}

The Admin gave this natural-language instruction:
"""
${instruction}
"""

Convert this instruction into a precise JSON mutation plan (no markdown code fences, pure JSON):
{
  "explanation": "Clear 1-2 sentence confirmation of exactly what was updated",
  "addEvents": [
    {
      "date": "YYYY-MM-DD",
      "time": "optional",
      "category": "recharge | invoice | bill_payment | sms_event | meter_reading | registration | note",
      "title": "clear title",
      "source": "HCG Portal / App | Secure Meters SMS | HCGDL SMS | Physical Meter | Manual / AI",
      "amount": number or undefined,
      "scmUsed": number or undefined,
      "meterReading": number or undefined,
      "balanceAfter": number or undefined,
      "utrnCode": "optional",
      "a2aSynced": boolean or undefined,
      "invoiceNo": "optional",
      "txnId": "optional",
      "bankRef": "optional",
      "dueDate": "optional",
      "notes": "clear notes"
    }
  ],
  "updateEvents": [
    {
      "id": "existing event id from gasEvents",
      "patch": { "title": "...", "notes": "...", "a2aSynced": true, "amount": 100 }
    }
  ],
  "deleteEventIds": ["existing event id if admin asked to delete"],
  "updateGasAccount": {
    "physicalMeterBalance": number,
    "physicalBalanceUpdatedAt": "string",
    "appBalance": number,
    "appBalanceUpdatedAt": "string"
  },
  "updateSummaryContent": "new markdown summary string ONLY if admin asked to update/rewrite the summary, else null",
  "setSummaryVisibleToFamily": true or false or null
}

Rules:
- Only include fields that are actually requested by the Admin. Omit empty arrays or null/unchanged fields.
- If the Admin logs a recharge or balance check and mentions a new physical meter balance or app balance, include updateGasAccount with the updated balance and timestamp.
- Keep all Rupee numbers accurate.`;

  const { text, modelUsed } = await generateWithFallback([{ text: prompt }], {
    responseMimeType: "application/json",
  });

  const plan = parseJsonSafely<AdminAiCommandPlan>(text);
  return { plan, modelUsed };
}

export async function generateMasterSummaryWithGemini(
  db: HomeDb,
): Promise<{ summary: string; modelUsed: string }> {
  const prompt = `You are generating a concise, family-friendly yet accurate status report for the residents of **${db.homeInfo.tower}, Flat ${db.homeInfo.flat}, ${db.homeInfo.society}, ${db.homeInfo.sector}, ${db.homeInfo.city}**.

Here is the complete HCG PNG Gas account & event history JSON:
${JSON.stringify({ gasAccount: db.gasAccount, gasEvents: db.gasEvents }, null, 2)}

Write a clear Markdown summary (using a heading, bullet points, bold numbers, and inline code for keypad codes \`077\` and \`A2A\`, max ~220 words) that covers:
1. **Current Balance Status**: Physical Liberty Gas 12 meter balance (check anytime by pressing \`077\`) vs HCG App balance, and whether any UTRN/\`A2A\` sync is pending.
2. **Spend & Usage Breakdown**: Total prepaid recharges, bill payments, separate one-time registration charge, and actual SCM used vs minimum-billing deductions (4 SCM bi-monthly rule at ₹${db.gasAccount.tariffPerScm}/SCM + ${db.gasAccount.vatPercent}% VAT).
3. **Recent Notable Events**: Latest recharge, invoices, or Secure Meters SMS alerts.
4. **Actionable Tip for Family**: Clear reminder on when to recharge next and how to press \`A2A\` on the meter keypad.

Keep tone warm, clear, and easy for parents/family to read.`;

  const { text, modelUsed } = await generateWithFallback([{ text: prompt }]);
  return { summary: text, modelUsed };
}

export async function askHomeAssistantWithGemini(
  question: string,
  db: HomeDb,
): Promise<{ answer: string; modelUsed: string }> {
  const prompt = `You are the helpful Home Utility Assistant for ${db.homeInfo.tower}, Flats 104 & 102, ${db.homeInfo.society}, ${db.homeInfo.sector}, ${db.homeInfo.city}.

Answer the user's question accurately using ONLY the home database below (which includes House O-104 summary, Gym details, Neighbours, House O-102 rental details, Appliances & Measurements, Daikin AC bills, HCG Gas logs, and all section notes). If drafting a support email to HCG (info@hcgonline.co.in / 1800-180-2605), include the exact BP Number, Meter Number, dates, invoice numbers, and Rupee math.

Home Database:
${JSON.stringify(db, null, 2)}

Question: ${question}`;

  const { text, modelUsed } = await generateWithFallback([{ text: prompt }]);
  return { answer: text, modelUsed };
}

export async function summarizeInsurancePolicyWithGemini(params: {
  insurance: WagonRInsurance;
  fileBase64?: string;
  fileMimeType?: string;
  rawText?: string;
}): Promise<{ summary: WagonRInsuranceSummary; modelUsed: string }> {
  const prompt = `You are an Indian motor insurance policy analyst. Analyze the attached actual car insurance policy document (PDF/image) and/or text for Maruti Suzuki WagonR (DL12CJ0818).

Known policy metadata:
- Label: ${params.insurance.label}
- Insurer: ${params.insurance.provider}
- Period: ${params.insurance.period}
- Premium: ${params.insurance.premium}
- IDV: ${params.insurance.idv}

Carefully inspect the ACTUAL policy schedule, coverages, add-ons, compulsory deductible, NCB, and exclusions in the document.
Return ONLY a valid pure JSON object (no markdown fences) matching this exact shape:
{
  "policyType": "Exact policy type, e.g. Comprehensive (Own Damage + Third Party) or Third-Party Liability Only or Standalone Own Damage or Zero-Dep Comprehensive",
  "policyNumber": "Exact policy number from the document or empty string if not visible",
  "addOns": ["List of exact add-ons actually purchased/included on this policy, e.g. PA Cover for Owner-Driver (₹15 Lakh), Zero Depreciation, Roadside Assistance — or empty array if none"],
  "covered": [
    "Clear concise bullet of what IS covered in this actual policy (4 to 7 bullets)"
  ],
  "notCovered": [
    "Clear concise bullet of what is NOT covered / key exclusions & missing add-ons based on this actual policy (4 to 7 bullets, e.g. explicitly mention if Zero Depreciation / Engine Protect / Consumables / RSA are NOT included)"
  ],
  "claimNotes": "Concise 1-3 sentences covering Compulsory Deductible (e.g. ₹1,000), NCB %, claim helpline/process, and any important endorsement/caveat."
}

${params.rawText ? `Additional policy text/notes:\n"""\n${params.rawText}\n"""` : ""}`;

  const parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  > = [{ text: prompt }];

  if (params.fileBase64 && params.fileMimeType) {
    parts.push({
      inlineData: {
        mimeType: params.fileMimeType,
        data: params.fileBase64,
      },
    });
  }

  const { text, modelUsed } = await generateWithFallback(parts, {
    responseMimeType: "application/json",
  });

  const parsed = parseJsonSafely<Partial<WagonRInsuranceSummary>>(text);
  const summary: WagonRInsuranceSummary = {
    policyType: (parsed.policyType || "Motor Insurance Policy").trim(),
    policyNumber: parsed.policyNumber?.trim() || undefined,
    addOns: Array.isArray(parsed.addOns)
      ? parsed.addOns.map((s) => String(s).trim()).filter(Boolean)
      : [],
    covered: Array.isArray(parsed.covered)
      ? parsed.covered.map((s) => String(s).trim()).filter(Boolean)
      : [],
    notCovered: Array.isArray(parsed.notCovered)
      ? parsed.notCovered.map((s) => String(s).trim()).filter(Boolean)
      : [],
    claimNotes: parsed.claimNotes?.trim() || undefined,
    updatedAt: new Date().toISOString().slice(0, 10),
  };

  return { summary, modelUsed };
}
