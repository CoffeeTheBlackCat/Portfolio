import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
import { checkPresentation } from "../lib/presentation-checks.js";
import { githubHtml } from "../lib/github-pages.js";

const root = path.resolve("dist");
async function list(dir, prefix = "") {
  const files = [];
  for (const entry of await readdir(dir, {withFileTypes: true})) {
    const name = prefix + entry.name;
    if (entry.isDirectory()) files.push(...await list(path.join(dir, entry.name), name + "/"));
    else files.push(name);
  }
  return files;
}
const files = new Set(await list(root));
const pages = [...files].filter(f => f.endsWith(".html"));
const htmlByFile = new Map(await Promise.all(pages.map(async f => [f, await readFile(path.join(root, f), "utf8")])));
if (process.argv.includes("--github-pages")) {
  for (const [file, html] of htmlByFile)
    htmlByFile.set(file, await githubHtml(html, { verifyAndRemove: true }));
  console.log("Verified /Portfolio/ prefix on every local HTML URL before normal link/presentation checks.");
}
let links = 0;
const forbidden = /case study framework|verified project overview|details to be added|after confirmation|further technical details|available soon|will be linked here|将在确认后|案例结构|已核实的项目概览|暂不公开未经确认/i;
for (const [file, html] of htmlByFile) {
  assert.ok(!forbidden.test(html), "Editorial copy in " + file);
  const copy = html.replace(/<[^>]*>/g, " ");
  assert.doesNotMatch(copy, /20[- ]minute|20\s*分钟|timed[- ](?:model|assignment)|confirmed-timed|timed-modeling/i, "Outdated modeling copy in " + file);
  assert.doesNotMatch(html, /<iframe\b|media-placeholder/);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, "Duplicate IDs in " + file);
  assert.equal([...html.matchAll(/<h1[\s>]/g)].length, file === "index.html" ? 0 : 1, "H1 count in " + file);
  if (file.startsWith("zh/")) assert.match(html, /lang="zh-Hans"/);
  for (const [, attribute, value] of html.matchAll(/\b(href|src|poster)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|data:)/.test(value)) {
      assert.equal(attribute, "href", "Required remote asset in " + file);
      continue;
    }
    const url = new URL(value, "http://local.test/" + file);
    assert.equal(url.origin, "http://local.test", "Protocol-relative remote URL in " + file);
    let target = decodeURIComponent(url.pathname).slice(1);
    if (target.endsWith("/") || !target) target += "index.html";
    assert.ok(files.has(target), "Missing/case-mismatched local target: " + file + " -> " + target);
    if (url.hash) {
      const targetHTML = htmlByFile.get(target);
      assert.ok(targetHTML?.includes('id="' + decodeURIComponent(url.hash.slice(1)) + '"'), "Missing fragment " + value + " in " + file);
    }
    links++;
  }
}
assert.equal(pages.length, 27);
checkPresentation([...files], htmlByFile);
const featuredOrder = ["cpp-game-engine", "carnival-chaos", "twenty-minute-modeling"];
for (const locale of ["en", "zh"]) {
  const home = htmlByFile.get(locale + "/index.html");
  const primary = home.split('<section id="selected-gameplay"')[0];
  assert.deepEqual([...primary.matchAll(/<article[^>]*data-project="([^"]+)"/g)].map(m => m[1]), featuredOrder);
  assert.deepEqual([...home.matchAll(/data-project="([^"]+)"/g)].map(m => m[1]),
    ["cpp-game-engine", "night-of-the-forge", "carnival-chaos", "twenty-minute-modeling",
      "zelda-nes-recreation", "car-race-catcher", "dream-wonder", "rollaroball", "computer-vision"]);
  const engineCard = primary.match(/<article[^>]*data-project="cpp-game-engine"[\s\S]*?<\/article>/)?.[0];
  assert.ok(engineCard?.includes('data-project="night-of-the-forge"'));
  assert.ok(engineCard.includes('data-application-of="cpp-game-engine"'));
  assert.equal([...home.matchAll(/data-project="night-of-the-forge"/g)].length, 1);
  assert.ok(primary.includes(locale === "en" ? "Daily 3D Modeling Practice" : "每日 3D 建模练习"));
  const secondary = home.match(/<section id="selected-gameplay"[\s\S]*?<\/section>/)?.[0];
  assert.ok(secondary, "Missing secondary gameplay section");
  assert.ok(secondary.includes(locale === "en" ? "Gameplay Projects" : "玩法开发作品"));
  assert.ok(secondary.includes('src="/assets/images/projects/zelda-big-room.png"'));
  assert.ok(secondary.includes('href="/' + locale + '/projects/zelda-nes-recreation/"'));
  assert.ok(secondary.includes("Unity") && secondary.includes("C#"));
  assert.ok(!secondary.includes("card-featured"), "Zelda must stay secondary");
  const more = home.match(/<section id="more-projects"[\s\S]*?<\/section>/)?.[0];
  assert.deepEqual([...more.matchAll(/data-project="([^"]+)"/g)].map(m => m[1]),
    ["car-race-catcher", "dream-wonder", "rollaroball"]);
  assert.ok(more.includes(locale === "en" ? "Solo Project" : "独立开发"));
  assert.ok(more.includes('/assets/images/projects/car-game.png'));
  assert.ok(more.includes('https://coffeetheblackcat.itch.io/boost-car'));
  assert.ok(!more.includes("card-featured"));
  const academic = home.match(/<section id="academic-work"[\s\S]*?<\/section>/)?.[0];
  assert.ok(academic?.includes('data-project="computer-vision"'));
  assert.equal([...academic.matchAll(/<article/g)].length, 3);
  const listing = htmlByFile.get(locale + "/projects/index.html");
  assert.equal([...listing.matchAll(/data-project="/g)].length, 9);
  assert.deepEqual([...listing.matchAll(/data-project="([^"]+)"/g)].map(m => m[1]).slice(-2), ["car-race-catcher", "rollaroball"]);
  const car = htmlByFile.get(locale + "/projects/car-race-catcher/index.html");
  assert.ok(car.includes('src="/assets/images/projects/car-game.png"'));
  assert.ok(car.includes('href="https://coffeetheblackcat.itch.io/boost-car"'));
  const engine = htmlByFile.get(locale + "/projects/cpp-game-engine/index.html");
  assert.ok(engine.includes('id="cross-platform"') && engine.includes('id="workflow"'));
  assert.ok(!engine.includes('id="lua"') && !engine.includes('id="challenges"'));
  assert.ok(engine.includes('href="/' + locale + '/projects/night-of-the-forge/"'));
  const night = htmlByFile.get(locale + "/projects/night-of-the-forge/index.html");
  assert.match(night, new RegExp('class="foundation-link"[\\s\\S]*?href="/' + locale + '/projects/cpp-game-engine/"'));
  assert.ok(night.includes(locale === "en" ? "Technical Foundation" : "技术基础"));
  const modeling = htmlByFile.get(locale + "/projects/twenty-minute-modeling/index.html");
  assert.ok(modeling.includes('href="https://eecs298.com/galleries/database.html"'));
  assert.ok(modeling.includes(locale === "en" ? "View University of Michigan Course Model Database" : "查看密歇根大学课程建模作品库"));
  const dream = htmlByFile.get(locale + "/projects/dream-wonder/index.html");
  assert.ok(dream.includes("Blender") && dream.includes("Unity"), "Owner-confirmed Dream Wonder tools");
}
for (const file of files) if (file.endsWith(".css")) {
  const css = await readFile(path.join(root, file), "utf8");
  assert.doesNotMatch(css, /@import|url\(\s*["']?https?:/);
}
assert.ok(!files.has("PROJECT_FACTS.md") && !files.has("HANDOFF_TO_CHATGPT.md") && !files.has("HOW_TO_EDIT.md"));
assert.ok(![...files].some(f => f.startsWith("docs/") || f.includes("model-assignment-matches") || f.includes("course-model-prompts")));
console.log("PASS: " + pages.length + " HTML pages; " + links + " local references checked case-sensitively; bilingual hierarchy, reciprocal relationships, modeling terminology, draft suppression, and external-asset independence.");
