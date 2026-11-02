import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

const openapiPath = path.resolve(
  __dirname,
  "../../../packages/openapi/openapi.yaml",
);

describe("OpenAPI contract (@zoi3/openapi)", () => {
  const doc = parse(readFileSync(openapiPath, "utf8")) as {
    openapi: string;
    paths: Record<string, Record<string, { operationId?: string }>>;
    components: { schemas: Record<string, unknown> };
  };

  it("is OpenAPI 3.x with rate-card admin paths", () => {
    expect(doc.openapi.startsWith("3.")).toBe(true);
    expect(doc.paths["/api/admin/rate-cards/origins"]).toBeTruthy();
    expect(doc.paths["/api/admin/rate-cards/collections"]).toBeTruthy();
    expect(
      doc.paths["/api/admin/rate-cards/collections/{collectionId}/publish"],
    ).toBeTruthy();
    expect(doc.paths["/api/admin/rate-cards/quote"]).toBeTruthy();
  });

  it("names every operation", () => {
    for (const [route, methods] of Object.entries(doc.paths)) {
      for (const [method, op] of Object.entries(methods)) {
        if (method.startsWith("x-") || method === "parameters") continue;
        expect(op.operationId, `${method.toUpperCase()} ${route}`).toBeTruthy();
      }
    }
  });

  it("defines core schemas used by the admin UI flow", () => {
    for (const name of [
      "ShippingOrigin",
      "RateCardCollection",
      "RateRow",
      "Revision",
      "QuoteRequest",
      "QuoteResult",
      "ErrorBody",
    ]) {
      expect(doc.components.schemas[name], name).toBeTruthy();
    }
  });
});
