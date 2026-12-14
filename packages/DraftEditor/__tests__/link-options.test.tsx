// @ts-nocheck
import expect from "expect";
import { buildLinkData, getLinkOptions } from "../src/link-options";

const URL = "https://shop.test/deal";

describe("getLinkOptions", () => {
  test("reads new tab, nofollow and sponsored from link data", () => {
    expect(
      getLinkOptions({ url: URL, target: "_blank", rel: "nofollow  sponsored" })
    ).toEqual({ newTab: true, nofollow: true, sponsored: true });
  });

  test("reads rel values whatever their case", () => {
    expect(getLinkOptions({ url: URL, rel: "NoFollow SPONSORED" })).toEqual({
      newTab: false,
      nofollow: true,
      sponsored: true,
    });
  });

  test("defaults every option to off, whether or not the link was saved here", () => {
    const off = { newTab: false, nofollow: false, sponsored: false };
    expect(getLinkOptions({ url: URL })).toEqual(off);
    expect(getLinkOptions({ url: URL, "data-link-options": "true" })).toEqual(off);
    expect(getLinkOptions()).toEqual(off);
  });
});

describe("buildLinkData", () => {
  test("sets target and rel from the ticked options", () => {
    expect(
      buildLinkData({}, URL, { newTab: true, nofollow: true, sponsored: true })
    ).toEqual({ url: URL, target: "_blank", rel: "nofollow sponsored", "data-link-options": "true" });
  });

  test("drops target and rel when nothing is ticked", () => {
    expect(
      buildLinkData({ url: "old", target: "_blank", rel: "nofollow" }, URL, {
        newTab: false,
        nofollow: false,
        sponsored: false,
      })
    ).toEqual({ url: URL, "data-link-options": "true" });
  });

  test("keeps rel values it does not manage and keeps an imported href in step", () => {
    expect(
      buildLinkData({ url: "old", href: "old", rel: "ugc nofollow", title: "Deal" }, URL, {
        newTab: false,
        nofollow: false,
        sponsored: true,
      })
    ).toEqual({ url: URL, href: URL, rel: "ugc sponsored", title: "Deal", "data-link-options": "true" });
  });

  test("defaults to no options and copes with no data", () => {
    expect(buildLinkData(undefined, URL)).toEqual({ url: URL, "data-link-options": "true" });
  });
});
