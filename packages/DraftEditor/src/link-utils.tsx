// @ts-nocheck
import { EditorState, Modifier, SelectionState } from "draft-js";
import { APPLY_ENTITY, LINK } from "./constants";

const isLink = (contentState, entityKey) =>
  !!entityKey && contentState.getEntity(entityKey).getType() === LINK;

const getBlocksInSelection = (contentState, selection) => {
  const startKey = selection.getStartKey();
  const endKey = selection.getEndKey();

  return contentState
    .getBlockMap()
    .toSeq()
    .skipUntil((_, key) => key === startKey)
    .takeUntil((_, key) => key === endKey)
    .concat([[endKey, contentState.getBlockForKey(endKey)]])
    .toList();
};

// A collapsed caret only counts with link text on both sides,
// which is when Draft would carry the link on to typed text.
const overlapsSelection = (selection, block, start, end) => {
  const blockKey = block.getKey();
  const from =
    blockKey === selection.getStartKey() ? selection.getStartOffset() : 0;
  const to =
    blockKey === selection.getEndKey()
      ? selection.getEndOffset()
      : block.getLength();

  if (selection.isCollapsed()) {
    return start < from && from < end;
  }
  return start < to && end > from;
};

const getSelectedLinkRanges = (editorState) => {
  const contentState = editorState.getCurrentContent();
  const selection = editorState.getSelection();
  const ranges = [];

  getBlocksInSelection(contentState, selection).forEach((block) => {
    block.findEntityRanges(
      (character) => isLink(contentState, character.getEntity()),
      (start, end) => {
        if (overlapsSelection(selection, block, start, end)) {
          ranges.push({ blockKey: block.getKey(), start, end });
        }
      }
    );
  });

  return ranges;
};

const getLinkRangesByEntity = (editorState, entityKey) => {
  const ranges = [];

  editorState
    .getCurrentContent()
    .getBlockMap()
    .forEach((block) => {
      block.findEntityRanges(
        (character) => character.getEntity() === entityKey,
        (start, end) => ranges.push({ blockKey: block.getKey(), start, end })
      );
    });

  return ranges;
};

const unlinkRanges = (editorState, ranges) => {
  if (!ranges.length) {
    return editorState;
  }

  const contentState = ranges.reduce(
    (content, { blockKey, start, end }) =>
      Modifier.applyEntity(
        content,
        SelectionState.createEmpty(blockKey).merge({
          anchorOffset: start,
          focusOffset: end,
        }),
        null
      ),
    editorState.getCurrentContent()
  );
  const selection = editorState.getSelection();

  // applyEntity leaves selectionAfter on the last range, which redo would select.
  return EditorState.acceptSelection(
    EditorState.push(
      editorState,
      contentState.set("selectionAfter", selection),
      APPLY_ENTITY
    ),
    selection
  );
};

const hasSelectedLink = (editorState) =>
  getSelectedLinkRanges(editorState).length > 0;

// The link a caret sits inside, or the link at the start of a selection.
const getLinkEntityAtSelection = (editorState) => {
  const contentState = editorState.getCurrentContent();
  const selection = editorState.getSelection();
  const block = contentState.getBlockForKey(selection.getStartKey());
  const offset = selection.getStartOffset();
  const entityKey = block.getEntityAt(offset);

  if (!isLink(contentState, entityKey)) {
    return null;
  }
  if (
    selection.isCollapsed() &&
    (offset === 0 || block.getEntityAt(offset - 1) !== entityKey)
  ) {
    return null;
  }
  return entityKey;
};

// Removes every link the selection touches, whole, keeping its text.
const removeSelectedLinks = (editorState) =>
  unlinkRanges(editorState, getSelectedLinkRanges(editorState));

const removeLinkByEntity = (editorState, entityKey) =>
  unlinkRanges(editorState, getLinkRangesByEntity(editorState, entityKey));

export {
  getLinkEntityAtSelection,
  getSelectedLinkRanges,
  hasSelectedLink,
  removeSelectedLinks,
  removeLinkByEntity,
};
