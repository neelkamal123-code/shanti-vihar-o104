import type { HomeDb } from "./types";
import { formatOrdinalDate } from "./date-format";
import { lowestGeyserPrice } from "./geyser-defaults";

export type SearchTargetTab =
  | "house"
  | "house102"
  | "gas"
  | "electricity"
  | "appliances"
  | "wagonr"
  | "media"
  | "vault";

export interface GlobalSearchHit {
  id: string;
  section: string;
  title: string;
  subtitle: string;
  tab: SearchTargetTab;
  appliancesView?: "overview" | "details" | "electrical";
  imageUrl?: string;
}

interface SearchDoc extends GlobalSearchHit {
  haystack: string;
}

function withDates(raw?: string | null): string {
  if (!raw) return "";
  const formatted = formatOrdinalDate(raw);
  return formatted && formatted !== raw ? `${raw} ${formatted}` : raw;
}

function matchesAllTokens(haystack: string, tokens: string[]): boolean {
  const lower = haystack.toLowerCase();
  return tokens.every((t) => lower.includes(t));
}

export function runGlobalSearch(db: HomeDb, rawQuery: string): GlobalSearchHit[] {
  const tokens = rawQuery
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return [];

  const docs: SearchDoc[] = [];

  // 1. House O-104 Summary
  const hs = db.houseSummary;
  const hi = db.homeInfo;
  docs.push({
    id: "o104-overview",
    section: "O-104",
    title: `O-104 ${hi.society} — Area, Parking, Wi-Fi & Maintenance`,
    subtitle: `Area ${hs.totalArea} • Car ${hs.carParking} • 2W ${hs.twoWheelerParking} • ${hs.maintenanceMonthly} • Wi-Fi ${hs.viharaClubWifi}`,
    tab: "house",
    haystack: [
      hi.society,
      hi.sector,
      hi.city,
      hi.pinCode,
      hi.tower,
      hi.flat,
      hi.copyAddress,
      hi.towersRange,
      hs.totalArea,
      hs.commonArea,
      hs.carpetWithBalcony,
      hs.carpetWithoutBalcony,
      hs.carParking,
      hs.twoWheelerParking,
      hs.room01Size,
      hs.viharaClubWifi,
      hs.maintenanceMonthly,
      hs.billsSiteUrl,
      ...hs.extraDimensions,
      "o-104 house 104 parking wifi maintenance liberty carpet area balcony",
    ].join(" "),
  });

  // Gym details & timings & fee structure
  const gym = hs.gym;
  docs.push({
    id: "o104-gym",
    section: "House O-104",
    title: `${gym.centreName} — Pass ${gym.passId} & Timings`,
    subtitle: `Morning: ${gym.morningTimings || "6:00 AM – 10:00 AM"} • Evening: ${gym.eveningTimings || "5:00 PM – 9:00 PM"} • Valid ${formatOrdinalDate(gym.validFrom)} – ${formatOrdinalDate(gym.validTo)}`,
    tab: "house",
    haystack: [
      gym.centreName,
      gym.location,
      gym.passId,
      gym.memberName,
      gym.flatNo,
      gym.category,
      withDates(gym.validFrom),
      withDates(gym.validTo),
      withDates(gym.issuedDate),
      gym.morningTimings || "6:00 AM – 10:00 AM 6-10",
      gym.eveningTimings || "5:00 PM – 9:00 PM 5-9",
      gym.weeklyOff || "Friday Off Closed",
      gym.offerHeading,
      gym.offerNote,
      ...gym.fees.map(
        (f) => `${f.memberType} ${f.monthly} ${f.quarterly} ${f.halfYearly} ${f.yearly}`,
      ),
      "gym fitness centre timings morning evening pass fees owner tenant guest",
    ].join(" "),
  });

  // Neighbours
  for (const nb of hs.neighbours) {
    docs.push({
      id: `nb-${nb.id}`,
      section: "House O-104",
      title: `${nb.name} (${nb.flat})`,
      subtitle: nb.notes || "Known Neighbour",
      tab: "house",
      haystack: `${nb.name} ${nb.flat} ${nb.notes || ""} neighbour neighbor`,
    });
  }

  // Flat projects
  for (const fp of hs.flatProjects) {
    docs.push({
      id: `fp-${fp.code}`,
      section: "House O-104",
      title: `Society Project ${fp.code} — ${fp.description}`,
      subtitle: `${hi.society} (${hi.towersRange})`,
      tab: "house",
      haystack: `${fp.code} ${fp.description} society flat project`,
    });
  }

  // 2. House O-102
  const h102 = db.house102Summary;
  docs.push({
    id: "o102-main",
    section: "O-102",
    title: `O-102 Rent (${h102.monthlyRent}) — ${h102.payTo}`,
    subtitle: `Shifted ${formatOrdinalDate(h102.shiftedDate)} • ${h102.paymentWindow}`,
    tab: "house102",
    haystack: [
      h102.flatLabel,
      h102.status,
      withDates(h102.shiftedDate),
      h102.monthlyRent,
      h102.payTo,
      h102.paymentWindow,
      h102.notes,
      "o-102 house 102 rent temporary residence",
    ].join(" "),
  });

  // 3. Gas Account & Events
  const ga = db.gasAccount;
  docs.push({
    id: "gas-account",
    section: "Gas (HCG)",
    title: `${ga.provider} — BP ${ga.bpNumber} • Meter ${ga.meterNumber}`,
    subtitle: `Meter Bal ₹${ga.physicalMeterBalance.toFixed(2)} • App Bal ₹${ga.appBalance.toFixed(2)} • Tariff ₹${ga.tariffPerScm}/SCM`,
    tab: "gas",
    haystack: [
      ga.provider,
      ga.customerName,
      ga.bpNumber,
      ga.meterNumber,
      ga.meterModel,
      ga.address,
      ga.contactPhone,
      ga.contactEmail,
      withDates(ga.commissioningDate),
      ga.tariffPerScm,
      ga.supportPhone,
      ...ga.supportEmails,
      ga.officeAddress,
      ga.officeTimings,
      ga.balanceCheckCode,
      ga.syncRechargeCode,
      ga.physicalMeterBalance,
      withDates(ga.physicalBalanceUpdatedAt),
      ga.appBalance,
      withDates(ga.appBalanceUpdatedAt),
      "gas hcg png prepaid meter 077 a2a",
    ].join(" "),
  });

  for (const ev of db.gasEvents) {
    docs.push({
      id: `gas-${ev.id}`,
      section: "Gas (HCG)",
      title: ev.title,
      subtitle: `${formatOrdinalDate(ev.date)}${ev.amount != null ? ` • ₹${ev.amount}` : ""}${ev.utrnCode ? ` • UTRN ${ev.utrnCode}` : ""}`,
      tab: "gas",
      haystack: [
        ev.title,
        withDates(ev.date),
        ev.time,
        ev.category,
        ev.source,
        ev.amount,
        ev.scmUsed,
        ev.meterReading,
        ev.balanceAfter,
        ev.utrnCode,
        ev.invoiceNo,
        ev.txnId,
        ev.bankRef,
        withDates(ev.dueDate),
        ev.notes,
        ev.rawSms,
      ]
        .filter((v) => v !== undefined && v !== null)
        .join(" "),
    });
  }

  // 4. Appliances, Measurements & 3L Geyser Explorer
  for (const m of db.measurements) {
    docs.push({
      id: `m-${m.id}`,
      section: "Appliances & Sizes",
      title: m.label,
      subtitle: `${m.dimensions}${m.notes ? ` • ${m.notes}` : ""}`,
      tab: "appliances",
      appliancesView: "overview",
      haystack: `${m.group} ${m.label} ${m.dimensions} ${m.notes || ""} measurement size`,
    });
  }

  for (const ap of db.appliancePurchases) {
    docs.push({
      id: `ap-${ap.id}`,
      section: "Appliances & Sizes",
      title: `${ap.brand} ${ap.model} (×${ap.quantity})`,
      subtitle: `₹${ap.grandTotal.toLocaleString("en-IN")} + ₹${ap.installationTotal.toLocaleString("en-IN")} install • ${formatOrdinalDate(ap.purchaseDate)}`,
      tab: "appliances",
      appliancesView: "overview",
      haystack: [
        ap.brand,
        ap.model,
        ap.specs,
        ap.dimensions,
        ap.vendor,
        ap.invoiceNo,
        withDates(ap.purchaseDate),
        withDates(ap.deliveryDate),
        withDates(ap.installationDate),
        ap.unitPrice,
        ap.grandTotal,
        ap.paymentNotes,
        ap.installers,
        ap.notes,
        ...ap.installationBreakdown.map((b) => `${b.item} ${b.amount}`),
      ].join(" "),
    });
  }

  for (const g of db.geyserModels || []) {
    const lp = lowestGeyserPrice(g);
    docs.push({
      id: `geyser-${g.id}`,
      section: "Geyser Explorer",
      title: `${g.brand} ${g.model} (${g.ipx})`,
      subtitle: `${g.w.toFixed(2)}"×${g.d.toFixed(2)}"×${g.h.toFixed(2)}" • ${g.pressure} • ${lp ? `₹${lp.toLocaleString("en-IN")}` : "—"}`,
      tab: "appliances",
      appliancesView: "details",
      haystack: [
        g.brand,
        g.model,
        g.sku,
        g.watts,
        g.pressure,
        g.ipx,
        g.body,
        g.thermostat,
        g.kit,
        g.warranty,
        g.tank,
        g.element,
        g.safety,
        g.notes,
        `${g.w} ${g.d} ${g.h}`,
        ...(g.prices || []).map((p) => `${p.retailer} ${p.price} ${withDates(p.date)}`),
        "geyser 3l instant water heater",
      ].join(" "),
    });
  }

  for (const room of db.electricalLayout || []) {
    for (const item of room.items || []) {
      docs.push({
        id: `elec-${room.id}-${item.id}`,
        section: "Electrical Layout",
        title: `${room.name}: ${item.title}${item.moduleSize ? ` (${item.moduleSize})` : ""}`,
        subtitle: [
          item.locationTag,
          item.heightNote,
          item.instructionText,
          ...(item.switches || []).map((s) => `S${s.number}: ${s.label}`),
        ]
          .filter(Boolean)
          .join(" • ")
          .slice(0, 140),
        tab: "appliances",
        appliancesView: "electrical",
        haystack: [
          room.name,
          room.subtitle,
          item.itemNumber,
          item.title,
          item.locationTag,
          item.moduleSize,
          item.moduleBreakdown,
          item.heightNote,
          item.instructionText,
          ...(item.switches || []).map((s) => `switch ${s.number} ${s.label}`),
          "electrical layout switchboard board socket switch regulator module",
        ]
          .filter(Boolean)
          .join(" "),
      });
    }
  }

  // 5. Car — WagonR (Main, Specs, PUC, Insurances, Bosch/Battery/Tyres, Timeline)
  const car = db.wagonR;
  const sp = car.specs;
  docs.push({
    id: "wr-main",
    section: "Car — WagonR",
    title: `WagonR ${car.regNo} (${sp?.variant || "VXI 1L P"}) — Specs & RC`,
    subtitle: `${sp?.power || "66 bhp"} • ${sp?.cubicCapacity || "998 cc"} • ${sp?.topSpeed || "152 kmph"} • ${sp?.registrationAuthority || "Vasant Vihar"} • RC upto ${formatOrdinalDate(car.rcValidUpto)}`,
    tab: "wagonr",
    haystack: [
      car.regNo,
      car.model,
      car.chassisNo,
      car.engineNo,
      withDates(car.purchaseDate),
      car.purchasePrice,
      car.purchaseKm,
      car.purchasedFrom,
      withDates(car.rcRegDate),
      withDates(car.rcValidUpto),
      car.rcDocName,
      car.licenseDocName,
      car.prePurchaseHistoryPdfName,
      sp?.variant,
      sp?.power,
      sp?.topSpeed,
      sp?.cubicCapacity,
      sp?.cylinders,
      sp?.seatingCapacity,
      sp?.unladenWeight,
      sp?.vehicleClass,
      sp?.emissionNorm,
      sp?.registrationAuthority,
      "wagonr car specs rc license cylinder cylinders seats lmv bs4 bs 4 vasant vihar power bhp cc kmph unladen weight",
    ]
      .filter(Boolean)
      .join(" "),
  });

  docs.push({
    id: "wr-puc",
    section: "Car — WagonR",
    title: `WagonR PUC (${car.puc.certificateNo})`,
    subtitle: `Issued ${formatOrdinalDate(car.puc.issueDate)} • Valid upto ${formatOrdinalDate(car.puc.validUpto)} • ${car.puc.centreName}`,
    tab: "wagonr",
    haystack: [
      car.puc.certificateNo,
      withDates(car.puc.issueDate),
      withDates(car.puc.validUpto),
      car.puc.emissionNorms,
      car.puc.fuel,
      car.puc.pucCode,
      car.puc.centreName,
      car.puc.readingsSummary,
      "puc pollution certificate wagonr",
    ].join(" "),
  });

  docs.push({
    id: "wr-bosch-battery-tyre",
    section: "Car — WagonR",
    title: `WagonR Bosch (#${car.boschMembershipNo}), Battery & Tyre Warranty`,
    subtitle: `${formatOrdinalDate(car.batterySummary)} • Bosch valid upto ${formatOrdinalDate(car.boschValidUpto)}`,
    tab: "wagonr",
    haystack: [
      car.boschName,
      car.boschLocation,
      car.boschMembershipNo,
      withDates(car.boschMembershipStart),
      withDates(car.boschFirstServiceDate),
      withDates(car.boschValidUpto),
      withDates(car.batterySummary),
      ...car.tyreWarrantyNotes,
      "bosch service amaron battery apollo tyre warranty wagonr",
    ].join(" "),
  });

  for (const ins of car.insurances) {
    docs.push({
      id: `wr-ins-${ins.id}`,
      section: "Car — WagonR",
      title: `WagonR Insurance: ${ins.label} (${ins.provider})`,
      subtitle: `${formatOrdinalDate(ins.period)} • Premium ${ins.premium} • IDV ${ins.idv}`,
      tab: "wagonr",
      haystack: [
        ins.label,
        ins.provider,
        withDates(ins.period),
        ins.premium,
        ins.idv,
        ins.documentName,
        ins.active ? "active" : "",
        ins.summary?.policyType,
        ins.summary?.policyNumber,
        ...(ins.summary?.addOns || []),
        ...(ins.summary?.covered || []),
        ...(ins.summary?.notCovered || []),
        ins.summary?.claimNotes,
        "insurance policy wagonr",
      ]
        .filter(Boolean)
        .join(" "),
    });
  }

  for (const ev of car.timeline) {
    docs.push({
      id: `wr-${ev.id}`,
      section: "Car — WagonR",
      title: ev.title,
      subtitle: `${formatOrdinalDate(ev.displayDate || ev.date)}${ev.km ? ` • ${ev.km}` : ""}${ev.amount ? ` • ${ev.amount}` : ""}`,
      tab: "wagonr",
      haystack: [
        ev.title,
        ev.category,
        withDates(ev.date),
        withDates(ev.displayDate),
        ev.km,
        ev.amount,
        ev.details,
        ev.linkLabel,
        "wagonr timeline history",
      ]
        .filter(Boolean)
        .join(" "),
    });
  }

  // 6. Electricity Meter
  const el = db.electricitySummary;
  if (el) {
    docs.push({
      id: "elec-main",
      section: "Electricity",
      title: el.title,
      subtitle: `${el.portalName} • ${el.details.map((d) => `${d.label}: ${d.value}`).join(" • ")}`,
      tab: "electricity",
      haystack: [
        el.title,
        el.subtitle,
        el.portalName,
        el.portalUrl,
        el.notes,
        ...el.details.map((d) => `${d.label} ${d.value}`),
        "electricity meter bill liberty online",
      ].join(" "),
    });
  }

  // 7. Media & Proofs
  for (const m of db.mediaItems) {
    docs.push({
      id: `med-${m.id}`,
      section: "Media & Proofs",
      title: m.title,
      subtitle: `${formatOrdinalDate(m.date)} • ${m.category.toUpperCase()}${m.roomTag ? ` / ${m.roomTag}` : ""}`,
      tab: "media",
      imageUrl: m.mimeType === "application/pdf" ? undefined : m.url,
      haystack: [
        m.title,
        withDates(m.date),
        m.category,
        m.roomTag,
        m.notes,
        m.mimeType,
        "media photo image pdf bill proof",
      ]
        .filter(Boolean)
        .join(" "),
    });
  }

  // 8. Section Entries
  for (const se of db.sectionEntries) {
    const targetTab: SearchTargetTab =
      se.section === "house104"
        ? "house"
        : se.section === "house102"
          ? "house102"
          : se.section === "gas"
            ? "gas"
            : se.section === "appliances"
              ? "appliances"
              : se.section === "wagonr"
                ? "wagonr"
                : "electricity";
    docs.push({
      id: `se-${se.id}`,
      section: `${se.section.toUpperCase()} Note`,
      title: se.title,
      subtitle: `${formatOrdinalDate(se.date)}${se.amount != null ? ` • ₹${se.amount}` : ""}`,
      tab: targetTab,
      haystack: [
        se.section,
        se.title,
        withDates(se.date),
        se.amount,
        se.notes,
        ...(se.attachments || []).map((a) => a.name),
      ]
        .filter((v) => v !== undefined && v !== null)
        .join(" "),
    });
  }

  return docs
    .filter((d) => matchesAllTokens(d.haystack, tokens))
    .slice(0, 30)
    .map(({ haystack: _h, ...hit }) => hit);
}
