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

  httpServer.listen(
    { port: ENV.PORT, host: "0.0.0.0", reusePort: true },
    () => log(`serving on port ${ENV.PORT}`)
  );
})();
