// @ts-nocheck
import { fireEvent, render } from "@testing-library/react";
import React from "react";
import DraftEditor from "../src";
import { RAW_WITH_LINK } from "./fixtures";

declare let window: any;

// jsdom has no real selection for Draft to read or write.
const mockSelection = () => {
  window.scrollTo = () => ({});
  window.getSelection = () => ({
    addRange: () => ({}),
    extend: () => ({}),
    rangeCount: 0,
    removeAllRanges: () => ({}),
  });
  document.createRange = () => ({ setStart: () => ({}) });
};

const lastValue = (onChange) => {
  const calls = onChange.mock.calls;
  return JSON.parse(calls[calls.length - 1][0].event.target.value);
};

const renderEditor = (raw = RAW_WITH_LINK) => {
  const onChange = jest.fn();
  const utils = render(<DraftEditor value={JSON.stringify(raw)} onChange={onChange} />);
  const editor = utils.container.querySelector(".public-DraftEditor-content");
  const press = (keyCode, extra = {}) =>
    fireEvent.keyDown(editor, {
      ctrlKey: true,
      keyCode,
      metaKey: true,
      which: keyCode,
      ...extra,
    });

  return { ...utils, editor, onChange, press };
};

export { lastValue, mockSelection, renderEditor };
