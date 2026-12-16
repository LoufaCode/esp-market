import { service } from "../support/supa";

/** Remet à zéro les compteurs anti-abus de la pile locale (les tests se connectent souvent depuis 127.0.0.1). */
export default async function globalSetup() {
  const { error } = await service().from("rate_events").delete().like("key", "otp:%");
  if (error) throw error;
}
