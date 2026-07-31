(async function (root) {
  "use strict";

  const LongformGuard = root.LongformGuard;
  const store = LongformGuard.BrowserAdapter.createStore();
  const state = await store.load();
  const messages = LongformGuard.Messages.get(state.settings.language);
  document.documentElement.lang = messages.language === "zh-Hant" ? "zh-Hant" : "en";
  document.querySelector('[data-copy="title"]').textContent = messages.interceptCopy.title;
  document.querySelector('[data-copy="reason"]').textContent = messages.interceptCopy.reason;
  document.querySelector('[data-action="return"]').textContent = messages.interceptCopy.return;

  LongformGuard.InterceptView.bind({
    root: document,
    history: root.history,
    navigateHome: () => {
      root.location.href = "https://www.youtube.com/";
    }
  });
}(globalThis));
