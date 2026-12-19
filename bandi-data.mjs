export const source = "https://methods-guards-backend.vercel.app/api/mur-bandi";
export const portal = "https://bandi.mur.gov.it/";
export const types = {
  "RTD-A": "RTD-A", "RTD-B": "RTD-B", "RTD-PNRR": "RTD-PNRR", "RTT": "RTT",
  "Contratto di ricerca": "Research contract",
  "Incarico di ricerca": "Research appointment",
  "Incarico post-doc": "Postdoctoral appointment",
};

function parseDeadline(value) {
  const match = /^(?:(\d{2})\/(\d{2})\/(\d{4})|(\d{4})-(\d{2})-(\d{2}))(?:\D+(\d{2}):(\d{2}))?/.exec(value);
  if (!match) return {};
  const [, day, month, year, isoYear, isoMonth, isoDay, hours, minutes] = match;
  const date = [year || isoYear, month || isoMonth, day || isoDay].join("-");
  return { date, time: hours ? hours + ":" + minutes : "" };
}

function officialUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && url.hostname === "bandi.mur.gov.it") return url.href;
  } catch {
    // A notice can have only the official search URL.
  }
  return "";
}

export function prepare(data) {
  if (!Array.isArray(data.items)) throw new Error("Missing MUR items");
  const groups = new Map();
  const normalized = (value) => value.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
  for (const raw of data.items) {
    const title = raw.title?.trim() || "";
    const institution = raw.institution?.trim() || "";
    const deadline = raw.deadline?.trim() || "";
    const { date, time } = parseDeadline(deadline);
    const key = officialUrl(raw.sourceUrl).includes("/id_job/") ? officialUrl(raw.sourceUrl) : JSON.stringify([normalized(title), normalized(institution), date ? date + "T" + time : normalized(deadline)]);
    if (!groups.has(key)) {
      groups.set(key, { key, title, institution, deadline, date, time, types: [], sectors: [], url: "" });
    }
    const item = groups.get(key);
    const sectors = raw.gsps?.match(/(?:14\/)?GSPS-\d{2}/gi) || [];
    item.sectors.push(...sectors.map((sector) => sector.toUpperCase().replace(/^GSPS/, "14/GSPS")));
    if (raw.type) item.types.push(raw.type);
    item.url ||= officialUrl(raw.sourceUrl) || officialUrl(raw.officialSearchUrl);
  }
  return [...groups.values()].map((item) => ({
    ...item,
    sectors: [...new Set(item.sectors)].sort(),
    types: [...new Set(item.types)],
    url: item.url || portal,
  })).sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999") || (a.time || "23:59").localeCompare(b.time || "23:59"));
}

export async function fetchCalls(timeoutMs = 8000) {
  const response = await fetch(source, { signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) throw new Error("MUR API HTTP " + response.status);
  const data = await response.json();
  if (!Array.isArray(data.items) || !Number.isFinite(Date.parse(data.updatedAt))) {
    throw new Error("Invalid MUR response");
  }
  if (data.sources?.length !== 56 || data.sources.some(s => !s.reachable || !Number.isInteger(s.expected) || s.expected !== s.found) ||
      data.sources.reduce((sum, s) => sum + s.found, 0) !== data.items.length) {
    throw new Error("Incomplete MUR results");
  }
  return data;
}
