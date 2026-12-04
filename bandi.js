import { fetchCalls, prepare, types } from "./bandi-data.mjs";

// TODO: Set the public POST endpoint for the chosen newsletter provider.
const NEWSLETTER_ENDPOINT = "";

const newsletterTemplate = document.querySelector("#bandi-newsletter-template");
if (newsletterTemplate && NEWSLETTER_ENDPOINT.trim()) {
  const newsletter = newsletterTemplate.content.querySelector("#bandi-newsletter");
  newsletter.action = NEWSLETTER_ENDPOINT.trim();
  newsletter.querySelector("fieldset").disabled = false;
  newsletterTemplate.replaceWith(newsletterTemplate.content);
}

const en = document.documentElement.lang === "en";
const t = (it, eng) => en ? eng : it;
const status = document.querySelector("#mur-status");
const list = document.querySelector("#mur-bandi-list");
const typeFilter = document.querySelector("#bandi-type");
const sectorFilter = document.querySelector("#bandi-sector");
const day = 86400000;
const today = Date.parse(new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(new Date()));
const typeLabel = (type) => en ? types[type] || type : type;
const dateLabel = (value) => new Intl.DateTimeFormat(t("it-IT", "en-GB"), {
  dateStyle: "long", timeZone: "Europe/Rome",
}).format(new Date(value));

function element(tag, value, className) {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  return node;
}

function renderCall(item) {
  const card = element("article", "", "mur-bando");
  const labels = element("div", "", "mur-bando-top");
  labels.append(...item.types.map((type) => element("span", typeLabel(type), "mur-bando-type")));
  labels.append(...item.sectors.map((sector) => element("span", sector, "mur-bando-gsps")));
  if (item.date && Date.parse(item.date) >= today && Date.parse(item.date) <= today + 7 * day) {
    card.dataset.urgent = "";
    labels.append(element("span", t("Scade entro 7 giorni", "Due within 7 days"), "mur-bando-type"));
  }
  const link = element("a", t("Verifica sul portale MUR →", "Check the MUR portal →"));
  link.href = item.url;
  card.append(labels, element("h3", item.title || t("Bando MUR", "MUR call")));
  if (item.institution) card.append(element("p", t("Ente: ", "Institution: ") + item.institution));
  const deadline = item.date ? dateLabel(item.date) + (item.time ? " · " + item.time : "") : item.deadline;
  card.append(element("p", t("Scadenza: ", "Deadline: ") + (deadline || t("Da verificare", "Check the official notice"))), link);
  return card;
}

function populate(select, values, label) {
  for (const value of values) select.add(new Option(label(value), value));
}

function show(data) {
  const items = prepare(data).filter((item) => !item.date || Date.parse(item.date) >= today);
  const lastChecked = t("Ultimo controllo: ", "Last checked: ") + dateLabel(data.updatedAt);
  const preview = list.dataset.mode === "preview";
  const update = () => {
    const visible = preview ? items.filter((item) => item.date).slice(0, 3) : items.filter((item) =>
      (!typeFilter.value || item.types.includes(typeFilter.value)) &&
      (!sectorFilter.value || item.sectors.includes(sectorFilter.value)));
    list.replaceChildren(...visible.map(renderCall));
    status.textContent = lastChecked + " · " + (visible.length
      ? visible.length + t(preview ? " bandi in anteprima" : " bandi aperti", preview ? " calls in preview" : " open calls")
      : t("Nessun bando corrispondente", "No matching calls"));
    if (preview && visible.length) document.querySelector("#liveTrack .live-text").textContent = visible[0].title;
  };
  if (!preview) {
    populate(typeFilter, Object.keys(types), typeLabel);
    populate(sectorFilter, [...new Set(items.flatMap((item) => item.sectors))].sort(), (sector) => sector);
    for (const filter of [typeFilter, sectorFilter]) filter.addEventListener("change", update);
    typeFilter.closest(".bandi-filters").hidden = false;
  }
  update();
}

try {
  let data;
  try {
    data = await fetchCalls();
  } catch {
    const response = await fetch("/bandi-snapshot.json", { signal: AbortSignal.timeout(3000) });
    if (!response.ok) throw new Error("MUR snapshot unavailable");
    data = await response.json();
  }
  show(data);
} catch {
  // Keep the Italian or English fallback already present in the HTML.
}
