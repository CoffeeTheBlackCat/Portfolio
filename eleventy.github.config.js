import { configurePortfolio } from "./eleventy.config.js";
import { githubHtml } from "./lib/github-pages.js";
export default function(config) {
  const settings = configurePortfolio(config);
  config.addTransform("github-project-paths", function(html) {
    return typeof this.page.outputPath === "string" && this.page.outputPath.endsWith(".html") ? githubHtml(html) : html;
  });
  return settings;
}
