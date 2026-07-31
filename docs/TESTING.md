# Longform Guard 測試與 TestFlight 驗收

## 自動驗證

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\run-tests.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\validate-package.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\package-extension.ps1
```

自動測試涵蓋已確認的四個 seam：

- Shorts 判定。
- 頁面保護與動態導覽。
- 全域暫停、統計、私密瀏覽、安全重設與診斷。
- 快捷面板、完整設定頁與攔截頁。

## 首次 TestFlight

1. 在 App Store Connect 建立 iOS app record。
2. Bundle ID 使用反向網域格式；實際值在建立 app record 時決定。
3. 於 Xcode Cloud 的 Safari Web Extension Packager 上傳 `dist/longform-guard-extension.zip`。
4. 檢查 packager 的 manifest 相容性報告；任何例外先停止，不直接發布。
5. 建立內部 TestFlight build，安裝於專案擁有者的 iOS 26 iPhone。
6. 在「設定 > Safari > 擴充功能」啟用 Longform Guard 並授予 YouTube 網站權限。
7. 依 `docs/SPEC.md` 第 13 節進行七日驗收。

## 必測頁面

- 首頁、訂閱、搜尋、頻道、歷史。
- 播放清單、稍後觀看。
- 一般影片播放頁的推薦。
- `/shorts/`、被判定為 Shorts 的 `/watch`、`youtu.be`。
- 行動版與「切換為桌面版網站」。
- 已登入、未登入及切換帳號。
- 一般瀏覽與已授權私密瀏覽。
- 繁體中文與英文產品介面。

## 必測狀態

- 首次設定未完成。
- 權限授予、撤銷及重新授予。
- 5、15、30 分鐘暫停及二次確認。
- 多分頁、關閉 Safari、鎖定與重啟後的固定截止時間。
- 手動恢復與自動到期時立即停止 Shorts。
- 統計同日去重、午夜、本地時區及七日保留。
- 私密瀏覽與暫停期間零統計。
- 清除資料、安全重設及診斷 JSON。

任何疑似公司受管環境、權限政策或未知工具限制造成的非預期結果，都應立即停止本次開發／發布流程並記錄，不嘗試繞過。
