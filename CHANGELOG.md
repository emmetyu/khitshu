# V0.28.0 — 整理大量子任務，專案範本帶入筆記範本

更新前請先備份整個 Vault。這一版包含沒有另外公開的 0.27.0。

**0.28.0 專案範本帶入筆記範本**

- 編輯專案範本時，可以替每個子任務指定一則筆記當範本，也能一次套用到全部子任務。用這個範本新增專案時，各子任務的筆記會直接帶入內容。
- 新增專案時可以當次改選或不使用，不會改到範本。找不到指定的筆記時會先停下來說明，不會建立到一半。
- iPad 的視窗標題和關閉鈕固定在上方，捲動時不會消失，也不再留一塊空白。
- 裝置無法儲存設定時，收合另一個專案不會再讓前一個重新展開。

**0.27.0 整理大量子任務**

- 在專案的「更多操作」選「整理子任務」，可以一次修改多個子任務的狀態、封存，或是否計入專案進度。寫入前會先列出哪些會修改。
- 切換到單一專案時，不計入專案進度的子任務會集中排在後面，可以收合。篩選也多了「進度計算」。
- 修正 0.26.0 的兩個已知問題：使用網頁字型時長名稱結尾被裁掉，以及甘特圖逾期專案的外框不是紅色。

**請留意**

- 檔名或資料夾含直線（`|` 或 `｜`）的筆記，不能在專案範本裡指定為筆記範本，請先改名。新增專案時仍可單次選用。
- 專案範本指定的筆記如果之後改名或搬移，要回到專案範本重新選一次。

**English:** This version also includes 0.27.0, which was not released here. Back up your whole vault before updating.

- **0.28.0:** In a project template, choose a note as the template for each subtask, or apply one to all subtasks. Its content is filled in when you create a project, and you can pick a different note or none each time. If a note cannot be found, Khitshu tells you before creating anything. On iPad, the window title and close button now stay at the top while you scroll. Collapsing one project no longer expands another when the device cannot save settings.
- **0.27.0:** Manage subtasks, under More actions on a project, changes the status of several subtasks at once, archives them, or sets whether they count toward progress. It lists what will change first. When you view a single project, subtasks excluded from progress are grouped at the end and can be collapsed, and there is a new Progress filter. Also fixes the two known issues in 0.26.0.
- **Please note:** A note whose file or folder name contains a vertical bar (`|` or `｜`) cannot be saved as a note template in a project template, but you can still choose it for a single project. If you rename or move a note used in a project template, choose it again in that template.

# V0.26.0 — 從筆記批次建立子任務，自選淺色或深色

更新前請先備份整個 Vault。這一版包含沒有另外公開的 0.25.0 和 0.25.1。

**0.26.0 介面明暗自選**

- 起厝的畫面可以選「跟隨 Obsidian」「淺色」或「深色」，預設跟隨 Obsidian。位置：設定 → 第三方外掛 → 起厝 Khitshu → 明暗。設定只存在目前這台裝置。
- 藍圖外觀的卡片名稱太長時，改成省略中間、保留結尾，版本號之類的結尾看得到。

**0.25.1 關聯筆記比較好分辨**

- 表單裡的「搜尋結果」和「已關聯的筆記」分成兩塊，各有標題和外框。
- 藍圖外觀的卡片名稱最多顯示兩行。

**0.25.0 從筆記一次建立多個子任務**

- 在專案的「更多操作」選「從筆記建立子任務」，用搜尋或整個資料夾加入筆記，一次最多建立 50 個。原本的筆記不會被修改。
- 已經有子任務連到的筆記會標示出來，預設不勾選。中途失敗時，已建立的會保留，可以接著建立剩下的。
- 待辦讀取失敗時會直接說明，不再顯示成 0。
- 修正按下按鈕時剛好遇到畫面更新，可能沒有反應的問題。

**已知問題**

- 佈景主題使用網頁字型時，藍圖卡片的長名稱結尾偶爾會被裁掉，重新整理畫面就會恢復。
- 起厝的明暗和 Obsidian 選得不同時，甘特圖逾期專案的外框不是紅色，但仍有虛線和「逾期」標籤。

**English:** This version also includes 0.25.0 and 0.25.1, which were not released here. Back up your whole vault before updating.

- **0.26.0:** Choose Follow Obsidian, Light or Dark for Khitshu's own screens under Settings → Community plugins → 起厝 Khitshu → Light or dark. The setting is stored on each device. Long card titles in the Blueprint look now keep their ending and are shortened in the middle.
- **0.25.1:** Search results and linked notes are now two separate sections in forms. Blueprint card titles can take up to two lines.
- **0.25.0:** Create up to 50 subtasks at once from existing notes, under More actions on a project. Add notes by searching or by folder. The original notes are not changed, notes already linked to a subtask are marked, and if something fails partway you can continue with the rest. Khitshu also tells you when to-dos could not be read instead of showing 0, and fixes button clicks that could be lost while the view was updating.
- **Known issues:** With themes that use web fonts, the end of a long Blueprint title may occasionally be cut off until you refresh the view. When Khitshu is set to the opposite of Obsidian's light or dark mode, overdue projects in Gantt do not have a red outline, but still have a dashed line and an overdue label.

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
