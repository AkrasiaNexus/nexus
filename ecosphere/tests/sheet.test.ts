import { describe, expect, it } from "vitest";
import { parseCsv, sheetCsvUrl, sheetTotals, wasteTypeOf } from "@/lib/sheet";

describe("sheet import", () => {
  it("parses quoted CSV cells with commas and quotes", () => {
    expect(parseCsv('a,"b, c","say ""hi"""\r\n1,2,3\n')).toEqual([["a", "b, c", 'say "hi"'], ["1", "2", "3"]]);
  });

  it("totals a wide weekly sheet (one column per waste type) and skips the Total row", () => {
    const csv = "Weekly waste log\nDay,Plastic (kg),Paper,Food waste,E-waste\nMon,2,1.5,3,\nTue,1.5,\"2,5\",1,0.4\nTotal,3.5,4,4,0.4";
    expect(sheetTotals(csv)).toEqual({ PLASTIC: 3.5, PAPER: 4, ORGANIC: 4, EWASTE: 0.4 });
  });

  it("totals a long sheet (type column + weight column), unknown items as Other", () => {
    const csv = "Date,Waste type,Weight (kg)\n1 Dec,Plastic,2\n2 Dec,Cans,1.2 kg\n3 Dec,plastic bottles,3\n4 Dec,Unknown thing,9";
    expect(sheetTotals(csv)).toEqual({ PLASTIC: 5, METAL: 1.2, OTHER: 9 });
  });

  it("returns nothing for a sheet without waste columns", () => {
    expect(sheetTotals("Name,Age\nA,3")).toEqual({});
  });

  it("does not misread look-alike words", () => {
    expect(wasteTypeOf("carpet")).toBeNull();
    expect(wasteTypeOf("scan")).toBeNull();
  });

  it("only builds export URLs for Google Sheets links", () => {
    expect(sheetCsvUrl("https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/edit#gid=42"))
      .toBe("https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/export?format=csv&gid=42");
    expect(sheetCsvUrl("https://evil.example/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz")).toBeNull();
    expect(sheetCsvUrl("https://docs.google.com.evil.example/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz")).toBeNull();
  });
});
