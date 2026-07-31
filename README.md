# Longform Guard

Longform Guard 是一款 iPhone Safari Web Extension。第一階段只在 YouTube 網站隱藏及攔截 YouTube 明確標示為 Shorts 的內容，同時保留一般影片與一般影片推薦。

## 目前範圍

- iOS 18 以上的 iPhone Safari。
- YouTube 行動版及在 iPhone 切換的桌面版。
- 一般瀏覽與使用者另行授權的私密瀏覽。
- 繁體中文與英文介面。
- 原生 YouTube App、iPad、App 內建瀏覽器與第三方內嵌播放器不在範圍內。

完整需求見 [docs/SPEC.md](docs/SPEC.md)，領域詞彙見 [CONTEXT.md](CONTEXT.md)。

## 開發環境

專案沒有 npm 套件或建置步驟。Web Extension 資源全部位於 `extension/`，可直接上傳至 App Store Connect 的 Safari Web Extension Packager。

執行本機瀏覽器測試：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\run-tests.ps1
```

檢查 manifest 與資源：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\validate-package.ps1
```

建立上傳用 ZIP：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\package-extension.ps1
```

輸出位於 `dist/longform-guard-extension.zip`，`dist/` 不提交 Git。

## 無 Mac 的封裝流程

Apple 官方的 Safari Web Extension Packager 可從任何瀏覽器使用，不需要 Mac 或 Xcode。建立 App Store Connect app record 後，在 Xcode Cloud 的 Safari Web Extension Packager 上傳 ZIP，再透過 TestFlight 發布到 iPhone。

## 隱私

第一階段沒有伺服器、遠端規則、遙測或第三方分析。一般瀏覽只在本機保留七日攔截數字與同日去重所需的影片 ID；私密瀏覽及限時暫停期間不記錄統計。

## 授權

Copyright © 2026. All rights reserved. 第一階段不提供開源授權。
