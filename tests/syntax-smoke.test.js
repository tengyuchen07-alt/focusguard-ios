(function () {
  "use strict";

  const { test, equal } = globalThis.LongformGuardTests;

  test("every extension JavaScript resource parses", async function () {
    const resources = [
      "src/shared/namespace.js",
      "src/core/short-policy.js",
      "src/core/state-store.js",
      "src/adapters/browser-adapter.js",
      "src/content/page-protection.js",
      "src/content/content-entry.js",
      "src/ui/messages.js",
      "src/ui/popup-view.js",
      "src/ui/popup.js",
      "src/ui/options-view.js",
      "src/ui/options.js",
      "src/ui/intercept-view.js",
      "src/ui/intercept.js"
    ];

    for (const resource of resources) {
      const response = await fetch(`/extension/${resource}`);
      equal(response.ok, true);
      const source = await response.text();
      new Function(source);
    }
  });
}());
