(function () {
  "use strict";

  const { test, equal } = globalThis.LongformGuardTests;

  test("intercept page returns to Safari history when a previous page exists", function () {
    const fixture = document.createElement("section");
    fixture.innerHTML = '<button data-action="return">Return</button>';
    document.body.append(fixture);
    let backed = false;

    globalThis.LongformGuard.InterceptView.bind({
      root: fixture,
      history: {
        length: 2,
        back() {
          backed = true;
        }
      },
      navigateHome: () => {}
    });
    fixture.querySelector('[data-action="return"]').click();

    equal(backed, true);
    fixture.remove();
  });
}());
