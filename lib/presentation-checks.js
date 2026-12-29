import assert from "node:assert/strict";
import { assertPublicFile } from "./public-output.js";

export function checkPresentation(files, htmlByFile, { offline = false } = {}) {
  for (const file of files) assertPublicFile(file);
  for (const [file, html] of htmlByFile) {
    for (const email of html.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [])
      assert.equal(email, "871820720@qq.com", "Unapproved public email: " + file);
    assert.doesNotMatch(html, /RESUME_MASTER|PROJECT_FACTS|HANDOFF_TO_CHATGPT|href="[^"]*(?:\/resume\/|\.pdf)/i, "Private data/link: " + file);
    assert.doesNotMatch(html, /brand-mark|>TH<|media-placeholder|class="project-media/, "Old identity or empty media: " + file);
    if (file === "index.html") continue;
    assert.ok(html.includes('href="mailto:871820720@qq.com"'), "Approved recruiter contact: " + file);
    const locale = file.split("/")[0];
    const header = html.match(/<header class="site-header">[\s\S]*?<\/header>/)?.[0];
    assert.ok(header, file);
    const primary = header.match(/<nav id="site-nav"[\s\S]*?<\/nav>/)?.[0];
    assert.doesNotMatch(primary, /language-switcher|Resume|简历/);
    const languages = header.match(/<nav class="language-switcher"[\s\S]*?<\/nav>/)?.[0];
    assert.ok(languages && !primary.includes(languages), "Persistent language control: " + file);
    assert.match(languages, />EN<\/a>[\s\S]*?>中文<\/a>/);
    for (const targetLocale of ["en", "zh"]) {
      const anchor = [...languages.matchAll(/<a href="([^"]+)"[^>]*>(EN|中文)<\/a>/g)]
        .find(match => match[2] === (targetLocale === "en" ? "EN" : "中文"));
      assert.ok(anchor, file);
      const base = offline ? "file:///Portfolio/" : "https://portfolio.test/";
      const expected = base + file.replace(/^(en|zh)\//, targetLocale + "/");
      const url = new URL(anchor[1], base + file);
      if (!offline && url.pathname.endsWith("/")) url.pathname += "index.html";
      assert.equal(url.href, expected, "Equivalent language route: " + file);
      assert.equal(anchor[0].includes('aria-current="page"'), targetLocale === locale);
    }
    const footer = html.match(/<footer[\s\S]*?<\/footer>/)?.[0];
    assert.ok(footer.includes("https://www.youtube.com/@CoffeeTheBlackCat"));
    assert.doesNotMatch(footer, /github\.com|gitlab\.com|linkedin\.com|eecs298\.com/i);
  }
  for (const locale of ["en", "zh"]) {
    const home = htmlByFile.get(locale + "/index.html");
    const card = home.match(/<article[^>]*data-project="cpp-game-engine"[\s\S]*?<\/article>/)?.[0];
    const engine = htmlByFile.get(locale + "/projects/cpp-game-engine/index.html");
    const hero = engine.match(/<header class="project-hero[\s\S]*?<\/header>/)?.[0];
    for (const content of [card, hero]) {
      for (const expected of ["Windows · macOS · Linux", "Visual Studio · Xcode · Make",
        "C++20 · SDL2 · GLM · RapidJSON · SDL2_image · SDL2_mixer · SDL2_ttf", "https://youtu.be/2peTNFnBQV4",
        locale === "en" ? "Full Engine Demo" : "完整引擎演示",
        locale === "en" ? "Cross-platform" : "跨平台"])
        assert.ok(content.includes(expected), expected);
      assert.doesNotMatch(content, /iteratively developed course engine|在课程中迭代开发的游戏引擎/);
    }
    assert.ok(card.indexOf('class="engine-metadata"') < card.indexOf('class="engine-application"'));
    assert.ok(card.includes(locale === "en" ? "Explore Engine" : "探索引擎"));
    assert.ok(card.includes(locale === "en" ? "Gameplay Demo" : "玩法演示"));
    assert.ok(card.includes('class="eyebrow application-linkage"'));
    assert.ok(engine.indexOf('id="workflow"') < engine.indexOf('aria-labelledby="engine-applications-title"'), "Application follows technical case study");
    const night = htmlByFile.get(locale + "/projects/night-of-the-forge/index.html");
    const nightHero = night.match(/<header class="project-hero[\s\S]*?<\/header>/)?.[0];
    assert.ok(nightHero.includes(locale === "en" ? "Technical Foundation" : "技术基础"));
    assert.ok(!nightHero.includes("RapidJSON"), "Do not inherit engine stack into its application");
    const about = htmlByFile.get(locale + "/about/index.html");
    const systems = locale === "en"
      ? "Implemented an assembler, linker, and pipelined processor simulator, including data dependencies, forwarding, and branch handling."
      : "实现汇编器、链接器与流水线处理器模拟器，并处理数据依赖、数据转发和分支控制。";
    assert.ok(home.includes(systems) && about.includes(systems));
    for (const tool of ["Jira", "GitLab", "VS Code", "Windows", "Linux", "macOS"]) assert.ok(about.includes(tool));
    assert.doesNotMatch(about, /\bSQL\b|\bCMake\b/);
    const dream = htmlByFile.get(locale + "/projects/dream-wonder/index.html");
    const carnival = htmlByFile.get(locale + "/projects/carnival-chaos/index.html");
    assert.ok(carnival.includes("Jira · Git") && carnival.includes('id="collaboration"'));
    assert.ok(carnival.includes(locale === "en" ? "Team project outcome" : "团队项目成果"));
    const personal = carnival.match(/<section id="personal-contributions"[\s\S]*?<\/section>/)?.[0];
    assert.ok(personal?.includes("Adobe Premiere Pro"));
    assert.ok(personal.includes(locale === "en" ? "Trailer Production" : "预告片制作"));
    assert.ok(personal.includes('href="https://www.youtube.com/watch?v=k6DbKQu5ojI"'));
    assert.equal([...carnival.matchAll(/href="https:\/\/www.youtube.com\/watch\?v=k6DbKQu5ojI"/g)].length, 1);
    const credits = carnival.match(/<section id="production-credits"[\s\S]*?<\/section>/)?.[0];
    assert.ok(credits?.includes("production-note"));
    assert.ok(credits.includes(locale === "en" ? "AI-assisted graphics" : "AI 辅助图形"));
    assert.ok(!carnival.includes('id="gameplay-contributions"'));
    assert.ok(!home.includes("Adobe Premiere Pro"), "Secondary media tool must not enter homepage core tools");
    assert.doesNotMatch(carnival, /GitLab|Scrum|Agile|sprint planning|merge requests|conflict resolution/);
    const zelda = htmlByFile.get(locale + "/projects/zelda-nes-recreation/index.html");
    const originalRoom = zelda.match(/<section id="original-level"[\s\S]*?<\/section>/)?.[0];
    assert.ok(originalRoom?.includes("zelda-big-room.png"), "Original room screenshot must be in its case-study section");
    assert.equal([...originalRoom.matchAll(/<img[^>]*zelda-big-room\.png/g)].length, 2, "Show the full maze and the southwest detail together");
    assert.ok(zelda.includes('id="custom-mechanics"'));
    assert.doesNotMatch(zelda, /railLayerMask|Oldmanroomdoor|resetBlock|0\.33|Jira|GitLab/);
    assert.ok(dream.includes(locale === "en" ? "3D Technical Art &amp; Unity Integration" : "3D 技术美术与 Unity 集成"));
    assert.ok(dream.includes(locale === "en" ? "Most of the 3D models" : "大部分 3D 模型"));
    assert.ok(dream.includes(locale === "en" ? "course-provided code framework" : "课程提供的代码框架"));
    assert.doesNotMatch(dream, /all (?:3D models|assets)|所有.*(?:模型|资产).*由我|from scratch/i);
    const listing = htmlByFile.get(locale + "/projects/index.html");
    const nightCard = listing.match(/<article[^>]*data-project="night-of-the-forge"[\s\S]*?<\/article>/)?.[0];
    assert.ok(nightCard.includes(locale === "en" ? "Built with my Custom C++ Game Engine" : "基于我的自研 C++ 游戏引擎开发"));
    assert.ok(!listing.includes('class="engine-application"'), "Index keeps separate cards");
    assert.ok(!files.includes(locale + "/resume/index.html"));
  }
}
