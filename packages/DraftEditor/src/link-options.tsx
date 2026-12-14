// @ts-nocheck
// Port of Blaze's EditorView utils/helpers/link-options.js, kept identical so
// both editors write the same link entity data.
const TARGET_BLANK = "_blank";
const REL_OPTIONS = { nofollow: "nofollow", sponsored: "sponsored" };
// Exported as a data attribute so the frontend uses exactly the ticked options
// instead of adding its defaults for other sites.
const LINK_OPTIONS_SET = "data-link-options";

const DEFAULT_LINK_OPTIONS = Object.freeze({
  newTab: false,
  nofollow: false,
  sponsored: false,
});

// rel values are case-insensitive, so imported NoFollow counts as nofollow.
const splitRel = (rel) => (rel || "").toLowerCase().split(/\s+/).filter(Boolean);

const getLinkOptions = (data = {}) => {
  const rel = splitRel(data.rel);
  return {
    newTab: data.target === TARGET_BLANK,
    nofollow: rel.includes(REL_OPTIONS.nofollow),
    sponsored: rel.includes(REL_OPTIONS.sponsored),
  };
};

// Keeps rel tokens the modal does not manage (e.g. ugc from an import), and
// href in step with url, since draft-js imports set both.
const buildLinkData = (data, url, options = DEFAULT_LINK_OPTIONS) => {
  const { target, rel, ...rest } = data || {};
  const managed = Object.values(REL_OPTIONS);
  const relTokens = [
    ...splitRel(rel).filter((token) => !managed.includes(token)),
    ...managed.filter((token) => options[token]),
  ];

  return {
    ...rest,
    url,
    ...("href" in rest ? { href: url } : {}),
    ...(options.newTab ? { target: TARGET_BLANK } : {}),
    ...(relTokens.length ? { rel: relTokens.join(" ") } : {}),
    [LINK_OPTIONS_SET]: "true",
  };
};

export { DEFAULT_LINK_OPTIONS, getLinkOptions, buildLinkData };
