import { describe, expect, it } from "vitest";
import { SHORT_COUNT, isLong, searchList, shortList } from "../lists/longList";

const people = ["أحمد", "Ali", "Omar", "Sami", "Rami", "Nour", "Hadi"].map((name, i) => ({ id: `p${i}`, name }));
const names = (list) => list.map((p) => p.name);

describe("long lists", () => {
  it("is long only past SHORT_COUNT rows", () => {
    expect(isLong(people.slice(0, SHORT_COUNT))).toBe(false);
    expect(isLong(people)).toBe(true);
  });

  it("shows the first rows of a long list, and all when expanded", () => {
    const short = shortList(people);
    expect(short.shown).toHaveLength(SHORT_COUNT);
    expect(short.hidden).toBe(2);
    expect(shortList(people, { expanded: true }).shown).toHaveLength(7);
  });

  it("keeps a short list whole", () => {
    expect(shortList(people.slice(0, 3)).hidden).toBe(0);
  });

  it("searches every match, ignoring hamza and case", () => {
    expect(names(searchList(people, "احمد"))).toEqual(["أحمد"]);
    expect(names(shortList(people, { query: "AMI" }).shown)).toEqual(["Sami", "Rami"]);
    expect(shortList(people, { query: "zzz" }).found).toBe(0);
  });

  it("searches with a custom text", () => {
    const lines = [{ id: "1", client: "Ali", item: "Car" }, { id: "2", client: "Omar", item: "Oil" }];
    expect(searchList(lines, "oil", (l) => `${l.client} ${l.item}`).map((l) => l.id)).toEqual(["2"]);
  });
});
