import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { projectSearchCards, readEnglishExercises } from "../../assets/js/site-search-format.js";

// 只收录课名、考点标题和稳定的定位信息。索引不包含自查题的答案。
export function recallIndex(directory) {
  const folder = join(directory, "study/qike");
  if (!existsSync(join(folder, "recall-data.js"))) return [];
  function readData(file, key) {
    const text = readFileSync(join(folder, file), "utf8");
    const match = text.match(/window\.(COURSE|QikeRecallData)\s*=\s*(\{[\s\S]*\});?\s*$/);
    if (!match || match[1] !== key) throw new Error("无法读取分章目录 " + file);
    return JSON.parse(match[2]);
  }
  const { units } = readData("course.js", "COURSE");
  const chapters = readData("recall-data.js", "QikeRecallData");
  return units.filter(u => chapters[u.subject]).map(({ subject, id, title }) => {
    const points = chapters[subject].units[id].points;
    return [subject, id, title, points.map(row => row[0])];
  });
}

export function writeSearchIndex(directory) {
  const source = JSON.parse(readFileSync(join(directory, "data/topic-cards.json"), "utf8"));
  // 沿用已经随课程载入的科目清单。源码预览和旧缓存没有 card_file，仍可读取完整题卡。
  const manifest = join(directory, "data/subjects.json");
  const subjects = JSON.parse(readFileSync(manifest, "utf8"));
  const groups = new Map();
  for (const [id, card] of Object.entries(source.cards)) {
    if (!groups.has(card.subject_id)) groups.set(card.subject_id, {});
    groups.get(card.subject_id)[id] = card;
  }
  for (const subject of subjects.subjects) {
    const cards = groups.get(subject.id);
    if (!cards) continue;
    if (!/^[a-z0-9_]+$/.test(subject.id)) throw new Error("无效的科目编号");
    const file = `data/topic-cards-${subject.id}.json`;
    writeFileSync(join(directory, file), JSON.stringify({ cards }) + "\n");
    subject.card_file = file;
    groups.delete(subject.id);
  }
  if (groups.size) throw new Error("题卡中存在未登记的科目");
  writeFileSync(manifest, JSON.stringify(subjects) + "\n");
  const cards = projectSearchCards(source.cards);
  const english = readEnglishExercises(readFileSync(join(directory, "yy/yy5.html"), "utf8"));
  if (!english.length || new Set(english.map(({ id }) => id)).size !== english.length) {
    throw new Error("英语练习搜索索引为空或存在重复锚点");
  }
  const data = JSON.stringify({ cards, english, recall: recallIndex(directory) });
  writeFileSync(join(directory, "data/search-index.json"), data + "\n");
  return { bytes: Buffer.byteLength(data) + 1, exercises: english.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { bytes, exercises } = writeSearchIndex(process.argv[2] || "_site");
  console.log(`结构化搜索索引 ${bytes} 字节，英语练习 ${exercises} 题`);
}
