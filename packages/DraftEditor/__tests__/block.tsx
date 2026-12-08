// @ts-nocheck
const block = (key, text, entityRanges, inlineStyleRanges = []) => ({
  data: {},
  depth: 0,
  entityRanges,
  inlineStyleRanges,
  key,
  text,
  type: "unstyled",
});

export { block };
