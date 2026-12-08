// Publication controls run at build time; draft material never reaches the HTML.
export const localAsset = (value) =>
  typeof value === "string" && /^\/assets\/[a-zA-Z0-9_./-]+$/.test(value) &&
  !value.split("/").includes("..");

export const localized = (value, locale) => typeof value === "string" ? value : value?.[locale] || "";

// Explicit local media slots stay invisible until real, bilingual content is supplied.
export function projectMedia(media = {}) {
  const bilingual = value => Boolean(value?.en && value?.zh);
  const screenshots = (media?.screenshots || []).filter(shot =>
    localAsset(shot.src) && bilingual(shot.alt) && shot.width > 0 && shot.height > 0);
  const preview = media?.localPreview;
  const localPreview = preview && localAsset(preview.src) &&
    ["video/mp4", "video/webm"].includes(preview.type) &&
    bilingual(preview.title) && bilingual(preview.description) &&
    (!preview.poster || localAsset(preview.poster)) &&
    (preview.silent === true || (localAsset(preview.captions?.en) && localAsset(preview.captions?.zh)))
    ? preview : null;
  return { screenshots, localPreview };
}

export function ranked(items = [], key = "listingRank") {
  return items.filter(item => Number.isInteger(item[key]) && item[key] > 0)
    .slice().sort((a, b) => a[key] - b[key] || a.slug.localeCompare(b.slug));
}

export function publishedSections(sections = []) {
  return sections.filter(section => section.status === "published" &&
    section.evidence && section.title?.en && section.title?.zh &&
    section.paragraphs?.length && section.paragraphs.every(p => p.en && p.zh));
}

// A section-owned link renders there once; unpublished/missing sections keep their links in the sidebar.
export function sidebarLinks(links = [], sections = []) {
  const publishedIds = new Set(publishedSections(sections).map(section => section.id));
  return links.filter(link => !publishedIds.has(link.section));
}

export function galleryItems(items = [], collection = "modeling-practice") {
  return ranked(items.filter(item =>
    item.collection === collection && item.status === "published" &&
    item.curated === true && item.assignmentStatus === "confirmed-series" &&
    item.reuseStatus === "approved" && item.creditsReviewed === true &&
    item.title?.en && item.title?.zh && /^https:\/\//.test(item.sourceUrl || "") &&
    item.attribution?.en && item.attribution?.zh &&
    item.alt?.en && item.alt?.zh &&
    localAsset(item.media?.thumbnail || item.media?.render)
  ), "listingRank");
}

export function validateProjects(items = []) {
  const bySlug = new Map(items.map(item => [item.slug, item]));
  if (bySlug.size !== items.length) throw new Error("Duplicate project slug");
  for (const item of items) {
    const seen = new Set([item.slug]);
    let next = item.builtWithProject;
    while (next) {
      if (seen.has(next)) throw new Error("Project relationship cycle: " + item.slug);
      seen.add(next);
      const target = bySlug.get(next);
      if (!target) throw new Error("Missing foundation project: " + next);
      next = target.builtWithProject;
    }
    if (item.builtWithProject) {
      if (bySlug.get(item.builtWithProject).category !== "engine")
        throw new Error("Technical foundation must be an engine: " + item.slug);
      if (item.featuredRank != null)
        throw new Error("An engine application cannot also be a top-level feature: " + item.slug);
    }
  }
  return items;
}

export function selectedProjects(items = [], slugs = []) {
  validateProjects(items);
  return slugs.map(slug => {
    const project = items.find(p => p.slug === slug);
    if (!project) throw new Error("Missing selected project: " + slug);
    return project;
  });
}

export function applicationsOf(items = [], slug) {
  return ranked(validateProjects(items).filter(p => p.builtWithProject === slug));
}

export function projectBySlug(items = [], slug) {
  return selectedProjects(items, [slug])[0];
}
