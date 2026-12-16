import { describe, expect, it } from "vitest";
import { discount, formatPrice, isLive, lowStock, slugify, waLink } from "@/lib/catalog";
import { formatUntil, timeFromUntil, untilFromTime } from "@/lib/time";
import { safeNext } from "@/lib/server/fingerprint";

const now = Date.parse("2026-12-16T10:00:00Z");
const open = { selling: true, status: "approved" as const };

describe("disponible maintenant (AN-040)", () => {
  it("disponible, boutique ouverte", () => expect(isLive({ available: true, until: null, hidden: false }, open, now)).toBe(true));
  it("heure limite dépassée", () => expect(isLive({ available: true, until: "2026-12-16T09:59:00Z", hidden: false }, open, now)).toBe(false));
  it("heure limite à venir", () => expect(isLive({ available: true, until: "2026-12-16T14:00:00Z", hidden: false }, open, now)).toBe(true));
  it("annonce masquée par la modération", () => expect(isLive({ available: true, until: null, hidden: true }, open, now)).toBe(false));
  it("boutique fermée ou en attente", () => {
    expect(isLive({ available: true, until: null, hidden: false }, { selling: false, status: "approved" }, now)).toBe(false);
    expect(isLive({ available: true, until: null, hidden: false }, { selling: true, status: "pending" }, now)).toBe(false);
  });
});

describe("heures de Dakar", () => {
  it("14:00 aujourd'hui → ISO UTC+0", () => expect(untilFromTime("14:00", new Date(now))).toBe("2026-12-16T14:00:00.000Z"));
  it("heure passée → null", () => expect(untilFromTime("08:00", new Date(now))).toBeNull());
  it("heure invalide → null", () => expect(untilFromTime("25:00", new Date(now))).toBeNull());
  it("aller-retour", () => expect(timeFromUntil("2026-12-16T12:30:00Z")).toBe("12:30"));
  it("affichage", () => {
    expect(formatUntil("2026-12-16T14:00:00Z")).toBe("14 h");
    expect(formatUntil("2026-12-16T12:30:00Z")).toBe("12 h 30");
  });
});

describe("affichage", () => {
  it("prix en FCFA avec espace", () => expect(formatPrice(1500)).toBe("1 500 FCFA"));
  it("remise", () => {
    expect(discount({ price: 750, oldPrice: 1000 })).toBe(25);
    expect(discount({ price: 750, oldPrice: null })).toBe(0);
  });
  it("stock bas seulement si mis à jour récemment (AN-041)", () => {
    expect(lowStock({ stock: 3, stockFresh: true })).toBe(true);
    expect(lowStock({ stock: 3, stockFresh: false })).toBe(false);
    expect(lowStock({ stock: 0, stockFresh: true })).toBe(false);
  });
  it("slug", () => expect(slugify("Café Touba & Cie !")).toBe("cafe-touba-cie"));
  it("lien WhatsApp encodé, sans promesse de vente", () => {
    const url = waLink({ firstName: "Awa", whatsapp: "221771234567" }, { name: "Jus de bouye", price: 500 });
    expect(url.startsWith("https://wa.me/221771234567?text=")).toBe(true);
    expect(decodeURIComponent(url.split("text=")[1])).toContain("Jus de bouye (500 FCFA)");
  });
});

describe("redirection après connexion", () => {
  it.each([
    ["/vendeur", "/vendeur"],
    ["//evil.example", "/"],
    ["/\\evil.example", "/"],
    ["https://evil.example", "/"],
    [undefined, "/"],
  ])("%s → %s", (input, out) => expect(safeNext(input)).toBe(out));
});
