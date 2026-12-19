import { describe, expect, it } from "vitest";
import { initials } from "../components/Avatar";

describe("initials", () => {
  it("builds initials from display names", () => {
    expect(initials("Alice Amini")).toBe("AA");
    expect(initials("bob")).toBe("BO");
  });
});
