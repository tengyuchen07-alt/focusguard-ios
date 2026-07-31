(function () {
  "use strict";

  const { test, equal } = globalThis.LongformGuardTests;

  test("page protection visually removes Shorts and pause can restore them", async function () {
    const fixture = document.createElement("section");
    fixture.innerHTML = [
      '<ytd-video-renderer id="short-card"><a href="/shorts/abc123">Short</a></ytd-video-renderer>',
      '<ytd-video-renderer id="long-card"><a href="/watch?v=long123">Long</a></ytd-video-renderer>'
    ].join("");
    document.body.append(fixture);
    document.documentElement.dataset.longformGuardActive = "true";

    const protection = globalThis.LongformGuard.PageProtection.create({
      document,
      url: () => "https://www.youtube.com/",
      isPaused: async () => false,
      onHidden: async () => {},
      onIntercept: () => {}
    });

    await protection.start();

    const shortCard = fixture.querySelector("#short-card");
    equal(Boolean(shortCard), true);
    equal(getComputedStyle(shortCard).display, "none");
    equal(getComputedStyle(fixture.querySelector("#long-card")).display === "none", false);

    delete document.documentElement.dataset.longformGuardActive;
    equal(getComputedStyle(shortCard).display === "none", false);
    protection.stop();
    fixture.remove();
  });

  test("page protection removes Shorts added by YouTube navigation", async function () {
    const fixture = document.createElement("section");
    document.body.append(fixture);
    const protection = globalThis.LongformGuard.PageProtection.create({
      document,
      url: () => "https://www.youtube.com/feed/subscriptions",
      isPaused: async () => false,
      onHidden: async () => {},
      onIntercept: () => {}
    });

    await protection.start();
    document.documentElement.dataset.longformGuardActive = "true";
    fixture.innerHTML = '<ytd-rich-item-renderer id="dynamic-short"><a href="/shorts/new123">Short</a></ytd-rich-item-renderer>';
    await new Promise((resolve) => setTimeout(resolve, 0));

    equal(getComputedStyle(fixture.querySelector("#dynamic-short")).display, "none");
    protection.stop();
    fixture.remove();
    delete document.documentElement.dataset.longformGuardActive;
  });

  test("direct Shorts page stops media and invokes the intercept surface", async function () {
    const fixture = document.createElement("section");
    const video = document.createElement("video");
    let paused = false;
    video.pause = () => {
      paused = true;
    };
    fixture.append(video);
    document.body.append(fixture);
    let intercepted = false;
    const protection = globalThis.LongformGuard.PageProtection.create({
      document,
      url: () => "https://www.youtube.com/shorts/abc123",
      isPaused: async () => false,
      onHidden: async () => {},
      onIntercept: () => {
        intercepted = true;
      }
    });

    await protection.start();

    equal(paused, true);
    equal(intercepted, true);
    protection.stop();
    fixture.remove();
  });

  test("global resume refreshes Shorts already loaded in a paused tab", async function () {
    let paused = true;
    const fixture = document.createElement("section");
    fixture.innerHTML = '<ytd-video-renderer id="paused-short"><a href="/shorts/paused123">Short</a></ytd-video-renderer>';
    document.body.append(fixture);
    const protection = globalThis.LongformGuard.PageProtection.create({
      document,
      url: () => "https://www.youtube.com/",
      isPaused: async () => paused,
      onHidden: async () => {},
      onIntercept: () => {}
    });

    await protection.start();
    paused = false;
    document.dispatchEvent(new Event("longformguard:refresh"));
    await new Promise((resolve) => setTimeout(resolve, 0));

    equal(fixture.querySelector("#paused-short").dataset.longformGuardShort, "true");
    protection.stop();
    fixture.remove();
  });

  test("a late explicit Shorts player signal stops playback after pending protection ends", async function () {
    const fixture = document.createElement("section");
    document.body.append(fixture);
    let intercepted = false;
    let paused = false;
    const protection = globalThis.LongformGuard.PageProtection.create({
      document,
      url: () => "https://www.youtube.com/watch?v=late-short",
      isPaused: async () => false,
      isActive: () => true,
      onHidden: async () => {},
      onIntercept: () => {
        intercepted = true;
      }
    });
    await protection.start();

    fixture.innerHTML = '<ytd-watch-flexy is-shorts><video></video></ytd-watch-flexy>';
    const video = fixture.querySelector("video");
    video.pause = () => {
      paused = true;
    };
    video.dispatchEvent(new Event("play"));

    equal(paused, true);
    equal(intercepted, true);
    protection.stop();
    fixture.remove();
  });

  test("a stale Shorts canonical for another video does not block a long video", function () {
    const fixture = document.createElement("section");
    fixture.innerHTML = '<link rel="canonical" href="https://www.youtube.com/shorts/old-video">';
    document.body.append(fixture);

    equal(
      globalThis.LongformGuard.PageProtection.hasExplicitShortPlayer(
        document,
        "https://www.youtube.com/watch?v=new-video"
      ),
      false
    );
    equal(
      globalThis.LongformGuard.PageProtection.hasExplicitShortPlayer(
        document,
        "https://www.youtube.com/watch?v=old-video"
      ),
      true
    );
    fixture.remove();
  });

  test("a late shorts-player attribute stops media that already started", async function () {
    const fixture = document.createElement("section");
    const video = document.createElement("video");
    let paused = false;
    video.pause = () => {
      paused = true;
    };
    fixture.append(video);
    document.body.append(fixture);
    let intercepted = false;
    const protection = globalThis.LongformGuard.PageProtection.create({
      document,
      url: () => "https://www.youtube.com/watch?v=late-attribute",
      isPaused: async () => false,
      isActive: () => true,
      onHidden: async () => {},
      onIntercept: () => {
        intercepted = true;
      }
    });
    await protection.start();
    video.dispatchEvent(new Event("play"));
    equal(paused, false);

    video.setAttribute("shorts-player", "");
    await new Promise((resolve) => setTimeout(resolve, 0));

    equal(paused, true);
    equal(intercepted, true);
    protection.stop();
    fixture.remove();
  });
}());
