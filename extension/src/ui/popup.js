(async function (root) {
  "use strict";

  const LongformGuard = root.LongformGuard;
  const store = LongformGuard.BrowserAdapter.createStore();
  let state = await store.load();
  const messages = LongformGuard.Messages.get(state.settings.language);
  document.documentElement.lang = messages.language === "zh-Hant" ? "zh-Hant" : "en";
  for (const [key, value] of Object.entries(messages.popupCopy)) {
    const element = document.querySelector(`[data-copy="${key}"]`);
    if (element) element.textContent = value;
  }
  document.querySelector('[data-copy-aria="today"]').setAttribute(
    "aria-label",
    messages.popupCopy.today
  );

  async function render() {
    state = await store.load();
    LongformGuard.PopupView.render({
      root: document,
      state,
      now: new Date(),
      permissionGranted: await LongformGuard.BrowserAdapter.permissionGranted(),
      messages
    });
    document.querySelector('[data-action="resume"]').hidden = !state.pauseUntil;
  }

  for (const button of document.querySelectorAll("[data-pause-minutes]")) {
    button.addEventListener("click", async () => {
      const minutes = Number(button.dataset.pauseMinutes);
      const deadline = new Date(Date.now() + minutes * 60_000);
      const time = new Intl.DateTimeFormat(undefined, {
        hour: "2-digit",
        minute: "2-digit"
      }).format(deadline);
      if (!root.confirm(messages.pauseConfirm(time))) {
        return;
      }
      await store.dispatch({ type: "START_PAUSE", minutes });
      await render();
    });
  }

  document.querySelector('[data-action="resume"]').addEventListener("click", async () => {
    await store.dispatch({ type: "RESUME" });
    await render();
  });
  document.querySelector('[data-action="options"]').addEventListener("click", () => {
    LongformGuard.BrowserAdapter.openOptionsPage();
  });

  await render();
  root.setInterval(render, 1000);
}(globalThis));
