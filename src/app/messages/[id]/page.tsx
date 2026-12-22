import { Suspense } from "react";
import { ConversationPage } from "@/components/Chat";

export const metadata = { title: "Messages | ESP Market" };

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[70vh]" />}>
      <ConversationPage />
    </Suspense>
  );
}
