// @ts-nocheck
import { convertFromRaw, EditorState, SelectionState } from "draft-js";
import { block } from "./block";

const LINK_URL = "https://example.com/review";

// "full review" (9–20) is a link.
const rawWithLink = (data = { url: LINK_URL }) => ({
  blocks: [
    block("a", "Read our full review now", [{ offset: 9, length: 11, key: 0 }], []),
  ],
  entityMap: {
    0: { type: "LINK", mutability: "MUTABLE", data },
  },
});

const RAW_WITH_LINK = rawWithLink();

const selectIn = (anchorOffset, focusOffset = anchorOffset, data = undefined) =>
  EditorState.acceptSelection(
    EditorState.createWithContent(convertFromRaw(rawWithLink(data))),
    SelectionState.createEmpty("a").merge({ anchorOffset, focusOffset })
  );

const linkEntityKey = (editorState) =>
  editorState.getCurrentContent().getBlockForKey("a").getEntityAt(10);

export { LINK_URL, RAW_WITH_LINK, rawWithLink, selectIn, linkEntityKey };
