(function (root) {
  "use strict";

  function bind(options) {
    options.root.querySelector('[data-action="return"]').addEventListener("click", () => {
      if (options.history.length > 1) {
        options.history.back();
        return;
      }
      options.navigateHome();
    });
  }

  root.LongformGuard.InterceptView = { bind };
}(globalThis));
