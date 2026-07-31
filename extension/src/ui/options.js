(async function (root) {
  "use strict";

  const LongformGuard = root.LongformGuard;
  const store = LongformGuard.BrowserAdapter.createStore();
  let state = await store.load();
  let messages = LongformGuard.Messages.get(state.settings.language);

  function applyLanguage() {
    document.documentElement.lang = messages.language === "zh-Hant" ? "zh-Hant" : "en";
    const zh = messages.language === "zh-Hant";
    const copy = {
      title: zh ? "Longform Guard 設定" : "Longform Guard Settings",
      setup: zh ? "設定檢查" : "Setup check",
      enable: zh
        ? "請先在「設定 > Safari > 擴充功能」啟用 Longform Guard。"
        : "Enable Longform Guard in Settings > Safari > Extensions.",
      grant: zh ? "授予 YouTube 權限" : "Grant YouTube access",
      private: zh ? "是否允許私密瀏覽保護？" : "Allow protection in Private Browsing?",
      privateYes: zh ? "允許" : "Yes",
      privateNo: zh ? "不允許" : "No",
      test: zh ? "開啟 Shorts 攔截測試" : "Open Shorts interception test",
      complete: zh ? "我已看到攔截頁，完成設定" : "I saw the intercept page; complete setup",
      stats: zh ? "近七日統計" : "Last 7 days",
      hidden: zh ? "隱藏" : "Hidden",
      intercepted: zh ? "網址攔截" : "URL interceptions",
      clear: zh ? "清除全部統計" : "Clear all statistics",
      diagnosticsTitle: zh ? "診斷" : "Diagnostics",
      diagnostics: zh ? "匯出診斷 JSON" : "Export diagnostic JSON",
      language: zh ? "介面語言" : "Interface language",
      reset: zh
        ? "本機資料無法讀取，設定已安全重設。錯誤代碼："
        : "Local data was unreadable and settings were safely reset. Error code:"
    };
    for (const [key, value] of Object.entries(copy)) {
      const element = document.querySelector(`[data-copy="${key}"]`);
      if (element) element.textContent = value;
    }
  }

  async function render() {
    state = await store.load();
    messages = LongformGuard.Messages.get(state.settings.language);
    applyLanguage();
    LongformGuard.OptionsView.renderWeek({
      root: document,
      state,
      now: new Date(),
      formatDate: (date) => new Intl.DateTimeFormat(messages.language, {
        month: "numeric",
        day: "numeric"
      }).format(date)
    });
    document.querySelector("#language").value = state.settings.language;
    const privateValue = state.settings.privateBrowsingChoice === null
      ? null
      : state.settings.privateBrowsingChoice ? "yes" : "no";
    for (const radio of document.querySelectorAll('input[name="private-browsing"]')) {
      radio.checked = radio.value === privateValue;
    }
    const manifest = LongformGuard.BrowserAdapter.manifest();
    document.querySelector('[data-role="version"]').textContent = manifest.version;
    document.querySelector('[data-role="reset-notice"]').hidden = !state.lastReset;
    document.querySelector('[data-role="reset-code"]').textContent =
      state.lastReset?.errorCode || "";
    document.querySelector('[data-action="complete"]').disabled =
      privateValue === null || !await LongformGuard.BrowserAdapter.permissionGranted();
  }

  document.querySelector('[data-action="grant"]').addEventListener("click", async () => {
    await LongformGuard.BrowserAdapter.requestPermission();
    await render();
  });
  document.querySelector('[data-action="test"]').addEventListener("click", () => {
    LongformGuard.BrowserAdapter.openTab(
      "https://www.youtube.com/shorts/longform-guard-test"
    );
  });
  for (const radio of document.querySelectorAll('input[name="private-browsing"]')) {
    radio.addEventListener("change", async (event) => {
      await store.dispatch({
        type: "SET_PRIVATE_BROWSING_CHOICE",
        allowed: event.target.value === "yes"
      });
      await render();
    });
  }
  document.querySelector('[data-action="complete"]').addEventListener("click", async () => {
    if (await LongformGuard.BrowserAdapter.permissionGranted()) {
      await store.dispatch({ type: "COMPLETE_SETUP" });
      await render();
    }
  });
  document.querySelector('[data-action="clear"]').addEventListener("click", async () => {
    const prompt = messages.language === "zh-Hant"
      ? "確定永久清除全部統計與暫存影片 ID？"
      : "Permanently clear all statistics and temporary video IDs?";
    if (root.confirm(prompt)) {
      await store.dispatch({ type: "CLEAR_STATS" });
      await render();
    }
  });
  document.querySelector('[data-action="diagnostics"]').addEventListener("click", async () => {
    const manifest = LongformGuard.BrowserAdapter.manifest();
    const diagnostics = await store.exportDiagnostics({
      appVersion: manifest.version,
      iOSVersion: navigator.userAgent,
      safariVersion: navigator.userAgent,
      permissionState: await LongformGuard.BrowserAdapter.permissionGranted()
        ? "granted"
        : "missing"
    });
    const blob = new Blob([JSON.stringify(diagnostics, null, 2)], {
      type: "application/json;charset=utf-8"
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "longform-guard-diagnostics.json";
    link.click();
    URL.revokeObjectURL(link.href);
  });
  document.querySelector("#language").addEventListener("change", async (event) => {
    await store.dispatch({ type: "SET_LANGUAGE", language: event.target.value });
    await render();
  });

  await render();
}(globalThis));
