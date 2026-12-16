import { describe, expect, it } from "vitest";
import { displayWhatsApp, normalizeWhatsApp, productSchema, reportSchema, shopSchema, PRICE_CONFIRM } from "@/lib/validation";

const product = {
  name: "Fataya",
  price: "150",
  oldPrice: "",
  unit: "pièce",
  category: "manger",
  imagePath: "",
  gallery: [],
  description: "",
  available: true,
  until: "",
  stock: "",
};

describe("numéros WhatsApp (AN-012)", () => {
  it.each([
    ["77 123 45 67", "221771234567"],
    ["771234567", "221771234567"],
    ["+221 77 123 45 67", "221771234567"],
    ["00221771234567", "221771234567"],
    ["221771234567", "221771234567"],
    ["+33 6 12 34 56 78", "33612345678"],
  ])("%s → %s", (input, out) => expect(normalizeWhatsApp(input)).toBe(out));

  it.each(["", "123", "77 12", "abc", "+221 12 345 67 89"])("refuse « %s »", (input) => expect(normalizeWhatsApp(input)).toBeNull());

  it("affiche le format national pour le Sénégal", () => {
    expect(displayWhatsApp("221771234567")).toBe("77 123 45 67");
  });
});

describe("boutique", () => {
  const shop = { shopName: "Madd & Co", firstName: "Awa", promo: "", bio: "", whatsapp: "77 123 45 67", color: "#ff6b1a" };
  it("accepte une boutique valide et normalise le numéro", () => {
    const r = shopSchema.safeParse(shop);
    expect(r.success && r.data.whatsapp).toBe("221771234567");
  });
  it("refuse une couleur hors palette et un nom trop court", () => {
    expect(shopSchema.safeParse({ ...shop, color: "#000001" }).success).toBe(false);
    expect(shopSchema.safeParse({ ...shop, shopName: "A" }).success).toBe(false);
  });
});

describe("prix (AN-013)", () => {
  it("accepte un prix normal", () => expect(productSchema.safeParse(product).success).toBe(true));
  it.each(["0", "4", "-100", "1000001", "12.5", "abc"])("refuse le prix %s", (price) =>
    expect(productSchema.safeParse({ ...product, price }).success).toBe(false),
  );
  it("exige une confirmation au-delà du seuil", () => {
    expect(productSchema.safeParse({ ...product, price: String(PRICE_CONFIRM) }).success).toBe(false);
    expect(productSchema.safeParse({ ...product, price: String(PRICE_CONFIRM), priceConfirmed: true }).success).toBe(true);
  });
  it("l'ancien prix doit être plus élevé", () => {
    expect(productSchema.safeParse({ ...product, oldPrice: "100" }).success).toBe(false);
    expect(productSchema.safeParse({ ...product, oldPrice: "200" }).success).toBe(true);
  });
  it("refuse une photo hors des dossiers autorisés", () => {
    expect(productSchema.safeParse({ ...product, imagePath: "https://evil.example/x.jpg" }).success).toBe(false);
    expect(productSchema.safeParse({ ...product, imagePath: "../../etc/passwd" }).success).toBe(false);
    expect(productSchema.safeParse({ ...product, gallery: Array(5).fill("/demo/a.webp") }).success).toBe(false);
  });
});

describe("signalement", () => {
  it("exige une cible et un motif connu", () => {
    expect(reportSchema.safeParse({ productId: null, vendorId: null, reason: "arnaque", details: "" }).success).toBe(false);
    expect(
      reportSchema.safeParse({ productId: "00000000-0000-4000-9000-000000000001", vendorId: null, reason: "inconnu", details: "" }).success,
    ).toBe(false);
    expect(
      reportSchema.safeParse({ productId: "00000000-0000-4000-9000-000000000001", vendorId: null, reason: "arnaque", details: "" }).success,
    ).toBe(true);
  });
});
