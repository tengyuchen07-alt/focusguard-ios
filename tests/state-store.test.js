(function () {
  "use strict";

  const { test, equal } = globalThis.LongformGuardTests;

  function memoryStorage(seed) {
    let value = seed;
    return {
      async read() {
        return value;
      },
      async write(next) {
        value = structuredClone(next);
      }
    };
  }

  test("pause stores a fixed deadline instead of a remaining duration", async function () {
    const now = new Date("2026-07-31T10:00:00+08:00");
    const store = globalThis.LongformGuard.StateStore.create({
      storage: memoryStorage(),
      clock: { now: () => new Date(now) }
    });

    const state = await store.dispatch({ type: "START_PAUSE", minutes: 15 });

    equal(state.pauseUntil, "2026-07-31T02:15:00.000Z");
  });

  test("expired pause resumes automatically after Safari was closed", async function () {
    let now = new Date("2026-07-31T10:00:00+08:00");
    const store = globalThis.LongformGuard.StateStore.create({
      storage: memoryStorage(),
      clock: { now: () => new Date(now) }
    });
    await store.dispatch({ type: "START_PAUSE", minutes: 5 });

    now = new Date("2026-07-31T10:06:00+08:00");
    const state = await store.load();

    equal(state.pauseUntil, null);
  });

  test("hidden Shorts count is deduplicated by video ID within one local day", async function () {
    const store = globalThis.LongformGuard.StateStore.create({
      storage: memoryStorage(),
      clock: { now: () => new Date(2026, 6, 31, 10, 0, 0) }
    });

    await store.dispatch({ type: "RECORD_HIDDEN", videoId: "same-short" });
    const state = await store.dispatch({ type: "RECORD_HIDDEN", videoId: "same-short" });

    equal(state.stats.days["2026-07-31"].hiddenCount, 1);
    equal(state.stats.days["2026-07-31"].videoIds.length, 1);
  });

  test("private browsing protection leaves no statistics or video IDs", async function () {
    const store = globalThis.LongformGuard.StateStore.create({
      storage: memoryStorage(),
      clock: { now: () => new Date(2026, 6, 31, 10, 0, 0) }
    });

    const state = await store.dispatch({
      type: "RECORD_HIDDEN",
      videoId: "private-short",
      context: { privateBrowsing: true }
    });

    equal(Object.keys(state.stats.days).length, 0);
  });

  test("each direct Shorts URL attempt increments the intercept count", async function () {
    const store = globalThis.LongformGuard.StateStore.create({
      storage: memoryStorage(),
      clock: { now: () => new Date(2026, 6, 31, 10, 0, 0) }
    });

    await store.dispatch({ type: "RECORD_INTERCEPT" });
    const state = await store.dispatch({ type: "RECORD_INTERCEPT" });

    equal(state.stats.days["2026-07-31"].interceptCount, 2);
  });

  test("unreadable local data performs a visible safety reset", async function () {
    const store = globalThis.LongformGuard.StateStore.create({
      storage: memoryStorage({ schemaVersion: 99, damaged: true }),
      clock: { now: () => new Date("2026-07-31T02:00:00.000Z") }
    });

    const state = await store.load();

    equal(state.schemaVersion, 1);
    equal(state.pauseUntil, null);
    equal(state.lastReset.errorCode, "STATE_UNREADABLE");
  });

  test("diagnostics contain health context but never video IDs or URLs", async function () {
    const seed = globalThis.LongformGuard.StateStore.createDefaultState();
    seed.stats.days["2026-07-31"] = {
      hiddenCount: 1,
      interceptCount: 1,
      videoIds: ["private-video-id"]
    };
    const store = globalThis.LongformGuard.StateStore.create({
      storage: memoryStorage(seed),
      clock: { now: () => new Date("2026-07-31T02:00:00.000Z") }
    });

    const diagnostics = await store.exportDiagnostics({
      appVersion: "0.1.0",
      iOSVersion: "26",
      safariVersion: "26",
      permissionState: "granted"
    });
    const json = JSON.stringify(diagnostics);

    equal(diagnostics.ruleHealth, "healthy");
    equal(json.includes("private-video-id"), false);
    equal(json.includes("youtube.com"), false);
  });

  test("confirmed clear removes all statistics and temporary video IDs", async function () {
    const seed = globalThis.LongformGuard.StateStore.createDefaultState();
    seed.stats.days["2026-07-31"] = {
      hiddenCount: 2,
      interceptCount: 1,
      videoIds: ["one", "two"]
    };
    const store = globalThis.LongformGuard.StateStore.create({
      storage: memoryStorage(seed),
      clock: { now: () => new Date(2026, 6, 31, 10, 0, 0) }
    });

    const state = await store.dispatch({ type: "CLEAR_STATS" });

    equal(Object.keys(state.stats.days).length, 0);
  });

  test("compatible version update preserves settings statistics and pause deadline", async function () {
    const seed = globalThis.LongformGuard.StateStore.createDefaultState();
    seed.settings.language = "zh-Hant";
    delete seed.settings.privateBrowsingChoice;
    seed.pauseUntil = "2026-07-31T03:00:00.000Z";
    seed.stats.days["2026-07-31"] = {
      hiddenCount: 2,
      interceptCount: 1,
      videoIds: ["kept"]
    };
    const store = globalThis.LongformGuard.StateStore.create({
      storage: memoryStorage(seed),
      clock: { now: () => new Date("2026-07-31T02:00:00.000Z") }
    });

    const state = await store.load();

    equal(state.settings.language, "zh-Hant");
    equal(state.settings.privateBrowsingChoice, null);
    equal(state.pauseUntil, "2026-07-31T03:00:00.000Z");
    equal(state.stats.days["2026-07-31"].videoIds[0], "kept");
  });

  test("known legacy schema migrates without discarding valid local data", async function () {
    const legacy = globalThis.LongformGuard.StateStore.createDefaultState();
    legacy.schemaVersion = 0;
    legacy.settings.language = "en";
    legacy.pauseUntil = "2026-07-31T03:00:00.000Z";
    legacy.stats.days["2026-07-31"] = {
      hiddenCount: 3,
      interceptCount: 2,
      videoIds: ["legacy"]
    };
    const store = globalThis.LongformGuard.StateStore.create({
      storage: memoryStorage(legacy),
      clock: { now: () => new Date("2026-07-31T02:00:00.000Z") }
    });

    const state = await store.load();

    equal(state.schemaVersion, 1);
    equal(state.settings.language, "en");
    equal(state.pauseUntil, "2026-07-31T03:00:00.000Z");
    equal(state.stats.days["2026-07-31"].videoIds[0], "legacy");
    equal(state.lastReset, null);
  });

  test("malformed legacy records are safely reset instead of being migrated", async function () {
    const legacy = globalThis.LongformGuard.StateStore.createDefaultState();
    legacy.schemaVersion = 0;
    legacy.stats.days["2026-07-31"] = {
      hiddenCount: 1,
      interceptCount: 1,
      videoIds: null
    };
    const store = globalThis.LongformGuard.StateStore.create({
      storage: memoryStorage(legacy),
      clock: { now: () => new Date("2026-07-31T02:00:00.000Z") }
    });

    const state = await store.load();

    equal(state.schemaVersion, 1);
    equal(Object.keys(state.stats.days).length, 0);
    equal(state.lastReset.errorCode, "STATE_UNREADABLE");
  });

  test("malformed legacy health is reset instead of guessed healthy", async function () {
    const legacy = globalThis.LongformGuard.StateStore.createDefaultState();
    legacy.schemaVersion = 0;
    legacy.health = { status: "unknown", errorCodes: "damaged" };
    const store = globalThis.LongformGuard.StateStore.create({
      storage: memoryStorage(legacy),
      clock: { now: () => new Date("2026-07-31T02:00:00.000Z") }
    });

    const state = await store.load();

    equal(state.health.status, "healthy");
    equal(state.lastReset.errorCode, "STATE_UNREADABLE");
  });
}());
