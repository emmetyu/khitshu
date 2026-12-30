# 起厝 Khitshu 唯讀串接接口 v1

自起厝 0.23.0 起，其他 Obsidian 外掛可以讀取專案、子任務、里程碑與待辦，並訂閱資料變動。不需要啟用看板，不會新增或修改筆記。

## 接口與載入順序

`app.plugins.plugins["project-board"]?.api`：已完成載入時為接口物件，未安裝／未啟用時不一定有外掛實例；停用時 `api` 為 `null`。先訂閱下列通知，再立即查詢上述屬性，便能處理起厝早於或晚於本外掛載入。停用後丟棄舊接口，重新啟用時取得新物件；不應將舊物件帶過載入週期。

接口及 `capabilities` 陣列已凍結。接口僅包含以下屬性與方法：

```ts
interface KhitshuAPIv1 {
  readonly apiVersion: 1;
  readonly pluginVersion: string;
  readonly capabilities: readonly ["read", "events"];
  listProjects(): Promise<{ items: Project[]; skipped: string[] }>;
  listTodos(): Promise<{ items: Todo[]; skipped: string[] }>;
}
```

`apiVersion` 是接口整數版號，與外掛版號不同；`pluginVersion` 為 manifest 版本。v1 只會增加欄位；若要移除欄位、改變型別或既有意義，將另開 v2。使用端應先確認 `apiVersion === 1`，並忽略不認得的欄位。現在僅支援讀取與通知；不要使用 `api` 以外的起厝內部物件，內部實作會隨時改變。

## 完整資料型別

```ts
type DateString = string; // YYYY-MM-DD
type Status = "planned" | "active" | "review" | "done";
type Priority = "normal" | "low" | "high" | "urgent";

interface Milestone {
  title: string;
  date: DateString;
  done: boolean;
}

interface Project {
  id: string;
  parentId: string | null;
  path: string;
  title: string;
  category: string;
  description: string;
  status: Status;
  priority: Priority;
  progress: number;
  countsTowardProgress: boolean;
  startDate: DateString | null;
  dueDate: DateString | null;
  datesFromTasks: boolean;
  archived: boolean;
  milestones: Milestone[];
  relatedNotes: string[];
  relatedFolder: string | null;
  updatedAt: string;
  hasConflict: boolean;
  tasks: Project[];
}

interface Todo {
  id: string;
  ownerId: string | null;
  path: string;
  title: string;
  notes: string;
  dueDate: DateString | null;
  done: boolean;
  myDay: DateString | null;
  relatedNotes: string[];
  updatedAt: string;
  hasConflict: boolean;
}
```

專案的 `parentId` 為 null；子任務出現在其所屬專案的 `tasks` 中，`parentId` 為母案 ID，子任務自身的 `tasks` 恆為空陣列。找不到可用母案的子任務按既有讀取規則列於 skipped。待辦的 `ownerId` 為專案或子任務的 ID，未設定為 null；若原有歸屬 ID 已失聯，仍保留該 ID。所有 path、relatedNotes 與 relatedFolder 都是 Vault 相對路徑字串，不是 TFile。

自 0.24.0 起，API v1 加入 `countsTowardProgress`。專案固定為 true，子任務只有 `pb_exclude_progress` 為布林 true 時才是 false。封存狀態另看 `archived`。接口不提供筆記範本路徑。首次讀取前，若收到檔案事件時中繼資料已是新內容，且沒有舊資料能判斷原本是否由起厝管理，移除所有管理屬性可能不會觸發 `khitshu:changed`。

`progress` 為 0–100 的整數，與起厝卡片一致：有未封存且計入的子任務時，專案取這些子任務的進度平均並四捨五入；否則用自身進度。日期沿用畫面有效日期規則：子任務推算模式且有符合條件的未封存子任務時，取最早開始與最晚到期，`datesFromTasks` 為 true；未推算時用自身日期並為 false。未填日期與關聯資料夾為 null，未填說明／待辦備註為空字串，關聯筆記與里程碑未填為空陣列。里程碑沿用畫面排序（依日期，其次名稱）。`updatedAt` 是原讀取規則接受的 `updated_at` 字串（通常是 ISO 時刻；舊專案字串不另轉換）。`hasConflict` 表示該筆自身 ID 存在重複／疑似重複檔案（沿用既有衝突判定）；子任務不因母案衝突而被標為自身衝突。

每次呼叫都回傳新的獨立資料複本，包括巢狀子任務、里程碑、關聯路徑及 skipped；修改它們不改變 Vault 或起厝快取。封存專案、封存子任務、已完成待辦全部包含，順序與既有清單一致，由使用端篩選。`skipped` 是既有清單的 warnings 路徑陣列（如無法讀取、格式問題、重複副本、孤立子任務）。一般未受管理的筆記依既有規則忽略；未建立專案或待辦資料夾時，回傳空 items 與 skipped，不建立任何東西。

## 錯誤與通知

讀取失敗以 Promise 拒絕並拋出 Error（英文訊息、與介面語言無關）。以 `error.code` 判斷，不解析訊息：

- `UNLOADED`：起厝已停用（包括讀取途中停用）。舊接口永久失效，即使重新啟用也不再可用。
- `READ_FAILED`：清單無法讀取，例如資料夾位置被同名檔案占用；`error.cause` 為原始錯誤。個別壞檔由既有清單列入 skipped，而非整批拒絕。

透過 `app.workspace.on` 訂閱：

- `khitshu:api-ready`：起厝 onload 完成後一次，唯一參數為接口物件。
- `khitshu:changed`：沒有參數。專案、子任務或待辦資料筆記新增、修改、刪除或改名後，與看板使用相同的合併等待；資料夾改名等相關連結更新完成才通知。看板未開啟也會通知。收到通知後立即讀取可取得更新後的資料。只有範本、分類顏色或一般筆記變動時不應觸發；若一般筆記改名造成管理筆記內的關聯路徑變更，則屬管理資料變動。
- `khitshu:api-closed`：沒有參數。停用時一次，發出前起厝的 `api` 已設為 null，先前讀取亦失效；停用後不再發出通知。

一般筆記依已索引的中繼資料判定；在管理資料夾中，若候選路徑尚未索引或無法判定格式，為避免漏通知，可能發出一次保守的資料變動通知（不代表一定有有效項目變更）。通知無需預先呼叫讀取 API。沒有訂閱者也不影響起厝行為。事件處理程式應自行處理錯誤，避免阻礙其他訂閱者。

## 完整範例

以下是一個使用 Obsidian Plugin 的唯讀範例。它處理兩種載入順序、停用、重新啟用、合併更新及舊接口的讀取拒絕。不寫入資料。

```js
const { Plugin, Notice } = require("obsidian");

module.exports = class Reader extends Plugin {
  onload() {
    this.api = null;
    this.closed = false;
    const connect = (api) => {
      this.api = api?.apiVersion === 1 ? api : null;
      if (this.api) void this.refresh();
    };
    this.registerEvent(this.app.workspace.on("khitshu:api-ready", connect));
    this.registerEvent(this.app.workspace.on("khitshu:changed", () => {
      void this.refresh();
    }));
    this.registerEvent(this.app.workspace.on("khitshu:api-closed", () => {
      this.api = null;
    }));
    connect(this.app.plugins.plugins["project-board"]?.api);
    this.addCommand({
      id: "read-khitshu",
      name: "Read Khitshu",
      callback: () => {
        if (!this.api) new Notice("Khitshu API is not connected.");
        else void this.refresh();
      }
    });
  }

  async refresh() {
    const api = this.api;
    if (!api) return;
    try {
      const [projects, todos] = await Promise.all([
        api.listProjects(), api.listTodos()
      ]);
      if (this.closed || this.api !== api) return;
      const active = projects.items.filter(p => !p.archived);
      const open = todos.items.filter(t => !t.done);
      new Notice(`Projects: ${active.length}, open to-dos: ${open.length}, skipped: ${projects.skipped.length + todos.skipped.length}`);
    } catch (error) {
      if (this.closed || this.api !== api || error.code === "UNLOADED") return;
      new Notice(`Khitshu read failed: ${error.code}`);
      console.error(error.cause ?? error);
    }
  }

  onunload() {
    this.closed = true;
    this.api = null;
  }
};
```
