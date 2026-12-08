import assert from "node:assert/strict";
import { createRequire } from "node:module";
const requireEleventy = createRequire(createRequire(import.meta.url).resolve("@11ty/eleventy"));
const posthtml = requireEleventy("posthtml");
const urls = requireEleventy("@11ty/posthtml-urls");
export const prefix = "/Portfolio";
export async function githubHtml(html, { verifyAndRemove = false } = {}) {
  return (await posthtml([urls({ eachURL(value) {
    if (!value || value.startsWith("#") || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(value)) return value;
    assert.ok(value.startsWith("/"), "Expected root-relative website URL: " + value);
    if (verifyAndRemove) {
      assert.ok(value.startsWith(prefix + "/"), "Missing GitHub Pages prefix: " + value);
      return value.slice(prefix.length);
    }
    return prefix + value;
  } })]).process(html)).html;
}
