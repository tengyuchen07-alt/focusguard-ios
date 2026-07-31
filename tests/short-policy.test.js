(function () {
  "use strict";

  const { test, equal } = globalThis.LongformGuardTests;

  test("direct /shorts/ URL is intercepted before playback", function () {
    const result = globalThis.LongformGuard.ShortPolicy.classify({
      url: "https://www.youtube.com/shorts/abc123",
      signals: {}
    });

    equal(result, "intercept");
  });

  test("YouTube Shorts-specific card is hidden from a regular page", function () {
    const result = globalThis.LongformGuard.ShortPolicy.classify({
      url: "https://www.youtube.com/",
      signals: { shortContainer: true }
    });

    equal(result, "hide");
  });

  test("Shorts player signal on /watch URL is intercepted", function () {
    const result = globalThis.LongformGuard.ShortPolicy.classify({
      url: "https://www.youtube.com/watch?v=abc123",
      signals: { shortPlayer: true }
    });

    equal(result, "intercept");
  });

  test("only the dedicated interception test URL may clear global health warnings", function () {
    equal(
      globalThis.LongformGuard.ShortPolicy.isHealthCheckUrl(
        "https://www.youtube.com/shorts/longform-guard-test"
      ),
      true
    );
    equal(
      globalThis.LongformGuard.ShortPolicy.isHealthCheckUrl(
        "https://www.youtube.com/shorts/ordinary-short"
      ),
      false
    );
  });

  test("/watch pages stay protected until YouTube provides an explicit canonical classification", function () {
    equal(
      globalThis.LongformGuard.ShortPolicy.classifyCanonical({
        pageUrl: "https://www.youtube.com/watch?v=abc123",
        canonicalUrl: null
      }),
      "pending"
    );
    equal(
      globalThis.LongformGuard.ShortPolicy.classifyCanonical({
        pageUrl: "https://www.youtube.com/watch?v=abc123",
        canonicalUrl: "https://www.youtube.com/watch?v=abc123"
      }),
      "allow"
    );
    equal(
      globalThis.LongformGuard.ShortPolicy.classifyCanonical({
        pageUrl: "https://www.youtube.com/watch?v=abc123",
        canonicalUrl: "https://www.youtube.com/shorts/abc123"
      }),
      "intercept"
    );
  });

  test("stale SPA canonical cannot release protection for a different video", function () {
    equal(
      globalThis.LongformGuard.ShortPolicy.classifyCanonical({
        pageUrl: "https://www.youtube.com/watch?v=new-video",
        canonicalUrl: "https://www.youtube.com/watch?v=old-video"
      }),
      "pending"
    );
  });

  test("an explicit /shorts/ page cannot be released by a stale watch canonical", function () {
    equal(
      globalThis.LongformGuard.ShortPolicy.classifyCanonical({
        pageUrl: "https://www.youtube.com/shorts/new-short",
        canonicalUrl: "https://www.youtube.com/watch?v=old-video"
      }),
      "intercept"
    );
  });

  test("an unclassified watch page is conservatively released after a short protection window", function () {
    equal(
      globalThis.LongformGuard.ShortPolicy.classifyCanonical({
        pageUrl: "https://www.youtube.com/watch?v=abc123",
        canonicalUrl: null,
        pendingForMs: 1500
      }),
      "allow"
    );
  });
}());
