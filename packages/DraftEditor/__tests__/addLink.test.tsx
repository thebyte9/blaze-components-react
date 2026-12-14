// @ts-nocheck
import { fireEvent } from "@testing-library/react";
import expect from "expect";
import { block } from "./block";
import { LINK_URL } from "./fixtures";
import { lastValue, mockSelection, renderEditor } from "./render-editor";

const URL = "https://shop.test/deal";

const linkDataIn = (value) => Object.values(value.entityMap).map(({ data }) => data);

const setUrl = (getByTestId, url) =>
  fireEvent.change(getByTestId("link-input"), { target: { value: url } });

describe("DraftEditor link options", () => {
  beforeAll(mockSelection);

  test("saves exactly the options ticked on a clicked link", () => {
    const { getByTestId, getByText, onChange } = renderEditor();

    fireEvent.click(getByText("full review"));
    fireEvent.click(getByTestId("link-option-newTab"));
    fireEvent.click(getByTestId("link-option-sponsored"));
    fireEvent.click(getByTestId("link-modal-save-button"));

    expect(linkDataIn(lastValue(onChange))).toEqual([
      { rel: "sponsored", target: "_blank", url: LINK_URL, "data-link-options": "true" },
    ]);
  });

  test("keeps the data of a link whose text is selected and re-linked", () => {
    const linkData = { href: "https://old.test", rel: "ugc", title: "Deal", url: "https://old.test" };
    const { getByTestId, getByText, onChange, press } = renderEditor({
      blocks: [block("a", "full review", [{ key: 0, length: 11, offset: 0 }])],
      entityMap: { 0: { data: linkData, mutability: "MUTABLE", type: "LINK" } },
    });

    press(65); // select all
    press(75); // Ctrl/Cmd+K
    expect(getByText("Edit link")).toBeDefined();
    expect(getByTestId("link-input").value).toBe("https://old.test");

    setUrl(getByTestId, URL);
    fireEvent.click(getByTestId("link-option-sponsored"));
    fireEvent.click(getByTestId("link-modal-save-button"));

    const value = lastValue(onChange);
    expect(value.blocks[0].entityRanges).toEqual([{ key: 0, length: 11, offset: 0 }]);
    expect(linkDataIn(value)).toEqual([
      { href: URL, rel: "ugc sponsored", title: "Deal", url: URL, "data-link-options": "true" },
    ]);
  });

  test("Ctrl/Cmd+K with no text selected inserts the URL as a link", () => {
    const { getByTestId, getByText, onChange, press } = renderEditor();

    press(75);
    expect(getByText("Insert URL")).toBeDefined();

    setUrl(getByTestId, URL);
    fireEvent.click(getByTestId("link-option-nofollow"));
    fireEvent.click(getByTestId("link-modal-save-button"));

    const value = lastValue(onChange);
    expect(value.blocks[0].text).toBe(`${URL}Read our full review now`);
    expect(value.blocks[0].entityRanges[0]).toEqual({ key: 0, length: URL.length, offset: 0 });
    expect(linkDataIn(value)[0]).toEqual({ rel: "nofollow", url: URL, "data-link-options": "true" });
  });
});
