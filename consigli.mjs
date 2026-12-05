const categories = {
  testi: { it: "Testi", en: "Books" },
  corsi: { it: "Corsi e master", en: "Courses and master's programmes" },
  risorse: { it: "Strumenti e risorse", en: "Tools and resources" },
};
const access = {
  open: { it: "Open access", en: "Open access" },
  pagamento: { it: "A pagamento", en: "Paid" },
};

function escape(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function entry(item, lang) {
  const href = item["url_" + lang] || item.url;
  const url = new URL(href, "https://www.matrella.it");
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Unsupported recommendations link protocol");
  }
  const external = url.origin !== "https://www.matrella.it";
  const label = Object.hasOwn(access, item.accesso) ? access[item.accesso][lang] : "";
  return `          <li>
            <strong><a href="${escape(href)}"${external ? ' target="_blank" rel="noopener"' : ""}>${escape(item["titolo_" + lang] || item.titolo)}</a></strong>
            <p class="consigli-meta">${escape(item["autore_ente_" + lang] || item.autore_ente)}</p>
            <p>${escape(item["descrizione_" + lang])}</p>${label ? `\n            <span class="consigli-access is-${item.accesso}">${label}</span>` : ""}
          </li>`;
}

export function renderConsigli(items, lang) {
  if (!Array.isArray(items)) throw new Error("Invalid recommendations data");
  return Object.entries(categories).map(([category, labels]) => {
    const entries = items.filter((item) => item.categoria === category);
    if (!entries.length) return "";
    return `      <article class="card consigli-card">
        <h3>${escape(labels[lang])}</h3>
        <ul class="consigli-entries">
${entries.map((item) => entry(item, lang)).join("\n")}
        </ul>
      </article>`;
  }).filter(Boolean).join("\n");
}
