import { readFile, writeFile } from "node:fs/promises";
import { renderConsigli } from "../consigli.mjs";

const items = JSON.parse(await readFile(new URL("../data/consigli.json", import.meta.url), "utf8"));
const pattern = /(<!-- BEGIN CONSIGLI -->)[\s\S]*?(<!-- END CONSIGLI -->)/;
for (const [file, lang] of [["../index.html", "it"], ["../en/index.html", "en"]]) {
  const url = new URL(file, import.meta.url);
  const html = await readFile(url, "utf8");
  if (!pattern.test(html)) throw new Error("Missing recommendation markers in " + file);
  const newline = html.includes("\r\n") ? "\r\n" : "\n";
  const content = renderConsigli(items, lang).replaceAll("\n", newline);
  await writeFile(url, html.replace(pattern, (_, start, end) => start + newline + content + newline + "    " + end));
}
