import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fetchCalls, prepare, types } from "../bandi-data.mjs";

const root = new URL("../", import.meta.url);
const local = (file) => new URL(file, root);
const snapshot = process.argv.includes("--snapshot");
async function loadCalls() {
  for (let attempt = 1; ; attempt++) {
    try {
      const data = await fetchCalls(45000);
      if (process.env.GITHUB_ACTIONS && data.archived !== true) {
        throw new Error("Salvataggio della rilevazione su Supabase non confermato");
      }
      return data;
    } catch (error) {
      const message = `MUR (${attempt}/3): ${error.name} ${error.message} ${error.cause?.code || ""}`;
      console.error(message);
      if (attempt === 3) {
        if (process.env.GITHUB_ACTIONS) console.error("::error::" + message);
        throw error;
      }
      await new Promise(resolve => setTimeout(resolve, attempt * 5000));
    }
  }
}
const data = snapshot ? JSON.parse(await readFile(local("bandi-snapshot.json"), "utf8")) : await loadCalls();
const calls = prepare(data);
const escape = (value) => String(value).replace(/[&<>"']/g, (char) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const checked = new Date(data.updatedAt);
const dateLabel = (value, locale) => new Intl.DateTimeFormat(locale, {
  dateStyle: "long", timeZone: "Europe/Rome",
}).format(new Date(value));

const entries = calls.map((item) => {
  const id = createHash("sha256").update(item.key).digest("hex");
  const description = [item.institution, ...item.types, ...item.sectors, item.deadline].filter(Boolean).join(" · ");
  return `    <item>
      <title>${escape(item.title || "Bando MUR Area 14")}</title>
      <link>${escape(item.url)}</link>
      <guid isPermaLink="false">urn:matrella:bandi:${id}</guid>
      <description>${escape(description)}</description>
    </item>`;
}).join("\n");
const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Bandi Area 14 GSPS | Alfredo Matrella</title>
    <link>https://www.matrella.it/bandi.html</link>
    <atom:link href="https://www.matrella.it/bandi.xml" rel="self" type="application/rss+xml"/>
    <description>Contratti di ricerca, incarichi di ricerca, incarichi post-doc e posti da ricercatore a tempo determinato (RTD e RTT) rilevati sul portale MUR.</description>
    <language>it</language>
    <lastBuildDate>${checked.toUTCString()}</lastBuildDate>
${entries}
  </channel>
</rss>
`;

let listingsChanged = false;
for (const en of [false, true]) {
  const t = (it, eng) => en ? eng : it;
  const locale = t("it-IT", "en-GB");
  const checkedLabel = t("Ultimo controllo: ", "Last checked: ") + dateLabel(checked, locale);
  for (const page of ["index.html", "bandi.html"]) {
    const home = page === "index.html";
    const file = local((en ? "en/" : "") + page);
    const html = await readFile(file, "utf8");
    const visible = home ? calls.filter((item) => item.date).slice(0, 3) : calls;
    const cards = visible.map((item) => {
      const labels = item.types.map((type) => `<span class="mur-bando-type">${escape(en ? types[type] || type : type)}</span>`)
        .concat(item.sectors.map((sector) => `<span class="mur-bando-gsps">${escape(sector)}</span>`)).join(" ");
      const deadline = item.date ? dateLabel(item.date, locale) + (item.time ? " · " + item.time : "") : item.deadline;
      return `<article class="mur-bando">
          <div class="mur-bando-top">${labels}</div>
          <h3>${escape(item.title || t("Bando MUR", "MUR call"))}</h3>
          <p>${t("Ente", "Institution")}: ${escape(item.institution || "—")}</p>
          <p>${t("Scadenza", "Deadline")}: ${escape(deadline || "—")}</p>
          <a href="${escape(item.url)}">${t("Verifica sul portale MUR", "Check the MUR portal")} &rarr;</a>
        </article>`;
    }).join("\n        ");
    const listPattern = home
      ? /(<div id="mur-bandi-list"[^>]*>)[\s\S]*?(<\/div>\s*<p><a)/
      : /(<div id="mur-bandi-list"[^>]*>)[\s\S]*?(<\/div>\s*<\/div>\s*<\/section>)/;
    if (!home) {
      const match = html.match(listPattern);
      if (!match) throw new Error("Elenco bandi assente in " + file);
      const previous = match[0].slice(match[1].length, -match[2].length);
      const normalize = value => value.trim().replace(/\r\n/g, "\n");
      if (normalize(previous) !== normalize(cards)) listingsChanged = true;
    }
    const updated = html
      .replace(/(<p id="mur-status"[^>]*>)[\s\S]*?(<\/p>)/, (_, start, end) => start + escape(checkedLabel) + end)
      .replace(listPattern, (_, start, end) => start + "\n        " + cards + "\n        " + end);
    await writeFile(file, updated);
  }
}
if (listingsChanged) {
  const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(checked);
  const sitemap = local("sitemap.xml");
  let xml = await readFile(sitemap, "utf8");
  for (const page of ["bandi.html", "en/bandi.html"]) {
    const loc = "<loc>https://www.matrella.it/" + page + "</loc>";
    if (!xml.includes(loc)) throw new Error("URL mancante in sitemap: " + page);
    const pos = xml.indexOf(loc) + loc.length;
    xml = xml.slice(0, pos) + "<lastmod>" + day + "</lastmod>" +
      xml.slice(pos).replace(/^\s*<lastmod>[^<]*<\/lastmod>/, "");
  }
  await writeFile(sitemap, xml);
}
await writeFile(local("bandi.xml"), feed);
await writeFile(local("bandi-snapshot.json"), JSON.stringify({ updatedAt: data.updatedAt, items: data.items }, null, 2) + "\n");
console.log(`${data.items.length} records, ${calls.length} unique calls, checked ${checked.toISOString()}`);
