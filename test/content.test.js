import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { ranked, localized, publishedSections, galleryItems, localAsset, validateProjects, selectedProjects, applicationsOf, projectBySlug, projectMedia, sidebarLinks } from "../lib/content.js";
import { assertPublicFile, preparePublicOutput } from "../lib/public-output.js";
import models from "../src/_data/models.js";

const readData = name => JSON.parse(readFileSync(new URL("../src/_data/" + name + ".json", import.meta.url), "utf8"));
const projects = readData("projects");
const cases = readData("caseStudies");
const homeSections = readData("homeSections");
const require = createRequire(import.meta.url);
// Use the template engine supplied by the installed Eleventy dependency.
const nunjucks = createRequire(require.resolve("@11ty/eleventy"))("nunjucks");
const environment = new nunjucks.Environment(new nunjucks.FileSystemLoader("src/_includes"), { autoescape: true });
environment.addFilter("galleryItems", galleryItems);
environment.addFilter("localAsset", localAsset);
environment.addFilter("projectMedia", projectMedia);

test("private resumes/contact stay out of public configuration and assets", async () => {
  const site = readData("site");
  assert.equal(site.contact.email, "871820720@qq.com");
  assert.equal(site.resumes, undefined);
  for (const locale of ["en", "zh"]) assert.ok(site.nav[locale].every(item => !item.url.includes("resume")));
  for (const file of ["assets/resume.pdf", "assets/private/foo.png", "RESUME_MASTER.md", "en/resume/index.html", "assets/notes.txt", "assets/secret.json"])
    assert.throws(() => assertPublicFile(file), /Private|Review/);
  assert.doesNotThrow(() => assertPublicFile("assets/images/projects/test.png"));
  await assert.rejects(preparePublicOutput("../"), /Unsafe/);
});

test("engine platform metadata and live skills use confirmed facts", () => {
  const engine = projectBySlug(projects, "cpp-game-engine");
  assert.deepEqual(engine.platforms, ["Windows", "macOS", "Linux"]);
  assert.deepEqual(engine.buildEnvironments, ["Visual Studio", "Xcode", "Make"]);
  assert.match(engine.developmentNote.en, /on Windows; tested on Windows, macOS, and Linux/);
  const skills = readData("skills");
  assert.deepEqual(skills.find(s => s.group.en === "Development Tools").items,
    ["Git", "GitHub", "GitLab", "Visual Studio", "VS Code", "Xcode", "Make"]);
  assert.deepEqual(skills.find(s => s.group.en === "Team / Project Workflow").items, ["Jira"]);
  assert.deepEqual(skills.find(s => s.group.en === "Platforms / Environments").items, ["Windows", "Linux", "macOS"]);
});

test("project media is hidden when empty and supports accessible local media only", () => {
  assert.equal(environment.render("components/project-media.njk", { project: projects[0], locale: "en" }).trim(), "");
  const shot = {src: "/assets/engine.png", width: 800, height: 600, alt: {en: "Engine", zh: "引擎"}};
  const preview = {src: "/assets/engine.mp4", type: "video/mp4", silent: true,
    title: {en: "Engine preview", zh: "引擎预览"}, description: {en: "Rendering preview", zh: "渲染预览"}};
  for (const locale of ["en", "zh"]) {
    const html = environment.render("components/project-media.njk", {project: {media: {screenshots: [shot], localPreview: preview}}, locale});
    assert.match(html, /engine.png/);
    assert.match(html, /<video controls preload="none"/);
    assert.ok(html.includes(preview.description[locale]));
  }
  assert.equal(projectMedia({localPreview: {...preview, silent: false}}).localPreview, null);
  assert.equal(projectMedia({localPreview: {...preview, src: "https://example.com/demo.mp4"}}).localPreview, null);
  assert.deepEqual(projectMedia({screenshots: [{...shot, alt: null}]}).screenshots, []);
});

test("Carnival workflow is scoped to confirmed tools and does not invent contributions", () => {
  const carnival = projectBySlug(projects, "carnival-chaos");
  assert.deepEqual(carnival.collaboration.tools, ["Jira", "Git"]);
  assert.equal(carnival.collaboration.projectType.en, "Team Project");
  const sections = publishedSections(cases["carnival-chaos"]);
  assert.deepEqual(sections.map(section => section.id), ["game", "collaboration", "personal-contributions", "production-credits"]);
  assert.doesNotMatch(JSON.stringify(sections), /Scrum|Agile|sprint|merge request|code review|GitLab/i);
  for (const slug of ["zelda-nes-recreation", "car-race-catcher", "cpp-game-engine"])
    assert.equal(projectBySlug(projects, slug).collaboration, undefined);
});

test("Carnival trailer authorship is published separately from credits and unknown gameplay work", () => {
  const carnival = projectBySlug(projects, "carnival-chaos");
  const sections = publishedSections(cases[carnival.slug]);
  const personal = sections.find(section => section.id === "personal-contributions");
  assert.deepEqual(personal.subtitle, {en: "Trailer Production", zh: "预告片制作"});
  assert.match(personal.paragraphs[0].en, /Created and edited.*Adobe Premiere Pro/);
  assert.match(personal.paragraphs[0].zh, /独立制作并剪辑/);
  assert.doesNotMatch(sections[0].paragraphs[0].en, /AI-assisted/);
  assert.match(sections.find(section => section.id === "production-credits").paragraphs[0].en, /AI-assisted graphics/);
  assert.equal(sections.some(section => section.id === "gameplay-contributions"), false);
  assert.deepEqual(sidebarLinks(carnival.externalLinks, sections).map(link => link.type), ["play"]);
  assert.deepEqual(sidebarLinks(carnival.externalLinks, []), carnival.externalLinks);
  assert.deepEqual(sidebarLinks(carnival.externalLinks, [{...personal, status: "draft"}]), carnival.externalLinks);
  assert.deepEqual(readData("skills").find(group => group.group.en === "Creative / Media Tools").items, ["Adobe Premiere Pro"]);
});

test("Zelda separates recreation, original level design and custom mechanics", () => {
  const zelda = projectBySlug(projects, "zelda-nes-recreation");
  assert.match(zelda.summary.en, /original large-scale level/);
  assert.equal(zelda.image.caseStudySection, "original-level");
  assert.match(zelda.image.alt.en, /Original.*Tianlin Huang/);
  assert.deepEqual(zelda.media, {screenshots: [], localPreview: null});
  const sections = publishedSections(cases[zelda.slug]);
  assert.deepEqual(sections.map(section => section.id), ["overview", "gameplay", "original-level", "custom-mechanics"]);
  assert.match(sections[0].paragraphs[0].en, /teammate proposed and implemented/);
  assert.match(sections[0].paragraphs[0].zh, /队友提出并实现/);
  assert.match(sections[3].paragraphs[0].en, /four-direction tile-based pushing/);
  assert.doesNotMatch(JSON.stringify(sections), /0\.33|railLayerMask|Oldmanroomdoor|resetBlock|reopen|Jira|GitLab|team workflow/);
});

test("Dream Wonder preserves majority-model authorship, framework credit and supporting placement", () => {
  const dream = projectBySlug(projects, "dream-wonder");
  assert.equal(dream.featuredRank, null);
  assert.equal(dream.category, "technical-art");
  assert.ok(homeSections.more.includes(dream.slug));
  assert.deepEqual(dream.technologies, ["Blender", "Unity"]);
  const sections = publishedSections(cases[dream.slug]);
  assert.equal(sections[0].id, "my-contribution");
  assert.match(sections[0].paragraphs[0].en, /Most of the 3D models/);
  assert.match(sections[0].paragraphs[0].en, /course-provided code framework/);
  const claims = JSON.stringify(sections).replaceAll("3D Technical Art & Animation", "course title");
  assert.doesNotMatch(claims, /all assets|all 3D models|from scratch|UV mapping|rigging|animation|percentage/i);
});

test("homepage ranks do not depend on project array order", () => {
  const before = projects.map(p => p.slug);
  assert.deepEqual(ranked([...projects].reverse(), "featuredRank").map(p => p.slug),
    ["cpp-game-engine", "carnival-chaos", "twenty-minute-modeling"]);
  assert.deepEqual(projects.map(p => p.slug), before);
  assert.equal(new Set(projects.map(p => p.listingRank)).size, projects.length);
  assert.equal(ranked(projects).length, 9);
});

test("homepage supporting sections have explicit independent ordering", () => {
  const zelda = projects.find(p => p.slug === "zelda-nes-recreation");
  assert.equal(zelda.featuredRank, null);
  assert.equal(zelda.group, "core");
  assert.equal(zelda.image.src, "/assets/images/projects/zelda-big-room.png");
  assert.deepEqual(selectedProjects(projects, homeSections.gameplay).map(p => p.slug), ["zelda-nes-recreation"]);
  assert.deepEqual(selectedProjects([...projects].reverse(), homeSections.more).map(p => p.slug),
    ["car-race-catcher", "dream-wonder", "rollaroball"]);
  assert.deepEqual(homeSections.academic, ["computer-vision"]);
  assert.equal(projectBySlug(projects, "dream-wonder").group, "art");
  assert.deepEqual(projectBySlug(projects, "car-race-catcher").badge, {en: "Solo Project", zh: "独立开发"});
  assert.deepEqual(ranked(projects.filter(p => p.group === "more")).map(p => p.slug),
    ["car-race-catcher", "rollaroball"]);
  for (const slug of ["car-race-catcher", "rollaroball"]) {
    assert.equal(projects.find(p => p.slug === slug).featuredRank, null);
  }
});

test("only bilingual evidenced published sections render", () => {
  const sections = publishedSections(cases["cpp-game-engine"]);
  assert.equal(sections.length, 6);
  assert.ok(!sections.some(s => ["lua", "challenges"].includes(s.id)));
  assert.deepEqual(publishedSections([{ status: "published", title: {en: "Test", zh: "测试"}, paragraphs: [{en: "Test", zh: ""}], evidence: "test" }]), []);
  assert.equal(localized({en: "Modeling", zh: "建模"}, "zh"), "建模");
});

const readyModel = () => ({
  slug: "test-fixture", listingRank: 1, collection: "modeling-practice", status: "published",
  curated: true, assignmentStatus: "confirmed-series", reuseStatus: "approved", creditsReviewed: true,
  title: {en: "Test fixture", zh: "测试数据"}, alt: {en: "Test image", zh: "测试图片"},
  attribution: {en: "Test attribution", zh: "测试署名"}, sourceUrl: "https://example.com/",
  media: {thumbnail: "/assets/test.png", render: "/assets/render.png", largeImage: "/assets/large.png",
    wireframe: "/assets/wireframe.png", turntable: "/assets/turntable.mp4", glb: "/assets/model.glb"}
});

test("each model publication gate is required", () => {
  assert.equal(galleryItems([readyModel()]).length, 1);
  for (const [field, value] of Object.entries({status: "draft", curated: false,
    assignmentStatus: "unconfirmed", reuseStatus: "unreviewed", creditsReviewed: false,
    listingRank: null, attribution: {en: "", zh: ""}, alt: null, sourceUrl: null, title: null})) {
    assert.equal(galleryItems([{...readyModel(), [field]: value}]).length, 0, field);
  }
  assert.equal(galleryItems([{...readyModel(), media: {thumbnail: "https://example.com/test.png"}}]).length, 0);
  assert.equal(localAsset("/assets/../secret"), false);
  assert.equal(localAsset("//external.example/file"), false);
});

test("gallery template supports local optional media in both languages without embeddings", () => {
  for (const locale of ["en", "zh"]) {
    const html = environment.render("components/model-gallery.njk", {models: [readyModel()], locale});
    for (const filename of ["test.png", "render.png", "large.png", "wireframe.png", "turntable.mp4", "model.glb"]) assert.ok(html.includes(filename), filename);
    assert.match(html, /preload="none"/);
    assert.doesNotMatch(html, /<iframe|<script/);
    assert.ok(html.includes(readyModel().attribution[locale]));
  }
});

test("engine application is separate, subordinate, and resolvable in both directions", () => {
  assert.equal(validateProjects(projects), projects);
  const application = projectBySlug(projects, "night-of-the-forge");
  assert.equal(application.builtWithProject, "cpp-game-engine");
  assert.equal(application.featuredRank, null);
  assert.deepEqual(applicationsOf(projects, "cpp-game-engine"), [application]);
  assert.equal(projectBySlug(projects, application.builtWithProject).featuredRank, 1);
  assert.deepEqual(application.technologies, ["C++", "Lua"]);
});

test("invalid foundations, duplicated identities, and relationship cycles fail the build filters", () => {
  const engine = {slug: "engine", category: "engine", featuredRank: 1};
  const game = {slug: "game", category: "game", builtWithProject: "engine", featuredRank: null};
  assert.throws(() => validateProjects([engine, engine]), /Duplicate/);
  assert.throws(() => validateProjects([game]), /Missing foundation/);
  assert.throws(() => validateProjects([engine, {...game, builtWithProject: "game"}]), /cycle/);
  assert.throws(() => validateProjects([{...engine, builtWithProject: "game"}, game]), /cycle/);
  assert.throws(() => validateProjects([{...engine, category: "game"}, game]), /must be an engine/);
  assert.throws(() => validateProjects([engine, {...game, featuredRank: 2}]), /top-level feature/);
  assert.throws(() => selectedProjects(projects, ["missing-project"]), /Missing selected/);
});

test("model series uses approved daily naming without a timing-based publication gate", () => {
  const series = projectBySlug(projects, "twenty-minute-modeling");
  assert.deepEqual(series.title, {en: "Daily 3D Modeling Practice", zh: "每日 3D 建模练习"});
  assert.match(series.summary.en, /42 models in Blender/);
  assert.match(series.summary.zh, /42 个模型/);
  assert.equal(series.gallery, "modeling-practice");
  assert.ok(models.every(m => m.collection === "modeling-practice"));
  assert.equal(galleryItems([{...readyModel(), assignmentStatus: "confirmed-timed"}]).length, 0);
  assert.equal(galleryItems([{...readyModel(), collection: "timed-modeling"}]).length, 0);
});


test("public model inventory contains only approved entries", () => {
  assert.deepEqual(models, []);
});
