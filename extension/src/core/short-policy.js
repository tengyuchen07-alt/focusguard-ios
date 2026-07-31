(function (root) {
  "use strict";

  const PENDING_WINDOW_MS = 1500;

  function classify(input) {
    const url = new URL(input.url);
    const signals = input.signals || {};

    if (url.hostname.endsWith("youtube.com") && url.pathname.startsWith("/shorts/")) {
      return "intercept";
    }

    if (signals.shortPlayer === true) {
      return "intercept";
    }

    if (signals.shortContainer === true) {
      return "hide";
    }

    return "allow";
  }

  function isHealthCheckUrl(value) {
    const url = new URL(value);
    return (
      url.hostname.endsWith("youtube.com") &&
      url.pathname === "/shorts/longform-guard-test"
    );
  }

  function classifyCanonical(input) {
    function pendingDecision() {
      return Number(input.pendingForMs || 0) >= PENDING_WINDOW_MS
        ? "allow"
        : "pending";
    }

    const pageUrl = new URL(input.pageUrl);
    if (pageUrl.pathname.startsWith("/shorts/")) {
      return "intercept";
    }
    if (
      !pageUrl.pathname.startsWith("/watch") &&
      pageUrl.hostname !== "youtu.be"
    ) {
      return "allow";
    }
    if (!input.canonicalUrl) {
      return pendingDecision();
    }

    const canonicalUrl = new URL(input.canonicalUrl, pageUrl);
    if (canonicalUrl.pathname.startsWith("/shorts/")) {
      return "intercept";
    }
    if (canonicalUrl.pathname.startsWith("/watch")) {
      const pageVideoId = pageUrl.hostname === "youtu.be"
        ? pageUrl.pathname.split("/").filter(Boolean)[0]
        : pageUrl.searchParams.get("v");
      const canonicalVideoId = canonicalUrl.searchParams.get("v");
      if (pageVideoId && pageVideoId === canonicalVideoId) {
        return "allow";
      }
    }
    return pendingDecision();
  }

  root.LongformGuard.ShortPolicy = {
    classify,
    classifyCanonical,
    PENDING_WINDOW_MS,
    isHealthCheckUrl
  };
}(globalThis));
