// Le site avec des boutiques d'essai, sans toucher à la vraie base : node tests/essai.mjs
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const p = spawn(process.execPath, [join(root, "node_modules/next/dist/bin/next"), "dev", "--port", "3100"], {
  cwd: root,
  stdio: "inherit",
  env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: " " },
});
p.on("exit", (code) => process.exit(code ?? 0));
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => p.kill());
