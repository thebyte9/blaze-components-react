// @ts-nocheck
import { fireEvent } from "@testing-library/react";
import expect from "expect";
import { lastValue, mockSelection, renderEditor } from "./render-editor";

describe("DraftEditor link removal and key commands", () => {
  beforeAll(mockSelection);

  test("Remove link in the link modal unlinks the clicked link and keeps its text", () => {
    const { getByText, getByTestId, onChange, queryByTestId } = renderEditor();

    fireEvent.click(getByText("full review"));
    fireEvent.click(getByTestId("link-modal-remove-button"));

    const value = lastValue(onChange);
    expect(value.blocks[0].entityRanges).toEqual([]);
    expect(value.blocks[0].text).toBe("Read our full review now");
    expect(queryByTestId("link-modal-remove-button")).toBeNull();
  });

  test("saving a clicked link with an empty URL removes it", () => {
    const { container, getByText, getByTestId, onChange } = renderEditor();

    fireEvent.click(getByText("full review"));
    fireEvent.change(container.ownerDocument.querySelector(".modal input"), {
      target: { value: "" },
    });
    fireEvent.click(getByTestId("link-modal-save-button"));

    expect(lastValue(onChange).blocks[0].entityRanges).toEqual([]);
  });

  test("Ctrl/Cmd+Shift+K removes the selected link", () => {
    const { press, onChange } = renderEditor();

    press(65); // select all
    press(75, { shiftKey: true });

    expect(lastValue(onChange).blocks[0].entityRanges).toEqual([]);
  });

  test("Ctrl/Cmd+Shift+K with no link selected changes nothing", () => {
    const { press, onChange } = renderEditor();
    const calls = onChange.mock.calls.length;

    press(75, { shiftKey: true });

    expect(onChange.mock.calls.length).toBe(calls);
  });

  test("Ctrl/Cmd+B formats and Ctrl/Cmd+Z undoes it", () => {
    const { press, onChange } = renderEditor();

    press(65); // select all
    press(66);
    expect(lastValue(onChange).blocks[0].inlineStyleRanges).toEqual([
      { offset: 0, length: 24, style: "BOLD" },
    ]);

    press(90);
    expect(lastValue(onChange).blocks[0].inlineStyleRanges).toEqual([]);
  });

  test("Ctrl/Cmd+Shift+Z and Ctrl+Y redo an undone change", () => {
    const { press, onChange } = renderEditor();
    const bold = [{ offset: 0, length: 24, style: "BOLD" }];

    press(65); // select all
    press(66);
    press(90);
    press(90, { shiftKey: true });
    expect(lastValue(onChange).blocks[0].inlineStyleRanges).toEqual(bold);

    press(90);
    press(89, { metaKey: false }); // Ctrl+Y outside macOS
    expect(lastValue(onChange).blocks[0].inlineStyleRanges).toEqual(bold);
  });

  test("Ctrl/Cmd+Shift+Z with nothing to redo changes nothing", () => {
    const { press, onChange } = renderEditor();

    press(65);
    press(66);
    press(90, { shiftKey: true });

    expect(lastValue(onChange).blocks[0].inlineStyleRanges).toEqual([
      { offset: 0, length: 24, style: "BOLD" },
    ]);
  });

  test("Ctrl/Cmd+Z undoes Remove link in one step", () => {
    const { press, onChange } = renderEditor();

    press(65);
    press(75, { shiftKey: true });
    press(90);

    expect(lastValue(onChange).blocks[0].entityRanges).toEqual([
      { offset: 9, length: 11, key: 0 },
    ]);
  });
});
