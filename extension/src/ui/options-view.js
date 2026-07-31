(function (root) {
  "use strict";

  function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function renderWeek(options) {
    const list = options.root.querySelector('[data-role="week-stats"]');
    list.replaceChildren();

    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date(options.now);
      date.setHours(12, 0, 0, 0);
      date.setDate(date.getDate() - offset);
      const values = options.state.stats.days[dateKey(date)] || {
        hiddenCount: 0,
        interceptCount: 0
      };
      const item = document.createElement("li");
      item.innerHTML = [
        `<time>${options.formatDate(date)}</time>`,
        `<span>${values.hiddenCount}</span>`,
        `<span>${values.interceptCount}</span>`
      ].join("");
      list.append(item);
    }
  }

  root.LongformGuard.OptionsView = { renderWeek };
}(globalThis));
