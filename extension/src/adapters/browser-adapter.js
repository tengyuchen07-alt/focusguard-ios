(function (root) {
  "use strict";

  const api = root.browser || root.chrome;
  const stateKey = "longformGuardState";

  function requireApi() {
    if (!api) {
      throw new Error("WebExtension API is unavailable.");
    }
    return api;
  }

  function callbackCall(target, method, argument) {
    return new Promise((resolve, reject) => {
      target[method](argument, (result) => {
        const error = root.chrome?.runtime?.lastError;
        if (error) {
          reject(new Error(error.message));
          return;
        }
        resolve(result);
      });
    });
  }

  async function call(target, method, argument) {
    if (root.browser) {
      return target[method](argument);
    }
    return callbackCall(target, method, argument);
  }

  function createStorage() {
    const webExtension = requireApi();
    return {
      async read() {
        const result = await call(webExtension.storage.local, "get", stateKey);
        return result[stateKey] || null;
      },
      async write(state) {
        await call(webExtension.storage.local, "set", { [stateKey]: state });
      }
    };
  }

  function createStore() {
    return root.LongformGuard.StateStore.create({
      storage: createStorage(),
      clock: { now: () => new Date() }
    });
  }

  async function permissionGranted() {
    const permissions = requireApi().permissions;
    if (!permissions?.contains) {
      return true;
    }
    return Boolean(await call(permissions, "contains", {
      origins: [
        "https://youtube.com/*",
        "https://*.youtube.com/*",
        "https://youtu.be/*"
      ]
    }));
  }

  async function requestPermission() {
    const permissions = requireApi().permissions;
    if (!permissions?.request) {
      return true;
    }
    return Boolean(await call(permissions, "request", {
      origins: [
        "https://youtube.com/*",
        "https://*.youtube.com/*",
        "https://youtu.be/*"
      ]
    }));
  }

  function openTab(url) {
    return call(requireApi().tabs, "create", { url });
  }

  function openOptionsPage() {
    return requireApi().runtime.openOptionsPage();
  }

  function onStateChanged(listener) {
    const storage = requireApi().storage;
    const handler = (changes, areaName) => {
      if (areaName === "local" && changes[stateKey]?.newValue) {
        listener(changes[stateKey].newValue);
      }
    };
    storage.onChanged.addListener(handler);
    return () => storage.onChanged.removeListener(handler);
  }

  root.LongformGuard.BrowserAdapter = {
    api,
    createStore,
    permissionGranted,
    requestPermission,
    openTab,
    openOptionsPage,
    onStateChanged,
    isPrivateBrowsing: () => api?.extension?.inIncognitoContext === true,
    extensionUrl: (path) => requireApi().runtime.getURL(path),
    manifest: () => requireApi().runtime.getManifest()
  };
}(globalThis));
