(function () {
  "use strict";

  const { test, equal } = globalThis.LongformGuardTests;

  test("options page renders seven local calendar days including zero days", function () {
    const fixture = document.createElement("section");
    fixture.innerHTML = '<ol data-role="week-stats"></ol>';
    document.body.append(fixture);
    const state = globalThis.LongformGuard.StateStore.createDefaultState();
    state.stats.days["2026-07-31"] = {
      hiddenCount: 4,
      interceptCount: 2,
      videoIds: []
    };

    globalThis.LongformGuard.OptionsView.renderWeek({
      root: fixture,
      state,
      now: new Date(2026, 6, 31, 10, 0, 0),
      formatDate: (date) => `${date.getMonth() + 1}/${date.getDate()}`
    });

    const rows = fixture.querySelectorAll('[data-role="week-stats"] li');
    equal(rows.length, 7);
    equal(rows[6].textContent.includes("4"), true);
    equal(rows[6].textContent.includes("2"), true);
    fixture.remove();
  });
}());
