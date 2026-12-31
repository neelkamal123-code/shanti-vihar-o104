const FULL_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTH_LOOKUP: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

export function ordinalDay(day: number): string {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

function buildOrdinal(day: number, monthIdx: number, year: number): string | null {
  if (
    Number.isNaN(day) ||
    Number.isNaN(monthIdx) ||
    Number.isNaN(year) ||
    day < 1 ||
    day > 31 ||
    monthIdx < 0 ||
    monthIdx > 11 ||
    year < 1900 ||
    year > 2200
  ) {
    return null;
  }
  return `${ordinalDay(day)} ${FULL_MONTHS[monthIdx]} ${year}`;
}

/**
 * Formats any ISO date (`2025-07-13`), DD/MM/YYYY (`18/10/2026`),
 * DD-MM-YYYY, or short/natural date (`08 Jun 2026`, `6 July 2014`)
 * — including ranges or text with embedded dates — into `"13th July 2025"` format.
 */
export function formatOrdinalDate(input?: string | null): string {
  if (!input) return "";
  let out = String(input).trim();
  if (!out) return "";

  // Strip ISO time suffix if standalone ISO timestamp (e.g. 2026-10-07T10:20:00.000Z)
  const isoTimestamp = out.match(/^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}/);
  if (isoTimestamp) {
    const formatted = buildOrdinal(
      parseInt(isoTimestamp[3], 10),
      parseInt(isoTimestamp[2], 10) - 1,
      parseInt(isoTimestamp[1], 10),
    );
    if (formatted) return formatted;
  }

  // 1. Replace ISO YYYY-MM-DD anywhere in string
  out = out.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, (match, y, m, d) => {
    return (
      buildOrdinal(parseInt(d, 10), parseInt(m, 10) - 1, parseInt(y, 10)) ||
      match
    );
  });

  // 2. Replace DD/MM/YYYY or DD-MM-YYYY anywhere in string
  out = out.replace(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/g, (match, d, m, y) => {
    return (
      buildOrdinal(parseInt(d, 10), parseInt(m, 10) - 1, parseInt(y, 10)) ||
      match
    );
  });

  // 3. Replace "6 July 2014", "08 Jun 2026", "12th Oct 2026", etc.
  out = out.replace(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{4})\b/gi,
    (match, d, mon, y) => {
      const mIdx = MONTH_LOOKUP[mon.toLowerCase()];
      if (mIdx === undefined) return match;
      return buildOrdinal(parseInt(d, 10), mIdx, parseInt(y, 10)) || match;
    },
  );

  return out;
}
