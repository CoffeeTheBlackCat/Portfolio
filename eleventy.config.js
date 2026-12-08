import { ranked, localized, publishedSections, galleryItems, localAsset, validateProjects, selectedProjects, applicationsOf, projectBySlug, projectMedia, sidebarLinks } from "./lib/content.js";
import { preparePublicOutput } from "./lib/public-output.js";

export function configurePortfolio(eleventyConfig, { offline = false } = {}) {
  eleventyConfig.on("eleventy.before", () => preparePublicOutput(offline ? "dist-offline" : "dist"));
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/favicon.svg": "favicon.svg" });
  if (!offline) eleventyConfig.addPassthroughCopy({ "edgeone.json": "edgeone.json" });
  eleventyConfig.addFilter("ranked", ranked);
  eleventyConfig.addFilter("localized", localized);
  eleventyConfig.addFilter("publishedSections", publishedSections);
  eleventyConfig.addFilter("galleryItems", galleryItems);
  eleventyConfig.addFilter("localAsset", localAsset);
  eleventyConfig.addFilter("validateProjects", validateProjects);
  eleventyConfig.addFilter("selectedProjects", selectedProjects);
  eleventyConfig.addFilter("applicationsOf", applicationsOf);
  eleventyConfig.addFilter("projectBySlug", projectBySlug);
  eleventyConfig.addFilter("projectMedia", projectMedia);
  eleventyConfig.addFilter("sidebarLinks", sidebarLinks);

  eleventyConfig.addFilter("where", (items = [], key, value) =>
    items.filter((item) => item[key] === value)
  );
  eleventyConfig.addFilter("whereNot", (items = [], key, value) =>
    items.filter((item) => item[key] !== value)
  );

  return {
    dir: {
      input: "src",
      includes: "_includes",
      data: "_data",
      output: offline ? "dist-offline" : "dist"
    },
    templateFormats: ["njk", "md", "html"]
  };
}

export default function (eleventyConfig) {
  return configurePortfolio(eleventyConfig);
}
