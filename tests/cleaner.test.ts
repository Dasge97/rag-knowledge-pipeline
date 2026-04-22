import { describe, expect, it } from "vitest";
import { cleanPage } from "../src/cleaner/contentCleaner.js";

describe("content cleaner", () => {
  it("removes noise and keeps meaningful text structures", () => {
    const page = {
      url: "https://example.com/pricing",
      title: "Pricing",
      status: 200,
      depth: 0,
      fetchedAt: new Date().toISOString(),
      html: `
        <html><body>
          <nav>Home Pricing</nav>
          <h1>Precios empresa</h1>
          <p>Si el cliente supera 100 usuarios, se aplica tarifa premium.</p>
          <ul><li>Facturacion mensual</li></ul>
          <table><tr><th>Plan</th><th>Precio</th></tr><tr><td>Pro</td><td>99</td></tr></table>
          <script>console.log('x')</script>
        </body></html>
      `
    };

    const result = cleanPage(page);

    expect(result.cleanedText).toContain("## Precios empresa");
    expect(result.cleanedText).toContain("Facturacion mensual");
    expect(result.cleanedText).toContain("TABLE:");
    expect(result.cleanedText).not.toContain("console.log");
    expect(result.cleanedText).not.toContain("Home Pricing");
  });
});
