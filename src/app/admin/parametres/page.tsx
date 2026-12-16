import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/data";
import { SettingsForm } from "./SettingsForm";
import { AdminFrame } from "../Frame";

export const metadata = { title: "Paramètres" };

export default function Settings() {
  return (
    <AdminFrame title="Paramètres" intro="Réglages de la plateforme, modifiables sans développeur.">
      <Body />
    </AdminFrame>
  );
}

async function Body() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.from("settings").select("allowed_email_domains, require_shop_approval").single();
  if (error) throw new Error("Impossible de charger les paramètres.");
  return <SettingsForm domains={data.allowed_email_domains.join(", ")} approval={data.require_shop_approval} />;
}
