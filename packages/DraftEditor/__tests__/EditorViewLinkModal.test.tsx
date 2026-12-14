// @ts-nocheck
import { fireEvent, render } from "@testing-library/react";
import expect from "expect";
import { convertFromRaw, EditorState, SelectionState } from "draft-js";
import React from "react";
import EditorViewLinkModal from "../src/EditorViewLinkModal";
import { block } from "./block";
import { LINK_URL, linkEntityKey, rawWithLink, selectIn } from "./fixtures";

const OFF = { newTab: false, nofollow: false, sponsored: false };
const linkData = {
  url: LINK_URL,
  target: "_blank",
  rel: "sponsored",
  "data-link-options": "true",
};

const renderModal = (props) => {
  const handlers = { onClose: jest.fn(), onRemove: jest.fn(), onSave: jest.fn() };
  const utils = render(
    <EditorViewLinkModal editorState={selectIn(0)} {...handlers} {...props} />
  );
  const option = (key) => utils.getByTestId(`link-option-${key}`);
  return { ...utils, ...handlers, ...props, option };
};

const clickedLink = (editorState) => ({
  contentState: editorState.getCurrentContent(),
  entityKey: linkEntityKey(editorState),
});

describe("EditorViewLinkModal remove link", () => {
  test("offers Remove link when the selection is in a link", () => {
    const { getByTestId, getByText, onRemove } = renderModal({
      editorState: selectIn(12, 15),
    });

    expect(getByText("Edit link")).toBeDefined();
    fireEvent.click(getByTestId("link-modal-remove-button"));
    expect(onRemove).toHaveBeenCalledWith(null);
  });

  test("passes the clicked link to onRemove", () => {
    const editorState = selectIn(0);
    const linkContentState = clickedLink(editorState);
    const { getByTestId, onRemove } = renderModal({ editorState, linkContentState });

    fireEvent.click(getByTestId("link-modal-remove-button"));
    expect(onRemove).toHaveBeenCalledWith(linkContentState);
  });

  test("lays out its own footer as Remove link, Cancel, Apply", () => {
    const { container, getByTestId } = renderModal({ editorState: selectIn(12, 15) });
    const footers = container.querySelectorAll(".modal__footer");
    const buttons = Array.from(footers[0].querySelectorAll("button"));

    expect(container.querySelector(".modal").className).toContain("editor-view-link-modal");
    expect(footers.length).toBe(1);
    expect(footers[0].className).toContain("editor-view-link-modal__footer");
    expect(buttons.map((button) => button.textContent)).toEqual([
      "Remove link",
      "Cancel",
      "Apply",
    ]);
    expect(getByTestId("link-modal-remove-button").className).toContain(
      "button--remove-link"
    );
    expect(getByTestId("link-modal-cancel-button").className).toContain("button--cancel");
  });

  test("Cancel closes without saving", () => {
    const { getByTestId, onClose, onSave } = renderModal({ editorState: selectIn(12, 15) });

    fireEvent.click(getByTestId("link-modal-cancel-button"));
    expect(onClose).toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
  });

  test("hides Remove link for a new link or without onRemove", () => {
    const newLink = renderModal({ editorState: selectIn(0, 4) });
    expect(newLink.queryByTestId("link-modal-remove-button")).toBeNull();
    expect(newLink.getByText("Insert URL")).toBeDefined();
    newLink.unmount();

    const noHandler = renderModal({ editorState: selectIn(12, 15), onRemove: undefined });
    expect(noHandler.queryByTestId("link-modal-remove-button")).toBeNull();
  });
});

describe("EditorViewLinkModal caret inside a link", () => {
  test("edits that link, as clicking it does", () => {
    const editorState = selectIn(12);
    const { getByTestId, getByText, onRemove, onSave } = renderModal({ editorState });

    expect(getByText("Edit link")).toBeDefined();
    expect(getByTestId("link-input").value).toBe(LINK_URL);

    fireEvent.click(getByTestId("link-modal-save-button"));
    expect(onSave).toHaveBeenCalledWith(
      LINK_URL,
      expect.objectContaining({ entityKey: linkEntityKey(editorState) }),
      OFF
    );

    fireEvent.click(getByTestId("link-modal-remove-button"));
    expect(onRemove).toHaveBeenCalledWith(
      expect.objectContaining({ entityKey: linkEntityKey(editorState) })
    );
  });

  test("starts a new link when the caret is at the edge of a link", () => {
    const { getByTestId, getByText, queryByTestId } = renderModal({
      editorState: selectIn(9),
    });

    expect(getByText("Insert URL")).toBeDefined();
    expect(getByTestId("link-input").value).toBe("");
    expect(queryByTestId("link-modal-remove-button")).toBeNull();
  });
});

describe("EditorViewLinkModal link options", () => {
  test("shows the options of a clicked link and saves the changed ones", () => {
    const editorState = selectIn(0, 0, linkData);
    const linkContentState = clickedLink(editorState);
    const { getByTestId, onSave, option } = renderModal({ editorState, linkContentState });

    expect(option("newTab").checked).toBe(true);
    expect(option("nofollow").checked).toBe(false);
    expect(option("sponsored").checked).toBe(true);

    fireEvent.click(option("newTab"));
    fireEvent.click(option("nofollow"));
    fireEvent.click(getByTestId("link-modal-save-button"));

    expect(onSave).toHaveBeenCalledWith(LINK_URL, linkContentState, {
      newTab: false,
      nofollow: true,
      sponsored: true,
    });
  });

  test("shows and saves the options of the link the caret is in", () => {
    const editorState = selectIn(12, 12, linkData);
    const { getByTestId, onSave, option } = renderModal({ editorState });

    expect(option("newTab").checked).toBe(true);
    expect(option("sponsored").checked).toBe(true);

    fireEvent.click(option("sponsored"));
    fireEvent.click(getByTestId("link-modal-save-button"));

    expect(onSave).toHaveBeenCalledWith(
      LINK_URL,
      expect.objectContaining({ entityKey: linkEntityKey(editorState) }),
      { newTab: true, nofollow: false, sponsored: false }
    );
  });

  test("shows the options of a link the selection starts in", () => {
    const { option } = renderModal({ editorState: selectIn(12, 22, linkData) });

    expect(option("sponsored").checked).toBe(true);
  });

  test("shows the options of a link a selection starts in across blocks", () => {
    const raw = rawWithLink(linkData);
    raw.blocks.push(block("b", "Next paragraph", [], []));
    const editorState = EditorState.acceptSelection(
      EditorState.createWithContent(convertFromRaw(raw)),
      SelectionState.createEmpty("a").merge({ focusKey: "b", anchorOffset: 12, focusOffset: 3 })
    );
    const { getByTestId, option } = renderModal({ editorState });

    expect(getByTestId("link-input").value).toBe(LINK_URL);
    expect(option("newTab").checked).toBe(true);
    expect(option("sponsored").checked).toBe(true);
  });

  test("opens an older link with only the options stored on it", () => {
    const { option } = renderModal({
      editorState: selectIn(12, 12, { url: LINK_URL, rel: "sponsored" }),
    });

    expect(option("newTab").checked).toBe(false);
    expect(option("nofollow").checked).toBe(false);
    expect(option("sponsored").checked).toBe(true);
  });

  test("starts a new link with every option off and says links are followed", () => {
    const { getByTestId, getByText, onSave } = renderModal({
      editorState: selectIn(0, 4, linkData),
    });

    expect(getByText("Link options")).toBeDefined();
    expect(getByText("Links are followed unless nofollow or Sponsored is ticked.")).toBeDefined();

    fireEvent.click(getByTestId("link-modal-save-button"));
    expect(onSave).toHaveBeenCalledWith("", null, OFF);
  });
});
