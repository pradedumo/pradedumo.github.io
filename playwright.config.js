const { defineConfig } = require("@playwright/test");
const baseURL = "http://127.0.0.1:4199";
module.exports = defineConfig({
  testDir: "tests",
  timeout: 35000,
  retries: process.env.CI ? 1 : 0,
  workers: 3,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL, trace: "retain-on-failure", actionTimeout: 7500 },
  webServer: { command: "node tests/static-server.js 4199", url: baseURL },
  projects: ["chromium", "webkit", "firefox"].flatMap((browserName) =>
    [false, true].map((mobile) => ({
      name: browserName + (mobile ? "-mobile" : "-desktop"),
      use: {
        browserName,
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 1366, height: 768 },
        hasTouch: mobile,
        isMobile: mobile && browserName !== "firefox",
        launchOptions:
          browserName === "chromium"
            ? {
                executablePath: process.env.CHROMIUM_PATH,
                args: ["--enable-unsafe-swiftshader"],
              }
            : {},
      },
    })),
  ),
});
