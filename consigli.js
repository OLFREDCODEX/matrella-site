import { renderConsigli } from "./consigli.mjs";

const grid = document.querySelector("#consigli-grid");
try {
  const response = await fetch("/data/consigli.json", { signal: AbortSignal.timeout(6000) });
  if (!response.ok) throw new Error("Recommendations unavailable");
  grid.innerHTML = renderConsigli(await response.json(), document.documentElement.lang);
} catch {
  // Retain the recommendations already rendered in the HTML.
}
