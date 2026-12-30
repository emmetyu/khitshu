# V0.24.1 — 子任務筆記範本，自選是否計入進度

更新前請先備份整個 Vault。這一版包含沒有另外公開的 0.23.0 和 0.24.0。

**0.24.1 小修正**

- iPhone 上捲動表單時，關閉鈕不再蓋住分頁和欄位。
- 新增和編輯子任務的畫面改用子任務的用字，勾選框也恢復正常大小。
- 修正同步剛建立資料夾、範本只有註解屬性，或範本被刪除後重建時，子任務可能無法儲存的問題。

**0.24.0 子任務筆記範本與進度**

- 新增子任務時可以選一則筆記當範本，帶入它的屬性和內文，並自動填入名稱、日期和時間。同一個專案會記住上次用的範本。
- 子任務可以設成「不計入專案進度」，不影響專案的進度平均，也不會擋住專案設為已完成。
- 專案的「開啟筆記」改名為「開啟專案筆記」。關聯筆記分兩行顯示檔名和資料夾，比較好分辨。

**0.23.0 唯讀串接接口**

- 其他外掛可以讀取起厝的專案、子任務、里程碑和待辦，但不能修改。寫外掛的人請看[串接文件](https://github.com/emmetyu/khitshu/blob/main/API.md)。
- 修正 0.22.0 的兩個已知問題：同名範本取代內建範本時，填過的日期會盡量保留，無法保留時先問你；另一台裝置加了同名項目而影響勾選時，會列出來請你確認。

如果退回 0.24.0 以前的版本，筆記照常可用，但「不計入專案進度」的子任務會重新算進平均。

**English:** This version also includes 0.23.0 and 0.24.0, which were not released here. Back up your whole vault before updating.

- **0.24.1:** On iPhone, the close button no longer covers tabs and fields when you scroll a form. The new and edit subtask screens now use subtask wording, and checkboxes are back to their normal size. Fixes cases where a subtask could not be saved because its folder had just been synced, the template had only comments in its properties, or the template had been deleted and created again.
- **0.24.0:** Choose a note as a template when you add a subtask. Its properties and body are copied, with the title, date and time filled in. Each project remembers the last template used. Subtasks can be excluded from project progress. Open note on a project is now Open project note, and related notes show the file name and folder on separate lines.
- **0.23.0:** Other plugins can read projects, subtasks, milestones and to-dos, but cannot change them. See the [API guide](https://github.com/emmetyu/khitshu/blob/main/API.en.md). Also fixes the two known issues in 0.22.0.
- If you go back to a version before 0.24.0, your notes still work, but excluded subtasks count toward the average again.

# V0.22.0 — 在畫面裡做範本，自動推算日期

更新前請先備份整個 Vault。這一版包含沒有另外公開的 0.20.0 和 0.21.0。

**0.22.0 在畫面裡新增和編輯範本**

- 新增專案時，範本區有「新增範本」和「編輯範本」。可以改分類、說明、子任務、里程碑和天數，也能調整順序，不必再手動改筆記屬性。
- 新範本可以從空白開始，或從目前選的範本複製。儲存後會自動選用。
- 刪除的項目在儲存前可以復原。還沒儲存就離開時會先問你。
- 修改範本不會影響已經建立的專案。範本改名或刪除，請在 Obsidian 的檔案清單處理。

**0.21.0 在畫面裡設定範本天數**

- 按「設定天數」，替每個子任務和里程碑填數字就好。內建範本也能用，儲存時會在 `Project Board Templates` 建立同名的範本筆記。

**0.20.0 範本自動推算日期**

- 範本有天數時，可以從開始日往後排，或從任一里程碑或子任務的截止日往回推。
- 建立專案前可以先看日期，修改或清空都行。建立後各日期互不影響。
- 天數按日曆天計算，包含週末和假日。內建範本沒有預設天數。
- 修正分類顏色同步時，設定頁可能漏更新或選單停用的問題。

**已知問題**

- 新範本和內建範本同名時，如果你先前在那個內建範本填過日期、又切到別的範本，那些還沒儲存的日期不會保留，要重新填。
- 編輯範本前，如果另一台裝置在同一份範本加了同名項目，原本取消勾選的項目可能會恢復勾選。

**English:** This version also includes 0.20.0 and 0.21.0, which were not released here. Back up your whole vault before updating.

- **0.22.0:** Create and edit templates on screen with New template and Edit template when you create a project. Change the category, description, subtasks, milestones, days and order. Existing projects are not affected. Rename or delete templates in Obsidian's file explorer.
- **0.21.0:** Set days lets you enter day numbers for each subtask and milestone. For a built-in template, saving creates a template note with the same name in `Project Board Templates`.
- **0.20.0:** Templates with days can calculate dates forward from a start date, or back from the deadline of any milestone or subtask. Check, change or clear the dates before you create the project. Days are calendar days, and the built-in templates have none by default. Also fixes cases where category color settings did not refresh or were disabled during sync.
- **Known issues:** If a new template replaces a built-in one of the same name, unsaved dates you entered in that built-in template before switching to another are not kept. If another device adds an item with a duplicate name to a template before you edit it, an unchecked item may be checked again.

# V0.19.0 — 分類顏色

更新前請先備份整個 Vault。

- 可以替每個分類選顏色，有 8 種。同一個分類的專案和子任務會自動套用，在卡片、條列、看板和內容頁顯示色標。
- 選色的位置：設定 → 第三方外掛 → 起厝 Khitshu → 分類顏色。沒有選顏色時，畫面和 0.18.0 一樣。
- 顏色存在 `Project Board Settings/Category Colors.md`，會跟著 Vault 同步，第一次選色時才會建立。請不要改名或移動這則筆記。
- 分類改名後，要重新選一次顏色。
- 修正看板排序：手動把筆記裡的順序編號改得非常大時，部分卡片無法移動。

**English:** Choose one of 8 colors for each category. Projects and subtasks in that category show a color badge in Cards, List, Board and the detail sheet. Set colors under Settings → Community plugins → 起厝 Khitshu → Category colors. They are saved in `Project Board Settings/Category Colors.md` and sync with your vault, so please don't rename or move that note. If you rename a category, choose its color again. Also fixes Board cards that could not be moved when their order number had been edited by hand to a very large value. Back up your whole vault before updating.

# V0.18.0 — 第一個公開版本

更新前請先備份整個 Vault。

- 七種檢視：卡片、看板、甘特圖、待辦、總覽、今日、日曆。
- 看板可以拖曳換狀態，也能在同一欄裡用拖曳或按鈕排順序，並可恢復預設順序。
- 專案、一層子任務、里程碑，以及研討會論文與期刊論文範本。
- 專案、子任務和待辦可以加入關聯筆記，在 Obsidian 裡改名後會跟著更新。
- 到期提醒、PDF 報告、條列檢視和藍圖外觀。
- 繁體中文與英文介面。
- 同步產生重複檔案時會標示並暫停修改，不會自動合併或刪除。

**English:** First public version. Seven views, Board cards you can drag between columns and reorder within a column, subtasks, milestones, templates, related notes, due reminders, PDF reports, and a Traditional Chinese and English interface. Back up your whole vault before installing.
