import { fetchCalls, prepare, types } from "./bandi-data.mjs?v=56";

const en = document.documentElement.lang === "en";
const t = (it, eng) => en ? eng : it;
const status = document.querySelector("#mur-status");
const list = document.querySelector("#mur-bandi-list");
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

function show(data) {
  const items = prepare(data).filter((item) => !item.date || Date.parse(item.date) >= today);
  const lastChecked = t("Ultimo controllo: ", "Last checked: ") + dateLabel(data.updatedAt);
  const preview = list.dataset.mode === "preview";
  const visible = preview ? items.filter((item) => item.date).slice(0, 3) : items;
  list.replaceChildren(...visible.map(renderCall));
  status.textContent = lastChecked;
  if (!preview) list.dispatchEvent(new Event("bandi-updated"));
  if (preview && visible.length) document.querySelector("#liveTrack .live-text").textContent = visible[0].title;
}

try {
  let data;
  try {
    data = await fetchCalls(25000);
  } catch {
    const response = await fetch("/bandi-snapshot.json", { signal: AbortSignal.timeout(3000) });
    if (!response.ok) throw new Error("MUR snapshot unavailable");
    data = await response.json();
  }
  show(data);
} catch {
  // Keep the Italian or English fallback already present in the HTML.
}
