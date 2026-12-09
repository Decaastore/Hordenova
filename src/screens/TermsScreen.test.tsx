import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { LanguageProvider } from "@/i18n/LanguageContext";
import { getAuctionMinBid } from "@/config/marketplace";
import { TermsScreen } from "./TermsScreen";

describe("TermsScreen", () => {
  it("shows every section with no raw keys, the out-of-game sales rule and the real price floors", () => {
    const html = renderToStaticMarkup(
      <LanguageProvider>
        <TermsScreen onNavigate={() => {}} onPlay={() => {}} />
      </LanguageProvider>,
    );
    for (const id of ["ACCEPT", "ACCOUNT", "GEMS", "TRADE", "RMT", "CONDUCT", "CHANGES", "CONTACT"]) expect(html).toContain(`data-testid="terms-${id}"`);
    const text = html.replace(/<style>[\s\S]*?<\/style>/g, "").replace(/<[^>]*>/g, " ").replace(/&#x27;/g, "'");
    expect(text).not.toMatch(/terms\.\w|undefined|NaN|\{\w+\}/);
    expect(text).toMatch(/doesn't sell, buy, broker or guarantee|não vende, não compra, não intermedeia e não garante/);
    const mythic = getAuctionMinBid("MYTHIC");
    expect(text.replace(/[.,\s]/g, "")).toContain(`${mythic}`);
  });
});
