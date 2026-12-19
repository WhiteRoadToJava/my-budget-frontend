import { describe, expect, it } from "vitest";
import { PROJECT_TABS, nextTab, tabFromParams, workersBadge } from "../projects/projectTabs";

const params = (query) => new URLSearchParams(query);

describe("project tabs", () => {
  it("reads the tab from the address bar", () => {
    expect(tabFromParams(params(""))).toBe("transactions");
    expect(tabFromParams(params("tab=partners"))).toBe("partners");
    expect(tabFromParams(params("tab=nonsense"))).toBe("transactions");
  });

  it("opens the workers tab for a worker's message", () => {
    expect(tabFromParams(params("messages=w1"))).toBe("workers");
    expect(tabFromParams(params("tab=items&messages=w1"))).toBe("items");
  });

  it("counts new messages and open objections for the badge", () => {
    expect(workersBadge([{ unread: 2, openObjections: 1 }, { unread: 0 }, {}])).toBe(3);
    expect(workersBadge()).toBe(0);
  });

  it("goes round with the arrow keys", () => {
    expect(nextTab(PROJECT_TABS, "about", 1)).toBe("transactions");
    expect(nextTab(PROJECT_TABS, "transactions", -1)).toBe("about");
  });
});
