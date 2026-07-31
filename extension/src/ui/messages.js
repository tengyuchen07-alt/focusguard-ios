(function (root) {
  "use strict";

  const dictionaries = {
    en: {
      protected: "Protection active",
      setupIncomplete: "Setup incomplete",
      setupRequired: "Setup required",
      pausedUntil: (time) => `Paused until ${time}`,
      protectionDegraded: "Protection may be degraded",
      pauseConfirm: (time) => `Shorts protection will resume at ${time}. Continue?`,
      popupCopy: {
        today: "Today",
        hidden: "Shorts hidden",
        intercepted: "URLs blocked",
        pause: "Pause protection",
        fiveMinutes: "5 min",
        fifteenMinutes: "15 min",
        thirtyMinutes: "30 min",
        resume: "Resume now",
        settings: "Settings"
      },
      interceptCopy: {
        title: "Shorts blocked",
        reason: "Longform Guard stopped this Short before playback.",
        return: "Return to YouTube"
      }
    },
    "zh-Hant": {
      protected: "保護中",
      setupIncomplete: "尚未完成設定",
      setupRequired: "需要設定",
      pausedUntil: (time) => `已暫停至 ${time}`,
      protectionDegraded: "部分保護可能失效",
      pauseConfirm: (time) => `Shorts 將恢復至 ${time}。確定要暫停嗎？`,
      popupCopy: {
        today: "今日",
        hidden: "已隱藏 Shorts",
        intercepted: "已攔截網址",
        pause: "暫停保護",
        fiveMinutes: "5 分鐘",
        fifteenMinutes: "15 分鐘",
        thirtyMinutes: "30 分鐘",
        resume: "立即恢復",
        settings: "完整設定"
      },
      interceptCopy: {
        title: "Shorts 已被攔截",
        reason: "Longform Guard 已阻止這支 Shorts 開始播放。",
        return: "返回 YouTube"
      }
    }
  };

  function resolveLanguage(setting, languages) {
    if (setting !== "system") {
      return setting;
    }
    return (languages || []).some((language) => language.toLowerCase().startsWith("zh"))
      ? "zh-Hant"
      : "en";
  }

  function get(setting) {
    const language = resolveLanguage(setting, navigator.languages);
    return { language, ...dictionaries[language] };
  }

  root.LongformGuard.Messages = { get, resolveLanguage };
}(globalThis));
