[English](README.en.md)

# 起厝 Khitshu

起厝（Khí-tshù）是台語「蓋房子」的意思。這是一個在 Obsidian 裡管理專案的外掛，專案、子任務和待辦都是你 Vault 裡的 Markdown 筆記。

> **這是個人作品，還在測試階段。** 我做給自己用，也分享給需要的人，不保證沒有問題，也不保證會一直更新。**第一次安裝和每次更新前，請先備份整個 Vault。**

## 可以做什麼

- 七種檢視：卡片、看板、甘特圖、待辦、總覽、今日、日曆
- 專案、一層子任務、里程碑和專案範本
- 關聯筆記，在 Obsidian 裡改名後會跟著更新
- 看板可以拖曳換狀態，也能在同一欄裡排順序
- 分類顏色，同一個分類的專案和子任務用同一種色標
- 到期提醒（打開 Obsidian 時檢查）
- 匯出 PDF 報告
- 繁體中文與英文介面，電腦、平板和手機都能用

## 安裝

起厝沒有放在 Obsidian 的官方外掛商店，請用下面其中一種方式安裝。

### 用 BRAT 安裝

需要的 Obsidian 版本以 BRAT 為準，目前的 BRAT 2.2.0 需要 1.11.4 以上。

1. 備份整個 Vault。
2. 在 Obsidian 的「設定 → 第三方外掛」搜尋並安裝 BRAT，然後啟用。
3. 打開 BRAT 的設定，按「Add beta plugin」，貼上 `https://github.com/emmetyu/khitshu`，版本選「Latest version」。
4. 按「Add plugin」，再到第三方外掛清單確認「起厝 Khitshu」已啟用。

之後可以用 BRAT 檢查更新。更新前一樣先備份。

### 手動安裝

需要 Obsidian 1.5.0 以上。

1. 備份整個 Vault。
2. 從 [Releases](https://github.com/emmetyu/khitshu/releases/latest) 下載同一版的 `main.js`、`manifest.json`、`styles.css`。
3. 放進 Vault 的 `.obsidian/plugins/project-board/` 資料夾，沒有就自己建立。
4. 重新啟動 Obsidian，到「設定 → 第三方外掛」啟用「起厝 Khitshu」。

手動安裝不會自動更新，新版要自己換檔案。

每一版改了什麼，請看[更新紀錄](CHANGELOG.md)。

## 安裝後第一步

裝好後看板不會自動打開，要自己叫出來。

1. 打開命令面板。
   - 電腦：按 `Ctrl + P`，Mac 按 `Cmd + P`。
   - 手機和平板：打開任一則筆記，從最上方往下拉。
2. 輸入「開啟專案看板」，選「起厝 Khitshu」那一項。
3. 看板打開後，按「新增專案」建立第一個專案。

電腦左側如果有顯示功能區，也可以直接按上面的方格圖示。新的 Vault 預設會隱藏功能區，找不到是正常的。

命令面板裡沒有這個指令時，請到「設定 → 第三方外掛」確認「起厝 Khitshu」已啟用。

## 資料放在哪裡

資料都是 Vault 裡的 Markdown 檔，停用或移除外掛後仍然可以打開。

| 資料夾 | 內容 |
| --- | --- |
| `Project Board Projects/` | 專案與子任務 |
| `Project Board To-do/` | 待辦 |
| `Project Board Templates/` | 自訂範本 |
| `Project Board Settings/` | 分類顏色，第一次選色時才會建立 |
| `Project Board Exports/` | 匯出的 PDF |

資料夾名稱是固定的，目前不能更改。起厝不需要帳號，不會連到外部伺服器，也不蒐集使用資料。

## 備份與同步

- 備份時請複製整個 Vault，放在 Vault 以外的地方。放在 Vault 裡會被當成重複檔案。
- 起厝不處理同步，靠你原本的同步方式。請避免兩台裝置同時改同一筆資料，各裝置也盡量用同一版起厝。
- 出現「有重複檔案」時，起厝會暫停修改相關項目，不會自動合併或刪除。請先備份，再打開清單列出的檔案比對，把不要的副本移到 Vault 以外，然後重新整理。
- 想回到舊版時，先備份，再從 Releases 下載舊版的三個檔案換上，筆記不用動。

## 目前的限制

- 子任務只有一層。
- 自訂順序只用在看板，其他檢視和 PDF 仍照原本的順序。
- Obsidian 沒打開時不會提醒。
- PDF 的頁面是圖片，不能選字或搜尋。
- 外觀和提醒設定存在各自的裝置，不會同步。分類顏色存在筆記裡，會跟著 Vault 同步。
- 分類改名後，要重新選一次顏色。

## 授權

作者：emmetyu

採用 [CC BY-NC-SA 4.0（姓名標示─非商業性─相同方式分享）](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hant)。你可以免費使用、分享和修改，但要標示原作者、不能用於商業用途，改過的版本再分享時要註明修改並沿用同樣的授權。完整條款見 [LICENSE](LICENSE)。

起厝是第三方外掛，與 Obsidian 官方無關。
