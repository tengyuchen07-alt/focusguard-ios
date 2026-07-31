(function () {
  "use strict";

  const tests = [];

  function test(name, run) {
    tests.push({ name, run });
  }

  function equal(actual, expected) {
    if (actual !== expected) {
      throw new Error(`Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`);
    }
  }

  async function runAll() {
    const results = document.querySelector("#results");
    let failures = 0;
    const report = [];

    for (const testCase of tests) {
      const item = document.createElement("li");
      try {
        await testCase.run();
        item.dataset.status = "pass";
        item.textContent = `PASS: ${testCase.name}`;
        report.push({ name: testCase.name, status: "pass" });
      } catch (error) {
        failures += 1;
        item.dataset.status = "fail";
        item.textContent = `FAIL: ${testCase.name} — ${error.message}`;
        report.push({ name: testCase.name, status: "fail", message: error.message });
      }
      results.append(item);
    }

    document.body.dataset.result = failures === 0 ? "pass" : "fail";
    document.title = failures === 0 ? "PASS" : `FAIL (${failures})`;

    if (location.protocol === "http:") {
      await fetch("/__test_result", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ failures, report })
      });
      window.close();
    }
  }

  globalThis.LongformGuardTests = { test, equal };
  window.addEventListener("load", runAll, { once: true });
}());
