import { describe, it, expect } from "vitest";
import { pdfFileName } from "../projects/pdf";

describe("pdfFileName", () => {
  it("joins the parts and drops the characters a file name cannot have", () => {
    expect(pdfFileName("أبو أحمد", "حفارة 1/2")).toBe("أبو أحمد-حفارة 1-2.pdf");
    expect(pdfFileName(undefined, "project-report")).toBe("project-report.pdf");
  });
});
