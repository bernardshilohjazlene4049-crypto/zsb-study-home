import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { projectSearchCards, readEnglishExercises } from "../../assets/js/site-search-format.js";

export function writeSearchIndex(directory) {
  const source = JSON.parse(readFileSync(join(directory, "data/topic-cards.json"), "utf8"));
  const cards = projectSearchCards(source.cards);
  const english = readEnglishExercises(readFileSync(join(directory, "yy/yy5.html"), "utf8"));
  if (!english.length || new Set(english.map(({ id }) => id)).size !== english.length) {
    throw new Error("英语练习搜索索引为空或存在重复锚点");
  }
  const data = JSON.stringify({ cards, english });
  writeFileSync(join(directory, "data/search-index.json"), data + "\n");
  return { bytes: Buffer.byteLength(data) + 1, exercises: english.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { bytes, exercises } = writeSearchIndex(process.argv[2] || "_site");
  console.log(`结构化搜索索引 ${bytes} 字节，英语练习 ${exercises} 题`);
}
