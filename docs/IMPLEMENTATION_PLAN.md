# Longform Guard 第一階段實作計畫

狀態：實作與 code review 完成，待 TestFlight 實機驗收
依據：`docs/SPEC.md`、`CONTEXT.md`、ADR 0001

## 交付限制

- 只建立可交給 App Store Connect Safari Web Extension Packager 的 Web Extension 資源。
- 不建立依賴 Mac／Xcode 的原生程式碼。
- 不安裝公司電腦禁止的開發工具。
- 使用原生 HTML、CSS、JavaScript 與既有 Microsoft Edge 進行測試，不依賴 npm 套件或建置步驟。

## 已確認的 TDD seams

### 1. Shorts 判定

公開 interface：

```text
ShortPolicy.classify({ url, signals }) -> allow | hide | intercept
```

測試只輸入網址與正規化後的 YouTube 明確訊號，不依賴 selector 實作。

### 2. 頁面保護

公開 interface：

```text
PageProtection.create(options).start()
PageProtection.create(options).stop()
```

測試觀察真實 DOM、media 暫停結果與攔截導覽，不檢查私人函式。

### 3. 狀態與本機資料

公開 interface：

```text
StateStore.create({ storage, clock })
StateStore.load()
StateStore.dispatch(command)
StateStore.exportDiagnostics(context)
```

Safari storage 與時間是系統邊界 adapter；測試使用記憶體 storage 與固定 clock。

### 4. 使用者介面

公開 interface 是快捷面板、完整設定頁及攔截頁的可見 DOM 與可執行操作。測試不依賴 CSS class 以外的內部組織。

## 垂直切片

1. `/shorts/` 網址在 Shorts 判定 seam 輸出 `intercept`。
2. 明確 Shorts 元件輸出 `hide`；一般影片與不確定內容輸出 `allow`。
3. 頁面保護在首次載入與動態導覽時移除 Shorts，並停止 Shorts media。
4. 權限、保護、暫停及自動恢復狀態。
5. 一般瀏覽七日統計、每日去重、私密／暫停不記錄。
6. 版本遷移、安全重設與診斷匯出。
7. 快捷面板。
8. 完整設定頁。
9. Shorts 攔截頁。
10. manifest、語系、圖示、封裝目錄與發布說明。

每個切片遵循一個失敗測試、最小實作、測試通過，再進入下一個切片。完整測試與封裝檢查只在最後執行。

## 目錄方向

```text
extension/
  manifest.json
  src/
    core/
    adapters/
    content/
    background/
    ui/
  pages/
  styles/
  _locales/
  images/
tests/
scripts/
docs/
```

`core` 只包含產品規則；Safari API 與 DOM 細節放在 adapters/content。各 UI 頁面呼叫相同狀態 interface，避免重複實作暫停與統計規則。

## 驗證方式

- `scripts/run-tests.ps1`：以既有 Google Chrome headless 執行瀏覽器行為測試。
- `scripts/validate-package.ps1`：檢查 manifest JSON、必要資源、權限與禁止網域。
- 手動真機驗收：封裝並進入 TestFlight 後，依 `docs/SPEC.md` 第 13 節執行。
