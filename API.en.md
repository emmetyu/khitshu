# Khitshu read-only integration API v1

Since Khitshu 0.23.0, other Obsidian plugins can read projects, subtasks, milestones and to-dos, and subscribe to data changes. The board does not need to be open; no notes are created or modified.

## Interface and load order

`app.plugins.plugins["project-board"]?.api` is the interface once loading completes. If Khitshu is absent or disabled, the plugin instance might not exist; during unload, `api` is set to `null`. Subscribe to the events below first, then immediately check that property, so both earlier and later Khitshu load orders work. Discard the old interface when Khitshu closes and obtain a new one when it re-enables; do not retain the old interface across load cycles.

The interface and the `capabilities` array are frozen. The interface exposes only these properties and methods:

```ts
interface KhitshuAPIv1 {
  readonly apiVersion: 1;
  readonly pluginVersion: string;
  readonly capabilities: readonly ["read", "events"];
  listProjects(): Promise<{ items: Project[]; skipped: string[] }>;
  listTodos(): Promise<{ items: Todo[]; skipped: string[] }>;
}
```

`apiVersion` is the integer interface version, distinct from the plugin version; `pluginVersion` is the manifest version. v1 will only add fields; removing fields or changing their types or existing meanings requires a separate v2. Consumers should check `apiVersion === 1` and ignore unknown fields. Only reads and events are supported now; do not use internal Khitshu objects other than `api`, since internal implementation may change at any time.

## Complete data types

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

A project has a null `parentId`; subtasks appear under their project's `tasks`, have the parent project ID as `parentId`, and always have an empty `tasks` array of their own. Subtasks without a usable parent are listed in skipped according to existing read rules. A to-do's `ownerId` is the ID of a project or subtask, or null if not set; an existing orphaned owner ID is retained. All path, relatedNotes and relatedFolder values are vault-relative path strings, not TFile objects.

Since 0.24.0, API v1 includes `countsTowardProgress`. It is always true for projects and false for subtasks only when `pb_exclude_progress` is boolean true. Check `archived` separately. Note template paths are private to the note. Before the first read, removing all managed properties may not trigger `khitshu:changed` if the metadata cache already shows the new content at event time and no earlier ownership information is available.

`progress` is an integer from 0 to 100, matching the Khitshu card: a project with non-archived, included subtasks uses their rounded average progress; otherwise it uses its own progress. Dates follow the displayed effective-date rules: when child-derived scheduling is enabled and qualifying non-archived subtasks exist, the earliest start and latest due dates are used and `datesFromTasks` is true; otherwise the item's own dates are used and it is false. Unset dates and related folders are null, unset descriptions/to-do notes are empty strings, and unset related notes and milestones are empty arrays. Milestones follow the display sort (date, then title). `updatedAt` is the `updated_at` string accepted by existing read rules (normally an ISO timestamp; legacy project strings are not converted). `hasConflict` means the record's own ID has duplicate/suspected duplicate files (existing conflict rules); a subtask is not marked as having its own conflict solely because its parent is conflicted.

Every call returns independent fresh copies, including nested subtasks, milestones, related paths and skipped; editing them never changes the vault or Khitshu cache. Archived projects, archived subtasks and completed to-dos are included, in the existing list order; consumers filter as needed. `skipped` is the existing list's warnings path array (e.g. unreadable files, malformed files, duplicate copies, orphaned subtasks). Ordinary unmanaged notes are ignored according to existing read rules. If the project or to-do folder is absent, empty items and skipped are returned without creating anything.

## Errors and events

Read failure rejects the Promise with an Error (English messages independent of UI language). Use `error.code` rather than parsing the message:

- `UNLOADED`: Khitshu has been disabled (including mid-read). The old interface remains permanently invalid, even after re-enabling.
- `READ_FAILED`: list cannot be read, e.g. a file occupies the expected folder path; `error.cause` is the original error. Individual malformed notes are included in skipped by existing list rules rather than rejecting the whole list.

Subscribe using `app.workspace.on`:

- `khitshu:api-ready`: once after Khitshu onload finishes, with the interface as its sole argument.
- `khitshu:changed`: no arguments. Created, modified, deleted or renamed project, subtask or to-do data notes share the board's existing coalesced wait; folder renames wait for related-link updates. Notifications occur even when the board is closed. Reading immediately on notification yields updated data. Template, category color or ordinary-note-only changes should not trigger it; if an ordinary note rename changes related paths in managed notes, that is a managed data change.
- `khitshu:api-closed`: no arguments. Once at unload, after Khitshu's `api` has been set to null and prior reads invalidated; no further notifications occur after unloading.

Ordinary notes are classified using already-indexed metadata; in managed folders, an unindexed or unclassifiable candidate path may conservatively produce a change notification to avoid missing data changes (it does not necessarily mean a valid item changed). Events do not require prior API reads. The absence of subscribers does not change Khitshu behavior. Event handlers should handle their own errors to avoid interfering with other subscribers.

## Complete example

This read-only Obsidian Plugin example handles both load orders, unloading, re-enabling, coalesced changes and rejection from stale interfaces. It never writes data.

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
