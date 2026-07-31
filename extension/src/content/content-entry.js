(function (root) {
  "use strict";

  const LongformGuard = root.LongformGuard;
  const currentPath = root.location.pathname;
  document.documentElement.dataset.longformGuardActive = "true";
  if (
    currentPath.startsWith("/shorts/") ||
    currentPath.startsWith("/watch") ||
    root.location.hostname === "youtu.be"
  ) {
    document.documentElement.dataset.longformGuardPending = "true";
  }

  const store = LongformGuard.BrowserAdapter.createStore();
  const privateBrowsing = LongformGuard.BrowserAdapter.isPrivateBrowsing();
  let intercepting = false;
  let resumeTimer = null;
  let pendingSince = document.documentElement.dataset.longformGuardPending === "true"
    ? Date.now()
    : null;
  let pendingTargetUrl = pendingSince === null ? null : root.location.href;
  let pendingReleaseTimer = null;

  function requestRefresh() {
    document.dispatchEvent(new Event("longformguard:refresh"));
  }

  function canonicalUrl() {
    return document.querySelector('link[rel="canonical"]')?.href ||
      document.querySelector('meta[itemprop="url"]')?.content ||
      null;
  }

  function pausePendingMedia() {
    if (document.documentElement.dataset.longformGuardPending !== "true") {
      return;
    }
    for (const media of document.querySelectorAll("video,audio")) {
      media.pause();
      media.removeAttribute("autoplay");
    }
  }

  function clearPending() {
    delete document.documentElement.dataset.longformGuardPending;
    pendingSince = null;
    pendingTargetUrl = null;
    if (pendingReleaseTimer) {
      root.clearTimeout(pendingReleaseTimer);
      pendingReleaseTimer = null;
    }
  }

  function beginPending(targetUrl) {
    document.documentElement.dataset.longformGuardPending = "true";
    pendingSince = Date.now();
    pendingTargetUrl = targetUrl;
    if (pendingReleaseTimer) {
      root.clearTimeout(pendingReleaseTimer);
      pendingReleaseTimer = null;
    }
    pausePendingMedia();
    settlePendingClassification();
  }

  function settlePendingClassification() {
    if (document.documentElement.dataset.longformGuardPending !== "true") {
      return;
    }
    const pageUrl = pendingTargetUrl || root.location.href;
    const elapsed = pendingSince === null ? 0 : Date.now() - pendingSince;
    const decision = LongformGuard.ShortPolicy.classifyCanonical({
      pageUrl,
      canonicalUrl: canonicalUrl(),
      pendingForMs: elapsed
    });
    if (decision === "allow") {
      clearPending();
      return;
    }
    pausePendingMedia();
    if (decision === "intercept") {
      const current = new URL(root.location.href);
      const target = new URL(pageUrl);
      if (
        current.origin === target.origin &&
        current.pathname === target.pathname &&
        current.search === target.search
      ) {
        requestRefresh();
        return;
      }
      if (elapsed >= LongformGuard.ShortPolicy.PENDING_WINDOW_MS) {
        clearPending();
        return;
      }
    }
    if (!pendingReleaseTimer) {
      const remaining = Math.max(
        0,
        LongformGuard.ShortPolicy.PENDING_WINDOW_MS - elapsed
      );
      pendingReleaseTimer = root.setTimeout(() => {
        pendingReleaseTimer = null;
        settlePendingClassification();
      }, remaining + 1);
    }
  }

  function protectNavigationTarget(value) {
    if (
      !value ||
      document.documentElement.dataset.longformGuardActive !== "true"
    ) {
      return;
    }
    const target = new URL(value, root.location.href);
    if (
      target.pathname.startsWith("/watch") ||
      target.pathname.startsWith("/shorts/") ||
      target.hostname === "youtu.be"
    ) {
      beginPending(target.href);
    }
  }

  function navigationTarget(event) {
    return event.detail?.endpoint?.commandMetadata?.webCommandMetadata?.url ||
      event.detail?.url ||
      null;
  }

  function applyProtectionState(state) {
    if (resumeTimer) {
      root.clearTimeout(resumeTimer);
      resumeTimer = null;
    }

    const pauseUntil = state.pauseUntil ? new Date(state.pauseUntil).getTime() : 0;
    const remaining = pauseUntil - Date.now();
    if (remaining > 0) {
      delete document.documentElement.dataset.longformGuardActive;
      clearPending();
      resumeTimer = root.setTimeout(async () => {
        applyProtectionState(await store.load());
      }, Math.min(remaining + 50, 2_147_000_000));
      return;
    }

    document.documentElement.dataset.longformGuardActive = "true";
    if (state.health.status === "healthy") {
      document.querySelector("#longform-guard-warning")?.remove();
    } else {
      void showFailureWarning();
    }
    requestRefresh();
  }

  async function showFailureWarning() {
    if (document.querySelector("#longform-guard-warning")) {
      return;
    }
    const state = await store.load();
    const messages = LongformGuard.Messages
      ? LongformGuard.Messages.get(state.settings.language)
      : null;
    const warning = document.createElement("div");
    warning.id = "longform-guard-warning";
    warning.setAttribute("role", "alert");
    warning.textContent = messages
      ? `Longform Guard：${messages.protectionDegraded}`
      : "Longform Guard: Protection may be degraded";
    document.documentElement.append(warning);
  }

  const protection = LongformGuard.PageProtection.create({
    document,
    url: () => root.location.href,
    isActive: () =>
      document.documentElement.dataset.longformGuardActive === "true",
    isPaused: async () => {
      const state = await store.load();
      const paused = Boolean(state.pauseUntil);
      applyProtectionState(state);
      return paused;
    },
    onHidden: async (videoId) => {
      await store.dispatch({
        type: "RECORD_HIDDEN",
        videoId,
        context: { privateBrowsing }
      });
    },
    onIntercept: async () => {
      if (intercepting) {
        return;
      }
      intercepting = true;
      await store.dispatch({
        type: "RECORD_INTERCEPT",
        context: { privateBrowsing }
      });
      if (LongformGuard.ShortPolicy.isHealthCheckUrl(root.location.href)) {
        await store.dispatch({ type: "MARK_HEALTHY" });
      }
      root.location.replace(
        LongformGuard.BrowserAdapter.extensionUrl("pages/intercept.html")
      );
    },
    onFailure: async () => {
      await showFailureWarning();
      await store.dispatch({
        type: "MARK_FAILURE",
        errorCode: "CONTENT_RULE_FAILURE"
      });
    }
  });

  LongformGuard.BrowserAdapter.onStateChanged(applyProtectionState);
  document.addEventListener("click", (event) => {
    const anchor = event.target.closest?.("a[href]");
    if (
      !anchor ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      anchor.hasAttribute("download") ||
      (anchor.target && anchor.target !== "_self")
    ) {
      return;
    }
    Promise.resolve().then(() => {
      if (!event.defaultPrevented) {
        protectNavigationTarget(anchor.href);
      }
    });
  });
  document.addEventListener("yt-navigate-start", (event) => {
    protectNavigationTarget(navigationTarget(event));
  });
  document.addEventListener("yt-navigate-finish", () => {
    protectNavigationTarget(root.location.href);
    settlePendingClassification();
    requestRefresh();
  });
  document.addEventListener("play", pausePendingMedia, true);
  root.addEventListener("popstate", () => {
    protectNavigationTarget(root.location.href);
    settlePendingClassification();
    requestRefresh();
  });
  root.addEventListener("pageshow", () => {
    protectNavigationTarget(root.location.href);
    settlePendingClassification();
    requestRefresh();
  });

  const pendingObserver = new MutationObserver(settlePendingClassification);
  pendingObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["content", "href"],
    childList: true,
    subtree: true
  });
  settlePendingClassification();

  store.load().then(applyProtectionState).then(() => protection.start()).then(async () => {
    const state = await store.load();
    if (state.health.status !== "healthy") {
      await showFailureWarning();
    }
    if (!intercepting) {
      settlePendingClassification();
    }
  }).catch(async () => {
    await showFailureWarning();
    await store.dispatch({
      type: "MARK_FAILURE",
      errorCode: "CONTENT_START_FAILURE"
    });
    pausePendingMedia();
  });
}(globalThis));
