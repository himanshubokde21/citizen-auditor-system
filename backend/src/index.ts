import "dotenv/config";

import { createApp } from "./app";
import { log } from "./utils/logger.util";
import { ENV } from "./config/env";

(async () => {
  const { app, httpServer } = await createApp();

  if (ENV.NODE_ENV === "production") {
    const { serveStatic } = await import("./static");
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  httpServer.listen(ENV.PORT, "0.0.0.0", () => {
    log(`serving on http://localhost:${ENV.PORT}`);
    return "{message: citizen auditor is running...}";
  });
})();
