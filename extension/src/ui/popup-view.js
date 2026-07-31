(function (root) {
  "use strict";

  function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function render(options) {
    const { root: view, state, now, messages } = options;
    const status = view.querySelector('[data-role="status"]');
    const today = state.stats.days[dateKey(now)] || {
      hiddenCount: 0,
      interceptCount: 0
    };

    if (state.health.status !== "healthy") {
      status.textContent = messages.protectionDegraded;
      status.dataset.state = "degraded";
    } else if (!options.permissionGranted) {
      status.textContent = messages.setupRequired;
      status.dataset.state = "setup-required";
    } else if (!state.settings.setupComplete) {
      status.textContent = messages.setupIncomplete;
      status.dataset.state = "setup-incomplete";
    } else if (state.pauseUntil) {
      const time = new Intl.DateTimeFormat(undefined, {
        hour: "2-digit",
        minute: "2-digit"
      }).format(new Date(state.pauseUntil));
      status.textContent = messages.pausedUntil(time);
      status.dataset.state = "paused";
    } else {
      status.textContent = messages.protected;
      status.dataset.state = "protected";
    }

    view.querySelector('[data-role="hidden-count"]').textContent = String(today.hiddenCount);
    view.querySelector('[data-role="intercept-count"]').textContent = String(today.interceptCount);
  }

  root.LongformGuard.PopupView = { render };
}(globalThis));
