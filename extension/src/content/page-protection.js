(function (root) {
  "use strict";

  const CARD_SELECTORS = [
    "ytd-reel-shelf-renderer",
    "ytm-reel-shelf-renderer",
    "ytd-rich-shelf-renderer[is-shorts]",
    "ytd-video-renderer",
    "ytd-grid-video-renderer",
    "ytd-rich-item-renderer",
    "ytm-video-with-context-renderer",
    "ytm-shorts-lockup-view-model",
    "ytm-shorts-lockup-view-model-v2",
    "ytd-reel-item-renderer",
    "ytm-reel-item-renderer",
    "ytd-guide-entry-renderer",
    "ytm-pivot-bar-item-renderer",
    "yt-tab-shape"
  ].join(",");

  const SHORT_PLAYER_SELECTORS = [
    "ytd-reel-video-renderer",
    "ytm-reel-video-renderer",
    "ytd-shorts",
    "ytm-shorts",
    "ytd-watch-flexy[is-shorts]",
    "ytd-watch-flexy[shorts]",
    "[shorts-player]"
  ].join(",");

  function hasExplicitShortPlayer(document, value) {
    const currentUrl = new URL(value);
    if (currentUrl.pathname.startsWith("/shorts/")) {
      return true;
    }
    if (
      !currentUrl.pathname.startsWith("/watch") &&
      currentUrl.hostname !== "youtu.be"
    ) {
      return false;
    }
    const canonicalElement = document.querySelector(
      'link[rel="canonical"][href*="/shorts/"],meta[itemprop="url"][content*="/shorts/"]'
    );
    const canonicalValue = canonicalElement?.href || canonicalElement?.content;
    const canonicalShort = Boolean(
      canonicalValue &&
      videoIdFromPageUrl(canonicalValue, currentUrl) ===
        videoIdFromPageUrl(currentUrl.href, currentUrl)
    );
    return canonicalShort || Boolean(document.querySelector(SHORT_PLAYER_SELECTORS));
  }

  function videoIdFromPageUrl(value, baseUrl) {
    const url = new URL(value, baseUrl);
    const segments = url.pathname.split("/").filter(Boolean);
    if (segments[0] === "shorts") {
      return segments[1] || null;
    }
    if (url.hostname === "youtu.be") {
      return segments[0] || null;
    }
    if (url.pathname.startsWith("/watch")) {
      return url.searchParams.get("v");
    }
    return null;
  }

  function videoIdFromUrl(value, baseUrl) {
    const url = new URL(value, baseUrl);
    const segments = url.pathname.split("/").filter(Boolean);
    return segments[0] === "shorts" ? segments[1] || null : null;
  }

  function create(options) {
    let stopped = false;
    let observer = null;
    let scanPending = false;

    function stopMedia() {
      const media = options.document.querySelectorAll("video,audio");
      for (const element of media) {
        element.pause();
        element.removeAttribute("autoplay");
      }
    }

    function handlePlay(event) {
      if (
        stopped ||
        (typeof options.isActive === "function" && !options.isActive()) ||
        !hasExplicitShortPlayer(options.document, options.url())
      ) {
        return;
      }
      event.target.pause();
      event.target.removeAttribute("autoplay");
      options.onIntercept();
    }

    async function scan() {
      if (stopped || await options.isPaused()) {
        return;
      }

      const pageDecision = root.LongformGuard.ShortPolicy.classify({
        url: options.url(),
        signals: {
          shortPlayer: hasExplicitShortPlayer(options.document, options.url())
        }
      });
      if (pageDecision === "intercept") {
        stopMedia();
        options.onIntercept();
        return;
      }

      const anchors = options.document.querySelectorAll('a[href*="/shorts/"]');
      for (const anchor of anchors) {
        const card = anchor.closest(CARD_SELECTORS);
        if (!card) {
          continue;
        }

        if (card.dataset.longformGuardShort === "true") {
          continue;
        }
        const decision = root.LongformGuard.ShortPolicy.classify({
          url: options.url(),
          signals: { shortContainer: true }
        });
        if (decision !== "hide") {
          continue;
        }
        const videoId = videoIdFromUrl(anchor.getAttribute("href"), options.url());
        card.dataset.longformGuardShort = "true";
        await options.onHidden(videoId);
      }
    }

    function scheduleScan() {
      if (stopped || scanPending) {
        return;
      }

      scanPending = true;
      Promise.resolve()
        .then(scan)
        .catch((error) => {
          if (typeof options.onFailure === "function") {
            options.onFailure(error);
          }
        })
        .finally(() => {
          scanPending = false;
        });
    }

    function handleRefresh() {
      scheduleScan();
    }

    return {
      async start() {
        stopped = false;
        await scan();
        const MutationObserver = options.document.defaultView.MutationObserver;
        observer = new MutationObserver(scheduleScan);
        observer.observe(options.document.documentElement, {
          attributes: true,
          attributeFilter: [
            "content",
            "href",
            "is-shorts",
            "shorts",
            "shorts-player"
          ],
          childList: true,
          subtree: true
        });
        options.document.addEventListener("longformguard:refresh", handleRefresh);
        options.document.addEventListener("play", handlePlay, true);
      },
      stop() {
        stopped = true;
        options.document.removeEventListener("longformguard:refresh", handleRefresh);
        options.document.removeEventListener("play", handlePlay, true);
        if (observer) {
          observer.disconnect();
          observer = null;
        }
      }
    };
  }

  root.LongformGuard.PageProtection = { create, hasExplicitShortPlayer };
}(globalThis));
