import { defineConfig } from "cf/config";

export default defineConfig((ctx) => {
  switch (ctx.mode) {
    case "dev": {
      return {
        worker: {
          name: "dev-gophercon-jp",
          compatibilityDate: "2026-12-08",
          workersDev: false,
          previewUrls: true,
          observability: {
            enabled: false,
          },
          assets: {
            htmlHandling: "auto-trailing-slash",
            notFoundHandling: "404-page",
          },
        },
      };
    }
    default: {
      return {
        worker: {
          name: "gophercon-jp",
          compatibilityDate: "2026-12-08",
          workersDev: false,
          observability: {
            enabled: false,
          },
          assets: {
            htmlHandling: "auto-trailing-slash",
            notFoundHandling: "404-page",
          },
        },
      };
    }
  }
});
