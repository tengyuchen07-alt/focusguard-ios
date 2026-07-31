(function (root) {
  "use strict";

  const SCHEMA_VERSION = 1;
  const PAUSE_MINUTES = new Set([5, 15, 30]);

  function createDefaultState() {
    return {
      schemaVersion: SCHEMA_VERSION,
      settings: {
        setupComplete: false,
        language: "system",
        privateBrowsingChoice: null
      },
      pauseUntil: null,
      stats: { days: {} },
      health: {
        status: "healthy",
        errorCodes: []
      },
      lastReset: null
    };
  }

  function localDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function ensureDay(state, dateKey) {
    state.stats.days[dateKey] = state.stats.days[dateKey] || {
      hiddenCount: 0,
      interceptCount: 0,
      videoIds: []
    };
    return state.stats.days[dateKey];
  }

  function pruneDays(state, now) {
    const keep = new Set();
    for (let offset = 0; offset < 7; offset += 1) {
      const date = new Date(now);
      date.setHours(12, 0, 0, 0);
      date.setDate(date.getDate() - offset);
      keep.add(localDateKey(date));
    }
    for (const key of Object.keys(state.stats.days)) {
      if (!keep.has(key)) {
        delete state.stats.days[key];
      }
    }
  }

  function isPlainObject(value) {
    return Boolean(
      value &&
      typeof value === "object" &&
      !Array.isArray(value)
    );
  }

  function isReadableDay(day) {
    return Boolean(
      isPlainObject(day) &&
      Number.isInteger(day.hiddenCount) &&
      day.hiddenCount >= 0 &&
      Number.isInteger(day.interceptCount) &&
      day.interceptCount >= 0 &&
      Array.isArray(day.videoIds) &&
      day.videoIds.every((videoId) => typeof videoId === "string")
    );
  }

  function hasReadableStats(stats) {
    return Boolean(
      isPlainObject(stats) &&
      isPlainObject(stats.days) &&
      Object.values(stats.days).every(isReadableDay)
    );
  }

  function isReadableState(state) {
    return Boolean(
      isPlainObject(state) &&
      state.schemaVersion === SCHEMA_VERSION &&
      isPlainObject(state.settings) &&
      typeof state.settings.setupComplete === "boolean" &&
      ["system", "zh-Hant", "en"].includes(state.settings.language) &&
      (
        state.settings.privateBrowsingChoice === undefined ||
        state.settings.privateBrowsingChoice === null ||
        typeof state.settings.privateBrowsingChoice === "boolean"
      ) &&
      (
        state.pauseUntil === null ||
        (
          typeof state.pauseUntil === "string" &&
          Number.isFinite(Date.parse(state.pauseUntil))
        )
      ) &&
      hasReadableStats(state.stats) &&
      isPlainObject(state.health) &&
      ["healthy", "degraded"].includes(state.health.status) &&
      Array.isArray(state.health.errorCodes) &&
      state.health.errorCodes.every((errorCode) => typeof errorCode === "string")
    );
  }

  function migrateLegacyState(stored) {
    if (
      stored?.schemaVersion !== 0 ||
      !isPlainObject(stored.settings) ||
      typeof stored.settings.setupComplete !== "boolean" ||
      !hasReadableStats(stored.stats) ||
      !isPlainObject(stored.health) ||
      !["healthy", "degraded"].includes(stored.health.status) ||
      !Array.isArray(stored.health.errorCodes) ||
      !stored.health.errorCodes.every(
        (errorCode) => typeof errorCode === "string"
      ) ||
      (
        stored.pauseUntil !== null &&
        (
          typeof stored.pauseUntil !== "string" ||
          !Number.isFinite(Date.parse(stored.pauseUntil))
        )
      )
    ) {
      return null;
    }

    const migrated = JSON.parse(JSON.stringify(stored));
    migrated.schemaVersion = SCHEMA_VERSION;
    migrated.settings.setupComplete = Boolean(migrated.settings.setupComplete);
    migrated.settings.language = ["system", "zh-Hant", "en"].includes(
      migrated.settings.language
    ) ? migrated.settings.language : "system";
    migrated.settings.privateBrowsingChoice =
      migrated.settings.privateBrowsingChoice ?? null;
    migrated.health.status = migrated.health.status === "degraded"
      ? "degraded"
      : "healthy";
    migrated.health.errorCodes = Array.isArray(migrated.health.errorCodes)
      ? migrated.health.errorCodes
      : [];
    migrated.lastReset = migrated.lastReset || null;
    return migrated;
  }

  function create(options) {
    async function load() {
      const stored = await options.storage.read();
      let state = stored || createDefaultState();
      let stateChanged = false;
      if (stored?.schemaVersion === 0) {
        state = migrateLegacyState(stored);
        stateChanged = Boolean(state);
      }
      if (stored && !isReadableState(state)) {
        state = createDefaultState();
        state.lastReset = {
          at: options.clock.now().toISOString(),
          errorCode: "STATE_UNREADABLE"
        };
        await options.storage.write(state);
      }
      if (state.settings.privateBrowsingChoice === undefined) {
        state.settings.privateBrowsingChoice = null;
        stateChanged = true;
      }
      if (
        state.pauseUntil &&
        new Date(state.pauseUntil).getTime() <= options.clock.now().getTime()
      ) {
        state.pauseUntil = null;
        await options.storage.write(state);
      }
      pruneDays(state, options.clock.now());
      if (stateChanged) {
        await options.storage.write(state);
      }
      return state;
    }

    async function dispatch(command) {
      const state = await load();

      if (command.type === "START_PAUSE") {
        if (!PAUSE_MINUTES.has(command.minutes)) {
          throw new Error("Pause duration must be 5, 15, or 30 minutes.");
        }
        state.pauseUntil = new Date(
          options.clock.now().getTime() + command.minutes * 60_000
        ).toISOString();
      }

      if (command.type === "RESUME") {
        state.pauseUntil = null;
      }

      const privateBrowsing = command.context?.privateBrowsing === true;
      const protectionPaused = Boolean(state.pauseUntil);

      if (
        command.type === "RECORD_HIDDEN" &&
        command.videoId &&
        !privateBrowsing &&
        !protectionPaused
      ) {
        const day = ensureDay(state, localDateKey(options.clock.now()));
        if (!day.videoIds.includes(command.videoId)) {
          day.videoIds.push(command.videoId);
          day.hiddenCount += 1;
        }
      }

      if (
        command.type === "RECORD_INTERCEPT" &&
        !privateBrowsing &&
        !protectionPaused
      ) {
        const day = ensureDay(state, localDateKey(options.clock.now()));
        day.interceptCount += 1;
      }

      if (command.type === "CLEAR_STATS") {
        state.stats = { days: {} };
      }

      if (command.type === "COMPLETE_SETUP") {
        if (state.settings.privateBrowsingChoice === null) {
          throw new Error("Private browsing choice is required before setup completes.");
        }
        state.settings.setupComplete = true;
      }

      if (command.type === "SET_PRIVATE_BROWSING_CHOICE") {
        state.settings.privateBrowsingChoice = Boolean(command.allowed);
      }

      if (command.type === "SET_LANGUAGE") {
        if (!["system", "zh-Hant", "en"].includes(command.language)) {
          throw new Error("Unsupported interface language.");
        }
        state.settings.language = command.language;
      }

      if (command.type === "MARK_FAILURE") {
        state.health.status = "degraded";
        if (!state.health.errorCodes.includes(command.errorCode)) {
          state.health.errorCodes.push(command.errorCode);
        }
      }

      if (command.type === "MARK_HEALTHY") {
        state.health = { status: "healthy", errorCodes: [] };
      }

      pruneDays(state, options.clock.now());
      await options.storage.write(state);
      return state;
    }

    async function exportDiagnostics(context) {
      const state = await load();
      return {
        diagnosticsSchemaVersion: 1,
        generatedAt: options.clock.now().toISOString(),
        appVersion: context.appVersion,
        iOSVersion: context.iOSVersion,
        safariVersion: context.safariVersion,
        permissionState: context.permissionState,
        ruleHealth: state.health.status,
        errorCodes: [...state.health.errorCodes],
        lastReset: state.lastReset
      };
    }

    return { load, dispatch, exportDiagnostics };
  }

  root.LongformGuard.StateStore = {
    SCHEMA_VERSION,
    create,
    createDefaultState
  };
}(globalThis));
