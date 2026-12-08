// @ts-nocheck
import { fireEvent, render } from "@testing-library/react";
import expect from "expect";
import React from "react";
import EditorViewLinkModal from "../src/EditorViewLinkModal";
import { linkEntityKey, selectIn } from "./fixtures";

const renderModal = (props) =>
  render(
    <EditorViewLinkModal
      editorState={selectIn(0)}
      onClose={jest.fn()}
      onSave={jest.fn()}
      onRemove={jest.fn()}
      {...props}
    />
  );

describe("EditorViewLinkModal remove link", () => {
  test("offers Remove link when the selection is in a link", () => {
    const onRemove = jest.fn();
    const { getByTestId, getByText } = renderModal({
      editorState: selectIn(12, 15),
      onRemove,
    });

    expect(getByText("Edit link")).toBeDefined();
    fireEvent.click(getByTestId("link-modal-remove-button"));
    expect(onRemove).toHaveBeenCalledWith(null);
  });

  test("passes the clicked link to onRemove", () => {
    const onRemove = jest.fn();
    const editorState = selectIn(0);
    const linkContentState = {
      contentState: editorState.getCurrentContent(),
      entityKey: linkEntityKey(editorState),
    };
    const { getByTestId } = renderModal({ editorState, linkContentState, onRemove });

    fireEvent.click(getByTestId("link-modal-remove-button"));
    expect(onRemove).toHaveBeenCalledWith(linkContentState);
  });

  test("puts Remove link before Save", () => {
    const { getByTestId } = renderModal({ editorState: selectIn(12, 15) });
    const remove = getByTestId("link-modal-remove-button");
    const save = getByTestId("link-modal-save-button");

    expect(remove.nextSibling).toBe(save);
    expect(remove.className).toContain("button--remove-link");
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
