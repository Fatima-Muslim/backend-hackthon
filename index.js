import { createBackendApp } from "./app.js";
import { connectDatabase } from "./config/db.js";
import { getEnvConfig } from "./config/env.js";
import { ensureSeedData } from "./utils/dataStore.js";

async function startServer() {
  const { port } = getEnvConfig();
  const dbStatus = await connectDatabase();
  await ensureSeedData();

  const app = createBackendApp();
  app.listen(port, "0.0.0.0", () => {
    console.log(
      `[Sahulat API] Listening on port ${port} (${dbStatus.mode} storage)`
    );
  });
}

startServer().catch((err) => {
  console.error("[Sahulat API] Failed to start:", err);
  process.exit(1);
});
