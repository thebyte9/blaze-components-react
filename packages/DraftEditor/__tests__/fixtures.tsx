// @ts-nocheck
import { convertFromRaw, EditorState, SelectionState } from "draft-js";
import { block } from "./block";

// "full review" (9–20) is a link.
const RAW_WITH_LINK = {
  blocks: [
    block("a", "Read our full review now", [{ offset: 9, length: 11, key: 0 }], []),
  ],
  entityMap: {
    0: { type: "LINK", mutability: "MUTABLE", data: { url: "https://example.com/review" } },
  },
};

const selectIn = (anchorOffset, focusOffset = anchorOffset) =>
  EditorState.acceptSelection(
    EditorState.createWithContent(convertFromRaw(RAW_WITH_LINK)),
    SelectionState.createEmpty("a").merge({ anchorOffset, focusOffset })
  );

const linkEntityKey = (editorState) =>
  editorState.getCurrentContent().getBlockForKey("a").getEntityAt(10);

export { RAW_WITH_LINK, selectIn, linkEntityKey };
