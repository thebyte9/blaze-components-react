// @ts-nocheck
import { convertFromRaw, EditorState, SelectionState } from "draft-js";
import expect from "expect";
import {
  getLinkEntityAtSelection,
  getSelectedLinkRanges,
  hasSelectedLink,
  removeLinkByEntity,
  removeSelectedLinks,
} from "../src/link-utils";
import { block } from "./block";

// "our full review" (5–20) in block a, "link" (7–11) in block b, an image entity in block c.
const content = convertFromRaw({
  blocks: [
    block("a", "Read our full review now", [{ offset: 5, length: 15, key: 0 }], [{ offset: 9, length: 4, style: "BOLD" }]),
    block("b", "Second link here", [{ offset: 7, length: 4, key: 1 }], []),
    block("c", "Bold text", [{ offset: 5, length: 4, key: 2 }], []),
  ],
  entityMap: {
    0: { type: "LINK", mutability: "MUTABLE", data: { url: "https://example.com/review" } },
    1: { type: "LINK", mutability: "MUTABLE", data: { url: "https://example.com/second" } },
    2: { type: "IMAGE", mutability: "IMMUTABLE", data: {} },
  },
});

const select = (
  anchorKey,
  anchorOffset,
  focusKey = anchorKey,
  focusOffset = anchorOffset,
  isBackward = false
) =>
  EditorState.acceptSelection(
    EditorState.createWithContent(content),
    SelectionState.createEmpty(anchorKey).merge({
      anchorOffset,
      focusKey,
      focusOffset,
      isBackward,
    })
  );

const urlAt = (editorState, blockKey, offset) => {
  const contentState = editorState.getCurrentContent();
  const entityKey = contentState.getBlockForKey(blockKey).getEntityAt(offset);
  return entityKey ? contentState.getEntity(entityKey).getData().url : null;
};

describe("link utils", () => {
  describe("getSelectedLinkRanges", () => {
    test("finds the whole link around a caret inside it", () => {
      expect(getSelectedLinkRanges(select("a", 10))).toEqual([
        { blockKey: "a", start: 5, end: 20 },
      ]);
    });

    test("ignores a caret at either edge of a link", () => {
      expect(getSelectedLinkRanges(select("a", 5))).toEqual([]);
      expect(getSelectedLinkRanges(select("a", 20))).toEqual([]);
    });

    test("finds a link the selection only partly covers", () => {
      expect(getSelectedLinkRanges(select("a", 0, "a", 7))).toEqual([
        { blockKey: "a", start: 5, end: 20 },
      ]);
    });

    test("finds links in every selected block, whichever way it was selected", () => {
      const expected = [
        { blockKey: "a", start: 5, end: 20 },
        { blockKey: "b", start: 7, end: 11 },
      ];

      expect(getSelectedLinkRanges(select("a", 15, "b", 9))).toEqual(expected);
      expect(getSelectedLinkRanges(select("b", 9, "a", 15, true))).toEqual(expected);
    });

    test("ignores other entities and text outside links", () => {
      expect(getSelectedLinkRanges(select("c", 0, "c", 9))).toEqual([]);
      expect(hasSelectedLink(select("a", 0, "a", 4))).toBe(false);
      expect(hasSelectedLink(select("a", 3, "a", 6))).toBe(true);
    });
  });

  describe("removeSelectedLinks", () => {
    test("removes the whole link and keeps its text, styles and the selection", () => {
      const editorState = select("a", 8, "a", 12);
      const unlinked = removeSelectedLinks(editorState);
      const blockA = unlinked.getCurrentContent().getBlockForKey("a");

      expect(unlinked.getCurrentContent().getPlainText()).toBe(
        editorState.getCurrentContent().getPlainText()
      );
      expect(urlAt(unlinked, "a", 5)).toBeNull();
      expect(urlAt(unlinked, "a", 19)).toBeNull();
      expect(blockA.getInlineStyleAt(10).has("BOLD")).toBe(true);
      expect(urlAt(unlinked, "b", 7)).toBe("https://example.com/second");
      expect(unlinked.getSelection()).toBe(editorState.getSelection());
      expect(unlinked.getLastChangeType()).toBe("apply-entity");
    });

    test("is undone in one step", () => {
      const unlinked = removeSelectedLinks(select("a", 15, "b", 9));
      const undone = EditorState.undo(unlinked);

      expect(urlAt(undone, "a", 10)).toBe("https://example.com/review");
      expect(urlAt(undone, "b", 7)).toBe("https://example.com/second");
    });

    test("keeps the original selection after undo and redo", () => {
      const editorState = select("a", 10);
      const redone = EditorState.redo(
        EditorState.undo(removeSelectedLinks(editorState))
      );
      const selection = redone.getSelection();

      expect(urlAt(redone, "a", 10)).toBeNull();
      expect(selection.isCollapsed()).toBe(true);
      expect(selection.getAnchorOffset()).toBe(10);
      expect(
        EditorState.undo(removeSelectedLinks(editorState))
          .getSelection()
          .getAnchorOffset()
      ).toBe(10);
    });

    test("returns the same state when no link is selected", () => {
      const editorState = select("a", 0, "a", 4);

      expect(removeSelectedLinks(editorState)).toBe(editorState);
    });
  });

  describe("removeLinkByEntity", () => {
    test("removes only that link wherever the caret is", () => {
      const editorState = select("c", 0);
      const entityKey = editorState
        .getCurrentContent()
        .getBlockForKey("b")
        .getEntityAt(7);
      const unlinked = removeLinkByEntity(editorState, entityKey);

      expect(urlAt(unlinked, "b", 7)).toBeNull();
      expect(urlAt(unlinked, "a", 5)).toBe("https://example.com/review");
    });
  });

  describe("getLinkEntityAtSelection", () => {
    const linkKey = select("a", 0).getCurrentContent().getBlockForKey("a").getEntityAt(5);

    test("finds the link a caret is inside", () => {
      expect(getLinkEntityAtSelection(select("a", 10))).toBe(linkKey);
      expect(getLinkEntityAtSelection(select("a", 20))).toBeNull();
    });

    test("ignores a caret at the start of a link or outside one", () => {
      expect(getLinkEntityAtSelection(select("a", 5))).toBeNull();
      expect(getLinkEntityAtSelection(select("a", 2))).toBeNull();
    });

    test("finds the link a selection starts in", () => {
      expect(getLinkEntityAtSelection(select("a", 5, "a", 22))).toBe(linkKey);
      expect(getLinkEntityAtSelection(select("a", 0, "a", 10))).toBeNull();
    });

    test("ignores entities that are not links", () => {
      expect(getLinkEntityAtSelection(select("c", 6, "c", 8))).toBeNull();
    });
  });
});
