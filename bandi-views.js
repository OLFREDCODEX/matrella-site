const badge = document.getElementById("bandi-views");
const endpoint = "https://methods-guards-backend.vercel.app/api/bandi-views";
let counted = false;

async function showViews() {
  if (counted) return;
  let consent = false;
  try {
    const saved = localStorage.getItem("matrella_cookie_consent_v1");
    consent = saved === "accepted" || JSON.parse(saved)?.analytics === true;
  } catch { /* Storage unavailable */ }
  counted = consent;
  try {
    const response = await fetch(endpoint, {
      method: consent ? "POST" : "GET",
      credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store",
      signal: AbortSignal.timeout(12000)
    });
    if (!response.ok || (!consent && counted)) return;
    const { views } = await response.json();
    if (!Number.isSafeInteger(views) || views < 0 || (!consent && counted)) return;
    badge.querySelector("strong").textContent = views.toLocaleString(document.documentElement.lang);
    badge.hidden = false;
  } catch { /* Leave the page usable when statistics are unavailable. */ }
}

if (["www.matrella.it", "matrella.it"].includes(location.hostname)) {
  document.addEventListener("matrella:forms-consent", showViews);
  if (document.readyState === "complete") showViews();
}
