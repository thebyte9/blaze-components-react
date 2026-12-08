// @ts-nocheck
import { fireEvent, render } from "@testing-library/react";
import expect from "expect";
import React from "react";
import InlineToolbar from "../src/InlineToolbar";
import { selectIn } from "./fixtures";

const renderToolbar = (editorState, onChange = jest.fn()) =>
  render(
    <InlineToolbar
      editorState={editorState}
      setEditorState={jest.fn()}
      selectionRect={{ left: 0, width: 0, right: 0, top: 0, bottom: 0, height: 0 }}
      showAddLinkModal={jest.fn()}
      onChange={onChange}
      visible
    />
  );

const ACTIVE = "editor-view__inlinetoolbar--item__active";

describe("InlineToolbar remove link", () => {
  test("shows Remove link right after Link when the selection is in a link", () => {
    const { getByLabelText } = renderToolbar(selectIn(12, 15));
    const link = getByLabelText("Link");
    const remove = getByLabelText("Remove link");

    expect(link.nextSibling).toBe(remove);
    expect(link.className).toContain(ACTIVE);
    expect(remove.getAttribute("title")).toBe("Remove link (Ctrl/Cmd+Shift+K)");
  });

  test("removes the whole link on mouse down", () => {
    const onChange = jest.fn();
    const { getByTestId } = renderToolbar(selectIn(12, 15), onChange);

    fireEvent.mouseDown(getByTestId("remove-link"));

    const [unlinked] = onChange.mock.calls[0];
    const block = unlinked.getCurrentContent().getBlockForKey("a");
    expect(block.getEntityAt(9)).toBeNull();
    expect(block.getEntityAt(19)).toBeNull();
    expect(block.getText()).toBe("Read our full review now");
  });

  test("hides Remove link outside a link", () => {
    const { queryByLabelText, getByLabelText } = renderToolbar(selectIn(0, 4));

    expect(queryByLabelText("Remove link")).toBeNull();
    expect(getByLabelText("Link").className).not.toContain(ACTIVE);
  });
});
