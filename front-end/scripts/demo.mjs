// Modo demonstração: sobe a API falsa (porta 3100) e o front (porta 4000) apontando para ela.
// Uso: npm run demo
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL("..", import.meta.url));
const port = process.env.DEMO_API_PORT ?? "3100";

await import("./demo-api.mjs");

console.log(`
  ===========================================================
   MODO DEMONSTRAÇÃO (dados falsos, em memória)
   Abra: http://localhost:4000

   Admin ......: clique em "Entrar como admin"
                 usuário: admin        senha: 12345678
   Professor ..: CPF 222.222.222-22    senha: 12345678
   Aluno ......: CPF 111.111.111-11    senha: 12345678

   Para usar o backend real, rode "npm run dev".
  ===========================================================
`);

const next = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "dev", "-p", "4000"], {
  cwd: root,
  stdio: "inherit",
  env: { ...process.env, API_URL: `http://localhost:${port}` },
});
next.on("exit", (code) => process.exit(code ?? 0));
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => next.kill(sig));
