(function () {
  "use strict";

  const { test, equal } = globalThis.LongformGuardTests;

  test("popup shows protected status and today's counts", function () {
    const fixture = document.createElement("section");
    fixture.innerHTML = [
      '<p data-role="status"></p>',
      '<strong data-role="hidden-count"></strong>',
      '<strong data-role="intercept-count"></strong>'
    ].join("");
    document.body.append(fixture);
    const state = globalThis.LongformGuard.StateStore.createDefaultState();
    state.settings.setupComplete = true;
    state.stats.days["2026-07-31"] = {
      hiddenCount: 7,
      interceptCount: 3,
      videoIds: []
    };

    globalThis.LongformGuard.PopupView.render({
      root: fixture,
      state,
      now: new Date(2026, 6, 31, 10, 0, 0),
      permissionGranted: true,
      messages: {
        protected: "Protected",
        setupRequired: "Setup required",
        pausedUntil: (time) => `Paused until ${time}`,
        protectionDegraded: "Protection may be degraded"
      }
    });

    equal(fixture.querySelector('[data-role="status"]').textContent, "Protected");
    equal(fixture.querySelector('[data-role="hidden-count"]').textContent, "7");
    equal(fixture.querySelector('[data-role="intercept-count"]').textContent, "3");
    fixture.remove();
  });

  test("popup distinguishes incomplete onboarding from missing permission", function () {
    const fixture = document.createElement("section");
    fixture.innerHTML = [
      '<p data-role="status"></p>',
      '<strong data-role="hidden-count"></strong>',
      '<strong data-role="intercept-count"></strong>'
    ].join("");
    document.body.append(fixture);

    globalThis.LongformGuard.PopupView.render({
      root: fixture,
      state: globalThis.LongformGuard.StateStore.createDefaultState(),
      now: new Date(2026, 6, 31, 10, 0, 0),
      permissionGranted: true,
      messages: {
        protected: "Protected",
        setupIncomplete: "Setup incomplete",
        setupRequired: "Setup required",
        pausedUntil: (time) => `Paused until ${time}`,
        protectionDegraded: "Protection may be degraded"
      }
    });

    equal(fixture.querySelector('[data-role="status"]').textContent, "Setup incomplete");
    equal(fixture.querySelector('[data-role="status"]').dataset.state, "setup-incomplete");
    fixture.remove();
  });
}());
