"use strict";
const { Plugin, PluginSettingTab, Setting, ItemView, Modal, Notice, TFile, TFolder, parseYaml, stringifyYaml, getFrontMatterInfo, setIcon, getLanguage, moment } = require("obsidian");

const TYPE = "project-board-view";
// Display name only. The plugin id and the "Project Board ..." folders stay, so existing notes keep working.
const APP_NAME = "起厝 Khitshu";
const FOLDER = "Project Board Projects";
const MARKER = "project-board-v1";
const STATUSES = Object.freeze([
  ["planned", "規劃中"], ["active", "進行中"], ["review", "待審查"], ["done", "已完成"]
]);
const PRIORITIES = [["normal","一般"],["low","低"],["high","高"],["urgent","緊急"]];
// Single UI translation table (v0.15.0–0.15.1).
const I18N = Object.freeze({
  zh: Object.freeze({
    duplicateFiles: "有重複檔案",
    parentDuplicateFiles: "母專案有重複檔案",
    conflictReadOnly: "有重複識別碼或可能的衝突，已停止寫入。請先備份、檢查下列檔案並確認保留版本，再重新整理：{paths}",
    parentConflictReadOnly: "母專案有重複檔案，處理衝突後才能修改此子任務：{paths}",
    issueList: "有問題的檔案（{n}）",
    issueDuplicate: "重複識別碼",
    issueFormat: "格式錯誤",
    issueOrphan: "找不到母專案",
    issueUnreadable: "無法讀取",
    issueOpen: "開啟檔案：{path}",
    errTodoConflictPath: "待辦識別碼重複或可能重複，已停止操作。請先備份並檢查：{path}",
    errTodoUncertainPath: "無法確認待辦識別碼是否唯一，請先備份並檢查：{path}",
    errProjectUncertainPath: "無法確認專案識別碼是否唯一，請先備份並檢查：{path}",
    errProjectBusy: "此專案或母專案正在儲存，請稍後再試。",
    errFolderUnavailable: "無法使用資料夾：{path}。可能仍在同步或有同名檔案，請確認後再試。",
    errFolderTaken: "資料夾名稱衝突：{path}。請重新整理後再試，不會覆蓋既有檔案。",
    errRenameRestored: "整理路徑失敗，已將檔名還原至 {path}。請確認後重試。",
    errRenamePartial: "整理路徑中斷且無法確認還原成功。目前筆記路徑：{path}。請重新整理、檢查路徑後再次整理；未刪除檔案。",
    errRevisionIdentity: "無法確認最新版本與原筆記相同，請先備份並檢查：{path}。",
    reloadLatest: "重新載入最新內容",
    revisionInstructions: "筆記已由其他操作更新。輸入已保留；重新載入最新內容後再儲存。",
    revisionLoaded: "已載入最新內容；保留你修改的欄位，其他欄位採用最新值。",
    revisionConflicts: "兩邊都修改的欄位如下。請比對對方的值；可調整目前輸入，確認後再儲存。",
    revisionOtherValue: "{field}：對方的值為 {value}",
    revisionConfirm: "確認保留目前輸入",
    revisionConfirmed: "已確認目前輸入；請按儲存。",
    revisionMilestones: "里程碑清單",
    revisionMilestoneField: "里程碑 {n} · {field}",
    revisionBlank: "（空白）",
    revisionTrue: "是",
    revisionFalse: "否",
    statusPlanned: "規劃中",
    statusActive: "進行中",
    statusReview: "待審查",
    statusDone: "已完成",
    priorityNormal: "一般",
    priorityLow: "低",
    priorityHigh: "高",
    priorityUrgent: "緊急",
    project: "母專案",
    subtask: "子任務",
    milestone: "里程碑",
    overdue: "逾期",
    due: "截止",
    noDueDate: "還沒排期限",
    archived: "已封存",
    milestoneDone: "已達成",
    milestoneOpen: "未達成",
    milestoneLine: "里程碑 · {date} · {title} · {state}",
    taskCount: "子任務（{active}）",
    taskCountArchived: "子任務（{active}，封存 {archived}）",
    todoOwnerPersonal: "個人待辦",
    todoOwnerMissing: "未找到關聯：{id}",
    calEventStartDue: "開始／截止",
    calEventStart: "開始",
    calEventDue: "截止",
    calEventMilestone: "里程碑",
    calEventTodoDue: "待辦截止",
    calEventMyDay: "今日安排",
    settingsIntro: "設定只套用在這台裝置的此 Vault；變更立即儲存並套用，不影響筆記、其他外掛或 PDF 字體。",
    settingLangDesc: "「自動」會跟隨 Obsidian 介面語言。切換後即時套用至看板、卡片內容頁與設定頁；已開啟的編輯表單下次開啟生效。命令名稱須重新載入外掛後更新。",
    groupAppearance: "外觀",
    groupLayout: "版面",
    groupRemind: "到期提醒",
    settingLookName: "外觀",
    settingLookDesc: "原本跟隨 Obsidian 主題；藍圖依深淺色切換白圖與夜間藍圖，使用精簡卡片，點卡片看完整內容，搜尋、篩選、PDF 收在「工具」。",
    optLookClassic: "原本",
    optLookBlueprint: "藍圖",
    settingFontName: "介面字體大小",
    settingFontDesc: "調整起厝的文字尺寸。",
    settingFontFamilyName: "介面字型",
    settingFontFamilyDesc: "使用裝置現有字型，不下載字型。",
    optFontSystem: "跟隨 Obsidian",
    optFontSans: "裝置無襯線",
    optFontSerif: "裝置明體",
    settingIconSizeName: "圖示大小",
    settingIconSizeDesc: "調整起厝按鈕的圖示尺寸。",
    optIconSmall: "小（14px）",
    optIconMedium: "中（18px）",
    optIconLarge: "大（22px）",
    settingDensityName: "顯示密度",
    settingDensityDesc: "調整卡片和項目之間的留白。",
    optDensityCompact: "緊湊",
    optDensityStandard: "標準",
    optDensityComfortable: "舒適",
    settingColumnsName: "預設卡片欄數（窄視窗自動單欄）",
    settingColumnsShort: "預設卡片欄數",
    settingColumnsDesc: "套用至已開啟的看板與新看板。",
    optColumnsAuto: "自動",
    optColumns1: "單欄",
    optColumns2: "雙欄",
    optColumns3: "三欄",
    optColumnsList: "條列",
    settingTimelineName: "預設甘特圖版面",
    settingTimelineShort: "預設甘特圖版面",
    settingTimelineDesc: "自動依面板寬度配置，或指定精簡／表格。",
    optTimelineAuto: "自動",
    optTimelineCompact: "精簡",
    optTimelineTable: "表格",
    settingCardModeName: "卡片資訊量",
    settingCardModeDesc: "調整原本外觀的卡片詳細程度；藍圖仍使用精簡卡片。條列檢視不受此設定影響。",
    optCardCompact: "精簡",
    optCardStandard: "標準",
    optCardDetailed: "詳細",
    settingRemindName: "到期提醒",
    settingRemindShort: "到期提醒",
    settingRemindDesc: "打開 Obsidian 或切回前景時提醒，每天一次。Obsidian 沒打開時不會通知。",
    optRemind7: "逾期與 7 天內到期",
    optRemind3: "逾期與 3 天內到期",
    optRemind0: "逾期與今天到期",
    optRemindOff: "關閉",
    previewTitle: "顯示預覽",
    previewMeta: "研究專案 · 進行中",
    previewProgress: "專案進度",
    previewDetail: "研究說明 · 截止日期",
    previewMore: "關聯資料 · 更多操作",
    previewButton: "編輯專案（樣式預覽）",
    previewCaption: "{columnsLabel}：{columns} · {timelineLabel}：{timeline} · {remindLabel}：{remind}",
    settingsSaveFailed: "無法儲存顯示設定：{message}",
    settingCheckNowName: "立即檢查到期項目",
    settingCheckNowDesc: "可隨時手動檢查；即使關閉自動提醒也可使用。",
    settingCheckNowBtn: "立即檢查到期項目",
    settingResetName: "恢復預設",
    settingResetDesc: "重設這台裝置的所有起厝顯示與提醒設定（不會清除分類顏色），須先確認。",
    settingResetBtn: "恢復預設",
    settingResetAria: "確認恢復預設",
    settingResetConfirmMsg: "確定要恢復所有顯示與提醒設定的預設值？（不會清除分類顏色。）",
    cancel: "取消",
    settingResetConfirmBtn: "確認恢復預設",
    loading: "載入中",
    tools: "工具",
    refresh: "重新整理",
    newProject: "新增專案",
    newProjectInitial: "＋ 新增專案",
    newSubtask: "新增子任務",
    newTodo: "新增待辦",
    searchLabel: "搜尋",
    searchPlaceholder: "名稱、分類、說明",
    searchAria: "搜尋專案",
    filter: "篩選",
    filterCount: "篩選（{n}）",
    categoryLabel: "分類",
    allCategories: "所有分類",
    statusLabel: "狀態",
    allStatuses: "所有狀態",
    priorityLabel: "優先順序",
    allPriorities: "所有優先順序",
    archiveLabel: "封存",
    archiveActive: "未封存",
    archiveArchived: "已封存",
    archiveAll: "全部",
    scopeLabel: "管理範圍",
    scopeAllProjects: "全部母專案",
    scopeProjectTasks: "{title} · 子任務",
    viewCards: "卡片",
    viewKanban: "看板",
    viewGantt: "甘特圖",
    viewTodo: "待辦",
    viewDashboard: "總覽",
    viewMyDay: "今日",
    viewCalendar: "日曆",
    cardColumnsLabel: "卡片欄數",
    exportReportPdf: "專案報告 PDF",
    exportViewPdf: "目前視圖 PDF",
    warnSkippedProjectsOne: "已略過 {n} 個識別或格式不符的檔案；未修改這些檔案。",
    warnSkippedProjectsOther: "已略過 {n} 個識別或格式不符的檔案；未修改這些檔案。",
    warnSkippedTodosOne: " 待辦略過 {n} 個格式不符或識別碼重複的檔案。",
    warnSkippedTodosOther: " 待辦略過 {n} 個格式不符或識別碼重複的檔案。",
    warnTodoLoadFailed: " 待辦載入失敗：{message}",
    loadFailed: "載入失敗。",
    sheetClosedUnavailable: "目前讀不到這個專案，內容已關閉。請稍後重新整理。",
    sheetUpdateFailed: "內容更新失敗。",
    dragCancelledUpdated: "看板已更新，拖曳已取消，請再拖一次。",
    summarySepWide: "　",
    summaryAll: "全部 {n}",
    summaryShown: "顯示 {n}",
    summaryDone: "已完成 {n}",
    summaryArchived: "封存 {n}",
    summaryDashboardAll: "全部未封存專案",
    summaryMyDayPending: "尚待處理 {n}",
    summaryTodos: "待辦 {n}",
    summaryCalEventsOne: "日曆 {n} 筆排程事件",
    summaryCalEventsOther: "日曆 {n} 筆排程事件",
    legacyParentHint: "請先返回母專案卡片，執行轉換至具名專案資料夾。",
    doneParentHint: "母專案已完成；請先重新開啟再新增子任務。",
    backAllProjects: "← 全部專案",
    emptyFilteredProjects: "找不到符合條件的專案。",
    emptyNoProjects: "尚無專案。請點選「新增專案」建立第一張卡片。",
    nextDueLate: "逾期 {date} {title}",
    nextDueNormal: "{date} {title}",
    miniSep: "・",
    miniAriaWithNext: "{title}，{status}，進度 {progress}%，{next}",
    miniAriaNoNext: "{title}，{status}，進度 {progress}%",
    cardInfoSummary: "專案資訊",
    cardPriority: "優先：{priority}",
    cardStart: "開始：{date}",
    cardDue: "截止：{date}",
    cardDerivedDates: "子任務彙整日期",
    progressSubtaskAvg: "子任務平均進度",
    progressLabel: "進度",
    progressAria: "{title}進度",
    relatedSummaryOne: "關聯資料（{n} 筆記）",
    relatedSummaryOther: "關聯資料（{n} 筆記）",
    relatedSummaryFolderOne: "關聯資料（{n} 筆記、1 資料夾）",
    relatedSummaryFolderOther: "關聯資料（{n} 筆記、1 資料夾）",
    browseFolder: "瀏覽：{folder}",
    folderNotesOne: "共 {n} 份筆記",
    folderNotesOther: "共 {n} 份筆記",
    folderNotesCapped: "共 {n} 份筆記，顯示前 100 份",
    moveToStatus: "移至狀態",
    moveToStatusAria: "移至狀態 {title}",
    milestonesBtn: "里程碑（{done}/{total}）",
    todosBtn: "待辦（{done}/{total}）",
    nextMilestone: "下一里程碑：{date} · {title}",
    nextMilestoneOverdue: "下一里程碑：{date} · {title}（逾期）",
    moreActions: "更多操作",
    addSubtaskBtn: "＋ 新增子任務",
    convertLegacyBtn: "轉換至具名專案資料夾",
    organizePathBtn: "依名稱整理路徑",
    openNoteBtn: "開啟筆記",
    editSubtaskBtn: "編輯子任務",
    editProjectBtn: "編輯專案",
    movedToStatus: "已移至{status}",
    movedToStatusCheck100: "已移至{status}，進度仍為 100%，請視需要調整。",
    statusChangeFailed: "狀態變更失敗。",
    dragTitle: "將「{title}」移至",
    dragCurrent: "（目前）",
    kanbanLaneLabel: "看板欄位",
    kanbanAutoLane: "自動 · {lane}",
    kanbanAllStatuses: "全部狀態",
    kanbanDragHintBlueprint: "拖曳卡片可換狀態，觸控請先長按；點卡片看內容。",
    kanbanDragHintClassic: "拖曳卡片可換狀態，觸控請先長按；也可用「移至狀態」選單。",
    laneHeading: "{status}（{n}）",
    laneEmpty: "無專案",
    completeTodoAria: "完成 {title}",
    todoDueOverdue: "{date}（逾期）",
    todoPlannedToday: "今日安排",
    editBtn: "編輯",
    unpinTodayBtn: "取消今日安排",
    pinTodayBtn: "加入今日",
    sectionHeading: "{title}（{n}）",
    sectionEmpty: "無項目",
    overviewMilestoneCaption: "里程碑 · {date} · {owner}",
    editMilestonesBtn: "編輯里程碑",
    overviewProjectCaption: "{kind} · {date} · {status} · {progress}%",
    editScheduleBtn: "編輯排程",
    metricProjects: "母專案",
    metricSubtasks: "子任務",
    metricAvgProgress: "母專案平均進度",
    metricOpenTodos: "未完成待辦",
    metricOverdue: "逾期項目",
    metricDueToday: "今日到期",
    overviewProjectStatus: "母專案狀態",
    sectionOverdue: "已逾期",
    sectionDueToday: "今日到期",
    sectionUpcoming7: "未來 7 日到期",
    myDayIntro: "今日到期、尚未完成的逾期項目，以及手動安排的待辦。今日安排不改變截止日期；已完成區依今日截止或今日安排顯示，並非完成時間紀錄。",
    sectionPlannedToday: "今日安排",
    sectionCompletedToday: "今日相關已完成",
    pickFromTodoBtn: "從待辦清單選擇今日安排",
    todoScopeLabel: "待辦範圍",
    todoScopeAll: "全部待辦",
    todoScopeWithSubtasks: "{label}（含子任務）",
    todoScopeMissing: "未找到關聯",
    todoFilterLabel: "待辦篩選",
    todoFilterOpen: "未完成",
    todoFilterToday: "今日",
    todoFilterOverdue: "已逾期",
    todoFilterUpcoming: "即將到期",
    todoFilterDone: "已完成",
    todoFilterAll: "全部",
    todoSearchLabel: "搜尋待辦",
    todoRenameBtn: "整理檔名（{n}）",
    emptyTodos: "沒有符合條件的待辦。",
    calMonth: "月",
    calWeek: "週",
    calDay: "日",
    navPrev: "上一期",
    navToday: "今天",
    navNext: "下一期",
    jumpToDate: "跳至日期",
    dateRange: "{start} ～ {end}",
    weekdayMon: "一",
    weekdayTue: "二",
    weekdayWed: "三",
    weekdayThu: "四",
    weekdayFri: "五",
    weekdaySat: "六",
    weekdaySun: "日",
    calDayAriaOne: "{date}，{n} 筆事件",
    calDayAriaOther: "{date}，{n} 筆事件",
    calDayCount: "{n} 筆",
    calDayHeading: "{date}（{n}）",
    calDayEmpty: "當日無排程事件。",
    calAgendaMilestone: "{label} · {owner} · {state}",
    calAgendaTodo: "{label} · {owner}",
    calAgendaTodoDone: "{label} · {owner} · 已完成",
    calAgendaProject: "{label} · {status}",
    calFooter: "日曆顯示未封存專案／子任務開始與截止、待辦截止、今日安排及里程碑；不受卡片篩選影響。",
    pdfSaved: "已儲存：{path}",
    pdfOpenFallback: "請從檔案瀏覽器開啟已儲存的 PDF。",
    pdfFailed: "PDF 匯出失敗：{message}",
    ganttRangeLabel: "時間範圍",
    ganttWeeks2: "2 週",
    ganttWeeks4: "4 週",
    ganttWeeks12: "12 週",
    ganttWeeks26: "26 週",
    ganttLayoutLabel: "版面",
    ganttLayoutTable: "橫向",
    ganttExpandTasks: "展開子任務（{active}）",
    ganttExpandTasksArchived: "展開子任務（{active}，封存 {archived}）",
    ganttCollapseTasks: "收合子任務（{active}）",
    ganttCollapseTasksArchived: "收合子任務（{active}，封存 {archived}）",
    ganttPeriodLegend: "{start} ～ {end}｜色條：排程與進度；菱形：里程碑",
    ganttColProject: "專案",
    ganttUnscheduled: "未排程",
    ganttDerivedShort: "子任務彙整",
    ganttJumpProject: "跳至專案日期",
    ganttMilestoneMeta: "{date} · {state}",
    ganttJumpMilestone: "跳至里程碑日期",
    ganttNoScheduled: "尚無已排程專案，請填寫開始與截止日期。",
    ganttUnscheduledHeading: "未排程（{n}）",
    ganttAddDatesBtn: "{title} · 補齊日期",
    cmdCheckReminder: "檢查到期提醒",
    cmdOpenBoard: "開啟專案看板",
    openBoardFailed: "無法開啟專案看板。",
    reminderDaysOverdueOne: "逾期 {n} 天",
    reminderDaysOverdueOther: "逾期 {n} 天",
    reminderToday: "今天",
    reminderDaysLeftOne: "還有 {n} 天",
    reminderDaysLeftOther: "還有 {n} 天",
    reminderEntryMilestone: "{when}・{owner}：{title}",
    reminderEntryTodo: "{when}・待辦：{title}",
    reminderEntrySubtask: "{when}・{owner}：{title} 截止",
    reminderEntryProject: "{when}・{title} 截止",
    reminderCountOverdue: "逾期 {n} 件",
    reminderCountToday: "今天 {n} 件",
    reminderCountSoonOne: "{days} 天內 {n} 件",
    reminderCountSoonOther: "{days} 天內 {n} 件",
    reminderCountSep: "、",
    reminderTitle: "起厝提醒：{counts}",
    reminderMoreOne: "另外還有 {n} 件",
    reminderMoreOther: "另外還有 {n} 件",
    reminderNoneRangeOne: "沒有逾期或 {days} 天內到期的項目。",
    reminderNoneRangeOther: "沒有逾期或 {days} 天內到期的項目。",
    reminderNoneRangeNextOne: "沒有逾期或 {days} 天內到期的項目。最近的是 {date}，{entry}。",
    reminderNoneRangeNextOther: "沒有逾期或 {days} 天內到期的項目。最近的是 {date}，{entry}。",
    reminderNoneToday: "沒有逾期或今天到期的項目。",
    reminderNoneTodayNext: "沒有逾期或今天到期的項目。最近的是 {date}，{entry}。",
    reminderCheckFailed: "無法檢查到期項目：{message}",
    reminderViewList: "看清單",
    nextDueDateLate: "逾期 {date} 截止",
    nextDueDateNormal: "{date} 截止",
    errInvalidPath: "無效的 Vault 相對路徑。",
    errMilestoneLimit: "每個專案或子任務最多 30 個里程碑。",
    errMilestoneInvalid: "里程碑必須有名稱、有效日期及完成狀態。",
    errStartDateFormat: "開始日期格式不符。",
    errDueDateFormat: "截止日期格式不符。",
    errDateOrder: "開始日期不可晚於截止日期。",
    errPriorityFormat: "優先順序格式不符。",
    errArchivedFormat: "封存格式不符。",
    errRelatedLimit: "最多關聯 30 份筆記。",
    errRelatedMarkdownOnly: "僅可關聯 Markdown 筆記。",
    errScheduleModeFormat: "日期模式不符。",
    errTitleLength: "專案名稱須為 1 至 120 字元。",
    errCategoryLength: "分類須為 1 至 60 字元。",
    errDescLength: "說明最多 1,000 字元。",
    errTitleCategoryNewline: "名稱及分類不可包含換行。",
    errStatusUnknown: "未知的專案狀態。",
    errProgressRange: "進度須為 0 至 100 的整數。",
    errDoneProgress: "已完成專案的進度須為 100%。",
    errFieldFormat: "欄位格式不符：{key}",
    errDateFieldFormat: "日期欄位格式不符。",
    errProjectFolderConflict: "專案資料夾名稱衝突。",
    errFolderConflict: "資料夾名稱衝突。",
    errUniqueName: "無法取得不重複的名稱。",
    errProjectNotFound: "找不到專案，請重新整理。",
    errProjectUpdatedClose: "專案已由其他操作更新，請關閉編輯視窗並重新整理。",
    errUniqueProjectId: "無法取得唯一專案 ID。",
    errConvertLegacyFirst: "請先轉換舊專案，並重新整理。",
    errParentMustBeActive: "請先將母專案改為進行中。",
    errProjectIdPathConflict: "專案識別或位置衝突，已停止。",
    errReopenDoneParent: "請先重新開啟已完成的母專案。",
    errSubtasksMustBeDone: "所有未封存的子任務完成後才能完成母專案。",
    errProjectUpdated: "專案已由其他操作更新，請重新整理。",
    errTaskIdConflict: "任務識別衝突。",
    errProjectIdConflict: "專案識別衝突。",
    errFolderHasUnmanaged: "資料夾包含非此專案管理的檔案，為避免影響原資料已停止更名。",
    errFilenameConflict: "檔名衝突。",
    errRelatedNoteNotFound: "找不到關聯筆記（可能已移動或刪除）。",
    errRelatedFolderNotFound: "找不到關聯資料夾。",
    errProjectNoteNotFound: "找不到有效專案筆記，請重新整理。",
    errTemplateTasksList: "子任務須為文字清單。",
    errTemplateMilestonesList: "里程碑須為文字清單。",
    errTemplateTasksName: "子任務名稱須為 1 至 120 字元且不可換行。",
    errTemplateMilestonesName: "里程碑名稱須為 1 至 120 字元且不可換行。",
    errTemplateTasksLimit: "子任務最多 30 個。",
    errTemplateMilestonesLimit: "里程碑最多 30 個。",
    errTemplateCategoryFormat: "範本分類格式不符。",
    errTemplateDescFormat: "範本說明格式不符。",
    errTemplateExists: "已有同名的範本筆記：{path}",
    errTemplateDoneWithTasks: "套用子任務時，專案狀態不能是已完成。",
    errProgressRequired: "請輸入進度。",
    errTemplateMilestoneIncomplete: "里程碑「{name}」的日期沒有填完整，請補完或清空。",
    errTodoTextFormat: "待辦文字格式不符。",
    errTodoTitleLength: "待辦名稱須為 1 至 120 字元且不可換行。",
    errTodoNotesLength: "備註最多 1,000 字元。",
    errTodoOwnerFormat: "關聯識別不符。",
    errTodoDueFormat: "截止日期不符。",
    errTodoDoneFormat: "完成狀態不符。",
    errTodoMyDayFormat: "今日待辦日期不符。",
    errTodoTimeFormat: "待辦時間格式不符。",
    errTodoFolderConflict: "待辦資料夾名稱衝突。",
    errTodoIdFormat: "待辦識別碼格式不符，請重新整理。",
    errTodoBusy: "待辦正在儲存，請重新整理後再試。",
    errTodoNotFound: "找不到待辦，請重新整理。",
    errTodoUniqueCheck: "無法確認待辦識別碼是否唯一，請檢查待辦資料夾後重新整理。",
    errTodoUniqueInvalidId: "無法確認待辦識別碼是否唯一（識別碼格式不符），請先備份並檢查待辦資料夾。",
    errTodoDuplicateId: "待辦識別碼重複（可能為同步衝突），已停止操作。請先備份並確認保留版本，再重新整理。",
    errTodoUpdated: "待辦已由其他操作更新，請重新整理。",
    errTodoFolderUpdated: "待辦資料夾已由其他操作更新，請重新整理。",
    errTodoOwnerNotFound: "找不到關聯專案。",
    errPdfCanvas: "此裝置無法建立 PDF 繪圖。",
    templateCopyHelp: "# {name}\n\n這是起厝的專案範本，檔名就是範本名稱。修改上方屬性即可：\n\n- category：分類\n- description：專案說明\n- pb_template_tasks：子任務名稱，一項一個\n- pb_template_milestones：里程碑名稱，日期在新增專案時填\n\n複製這份筆記並改檔名，就是新的範本。修改範本不影響已建立的專案。\n",
    defaultCategoryNew: "一般",
    modalTabBasic: "基本資料",
    modalTabTiming: "進度與時程",
    modalTabRelations: "關聯資料",
    fieldProjectTitle: "專案名稱",
    fieldCategoryNew: "分類（可以輸入新分類）",
    fieldProgressPct: "進度（%）",
    modalSubtaskAvgNote: "母專案顯示未封存子任務的平均進度 {progress}%；此欄保留手動值。",
    fieldProjectDesc: "專案說明",
    fieldStartDate: "開始日期（選填，YYYY-MM-DD）",
    fieldDueDate: "截止日期（選填，YYYY-MM-DD）",
    fieldScheduleMode: "母專案排程方式",
    optScheduleManual: "手動日期",
    optScheduleChildren: "依子任務自動彙整",
    scheduleModeHelpAuto: "取未封存且起訖完整的子任務最早開始、最晚截止；無符合項目時使用手動日期。手動日期仍保留。",
    scheduleModeHelpManual: "使用上方手動日期。",
    fieldArchived: "封存（保留檔案，從預設看板隱藏）",
    fieldSearchNotes: "搜尋及加入筆記",
    fieldSearchNotesPlaceholder: "輸入檔名或路徑",
    linkedNotesCount: "已關聯 {n} / 30 份筆記",
    removeBtn: "移除",
    matchingNotesOne: "符合 {n} 份（最多顯示 50 份）",
    matchingNotesOther: "符合 {n} 份（最多顯示 50 份）",
    noMatchingNotes: "無符合的未關聯筆記",
    addNoteAria: "加入 {path}",
    fieldRelatedFolder: "關聯資料夾（選填）",
    fieldRelatedFolderPlaceholder: "搜尋或輸入 Vault 相對路徑",
    matchingFoldersOne: "符合 {n} 個資料夾（最多顯示 50 個）",
    matchingFoldersOther: "符合 {n} 個資料夾（最多顯示 50 個）",
    noMatchingFolders: "找不到符合的資料夾",
    browseFoldersBtn: "瀏覽資料夾",
    clearFolderBtn: "清除資料夾關聯",
    relationsNote: "只記錄路徑。Obsidian 改名事件會更新起厝的關聯路徑；同步工具的刪除及新增不會更新。",
    relatedMissing: "{path}（找不到檔案）",
    relatedRenameSkipped: "關聯路徑有 {n} 則筆記未能安全確認或更新：\n{paths}",
    errRelatedUnsafe: "無法安全更新關聯路徑：{path}",
    errTodoNoteNotFound: "找不到原待辦筆記：{path}",
    orderSectionLabel: "欄內順序",
    moveTopBtn: "移到最上面",
    moveUpBtn: "上移",
    moveDownBtn: "下移",
    resetLaneOrderBtn: "恢復預設順序",
    resetLaneOrderTitle: "恢復預設順序",
    resetLaneOrderBodyOne: "將清除「{status}」欄 1 則筆記的手動排序並恢復預設順序。確定要執行嗎？",
    resetLaneOrderBodyOther: "將清除「{status}」欄 {n} 則筆記的手動排序並恢復預設順序。確定要執行嗎？",
    confirmResetOrderBtn: "確認恢復",
    boardOrderSaved: "已更新欄內順序。",
    boardOrderResetOne: "已恢復「{status}」欄預設順序（已修改 1 則筆記）。",
    boardOrderResetOther: "已恢復「{status}」欄預設順序（已修改 {n} 則筆記）。",
    errBoardOrderChanged: "看板成員、狀態或順序已在其他地方更新，已取消排序並重新載入。",
    errBoardOrderUnsafe: "無法安全局部更新排序欄位，已取消操作，請檢查：{path}",
    errBoardOrderBusy: "此欄正在更新排序，請稍後再試。",
    boardOrderPartial: "排序中途失敗，已停止並保留既有順序。請檢視後再重試。\n已寫入：\n{written}\n未完成：\n{failed}",
    boardOrderFailed: "無法更新排序：{message}",
    colorNone: "無",
    colorRed: "紅",
    colorOrange: "橘",
    colorYellow: "黃",
    colorGreen: "綠",
    colorTeal: "青",
    colorBlue: "藍",
    colorPurple: "紫",
    colorPink: "粉紅",
    settingCatColorsHeading: "分類顏色",
    settingCatColorsDesc: "為專案與子任務的分類名稱加上小色標。設定存在 Vault 的 Project Board Settings/Category Colors.md，會隨 Vault 同步（與上方本機顯示設定不同）；分類改名後須重新選擇顏色。",
    settingCatColorsEmpty: "目前還沒有任何分類。建立專案或子任務後，即可在此為分類設定顏色。",
    settingCatColorsLoading: "載入分類顏色中…",
    settingCatUnused: "目前沒有使用",
    settingCatColorSelectAria: "{category} 的分類顏色",
    settingCatColorsProjectsFailed: "無法讀取專案分類清單（{message}），以下僅顯示目前已設定的分類。",
    categoryColorsNoteBody: "此筆記由起厝 Khitshu 建立，用來保存專案與子任務的分類顏色設定，會隨 Vault 同步。請勿改名、移動此筆記，或手動更改識別標記。",
    categoryColorSaveFailed: "分類顏色儲存失敗：{message}",
    errCategoryColorInvalid: "分類名稱或顏色代號無效。",
    errCategoryColorChanged: "這個分類的顏色已在其他地方更新，已取消寫入並重新載入最新設定。",
    errCategoryColorsOccupied: "固定路徑已被非起厝建立的檔案或資料夾占用，已停止寫入，請先檢查：{path}",
    errCategoryColorsFormat: "分類顏色筆記格式錯誤，已停止寫入且暫不顯示顏色，請檢查：{path}",
    errCategoryColorsUnreadable: "無法讀取分類顏色相關筆記，已停止寫入，請先檢查：{path}",
    errCategoryColorsConflict: "設定資料夾內有重複的分類顏色筆記，目前以固定路徑為準顯示並停止寫入，請先備份並處理下列檔案：\n{paths}",
    errCategoryColorsUnsafe: "無法安全局部更新分類顏色筆記，已停止寫入，請先檢查：{path}",
    managedNoteNotice: "只會新增或更新此外掛管理的專案筆記。原筆記正文不會被改寫。",
    saveProjectBtn: "儲存專案",
    projectSaved: "專案已儲存。",
    projectSavedPartial: "專案已建立，但子任務只建立了 {count}／{total} 個：{message} 其餘請到專案內手動新增。",
    projectSavedWithTasksOne: "專案已儲存，並建立 {n} 個子任務。",
    projectSavedWithTasksOther: "專案已儲存，並建立 {n} 個子任務。",
    projectSaveFailed: "無法儲存專案。",
    fieldTemplate: "專案範本",
    optNoTemplate: "不使用範本",
    templateTasksLabel: "子任務（不需要的可以取消勾選）",
    templateMilestonesLabel: "里程碑（沒填日期的不會建立，之後可再補）",
    templateLocation: "範本位置：{path}",
    saveTemplateCopyBtn: "存成可修改的範本筆記",
    templateSavedNotice: "已存成範本筆記：{path}",
    templateSavedLocation: "範本位置：{path}。修改後，下次新增專案時生效。",
    templateSaveFailed: "無法儲存範本。",
    templateSkippedOne: "已略過 {n} 份格式不符的範本：{names}",
    templateSkippedOther: "已略過 {n} 份格式不符的範本：{names}",
    listSep: "、",
    templateLateOwned: "「{name}」有你自己的範本筆記，目前顯示的是內建版；要套用請先改選其他範本再選回來，已填的日期與勾選不會帶過去。",
    templateLoadFailed: "無法讀取範本筆記：{message}",
    milestoneModalTitle: "里程碑",
    milestoneModalIntro: "里程碑代表單日關鍵成果或期限，獨立於進度與專案狀態。移除、修改及勾選均在儲存後生效。",
    fieldMilestoneTitle: "里程碑名稱",
    fieldMilestoneDate: "目標日期",
    addMilestoneBtn: "＋ 新增里程碑",
    milestoneLimitNotice: "最多 30 個里程碑。",
    saveMilestonesBtn: "儲存里程碑",
    milestonesSaved: "里程碑已儲存。",
    reorgTitle: "確認整理專案路徑",
    reorgSource: "來源：{path}",
    reorgBody: "將使用目前名稱建立或更名專案資料夾與筆記。遇到同名會加編號。其他筆記的內部連結依 Obsidian 設定更新（可能詢問）；起厝關聯路徑依改名事件更新。請先備份。",
    confirmOrganizeBtn: "確認整理",
    reorgDone: "路徑整理完成",
    reorgFailed: "{message}；若已部分更名，請重新整理確認目前路徑。",
    todoModalEditTitle: "編輯待辦",
    fieldTodoTitle: "待辦名稱",
    fieldTodoOwner: "歸屬",
    fieldTodoDue: "截止日期（選填）",
    fieldTodoNotes: "備註",
    saveTodoBtn: "儲存待辦",
    todoRenameTitle: "整理待辦檔名",
    todoRenameIntroOne: "以下 {n} 個檔案會改用待辦名稱命名，同名的會加編號。其他筆記的內部連結依 Obsidian 設定更新（可能詢問）；起厝關聯路徑依改名事件更新。請先將所有裝置更新到 0.10.9。同一識別碼的衝突檔案不會整理，請先備份並確認保留版本。",
    todoRenameIntroOther: "以下 {n} 個檔案會改用待辦名稱命名，同名的會加編號。其他筆記的內部連結依 Obsidian 設定更新（可能詢問）；起厝關聯路徑依改名事件更新。請先將所有裝置更新到 0.10.9。同一識別碼的衝突檔案不會整理，請先備份並確認保留版本。",
    todoRenameLimit: "僅列出前 50 個。",
    todoRenameFailItem: "{title}：{message}",
    todoRenameFailSep: "；",
    todoRenameDoneOne: "已整理 {n} 個待辦檔名",
    todoRenameDoneOther: "已整理 {n} 個待辦檔名",
    todoRenamePartial: "已整理 {done} 個，{failed} 個未完成。{details}",
    pdfFooter: "{app} · {page}",
    pdfOverdueTag: "[逾期] ",
    pdfTodoDoneTag: "[已完成] ",
    pdfTodoOpenTag: "[未完成] ",
    pdfSubtaskPrefix: "子任務｜",
    pdfProjectMeta: "{status} · {progress}% · {category} · 優先：{priority}",
    pdfUnset: "未設定",
    pdfDerivedSuffix: "（子任務彙整）",
    pdfArchivedSuffix: " · 已封存",
    pdfOverdueDue: "[逾期] 截止日 {date} 已過",
    pdfOutsideRange: "在目前日期範圍之外",
    pdfRelated: "關聯資料：{items}",
    pdfCalHeading: "日曆事件",
    pdfOverviewDate: "日期：{date} · 未封存項目",
    pdfDashboardSummary: "母專案 {parents} · 子任務 {tasks} · 平均進度 {avg} · 未完成待辦 {todos}",
    pdfGanttRange: "排程範圍：{start} ～ {end}",
    pdfEmpty: "無符合條件的資料。",
    pdfTitleReport: "專案進度報告",
    pdfTitleCards: "卡片總覽",
    pdfTitleKanban: "看板總覽",
    pdfTitleGantt: "甘特圖",
    pdfTitleTodo: "待辦清單",
    pdfTitleDashboard: "專案總覽",
    pdfTitleMyDay: "今日待辦",
    pdfTitleCalendar: "日曆",
    untitledName: "未命名",
    projectNoteHeading: "專案筆記",
    subtaskNoteHeading: "任務筆記",
    todoNoteHeading: "待辦筆記"
  }),
  en: Object.freeze({
    duplicateFiles: "Duplicate files",
    parentDuplicateFiles: "Parent has duplicate files",
    conflictReadOnly: "Duplicate or possibly conflicting IDs. Writing stopped. Back up and check these files, choose the version to keep, then refresh: {paths}",
    parentConflictReadOnly: "The parent project has duplicate files. Resolve the conflict before editing this subtask: {paths}",
    issueList: "Files with issues ({n})",
    issueDuplicate: "Duplicate ID",
    issueFormat: "Invalid format",
    issueOrphan: "Parent project not found",
    issueUnreadable: "Could not read",
    issueOpen: "Open file: {path}",
    errTodoConflictPath: "Duplicate or possibly duplicate to-do ID. Operation stopped. Back up and check: {path}",
    errTodoUncertainPath: "Could not verify unique to-do IDs. Back up and check: {path}",
    errProjectUncertainPath: "Could not verify unique project IDs. Back up and check: {path}",
    errProjectBusy: "This project or its parent is being saved. Try again later.",
    errFolderUnavailable: "Could not use folder: {path}. Sync may be in progress or a file has the same name. Check and retry.",
    errFolderTaken: "Folder name conflict: {path}. Refresh and retry. Existing files will not be overwritten.",
    errRenameRestored: "Path organization failed; the filename was restored to {path}. Check and retry.",
    errRenamePartial: "Path organization stopped and restoration could not be confirmed. Current note path: {path}. Refresh, check the path, then organize again. No files were deleted.",
    errRevisionIdentity: "Could not confirm the latest version is the same note. Back up and check: {path}.",
    reloadLatest: "Reload latest content",
    revisionInstructions: "The note was updated elsewhere. Your input is retained; reload the latest content before saving.",
    revisionLoaded: "Latest content loaded. Your changed fields are retained; other fields use the latest values.",
    revisionConflicts: "Both sides changed these fields. Review the other values; edit your input if needed, then confirm before saving.",
    revisionOtherValue: "{field}: other value is {value}",
    revisionConfirm: "Confirm current input",
    revisionConfirmed: "Current input confirmed. Press Save.",
    revisionMilestones: "Milestone list",
    revisionMilestoneField: "Milestone {n} · {field}",
    revisionBlank: "(blank)",
    revisionTrue: "Yes",
    revisionFalse: "No",
    statusPlanned: "Planned",
    statusActive: "Active",
    statusReview: "In review",
    statusDone: "Done",
    priorityNormal: "Normal",
    priorityLow: "Low",
    priorityHigh: "High",
    priorityUrgent: "Urgent",
    project: "Project",
    subtask: "Subtask",
    milestone: "Milestone",
    overdue: "Overdue",
    due: "Due",
    noDueDate: "No due date",
    archived: "Archived",
    milestoneDone: "Done",
    milestoneOpen: "Pending",
    milestoneLine: "Milestone · {date} · {title} · {state}",
    taskCount: "Subtasks ({active})",
    taskCountArchived: "Subtasks ({active}, {archived} archived)",
    todoOwnerPersonal: "Personal to-do",
    todoOwnerMissing: "Missing link: {id}",
    calEventStartDue: "Start / Due",
    calEventStart: "Start",
    calEventDue: "Due",
    calEventMilestone: "Milestone",
    calEventTodoDue: "To-do due",
    calEventMyDay: "Planned today",
    settingsIntro: "Settings apply only to this vault on this device. Changes save and apply immediately without changing notes, other plugins, or PDF fonts.",
    settingLangDesc: "Auto follows Obsidian's interface language. Applies immediately to the board, card sheet, and settings. Open edit forms update next time you open them. Command names update after reloading the plugin.",
    groupAppearance: "Appearance",
    groupLayout: "Layout",
    groupRemind: "Due reminders",
    settingLookName: "Look",
    settingLookDesc: "Classic follows your Obsidian theme. Blueprint uses a light drawing or night blueprint with compact cards; open a card for full details, and find search, filters, and PDF in Tools.",
    optLookClassic: "Classic",
    optLookBlueprint: "Blueprint",
    settingFontName: "Text size",
    settingFontDesc: "Adjust text size in Khitshu.",
    settingFontFamilyName: "Font",
    settingFontFamilyDesc: "Uses fonts installed on your device without downloading any.",
    optFontSystem: "Follow Obsidian",
    optFontSans: "Sans-serif",
    optFontSerif: "Serif",
    settingIconSizeName: "Icon size",
    settingIconSizeDesc: "Adjust icon size on Khitshu buttons.",
    optIconSmall: "Small (14px)",
    optIconMedium: "Medium (18px)",
    optIconLarge: "Large (22px)",
    settingDensityName: "Density",
    settingDensityDesc: "Adjust spacing between cards and items.",
    optDensityCompact: "Compact",
    optDensityStandard: "Standard",
    optDensityComfortable: "Comfortable",
    settingColumnsName: "Default card columns",
    settingColumnsShort: "Card columns",
    settingColumnsDesc: "Applies to open and new boards. List is always one row per item; other layouts use 1 column in narrow panes.",
    optColumnsAuto: "Auto",
    optColumns1: "1 column",
    optColumns2: "2 columns",
    optColumns3: "3 columns",
    optColumnsList: "List",
    settingTimelineName: "Default Gantt layout",
    settingTimelineShort: "Gantt layout",
    settingTimelineDesc: "Choose automatically by pane width, or pick compact or table.",
    optTimelineAuto: "Auto",
    optTimelineCompact: "Compact",
    optTimelineTable: "Table",
    settingCardModeName: "Card detail",
    settingCardModeDesc: "Adjust detail on Classic cards. Blueprint always uses compact cards. List rows are unaffected.",
    optCardCompact: "Compact",
    optCardStandard: "Standard",
    optCardDetailed: "Detailed",
    settingRemindName: "Due reminders",
    settingRemindShort: "Reminders",
    settingRemindDesc: "Reminds once per day when Obsidian opens or returns to the foreground. No notifications when Obsidian is closed.",
    optRemind7: "Overdue & 7 days",
    optRemind3: "Overdue & 3 days",
    optRemind0: "Overdue & today",
    optRemindOff: "Off",
    previewTitle: "Display preview",
    previewMeta: "Sample project · Active",
    previewProgress: "Project progress",
    previewDetail: "Description · Due date",
    previewMore: "Related items · More actions",
    previewButton: "Edit project (preview)",
    previewCaption: "{columnsLabel}: {columns} · {timelineLabel}: {timeline} · {remindLabel}: {remind}",
    settingsSaveFailed: "Could not save display settings: {message}",
    settingCheckNowName: "Check due items now",
    settingCheckNowDesc: "Check manually anytime, even when automatic reminders are off.",
    settingCheckNowBtn: "Check now",
    settingResetName: "Reset to defaults",
    settingResetDesc: "Reset all Khitshu display and reminder settings on this device (does not clear category colors). Confirmation required.",
    settingResetBtn: "Reset",
    settingResetAria: "Confirm reset to defaults",
    settingResetConfirmMsg: "Reset all display and reminder settings to their defaults? (Category colors will not be cleared.)",
    cancel: "Cancel",
    settingResetConfirmBtn: "Confirm reset",
    loading: "Loading",
    tools: "Tools",
    refresh: "Refresh",
    newProject: "New project",
    newProjectInitial: "+ New project",
    newSubtask: "New subtask",
    newTodo: "New to-do",
    searchLabel: "Search",
    searchPlaceholder: "Title, category, description",
    searchAria: "Search projects",
    filter: "Filter",
    filterCount: "Filter ({n})",
    categoryLabel: "Category",
    allCategories: "All categories",
    statusLabel: "Status",
    allStatuses: "All statuses",
    priorityLabel: "Priority",
    allPriorities: "All priorities",
    archiveLabel: "Archived",
    archiveActive: "Not archived",
    archiveArchived: "Archived",
    archiveAll: "All",
    scopeLabel: "Scope",
    scopeAllProjects: "All projects",
    scopeProjectTasks: "{title} · Subtasks",
    viewCards: "Cards",
    viewKanban: "Board",
    viewGantt: "Gantt",
    viewTodo: "To-dos",
    viewDashboard: "Overview",
    viewMyDay: "Today",
    viewCalendar: "Calendar",
    cardColumnsLabel: "Card columns",
    exportReportPdf: "Project report PDF",
    exportViewPdf: "Current view PDF",
    warnSkippedProjectsOne: "Skipped {n} file with invalid ID or format; it was not modified.",
    warnSkippedProjectsOther: "Skipped {n} files with invalid ID or format; they were not modified.",
    warnSkippedTodosOne: " Skipped {n} to-do file with invalid format or duplicate ID.",
    warnSkippedTodosOther: " Skipped {n} to-do files with invalid format or duplicate ID.",
    warnTodoLoadFailed: " Failed to load to-dos: {message}",
    loadFailed: "Failed to load.",
    sheetClosedUnavailable: "This project is currently unavailable, so the details were closed. Please refresh later.",
    sheetUpdateFailed: "Could not update details.",
    dragCancelledUpdated: "Board updated, so dragging was canceled. Please drag again.",
    summarySepWide: " · ",
    summaryAll: "All {n}",
    summaryShown: "Shown {n}",
    summaryDone: "Done {n}",
    summaryArchived: "Archived {n}",
    summaryDashboardAll: "Not archived",
    summaryMyDayPending: "{n} remaining",
    summaryTodos: "To-dos {n}",
    summaryCalEventsOne: "Calendar · {n} event",
    summaryCalEventsOther: "Calendar · {n} events",
    legacyParentHint: "Return to the project card and convert it to a named folder first.",
    doneParentHint: "This project is done. Reopen it before adding subtasks.",
    backAllProjects: "← All projects",
    emptyFilteredProjects: "No matching projects.",
    emptyNoProjects: "No projects yet. Select \"New project\" to create your first card.",
    nextDueLate: "Overdue: {date} {title}",
    nextDueNormal: "{date} {title}",
    miniSep: " · ",
    miniAriaWithNext: "{title}, {status}, progress {progress}%, {next}",
    miniAriaNoNext: "{title}, {status}, progress {progress}%",
    cardInfoSummary: "Project info",
    cardPriority: "Priority: {priority}",
    cardStart: "Start: {date}",
    cardDue: "Due: {date}",
    cardDerivedDates: "Dates from subtasks",
    progressSubtaskAvg: "Subtask average",
    progressLabel: "Progress",
    progressAria: "{title} progress",
    relatedSummaryOne: "Related ({n} note)",
    relatedSummaryOther: "Related ({n} notes)",
    relatedSummaryFolderOne: "Related ({n} note, 1 folder)",
    relatedSummaryFolderOther: "Related ({n} notes, 1 folder)",
    browseFolder: "Browse: {folder}",
    folderNotesOne: "{n} note",
    folderNotesOther: "{n} notes",
    folderNotesCapped: "{n} notes total, showing first 100",
    moveToStatus: "Move to status",
    moveToStatusAria: "Move {title} to status",
    milestonesBtn: "Milestones ({done}/{total})",
    todosBtn: "To-dos ({done}/{total})",
    nextMilestone: "Next milestone: {date} · {title}",
    nextMilestoneOverdue: "Next milestone: {date} · {title} (Overdue)",
    moreActions: "More actions",
    addSubtaskBtn: "+ New subtask",
    convertLegacyBtn: "Convert to named folder",
    organizePathBtn: "Organize path by title",
    openNoteBtn: "Open note",
    editSubtaskBtn: "Edit subtask",
    editProjectBtn: "Edit project",
    movedToStatus: "Moved to {status}",
    movedToStatusCheck100: "Moved to {status}. Progress is still 100%; adjust if needed.",
    statusChangeFailed: "Could not change status.",
    dragTitle: "Move \"{title}\" to",
    dragCurrent: " (Current)",
    kanbanLaneLabel: "Board column",
    kanbanAutoLane: "Auto · {lane}",
    kanbanAllStatuses: "All statuses",
    kanbanDragHintBlueprint: "Drag a card to change status (touch: press and hold). Tap a card for details.",
    kanbanDragHintClassic: "Drag a card to change status (touch: press and hold), or use the Move to status menu.",
    laneHeading: "{status} ({n})",
    laneEmpty: "No projects",
    completeTodoAria: "Complete {title}",
    todoDueOverdue: "{date} (Overdue)",
    todoPlannedToday: "Planned today",
    editBtn: "Edit",
    unpinTodayBtn: "Remove from today",
    pinTodayBtn: "Add to today",
    sectionHeading: "{title} ({n})",
    sectionEmpty: "No items",
    overviewMilestoneCaption: "Milestone · {date} · {owner}",
    editMilestonesBtn: "Edit milestones",
    overviewProjectCaption: "{kind} · {date} · {status} · {progress}%",
    editScheduleBtn: "Edit schedule",
    metricProjects: "Projects",
    metricSubtasks: "Subtasks",
    metricAvgProgress: "Avg. progress",
    metricOpenTodos: "Open to-dos",
    metricOverdue: "Overdue",
    metricDueToday: "Due today",
    overviewProjectStatus: "Project status",
    sectionOverdue: "Overdue",
    sectionDueToday: "Due today",
    sectionUpcoming7: "Due within 7 days",
    myDayIntro: "Items due today, open overdue items, and manually planned to-dos. Planning for today does not change due dates; Completed shows to-dos due or planned today, not completion dates.",
    sectionPlannedToday: "Planned today",
    sectionCompletedToday: "Completed (today's items)",
    pickFromTodoBtn: "Pick from to-do list",
    todoScopeLabel: "To-do scope",
    todoScopeAll: "All to-dos",
    todoScopeWithSubtasks: "{label} (incl. subtasks)",
    todoScopeMissing: "Missing link",
    todoFilterLabel: "To-do filter",
    todoFilterOpen: "Open",
    todoFilterToday: "Today",
    todoFilterOverdue: "Overdue",
    todoFilterUpcoming: "Upcoming",
    todoFilterDone: "Done",
    todoFilterAll: "All",
    todoSearchLabel: "Search to-dos",
    todoRenameBtn: "Organize filenames ({n})",
    emptyTodos: "No matching to-dos.",
    calMonth: "Month",
    calWeek: "Week",
    calDay: "Day",
    navPrev: "Prev",
    navToday: "Today",
    navNext: "Next",
    jumpToDate: "Jump to date",
    dateRange: "{start} – {end}",
    weekdayMon: "Mon",
    weekdayTue: "Tue",
    weekdayWed: "Wed",
    weekdayThu: "Thu",
    weekdayFri: "Fri",
    weekdaySat: "Sat",
    weekdaySun: "Sun",
    calDayAriaOne: "{date}, {n} event",
    calDayAriaOther: "{date}, {n} events",
    calDayCount: "• {n}",
    calDayHeading: "{date} ({n})",
    calDayEmpty: "No scheduled events on this day.",
    calAgendaMilestone: "{label} · {owner} · {state}",
    calAgendaTodo: "{label} · {owner}",
    calAgendaTodoDone: "{label} · {owner} · Done",
    calAgendaProject: "{label} · {status}",
    calFooter: "Shows start/due dates for unarchived projects and subtasks, to-do due dates, planned today items, and milestones. Project filters do not apply.",
    pdfSaved: "Saved: {path}",
    pdfOpenFallback: "Please open the saved PDF from the file explorer.",
    pdfFailed: "PDF export failed: {message}",
    ganttRangeLabel: "Range",
    ganttWeeks2: "2 weeks",
    ganttWeeks4: "4 weeks",
    ganttWeeks12: "12 weeks",
    ganttWeeks26: "26 weeks",
    ganttLayoutLabel: "Layout",
    ganttLayoutTable: "Table",
    ganttExpandTasks: "Expand subtasks ({active})",
    ganttExpandTasksArchived: "Expand subtasks ({active}, {archived} archived)",
    ganttCollapseTasks: "Collapse subtasks ({active})",
    ganttCollapseTasksArchived: "Collapse subtasks ({active}, {archived} archived)",
    ganttPeriodLegend: "{start} – {end} | Bars: schedule & progress; Diamonds: milestones",
    ganttColProject: "Project",
    ganttUnscheduled: "Unscheduled",
    ganttDerivedShort: "From subtasks",
    ganttJumpProject: "Jump to project dates",
    ganttMilestoneMeta: "{date} · {state}",
    ganttJumpMilestone: "Jump to milestone date",
    ganttNoScheduled: "No scheduled projects yet. Add start and due dates to display them here.",
    ganttUnscheduledHeading: "Unscheduled ({n})",
    ganttAddDatesBtn: "{title} · Add dates",
    cmdCheckReminder: "Check due reminders",
    cmdOpenBoard: "Open project board",
    openBoardFailed: "Could not open the board.",
    reminderDaysOverdueOne: "{n} day overdue",
    reminderDaysOverdueOther: "{n} days overdue",
    reminderToday: "Today",
    reminderDaysLeftOne: "{n} day left",
    reminderDaysLeftOther: "{n} days left",
    reminderEntryMilestone: "{when} · {owner}: {title}",
    reminderEntryTodo: "{when} · To-do: {title}",
    reminderEntrySubtask: "{when} · {owner}: {title} due",
    reminderEntryProject: "{when} · {title} due",
    reminderCountOverdue: "{n} overdue",
    reminderCountToday: "{n} due today",
    reminderCountSoonOne: "{n} due within {days} day",
    reminderCountSoonOther: "{n} due within {days} days",
    reminderCountSep: ", ",
    reminderTitle: "Khitshu reminder: {counts}",
    reminderMoreOne: "{n} more item",
    reminderMoreOther: "{n} more items",
    reminderNoneRangeOne: "No overdue items or items due within {days} day.",
    reminderNoneRangeOther: "No overdue items or items due within {days} days.",
    reminderNoneRangeNextOne: "No overdue items or items due within {days} day. Next up: {date}, {entry}.",
    reminderNoneRangeNextOther: "No overdue items or items due within {days} days. Next up: {date}, {entry}.",
    reminderNoneToday: "No overdue items or items due today.",
    reminderNoneTodayNext: "No overdue items or items due today. Next up: {date}, {entry}.",
    reminderCheckFailed: "Could not check due items: {message}",
    reminderViewList: "View list",
    nextDueDateLate: "Overdue: due {date}",
    nextDueDateNormal: "Due {date}",
    errInvalidPath: "Invalid vault-relative path.",
    errMilestoneLimit: "Up to 30 milestones are allowed per project or subtask.",
    errMilestoneInvalid: "Each milestone must have a title, a valid date, and a completion state.",
    errStartDateFormat: "Invalid start date format.",
    errDueDateFormat: "Invalid due date format.",
    errDateOrder: "Start date cannot be later than due date.",
    errPriorityFormat: "Invalid priority.",
    errArchivedFormat: "Invalid archived value.",
    errRelatedLimit: "Up to 30 linked notes are allowed.",
    errRelatedMarkdownOnly: "Only Markdown notes can be linked.",
    errScheduleModeFormat: "Invalid schedule mode.",
    errTitleLength: "Project title must be 1–120 characters.",
    errCategoryLength: "Category must be 1–60 characters.",
    errDescLength: "Description can be at most 1,000 characters.",
    errTitleCategoryNewline: "Title and category cannot contain line breaks.",
    errStatusUnknown: "Unknown project status.",
    errProgressRange: "Progress must be a whole number from 0 to 100.",
    errDoneProgress: "Completed projects must have 100% progress.",
    errFieldFormat: "Invalid field format: {key}",
    errDateFieldFormat: "Invalid timestamp field format.",
    errProjectFolderConflict: "Project folder name conflict.",
    errFolderConflict: "Folder name conflict.",
    errUniqueName: "Could not find a unique filename.",
    errProjectNotFound: "Project not found. Please refresh.",
    errProjectUpdatedClose: "Project was updated elsewhere. Close this form and refresh.",
    errUniqueProjectId: "Could not generate a unique project ID.",
    errConvertLegacyFirst: "Convert this legacy project first, then refresh.",
    errParentMustBeActive: "Reopen the parent project first.",
    errProjectIdPathConflict: "Project ID or path conflict. Operation stopped.",
    errReopenDoneParent: "Reopen the completed parent project first.",
    errSubtasksMustBeDone: "Complete all unarchived subtasks before marking the project done.",
    errProjectUpdated: "Project was updated elsewhere. Please refresh.",
    errTaskIdConflict: "Subtask ID conflict.",
    errProjectIdConflict: "Project ID conflict.",
    errFolderHasUnmanaged: "Folder contains files not managed by this project. Rename stopped to protect existing data.",
    errFilenameConflict: "Filename conflict.",
    errRelatedNoteNotFound: "Linked note not found (it may have been moved or deleted).",
    errRelatedFolderNotFound: "Related folder not found.",
    errProjectNoteNotFound: "Valid project note not found. Please refresh.",
    errTemplateTasksList: "Subtasks must be a list of text items.",
    errTemplateMilestonesList: "Milestones must be a list of text items.",
    errTemplateTasksName: "Subtask names must be 1–120 characters with no line breaks.",
    errTemplateMilestonesName: "Milestone names must be 1–120 characters with no line breaks.",
    errTemplateTasksLimit: "Up to 30 subtasks are allowed.",
    errTemplateMilestonesLimit: "Up to 30 milestones are allowed.",
    errTemplateCategoryFormat: "Invalid template category format.",
    errTemplateDescFormat: "Invalid template description format.",
    errTemplateExists: "A template note with this name already exists: {path}",
    errTemplateDoneWithTasks: "Project status cannot be Done when creating subtasks from a template.",
    errProgressRequired: "Please enter a progress value.",
    errTemplateMilestoneIncomplete: "The date for milestone \"{name}\" is incomplete. Finish or clear it.",
    errTodoTextFormat: "Invalid to-do text format.",
    errTodoTitleLength: "To-do title must be 1–120 characters with no line breaks.",
    errTodoNotesLength: "Notes can be at most 1,000 characters.",
    errTodoOwnerFormat: "Invalid linked project ID.",
    errTodoDueFormat: "Invalid due date.",
    errTodoDoneFormat: "Invalid completion state.",
    errTodoMyDayFormat: "Invalid Today date.",
    errTodoTimeFormat: "Invalid to-do timestamp format.",
    errTodoFolderConflict: "To-do folder name conflict.",
    errTodoIdFormat: "Invalid to-do ID format. Please refresh.",
    errTodoBusy: "This to-do is currently being saved. Refresh and try again.",
    errTodoNotFound: "To-do not found. Please refresh.",
    errTodoUniqueCheck: "Could not verify unique to-do IDs. Check the to-do folder and refresh.",
    errTodoUniqueInvalidId: "Could not verify unique to-do IDs (invalid ID format). Back up and check the to-do folder.",
    errTodoDuplicateId: "Duplicate to-do ID detected (likely a sync conflict). Operation stopped. Back up, choose which copy to keep, and refresh.",
    errTodoUpdated: "To-do was updated elsewhere. Please refresh.",
    errTodoFolderUpdated: "To-do folder was updated elsewhere. Please refresh.",
    errTodoOwnerNotFound: "Linked project not found.",
    errPdfCanvas: "This device cannot create a PDF canvas.",
    templateCopyHelp: "# {name}\n\nThis is a Khitshu project template. The filename is the template name. Edit the properties above:\n\n- category: Category\n- description: Project description\n- pb_template_tasks: Subtask titles, one per item\n- pb_template_milestones: Milestone titles (fill in dates when creating a project)\n\nDuplicate and rename this note to create a new template. Editing a template does not affect existing projects.\n",
    defaultCategoryNew: "General",
    modalTabBasic: "Basics",
    modalTabTiming: "Schedule",
    modalTabRelations: "Related",
    fieldProjectTitle: "Project title",
    fieldCategoryNew: "Category (or enter a new one)",
    fieldProgressPct: "Progress (%)",
    modalSubtaskAvgNote: "This project shows the average of unarchived subtasks ({progress}%). This field keeps the manual value.",
    fieldProjectDesc: "Description",
    fieldStartDate: "Start date (optional, YYYY-MM-DD)",
    fieldDueDate: "Due date (optional, YYYY-MM-DD)",
    fieldScheduleMode: "Project schedule",
    optScheduleManual: "Manual dates",
    optScheduleChildren: "Roll up from subtasks",
    scheduleModeHelpAuto: "Uses the earliest start and latest due date of unarchived subtasks with both dates set, or falls back to manual dates. Manual dates are kept.",
    scheduleModeHelpManual: "Uses the manual dates above.",
    fieldArchived: "Archived (keep note, hide from default board)",
    fieldSearchNotes: "Search and link notes",
    fieldSearchNotesPlaceholder: "Type filename or path",
    linkedNotesCount: "Linked {n} / 30 notes",
    removeBtn: "Remove",
    matchingNotesOne: "{n} match (showing up to 50)",
    matchingNotesOther: "{n} matches (showing up to 50)",
    noMatchingNotes: "No matching unlinked notes",
    addNoteAria: "Add {path}",
    fieldRelatedFolder: "Related folder (optional)",
    fieldRelatedFolderPlaceholder: "Search or enter vault path",
    matchingFoldersOne: "{n} folder (showing up to 50)",
    matchingFoldersOther: "{n} folders (showing up to 50)",
    noMatchingFolders: "No matching folders",
    browseFoldersBtn: "Browse folders",
    clearFolderBtn: "Clear folder",
    relationsNote: "Only paths are stored. Obsidian rename events update related paths; sync delete/create events do not.",
    relatedMissing: "{path} (File not found)",
    relatedRenameSkipped: "Could not safely check or update related paths in {n} notes:\n{paths}",
    errRelatedUnsafe: "Could not safely update related paths: {path}",
    errTodoNoteNotFound: "Original to-do note not found: {path}",
    orderSectionLabel: "Lane order",
    moveTopBtn: "Move to top",
    moveUpBtn: "Move up",
    moveDownBtn: "Move down",
    resetLaneOrderBtn: "Reset to default order",
    resetLaneOrderTitle: "Reset to default order",
    resetLaneOrderBodyOne: "This will clear manual order in \"{status}\" for 1 note and restore the default order. Continue?",
    resetLaneOrderBodyOther: "This will clear manual order in \"{status}\" for {n} notes and restore the default order. Continue?",
    confirmResetOrderBtn: "Reset order",
    boardOrderSaved: "Lane order updated.",
    boardOrderResetOne: "Restored default order in \"{status}\" (1 note updated).",
    boardOrderResetOther: "Restored default order in \"{status}\" ({n} notes updated).",
    errBoardOrderChanged: "Board items, statuses, or order changed elsewhere. Reordering was cancelled and the board reloaded.",
    errBoardOrderUnsafe: "Could not safely update the order field without altering other content. Cancelled; check: {path}",
    errBoardOrderBusy: "This lane is already updating its order. Please try again shortly.",
    boardOrderPartial: "Order update failed partway through and stopped. Review before retrying.\nWritten:\n{written}\nNot updated:\n{failed}",
    boardOrderFailed: "Could not update order: {message}",
    colorNone: "None",
    colorRed: "Red",
    colorOrange: "Orange",
    colorYellow: "Yellow",
    colorGreen: "Green",
    colorTeal: "Teal",
    colorBlue: "Blue",
    colorPurple: "Purple",
    colorPink: "Pink",
    settingCatColorsHeading: "Category colors",
    settingCatColorsDesc: "Add a color badge to project and subtask categories. Saved in your vault at Project Board Settings/Category Colors.md so it syncs with your vault (unlike the device-local display settings above). If you rename a category, choose its color again.",
    settingCatColorsEmpty: "No categories yet. Create a project or subtask to assign category colors here.",
    settingCatColorsLoading: "Loading category colors...",
    settingCatUnused: "Not currently used",
    settingCatColorSelectAria: "Category color for {category}",
    settingCatColorsProjectsFailed: "Could not read project categories ({message}). Showing configured categories only.",
    categoryColorsNoteBody: "Created by Khitshu to store project and subtask category colors so they sync with your vault. Do not rename or move this note, or change its managed marker.",
    categoryColorSaveFailed: "Failed to save category color: {message}",
    errCategoryColorInvalid: "Invalid category name or color.",
    errCategoryColorChanged: "This category's color was updated elsewhere. The save was cancelled and the latest settings were reloaded.",
    errCategoryColorsOccupied: "The fixed settings path is already occupied by a file or folder not created by Khitshu. Writing was stopped; please inspect: {path}",
    errCategoryColorsFormat: "The category colors note has an invalid format. Writing was stopped and colors are hidden; please inspect: {path}",
    errCategoryColorsUnreadable: "Could not read a category colors note. Writing was stopped; please inspect: {path}",
    errCategoryColorsConflict: "Duplicate category colors notes were found in the settings folder. Displaying the fixed path and stopping writes; back up and resolve these files:\n{paths}",
    errCategoryColorsUnsafe: "Cannot safely update the category colors note in place. Writing was stopped; please inspect: {path}",
    managedNoteNotice: "Only creates or updates project notes managed by this plugin. Note body content is preserved.",
    saveProjectBtn: "Save project",
    projectSaved: "Project saved.",
    projectSavedPartial: "Project created, but only {count}/{total} subtasks were created: {message}. Add the rest manually inside the project.",
    projectSavedWithTasksOne: "Project saved with {n} subtask.",
    projectSavedWithTasksOther: "Project saved with {n} subtasks.",
    projectSaveFailed: "Could not save project.",
    fieldTemplate: "Project template",
    optNoTemplate: "No template",
    templateTasksLabel: "Subtasks (uncheck any you don't need)",
    templateMilestonesLabel: "Milestones (leave date blank to skip; add later anytime)",
    templateLocation: "Template file: {path}",
    saveTemplateCopyBtn: "Save as editable template note",
    templateSavedNotice: "Saved template note: {path}",
    templateSavedLocation: "Template file: {path}. Edits take effect the next time you create a project.",
    templateSaveFailed: "Could not save template.",
    templateSkippedOne: "Skipped {n} invalid template: {names}",
    templateSkippedOther: "Skipped {n} invalid templates: {names}",
    listSep: ", ",
    templateLateOwned: "You have your own template note for \"{name}\", while the built-in version is shown. Switch to another template and back to load yours (current dates and selections will not carry over).",
    templateLoadFailed: "Could not load template notes: {message}",
    milestoneModalTitle: "Milestones",
    milestoneModalIntro: "Milestones mark single-day targets or deadlines, independent of progress and status. Removals, edits, and checkmarks take effect when you save.",
    fieldMilestoneTitle: "Milestone title",
    fieldMilestoneDate: "Target date",
    addMilestoneBtn: "+ Add milestone",
    milestoneLimitNotice: "Up to 30 milestones are allowed.",
    saveMilestonesBtn: "Save milestones",
    milestonesSaved: "Milestones saved.",
    reorgTitle: "Organize project path",
    reorgSource: "Source: {path}",
    reorgBody: "Creates or renames the project folder and note to match the current title, adding a number if the name exists. Internal links in other notes are updated according to Obsidian settings (which may ask for confirmation); Khitshu related paths follow rename events. Back up first.",
    confirmOrganizeBtn: "Confirm",
    reorgDone: "Path organized.",
    reorgFailed: "{message} If any paths were partially renamed, refresh to check the current paths.",
    todoModalEditTitle: "Edit to-do",
    fieldTodoTitle: "To-do title",
    fieldTodoOwner: "Link to",
    fieldTodoDue: "Due date (optional)",
    fieldTodoNotes: "Notes",
    saveTodoBtn: "Save to-do",
    todoRenameTitle: "Organize to-do filenames",
    todoRenameIntroOne: "The following {n} file will be renamed to match its to-do title, adding a number if the name exists. Internal links follow Obsidian settings (which may ask for confirmation); Khitshu related paths follow rename events. Update all devices to 0.10.9 or later first. Conflicting files with duplicate IDs are skipped—back up and choose which copy to keep first.",
    todoRenameIntroOther: "The following {n} files will be renamed to match their to-do titles, adding a number if a name exists. Internal links follow Obsidian settings (which may ask for confirmation); Khitshu related paths follow rename events. Update all devices to 0.10.9 or later first. Conflicting files with duplicate IDs are skipped—back up and choose which copy to keep first.",
    todoRenameLimit: "Showing the first 50.",
    todoRenameFailItem: "{title}: {message}",
    todoRenameFailSep: "; ",
    todoRenameDoneOne: "Organized {n} to-do filename.",
    todoRenameDoneOther: "Organized {n} to-do filenames.",
    todoRenamePartial: "Organized {done}, {failed} failed. {details}",
    pdfFooter: "{app} · Page {page}",
    pdfOverdueTag: "[Overdue] ",
    pdfTodoDoneTag: "[Done] ",
    pdfTodoOpenTag: "[Open] ",
    pdfSubtaskPrefix: "Subtask | ",
    pdfProjectMeta: "{status} · {progress}% · {category} · Priority: {priority}",
    pdfUnset: "Not set",
    pdfDerivedSuffix: " (from subtasks)",
    pdfArchivedSuffix: " · Archived",
    pdfOverdueDue: "[Overdue] Due date {date} has passed",
    pdfOutsideRange: "Outside current date range",
    pdfRelated: "Related items: {items}",
    pdfCalHeading: "Calendar events",
    pdfOverviewDate: "Date: {date} · Unarchived items",
    pdfDashboardSummary: "Projects {parents} · Subtasks {tasks} · Avg. progress {avg} · Open to-dos {todos}",
    pdfGanttRange: "Schedule range: {start} – {end}",
    pdfEmpty: "No matching data.",
    pdfTitleReport: "Project report",
    pdfTitleCards: "Cards overview",
    pdfTitleKanban: "Board overview",
    pdfTitleGantt: "Gantt chart",
    pdfTitleTodo: "To-do list",
    pdfTitleDashboard: "Project overview",
    pdfTitleMyDay: "Today",
    pdfTitleCalendar: "Calendar",
    untitledName: "Untitled",
    projectNoteHeading: "Project notes",
    subtaskNoteHeading: "Subtask notes",
    todoNoteHeading: "To-do notes"
  })
});
function detectHostLang(){
  let code="";
  if(typeof getLanguage==="function"){try{code=getLanguage();}catch{}}
  if(typeof code!=="string"||!code.trim()){
    if(moment&&typeof moment.locale==="function"){try{code=moment.locale();}catch{}}
  }
  if(typeof code!=="string"||!code.trim())return "zh";
  return code.trim().toLowerCase().startsWith("zh")?"zh":"en";
}
function resolveLang(pref){return pref==="zh"||pref==="en"?pref:detectHostLang();}
function t(lang,key,params){
  const table=I18N[lang]||I18N.zh;
  let text=Object.prototype.hasOwnProperty.call(table,key)&&typeof table[key]==="string"&&table[key]?table[key]:I18N.zh[key];
  if(typeof text!=="string")return "";
  if(!params)return text;
  return text.replace(/\{(\w+)\}/g,(_,k)=>params[k]!==undefined&&params[k]!==null?String(params[k]):"");
}
// Data and validation layers throw structured keys (with Traditional Chinese fallback in message); UI translates on display.
function pbError(key,params){
  const err=new Error(t("zh",key,params));
  err.pbKey=key;
  if(params)err.pbParams=params;
  return err;
}
function errText(e,lang="zh",fallbackKey=""){
  if(e&&typeof e.pbKey==="string")return t(lang,e.pbKey,e.pbParams);
  if(e&&e.message)return String(e.message);
  return fallbackKey?t(lang,fallbackKey):"";
}
const STATUS_KEYS={planned:"statusPlanned",active:"statusActive",review:"statusReview",done:"statusDone"};
const PRIORITY_KEYS={normal:"priorityNormal",low:"priorityLow",high:"priorityHigh",urgent:"priorityUrgent"};
function statusOptions(lang="zh"){return STATUSES.map(([v])=>[v,statusLabel(v,lang)]);}
function priorityOptions(lang="zh"){return PRIORITIES.map(([v])=>[v,priorityLabel(v,lang)]);}
const EXTRA = ["pb_start_date","pb_due_date","pb_priority","pb_archived","pb_related_notes","pb_related_folder","pb_schedule_mode","pb_milestones"];
const FIELDS = ["title", "category", "status", "progress", "description", ...EXTRA];
function cleanPath(value) {
  if (typeof value !== "string" || value.length > 1000 || !value || /[\r\n\\]/.test(value)
      || value.split("/").some(part=>!part || part==="." || part==="..")) throw pbError("errInvalidPath");
  return value;
}
function validDate(d) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const parsed = new Date(d+"T00:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10)===d;
}
// Optional, validated per-owner milestone metadata. No separate files or progress side effects.
function milestoneValues(raw=[]){
  if(!Array.isArray(raw)||raw.length>30)throw pbError("errMilestoneLimit");
  return raw.map(m=>{
    if(!m||typeof m.title!=="string"||!m.title.trim()||m.title.trim().length>120||/[\r\n]/.test(m.title)||typeof m.date!=="string"||!validDate(m.date)||typeof m.done!=="boolean")throw pbError("errMilestoneInvalid");
    return {title:m.title.trim(),date:m.date,done:m.done};
  });
}
const ZH_COLLATOR=typeof Intl!=="undefined"&&Intl.Collator?new Intl.Collator("zh-Hant"):null;
const ZH_NUM_COLLATOR=typeof Intl!=="undefined"&&Intl.Collator?new Intl.Collator("zh-Hant",{numeric:true}):null;
const cmpZh=(a,b)=>ZH_COLLATOR?ZH_COLLATOR.compare(a,b):a.localeCompare(b,"zh-Hant");
const cmpZhNum=(a,b)=>ZH_NUM_COLLATOR?ZH_NUM_COLLATOR.compare(a,b):a.localeCompare(b,"zh-Hant",{numeric:true});
const READ_CONCURRENCY=8;
async function mapLimit(items,limit,fn){
  const out=new Array(items.length);
  let next=0;
  const run=async()=>{while(next<items.length){const i=next++;out[i]=await fn(items[i],i);}};
  await Promise.all(Array.from({length:Math.min(limit,items.length)},run));
  return out;
}
function fileStatKey(file){
  const s=file?.stat;
  return s&&Number.isFinite(s.mtime)&&Number.isFinite(s.size)?s.mtime+":"+s.size:null;
}
function cloneProjectRecord(r){
  return {...r,pb_related_notes:r.pb_related_notes.slice(),pb_milestones:r.pb_milestones.map(m=>({...m}))};
}
function cloneTodoRecord(r){return {...r,pb_related_notes:r.pb_related_notes.slice()};}
function milestones(p){
  const list=p.pb_milestones;
  if(!list||!list.length)return [];
  if(list.length===1)return [list[0]];
  return list.slice().sort((a,b)=>a.date.localeCompare(b.date)||cmpZh(a.title,b.title));
}
function milestoneLine(m,lang="zh"){return t(lang,"milestoneLine",{date:m.date,title:m.title,state:t(lang,m.done?"milestoneDone":"milestoneOpen")});}
function relatedNotes(raw=[]){
  if(!Array.isArray(raw)||raw.length>30)throw pbError("errRelatedLimit");
  return [...new Set(raw.map(n=>{const path=cleanPath(n);if(!path.toLowerCase().endsWith(".md"))throw pbError("errRelatedMarkdownOnly");return path;}))];
}
function extraValues(input) {
  const start = input.pb_start_date === undefined ? "" : input.pb_start_date;
  const due = input.pb_due_date === undefined ? "" : input.pb_due_date;
  const priority = input.pb_priority === undefined ? "normal" : input.pb_priority;
  const archived = input.pb_archived === undefined ? false : input.pb_archived;
  const notes = input.pb_related_notes === undefined ? [] : input.pb_related_notes;
  const folder = input.pb_related_folder === undefined ? "" : input.pb_related_folder;
  if(typeof start!=="string" || (start && !validDate(start))) throw pbError("errStartDateFormat");
  if(typeof due!=="string" || (due && !validDate(due))) throw pbError("errDueDateFormat");
  if(start && due && start>due) throw pbError("errDateOrder");
  if(!PRIORITIES.some(([v])=>v===priority)) throw pbError("errPriorityFormat");
  if(typeof archived!=="boolean") throw pbError("errArchivedFormat");
  const paths=relatedNotes(notes);
  const mode=input.pb_schedule_mode===undefined?"manual":input.pb_schedule_mode;if(!["manual","children"].includes(mode))throw pbError("errScheduleModeFormat");
  return {pb_milestones:milestoneValues(input.pb_milestones),pb_schedule_mode:mode,pb_start_date:start,pb_due_date:due,pb_priority:priority,pb_archived:archived,pb_related_notes:paths,pb_related_folder:folder===""?"":cleanPath(folder)};
}
const DAY=86400000;
function dayIndex(date){return Math.floor(Date.parse(date+"T00:00:00Z")/DAY);}
function dayText(d){return new Date(d*DAY).toISOString().slice(0,10);}
function localToday(){const t=new Date();return t.getFullYear()+"-"+String(t.getMonth()+1).padStart(2,"0")+"-"+String(t.getDate()).padStart(2,"0");}
function effectiveDates(p){
  const children=p.pb_schedule_mode==="children"?(p.tasks||[]).filter(t=>!t.pb_archived&&t.pb_start_date&&t.pb_due_date):[];
  if(children.length)return {start:children.map(t=>t.pb_start_date).sort()[0],due:children.map(t=>t.pb_due_date).sort().pop(),derived:true};
  return {start:p.pb_start_date||"",due:p.pb_due_date||"",derived:false};
}
function statusVisual(item,kind="project",today=localToday(),dueOverride=null){
  const done=kind==="project"?item.status==="done":item.done;
  const status=kind==="project"?item.status:done?"done":kind==="milestone"?"review":"planned";
  const due=dueOverride!==null?dueOverride:kind==="project"?effectiveDates(item).due:kind==="milestone"?item.date:item.due_date;
  return {status,overdue:!!due&&due<today&&!done&&!item.pb_archived};
}
function decorateStatus(el,item,kind="project",today=localToday(),dueOverride=null){const v=statusVisual(item,kind,today,dueOverride);el.setAttribute("data-status",v.status);el.setAttribute("data-overdue",String(v.overdue));return v;}
function overdueBadge(el,v,lang="zh"){if(v.overdue)el.createEl("span",{cls:"pb-overdue",text:t(lang,"overdue")});}
function schedule(p){const d=effectiveDates(p);return d.start&&d.due?{start:dayIndex(d.start),end:dayIndex(d.due)}:null;}
function calendarRange(anchor,mode){
  const date=new Date(anchor*DAY);
  if(mode==="day")return {begin:anchor,end:anchor};
  if(mode==="week"){const begin=anchor-(date.getUTCDay()+6)%7;return {begin,end:begin+6};}
  const begin=dayIndex(dayText(anchor).slice(0,7)+"-01");
  const next=new Date(begin*DAY);next.setUTCMonth(next.getUTCMonth()+1);
  return {begin,end:Math.floor(next.getTime()/DAY)-1};
}
function calendarEvents(projects,todos,begin,end,lang="zh"){
  const d=overview(projects,todos),events=[];
  const push=(type,item,date,label)=>{if(date&&dayIndex(date)>=begin&&dayIndex(date)<=end)events.push({type,item,date,label});};
  for(const p of [...d.parents,...d.tasks]){
    const dates=effectiveDates(p);
    if(dates.start&&dates.start===dates.due)push("project",p,dates.start,t(lang,"calEventStartDue"));
    else{push("project",p,dates.start,t(lang,"calEventStart"));push("project",p,dates.due,t(lang,"calEventDue"));}
    for(const m of milestones(p))if(dayIndex(m.date)>=begin&&dayIndex(m.date)<=end)events.push({type:"milestone",item:m,owner:p,date:m.date,label:t(lang,"calEventMilestone")});
  }
  for(const tItem of d.available){
    push("todo",tItem,tItem.due_date,t(lang,"calEventTodoDue"));
    if(tItem.pb_my_day!==tItem.due_date)push("todo",tItem,tItem.pb_my_day,t(lang,"calEventMyDay"));
  }
  return events.sort((a,b)=>a.date.localeCompare(b.date)||cmpZh(a.item.title,b.item.title)||a.label.localeCompare(b.label));
}
function clipSchedule(p,begin,days,span=schedule(p),progress=null){
  if(!span||span.end<begin||span.start>=begin+days)return null;
  const a=Math.max(span.start,begin), b=Math.min(span.end,begin+days-1);
  const duration=span.end-span.start+1;
  // Percent complete is drawn over the full schedule, clipped to this window.
  const completed=Math.max(0,Math.min(b+1,span.start+duration*(progress===null?displayProgress(p):progress)/100)-a);
  return {left:100*(a-begin)/days,width:100*(b-a+1)/days,filled:100*completed/(b-a+1)};
}
function getFolderPaths(app){return app.vault.getAllLoadedFiles().filter(f=>f instanceof TFolder && f.path && f.path!=="/").map(f=>f.path).sort(cmpZh);}
function priorityLabel(p,lang="zh"){return PRIORITY_KEYS[p]?t(lang,PRIORITY_KEYS[p]):p;}
function getNotePaths(app){return app.vault.getMarkdownFiles().map(f=>f.path).sort(cmpZh);}

const ID_PATTERN = /^pb-[a-z0-9]+-[a-z0-9]+$/;

function normalize(input) {
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const category = typeof input.category === "string" ? input.category.trim() : "";
  const description = typeof input.description === "string" ? input.description.trim() : "";
  if (!title || title.length > 120) throw pbError("errTitleLength");
  if (!category || category.length > 60) throw pbError("errCategoryLength");
  if (description.length > 1000) throw pbError("errDescLength");
  if (/[\r\n]/.test(title) || /[\r\n]/.test(category)) throw pbError("errTitleCategoryNewline");
  if (!STATUSES.some(([s]) => s === input.status)) throw pbError("errStatusUnknown");
  const progress = input.progress;
  if (!Number.isInteger(progress) || progress < 0 || progress > 100) throw pbError("errProgressRange");
  if (input.status === "done" && progress !== 100) throw pbError("errDoneProgress");
  return { title, category, status: input.status, progress, description, ...extraValues(input) };
}
function pathFor(id) { return FOLDER + "/" + id + ".md"; }
function safeName(title,lang="zh") {
  let name=title.normalize("NFC").replace(/[<>:"/\\|?*#^\[\]\u0000-\u001f]/g,"-").replace(/^[. ]+|[. ]+$/g,"").slice(0,75).replace(/[\uD800-\uDBFF]$/,"").replace(/[. ]+$/g,"");
  if(!name)name=t(lang,"untitledName");
  if(/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name))name="_"+name;
  return name;
}
function projectFolder(p){return p.path.split("/").slice(0,-1).join("/");}
function isLegacy(p){return p.path===pathFor(p.id);}
function isTask(p){return !!p.parent_id;}
// Archived subtasks do not count towards the parent's progress or completion.
function activeTasks(p){return (p.tasks||[]).filter(t=>!t.pb_archived);}
function taskCount(p,lang="zh"){const active=activeTasks(p).length,archived=(p.tasks||[]).length-active;return archived?t(lang,"taskCountArchived",{active,archived}):t(lang,"taskCount",{active});}
function displayProgress(p){const tasks=activeTasks(p);return tasks.length?Math.round(tasks.reduce((n,t)=>n+t.progress,0)/tasks.length):p.progress;}
function recordPath(path,fm) {
  const parts=path.split("/");
  if(parts[0]!==FOLDER||!path.endsWith(".md"))return false;
  if(fm.pb_kind==="task")return parts.length===4&&parts[2]==="Tasks"&&ID_PATTERN.test(fm.pb_parent_id||"");
  return path===pathFor(fm.project_id)||parts.length===3;
}
function owned(path, fm) {
  return !!fm && fm.pb_managed === MARKER && typeof fm.project_id === "string"
    && ID_PATTERN.test(fm.project_id) && recordPath(path,fm);
}
const BOARD_ORDER_STEP=1024, BOARD_ORDER_PATTERN=/^(planned|active|review|done):(-?\d+)$/;
function validBoardOrderString(raw){
  if(typeof raw!=="string")return "";
  const m=BOARD_ORDER_PATTERN.exec(raw);
  if(!m)return "";
  const n=Number(m[2]);
  return Number.isSafeInteger(n)?raw:"";
}
function parseBoardOrder(raw,status){
  if(typeof raw!=="string")return null;
  const m=BOARD_ORDER_PATTERN.exec(raw);
  if(!m||m[1]!==status)return null;
  const n=Number(m[2]);
  return Number.isSafeInteger(n)?n:null;
}
function boardOrderValue(p){return p?parseBoardOrder(p.pb_board_order,p.status):null;}
function sortKanbanLane(list){
  return list.slice().sort((a,b)=>{
    const oa=boardOrderValue(a),ob=boardOrderValue(b);
    if(oa!==null&&ob!==null){if(oa!==ob)return oa-ob;}
    else if(oa!==null)return -1;
    else if(ob!==null)return 1;
    const def=isTask(a)?cmpZhNum(a.title,b.title):(a.updated_at||b.updated_at?((b.updated_at||"").localeCompare(a.updated_at||"")||cmpZh(a.title,b.title)):0);
    return def||(a.updated_at||b.updated_at||isTask(a)||oa!==null?(a.id<b.id?-1:a.id>b.id?1:0):0);
  });
}
const BOARD_ORDER_MIN=BigInt(Number.MIN_SAFE_INTEGER),BOARD_ORDER_MAX=BigInt(Number.MAX_SAFE_INTEGER),BOARD_ORDER_STEP_BIG=BigInt(BOARD_ORDER_STEP);
function planBoardOrder(fullLane,visibleLane,movedId,targetVisIdx){
  const oldVisIdx=visibleLane.findIndex(x=>x.id===movedId);
  if(oldVisIdx<0||targetVisIdx<0||targetVisIdx>visibleLane.length)return [];
  if(targetVisIdx===oldVisIdx||targetVisIdx===oldVisIdx+1)return [];
  const movedCard=fullLane.find(x=>x.id===movedId);
  if(!movedCard)return [];
  const status=movedCard.status;
  const othersVis=visibleLane.filter(x=>x.id!==movedId);
  const insertVisIdx=targetVisIdx>oldVisIdx?targetVisIdx-1:targetVisIdx;
  const prevVis=insertVisIdx>0?othersVis[insertVisIdx-1]:null;
  const othersFull=fullLane.filter(x=>x.id!==movedId);
  const oldFullIdx=fullLane.findIndex(x=>x.id===movedId);
  const fullIdx=prevVis?othersFull.findIndex(x=>x.id===prevVis.id)+1:0;
  if(fullIdx<0||fullIdx===oldFullIdx)return [];
  let K=0;
  while(K<fullLane.length&&boardOrderValue(fullLane[K])!==null)K++;
  const movedWasOrdered=oldFullIdx<K;
  const orderedOthers=movedWasOrdered?K-1:K;
  const emit=(card,ord)=>({card,value:status+":"+ord});

  // Fast path 1: moving into or within the already-ordered prefix when a single safe integer fits.
  if(fullIdx<=orderedOthers){
    const prevOrd=fullIdx>0?boardOrderValue(othersFull[fullIdx-1]):null;
    const nextOrd=fullIdx<orderedOthers?boardOrderValue(othersFull[fullIdx]):null;
    let newOrd=null;
    if(prevOrd===null&&nextOrd===null)newOrd=BOARD_ORDER_STEP;
    else if(prevOrd===null){
      const cand=BigInt(nextOrd)-BOARD_ORDER_STEP_BIG;
      if(cand>=BOARD_ORDER_MIN)newOrd=Number(cand);
    }else if(nextOrd===null){
      const cand=BigInt(prevOrd)+BOARD_ORDER_STEP_BIG;
      if(cand<=BOARD_ORDER_MAX)newOrd=Number(cand);
    }else if(BigInt(nextOrd)-BigInt(prevOrd)>1n){
      newOrd=Number((BigInt(prevOrd)+BigInt(nextOrd))>>1n);
    }
    if(newOrd!==null){
      const val=status+":"+newOrd;
      return movedCard.pb_board_order===val&&boardOrderValue(movedCard)===newOrd?[]:[{card:movedCard,value:val}];
    }
  }

  // AB1 & AB5: only number unordered cards above the drop slot; when moving an unordered card down,
  // lock it in its pre-sort position before numbering cards below it so partial failure never changes order.
  const preUnordered=fullIdx>orderedOthers
    ?(!movedWasOrdered&&oldFullIdx<fullIdx?fullLane.slice(K,fullIdx+1):othersFull.slice(orderedOthers,fullIdx))
    :[];

  // Fast path 2: appending into the unordered region when safe integers fit above the current max order.
  if(fullIdx>orderedOthers){
    const lastOrd=K>0?boardOrderValue(fullLane[K-1]):0;
    const need=BigInt(preUnordered.length+1);
    if(BigInt(lastOrd)+need*BOARD_ORDER_STEP_BIG<=BOARD_ORDER_MAX){
      const plan=[];
      for(let j=0;j<preUnordered.length;j++){
        const card=preUnordered[j],ord=lastOrd+(j+1)*BOARD_ORDER_STEP,val=status+":"+ord;
        if(card.pb_board_order!==val||boardOrderValue(card)!==ord)plan.push({card,value:val});
      }
      plan.push(emit(movedCard,lastOrd+(preUnordered.length+1)*BOARD_ORDER_STEP));
      return plan;
    }
  }

  // General rebalance over ONLY the active ordered prefix (never touches unordered cards below drop).
  // When moving upward into a tight gap with room below the next untouched ordered card, rebalance only that prefix so cards below stay untouched.
  const newFull=[...othersFull.slice(0,fullIdx),movedCard,...othersFull.slice(fullIdx)];
  const activeCount=Math.max(orderedOthers,fullIdx)+1;
  let rebalCount=activeCount,rebalK=K,rebalStart=BOARD_ORDER_STEP_BIG,ceilOrd=Infinity;
  const canPrefixUp=fullIdx<orderedOthers&&(!movedWasOrdered||oldFullIdx>fullIdx);
  if(canPrefixUp){
    const prefLen=movedWasOrdered?oldFullIdx+1:fullIdx+1;
    const nextUntouchedIdx=movedWasOrdered?oldFullIdx+1:fullIdx;
    const nextCeil=nextUntouchedIdx<K?boardOrderValue(fullLane[nextUntouchedIdx]):null;
    if(nextCeil!==null){
      const startBig=BigInt(nextCeil)-BigInt(prefLen)*BOARD_ORDER_STEP_BIG;
      if(startBig>=BOARD_ORDER_MIN){
        rebalCount=prefLen;
        rebalK=movedWasOrdered?oldFullIdx+1:fullIdx;
        rebalStart=startBig;
        ceilOrd=nextCeil;
      }
    }
  }
  const finalOrdOf=new Map();
  for(let j=0;j<rebalCount;j++)finalOrdOf.set(newFull[j].id,Number(rebalStart+BigInt(j)*BOARD_ORDER_STEP_BIG));

  const preOrdered=fullLane.slice(0,rebalK);
  const cur=preOrdered.map(c=>boardOrderValue(c));
  const target=preOrdered.map(c=>c.id===movedId?null:finalOrdOf.get(c.id));
  const firstPreUnorderedOrd=preUnordered.length
    ?(preUnordered[0].id===movedId
      ?(preUnordered.length>1?finalOrdOf.get(preUnordered[1].id):finalOrdOf.get(movedId))
      :finalOrdOf.get(preUnordered[0].id))
    :ceilOrd;
  if(movedWasOrdered){
    const lo=oldFullIdx>0?target[oldFullIdx-1]:-Infinity;
    const hi=oldFullIdx<rebalK-1?target[oldFullIdx+1]:firstPreUnorderedOrd;
    if(cur[oldFullIdx]>lo&&cur[oldFullIdx]<hi){
      target[oldFullIdx]=cur[oldFullIdx];
    }else if(lo===-Infinity){
      target[oldFullIdx]=(hi===Infinity?BOARD_ORDER_STEP:hi)-Math.floor(BOARD_ORDER_STEP/2);
    }else if(hi===Infinity){
      target[oldFullIdx]=lo+Math.floor(BOARD_ORDER_STEP/2);
    }else{
      target[oldFullIdx]=Number((BigInt(lo)+BigInt(hi))>>1n);
    }
  }

  const plan=[];
  for(;;){
    let idx=-1;
    for(let i=rebalK-1;i>=0;i--){if(cur[i]<target[i]){idx=i;break;}}
    if(idx<0)break;
    cur[idx]=target[idx];
    plan.push(emit(preOrdered[idx],target[idx]));
  }
  for(;;){
    let idx=-1;
    for(let i=0;i<rebalK;i++){if(cur[i]>target[i]){idx=i;break;}}
    if(idx<0)break;
    cur[idx]=target[idx];
    plan.push(emit(preOrdered[idx],target[idx]));
  }
  let prevVal=rebalK>0?cur[rebalK-1]:0;
  for(let j=0;j<preUnordered.length;j++){
    const card=preUnordered[j];
    let ord;
    if(card.id===movedId){
      const nextOrd=j+1<preUnordered.length?finalOrdOf.get(preUnordered[j+1].id):finalOrdOf.get(movedId);
      ord=Number((BigInt(prevVal)+BigInt(nextOrd))>>1n);
    }else{
      ord=finalOrdOf.get(card.id);
    }
    prevVal=ord;
    plan.push(emit(card,ord));
  }
  const movedFinal=finalOrdOf.get(movedId),movedFinalVal=status+":"+movedFinal;
  const lastMovedOrd=movedWasOrdered?cur[oldFullIdx]:(preUnordered.some(c=>c.id===movedId)?null:boardOrderValue(movedCard));
  if(lastMovedOrd!==movedFinal||movedCard.pb_board_order!==movedFinalVal)plan.push(emit(movedCard,movedFinal));
  return plan;
}
function readRecord(path, fm) {
  if (!owned(path, fm)) return null;
  for (const key of ["title", "category", "status", "description"]) {
    if (typeof fm[key] !== "string") throw pbError("errFieldFormat",{key});
  }
  const values = normalize(fm);
  if (typeof fm.created_at !== "string" || typeof fm.updated_at !== "string") throw pbError("errDateFieldFormat");
  return { id: fm.project_id, path, parent_id:fm.pb_kind==="task"?fm.pb_parent_id:"", ...values, pb_board_order:validBoardOrderString(fm.pb_board_order), created_at: fm.created_at, updated_at: fm.updated_at };
}
function parseFrontmatter(raw) {
  const info = getFrontMatterInfo(raw);
  if (!info.exists) return null;
  return parseYaml(info.frontmatter);
}
function sameVersion(a, b) {
  return a && b && a.id === b.id && a.parent_id === b.parent_id && a.path === b.path && a.updated_at === b.updated_at
    && a.created_at === b.created_at && FIELDS.every(k => JSON.stringify(a[k]) === JSON.stringify(b[k]));
}
function filterProjects(list, filter) {
  const q = filter.query.trim().toLocaleLowerCase();
  return list.filter(p => (filter.archive==="all" || (filter.archive==="archived" ? p.pb_archived : !p.pb_archived))
    && (!filter.priority || p.pb_priority===filter.priority)
    && (!filter.category || p.category === filter.category)
    && (!filter.status || p.status === filter.status)
    && (!q || [p.title, p.category, p.description, p.id, p.pb_related_folder, ...p.pb_related_notes].some(s => s.toLocaleLowerCase().includes(q))));
}
function statusLabel(status,lang="zh") { return STATUS_KEYS[status]?t(lang,STATUS_KEYS[status]):status; }
function isScope(path) { return path === FOLDER || path.startsWith(FOLDER + "/"); }

// A warning is display-only; never change or remove the corresponding note.
const issue=(path,reason)=>({path,reason});
const resultWarnings=issues=>[...new Set(issues.map(x=>x.path))];
const recordConflicts=r=>r?.conflictPaths||[];
function conflictError(r){
  if(recordConflicts(r).length)return pbError("conflictReadOnly",{paths:recordConflicts(r).join("\n")});
  if(r?.parentConflictPaths?.length)return pbError("parentConflictReadOnly",{paths:r.parentConflictPaths.join("\n")});
  return null;
}
function addConflict(record,paths){
  const all=[...new Set([...(record.conflictPaths||[]),...paths])].sort();
  if(all.length>1)record.conflictPaths=all;
}
function chooseRecords(records,invalid,issues,compare,isSuspect=(r,id)=>r.raw.includes(id)){
  const groups=new Map();
  for(const record of records){if(!groups.has(record.id))groups.set(record.id,[]);groups.get(record.id).push(record);}
  const chosen=[];
  for(const group of groups.values()){
    group.sort(compare);const winner=group[0];chosen.push(winner);
    const others=group.slice(1);
    for(const r of others)issues.push(issue(r.path,"duplicate"));
    // Even an invalid copy may contain the ID in raw text; do not guess it is unrelated.
    const suspect=invalid.filter(r=>isSuspect(r,winner.id));
    for(const r of suspect)if(!issues.some(x=>x.path===r.path))issues.push(issue(r.path,"format"));
    if(others.length||suspect.length)addConflict(winner,[winner.path,...others.map(r=>r.path),...suspect.map(r=>r.path)]);
  }
  return {chosen,groups};
}
function projectRecordOrder(a,b){
  const x=Date.parse(a.updated_at),y=Date.parse(b.updated_at);
  const time=Number.isFinite(x)&&Number.isFinite(y)?y-x:Number.isFinite(x)?-1:Number.isFinite(y)?1:b.updated_at.localeCompare(a.updated_at);
  if(time)return time;
  const named=p=>!isTask(p)&&!isLegacy(p)&&p.path.split("/").at(-1)===projectFolder(p).split("/").at(-1)+".md";
  return Number(named(b))-Number(named(a))||(a.path<b.path?-1:a.path>b.path?1:0);
}
// Only the record's own identifier is evidence of a duplicate project/subtask.
// A child's pb_parent_id, related links or body can legitimately mention other IDs.
function malformedProjectIds(raw,fm){
  if(fm&&typeof fm==="object"&&!Array.isArray(fm)){
    const ids=Array.isArray(fm.project_id)?fm.project_id:[fm.project_id];
    return new Set(ids.filter(id=>typeof id==="string"&&ID_PATTERN.test(id)));
  }
  // YAML may be broken elsewhere, indented as a whole block, or put the value on the next line.
  // Only the top-level project_id key counts; pb_parent_id, title, description and body never lock.
  const header=projectHeader(raw),ids=new Set();
  if(!header)return ids;
  if(header.trimStart().startsWith("{")){
    const flow=/(?:^|[,{])\s*(?:project_id|"project_id"|'project_id')\s*:\s*(?:\[\s*)?["']?(pb-[a-z0-9]+-[a-z0-9]+)(?![a-z0-9-])/gm;
    for(const m of header.matchAll(flow))ids.add(m[1]);
    return ids;
  }
  const lines=header.split(/\r?\n/);
  let baseIndent=Infinity;
  for(const line of lines){
    if(!line.trim()||/^[ \t]*#/.test(line))continue;
    const indent=line.match(/^[ \t]*/)[0].length;
    if(indent<baseIndent)baseIndent=indent;
  }
  if(!Number.isFinite(baseIndent))return ids;
  const extractInline=rest=>{
    const m=/^(?:\[\s*)?["']?(pb-[a-z0-9]+-[a-z0-9]+)(?![a-z0-9-])/.exec(rest);
    if(m&&ID_PATTERN.test(m[1]))ids.add(m[1]);
    if(rest.startsWith("[")){
      for(const item of rest.matchAll(/["']?(pb-[a-z0-9]+-[a-z0-9]+)(?![a-z0-9-])/g))ids.add(item[1]);
    }
  };
  let i=0;
  while(i<lines.length){
    const line=lines[i];
    if(!line.trim()||/^[ \t]*#/.test(line)){i++;continue;}
    const indent=line.match(/^[ \t]*/)[0].length;
    if(indent!==baseIndent){i++;continue;}
    const content=line.slice(baseIndent);
    const keyMatch=/^(?:project_id|"project_id"|'project_id')[ \t]*:[ \t]*(.*)$/.exec(content);
    if(!keyMatch){
      i++;
      while(i<lines.length){
        const next=lines[i];
        if(!next.trim()||/^[ \t]*#/.test(next)){i++;continue;}
        if(next.match(/^[ \t]*/)[0].length>baseIndent){i++;continue;}
        break;
      }
      continue;
    }
    const rest=keyMatch[1].replace(/[ \t]+#.*$/,"").trim();
    if(rest&&!/^[|>][-+]?\d*$/.test(rest)){
      extractInline(rest);
      i++;
      continue;
    }
    i++;
    while(i<lines.length){
      const next=lines[i];
      if(!next.trim()||/^[ \t]*#/.test(next)){i++;continue;}
      const nextIndent=next.match(/^[ \t]*/)[0].length;
      if(nextIndent<baseIndent||nextIndent===baseIndent&&!next.slice(baseIndent).startsWith("-"))break;
      const val=next.trim().replace(/^-[ \t]+/,"").replace(/[ \t]+#.*$/,"").trim();
      extractInline(val);
      i++;
    }
  }
  return ids;
}
function projectHeader(raw){
  const match=/^\uFEFF?---[ \t]*\r?\n([\s\S]*?)(?:^---[ \t]*(?:\r?\n|$)|(?![\s\S]))/m.exec(raw);
  return match&&match.index===0?match[1]:"";
}
class WriteQueue{
  constructor(){this.tail=Promise.resolve();}
  run(action){
    const job=this.tail.then(action);
    this.tail=job.catch(()=>{});
    return job;
  }
}
// Obsidian may report a link-update error after the actual move succeeded.
async function renameWithLinks(app,file,target){
  if(!(file instanceof TFile||file instanceof TFolder))throw pbError("errRenamePartial",{path:target});
  try{await app.fileManager.renameFile(file,target);}
  catch(e){if(file.path!==target||app.vault.getAbstractFileByPath(target)!==file)throw e;}
  if(file.path!==target||app.vault.getAbstractFileByPath(target)!==file)throw pbError("errRenamePartial",{path:file.path});
}
class ProjectStore {
  constructor(app) { this.app = app;this.pendingWrites=new Set();this.writes=new WriteQueue();this.cache=new Map();this.cacheGen=new Map();this.clearGen=0;this.renameSeq=0;this.renameActive=false;this.savedRelatedSeq=new Map();this.savedRelatedRev=0; }
  recordSavedRelated(kind,id,prevNotes,nextNotes,prevFolder="",nextFolder=""){
    if(!this.renameActive||!this.renameSeq)return;
    const seq=this.renameSeq,key=kind+":"+id,prevSet=new Set(prevNotes||[]),nextSet=new Set(nextNotes||[]);
    let rec=this.savedRelatedSeq.get(key),changed=false;
    if(rec){
      for(const p of [...rec.notes.keys()])if(!nextSet.has(p)){rec.notes.delete(p);changed=true;}
      if(rec.folder&&rec.folder.path!==nextFolder){rec.folder=null;changed=true;}
    }
    for(const p of nextSet){
      if(!prevSet.has(p)){
        if(!rec)rec={notes:new Map(),folder:null};
        rec.notes.set(p,seq);changed=true;
      }
    }
    if(nextFolder&&nextFolder!==prevFolder){
      if(!rec)rec={notes:new Map(),folder:null};
      rec.folder={path:nextFolder,seq};changed=true;
    }
    if(rec&&(rec.notes.size||rec.folder))this.savedRelatedSeq.set(key,rec);
    else if(this.savedRelatedSeq.has(key)){this.savedRelatedSeq.delete(key);changed=true;}
    if(changed)this.savedRelatedRev++;
  }
  savedRelatedFor(kind,id){return this.savedRelatedSeq.get(kind+":"+id)||null;}
  pruneSavedRelated(maxSeq){
    let changed=false;
    for(const [key,rec] of [...this.savedRelatedSeq.entries()]){
      for(const [p,s] of [...rec.notes.entries()])if(s<=maxSeq){rec.notes.delete(p);changed=true;}
      if(rec.folder&&rec.folder.seq<=maxSeq){rec.folder=null;changed=true;}
      if(!rec.notes.size&&!rec.folder){this.savedRelatedSeq.delete(key);changed=true;}
    }
    if(changed)this.savedRelatedRev++;
  }
  projectFiles(){return this.app.vault.getMarkdownFiles().filter(f=>f.path.startsWith(FOLDER+"/")&&f.path.endsWith(".md"));}
  invalidate(path,oldPath){
    const drop=p=>{
      if(!p)return;
      const prefix=p+"/";
      let folderHit=false;
      for(const k of [...this.cache.keys()]){
        if(k===p||k.startsWith(prefix)){this.cache.delete(k);if(k!==p)folderHit=true;}
      }
      this.cacheGen.set(p,(this.cacheGen.get(p)||0)+1);
      if(folderHit||!p.endsWith(".md"))this.clearGen++;
    };
    drop(path);if(oldPath&&oldPath!==path)drop(oldPath);
  }
  clearCache(){this.cache.clear();this.cacheGen.clear();this.clearGen++;}
  parseEntry(file,raw){
    const parts=file.path.split("/");
    const candidate=parts.length===2&&ID_PATTERN.test(file.basename)||parts.length===3||parts.length===4&&parts[2]==="Tasks";
    const emptyManaged=!raw.replace(/^\uFEFF/,"").trim()&&(parts.length===3&&file.basename===parts[1]||parts.length===4&&parts[2]==="Tasks");
    let fm;
    try{
      fm=parseFrontmatter(raw);
      const r=readRecord(file.path,fm);
      if(r)return {kind:"record",record:r};
      const obj=fm&&typeof fm==="object"&&!Array.isArray(fm);
      const marked=obj?fm.pb_managed===MARKER:projectHeader(raw).includes(MARKER);
      const ids=marked?malformedProjectIds(raw,fm):null;
      if(marked||emptyManaged||parts.length===2&&candidate)return {kind:"invalid",path:file.path,ids:ids?[...ids]:null,issueReason:"format"};
      return {kind:"ignored"};
    }catch(_){
      if(candidate||projectHeader(raw).includes(MARKER))return {kind:"invalid",path:file.path,ids:[...malformedProjectIds(raw,fm)],issueReason:"format"};
      return {kind:"ignored"};
    }
  }
  async readEntry(file,fresh=false){
    const path=file.path,stat=fileStatKey(file);
    if(!fresh&&stat){
      const hit=this.cache.get(path);
      if(hit&&hit.stat===stat)return hit.entry;
    }
    const gen=this.cacheGen.get(path)||0,cgen=this.clearGen;
    let raw;
    try{raw=await this.app.vault.read(file);}
    catch(_){
      const parts=path.split("/");
      const candidate=parts.length===2&&ID_PATTERN.test(file.basename)||parts.length===3||parts.length===4&&parts[2]==="Tasks";
      return candidate?{kind:"unreadable",path}:{kind:"ignored"};
    }
    const entry=this.parseEntry(file,raw);
    const afterStat=fileStatKey(file);
    if(afterStat&&stat===afterStat&&file.path===path&&(this.cacheGen.get(path)||0)===gen&&this.clearGen===cgen&&this.app.vault.getAbstractFileByPath(path)===file){
      this.cache.set(path,{stat:afterStat,entry});
    }
    return entry;
  }
  async list({fresh=false}={}) {
    const root=this.app.vault.getAbstractFileByPath(FOLDER);
    if(!root){this.clearCache();return {projects:[],warnings:[],issues:[],ids:[]};}
    if(!(root instanceof TFolder))throw pbError("errProjectFolderConflict");
    const files=this.projectFiles(),cgen=this.clearGen;
    const entries=await mapLimit(files,READ_CONCURRENCY,file=>this.readEntry(file,fresh));
    if(this.clearGen===cgen){
      const live=new Set(files.map(f=>f.path));
      for(const k of this.cache.keys())if(!live.has(k))this.cache.delete(k);
    }
    return this.collectEntries(entries);
  }
  collectEntries(entries,{sort=true}={}){
    const records=[],issues=[],invalid=[];
    for(const entry of entries){
      if(entry.kind==="record")records.push(cloneProjectRecord(entry.record));
      else if(entry.kind==="unreadable")issues.push(issue(entry.path,"unreadable"));
      else if(entry.kind==="invalid"){
        if(entry.ids)invalid.push({path:entry.path,ids:new Set(entry.ids)});
        if(entry.issueReason)issues.push(issue(entry.path,entry.issueReason));
      }
    }
    // A task in a folder without a valid parent cannot displace a usable copy.
    // All other copies remain part of the conflict, including orphaned ones.
    const parentFolders=new Set(records.filter(p=>!isTask(p)&&!isLegacy(p)).map(p=>p.id+"\n"+projectFolder(p)+"/Tasks"));
    const hasParent=task=>parentFolders.has(task.parent_id+"\n"+projectFolder(task));
    const order=(a,b)=>(isTask(a)&&isTask(b)?Number(hasParent(b))-Number(hasParent(a)):0)||projectRecordOrder(a,b);
    const {chosen,groups}=chooseRecords(records,invalid,issues,order,(r,id)=>r.ids.has(id));
    const projects=chosen.filter(r=>!isTask(r));
    const byId=new Map();
    for(const p of projects){p.tasks=[];byId.set(p.id,p);}
    for(const task of chosen.filter(isTask)){
      const parent=byId.get(task.parent_id);
      if(parent&&groups.get(parent.id).some(copy=>!isTask(copy)&&!isLegacy(copy)&&projectFolder(task)===projectFolder(copy)+"/Tasks")){
        parent.tasks.push(task);
        if(recordConflicts(parent).length)task.parentConflictPaths=parent.conflictPaths.slice();
      }else issues.push(issue(task.path,"orphan"));
    }
    if(sort){
      projects.sort((a,b)=>b.updated_at.localeCompare(a.updated_at)||cmpZh(a.title,b.title));
      for(const p of projects)p.tasks.sort((a,b)=>cmpZhNum(a.title,b.title));
    }
    return {projects,warnings:resultWarnings(issues),issues,ids:[...groups.keys()]};
  }
  async ensureFolder(path,exclusive=false){
    const existing=this.app.vault.getAbstractFileByPath(path);
    if(existing instanceof TFolder&&!exclusive)return;
    if(existing)throw pbError("errFolderTaken",{path});
    try{await this.app.vault.createFolder(path);return;}
    catch(_){
      // Obsidian may not have indexed a directory that already exists on disk.
      for(let i=0;i<3;i++){
        await new Promise(resolve=>setTimeout(resolve,60));
        const current=this.app.vault.getAbstractFileByPath(path);
        if(current instanceof TFolder&&!exclusive)return;
        if(current)throw pbError("errFolderTaken",{path});
      }
      throw pbError("errFolderUnavailable",{path});
    }
  }
  async withWrite(id,group,action){
    // Same-record clicks are rejected; independent accepted operations wait in FIFO.
    if(id&&this.pendingWrites.has(id))throw pbError("errProjectBusy");
    if(id)this.pendingWrites.add(id);
    try{return await this.writes.run(action);}
    finally{if(id)this.pendingWrites.delete(id);}
  }
  async latest(expected){
    const all=await this.list({fresh:true}),unreadable=all.issues.find(x=>x.reason==="unreadable");
    if(unreadable)throw pbError("errProjectUncertainPath",{path:unreadable.path});
    const current=all.projects.flatMap(p=>[p,...p.tasks]).find(p=>p.id===expected.id);
    if(!current||current.created_at!==expected.created_at||current.parent_id!==expected.parent_id)throw pbError("errRevisionIdentity",{path:expected.path});
    const error=conflictError(current);if(error)throw error;
    return current;
  }
  pathKeySet(){
    const set=new Set();
    for(const f of this.app.vault.getAllLoadedFiles())set.add(f.path.normalize("NFC").toLowerCase());
    return set;
  }
  freeName(base,ext="",ignore="",knownPaths=null){
    // Compare case-insensitively, so a case-only title change keeps its own path instead of gaining a number.
    const key=p=>p.normalize("NFC").toLowerCase();
    const paths=knownPaths||this.pathKeySet(),ignoreKey=ignore?key(ignore):"";
    for(let i=1;i<=1000;i++){
      const path=base+(i===1?"":" ("+i+")")+ext;
      const k=key(path);
      if(ignoreKey&&k===ignoreKey||!paths.has(k))return path;
    }
    throw pbError("errUniqueName");
  }
  // Undo a folder this plugin just created. Never touches a folder that has content.
  async discardEmptyFolder(path,created){
    try{
      const folder=this.app.vault.getAbstractFileByPath(path);
      if(folder===created&&folder instanceof TFolder&&!folder.children.length&&!this.app.vault.getAllLoadedFiles().some(f=>f.path.startsWith(path+"/")))await this.app.vault.delete(folder);
    }catch(_){/* Keep the original error visible to the user. */}
  }
  async fresh(expected){
    const file=this.app.vault.getAbstractFileByPath(expected.path);
    if(!(file instanceof TFile))throw pbError("errProjectNotFound");
    let record;
    try{record=readRecord(file.path,parseFrontmatter(await this.app.vault.read(file)));}
    catch(_){throw pbError("errProjectUncertainPath",{path:expected.path});}
    if(!sameVersion(record,expected))throw pbError("errProjectUpdatedClose");
    return file;
  }
  async create(input,parent=null,lang="zh"){
    return this.withWrite(null,parent?.id,()=>this.createUnlocked(input,parent,lang));
  }
  async createUnlocked(input,parent,lang){
    const values=normalize(input);
    const all=await this.list({fresh:true});
    let base, path, id,createdFolder;
    const ids=new Set(all.ids||all.projects.flatMap(p=>[p.id,...p.tasks.map(t=>t.id)]));
    for(let i=0;i<10;i++){
      const candidate="pb-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,12).padEnd(10,"0");
      if(!ids.has(candidate)){id=candidate;break;}
    }
    if(!id)throw pbError("errUniqueProjectId");
    if(parent){
      const current=all.projects.find(p=>p.id===parent.id);
      const error=conflictError(current);if(error)throw error;
      if(!current||isLegacy(current)||!sameVersion(current,parent))throw pbError("errConvertLegacyFirst");
      const unknown=all.issues?.find(x=>x.reason==="unreadable");if(unknown)throw pbError("errProjectUncertainPath",{path:unknown.path});
      if(current.status==="done")throw pbError("errParentMustBeActive");
      base=projectFolder(current)+"/Tasks";
      await this.ensureFolder(base);
      path=this.freeName(base+"/"+safeName(values.title,lang),".md");
    }else{
      await this.ensureFolder(FOLDER);
      base=this.freeName(FOLDER+"/"+safeName(values.title,lang));
      await this.ensureFolder(base,true);
      createdFolder=this.app.vault.getAbstractFileByPath(base);
      path=base+"/"+base.split("/").pop()+".md";
    }
    const now=new Date().toISOString();
    const fm={pb_managed:MARKER,project_id:id,...(parent?{pb_kind:"task",pb_parent_id:parent.id}:{pb_kind:"project"}),...values,created_at:now,updated_at:now};
    try{await this.app.vault.create(path,"---\n"+stringifyYaml(fm).trimEnd()+"\n---\n\n# "+t(lang,parent?"subtaskNoteHeading":"projectNoteHeading")+"\n\n");}
    catch(e){if(!parent)await this.discardEmptyFolder(base,createdFolder);throw e;}
    this.recordSavedRelated("project",id,[],values.pb_related_notes,"",values.pb_related_folder);
    this.invalidate(path);
    return readRecord(path,fm);
  }
  async update(expected,input){
    return this.withWrite(expected.id,expected.parent_id||expected.id,()=>this.updateUnlocked(expected,input));
  }
  async updateUnlocked(expected,input){
    const values=normalize({...expected,...input});
    const paths=this.projectFiles().map(f=>f.path).sort().join("\n");
    const all=await this.list({fresh:true});
    const unknown=all.issues?.find(x=>x.reason==="unreadable");if(unknown)throw pbError("errProjectUncertainPath",{path:unknown.path});
    const actual=all.projects.flatMap(p=>[p,...p.tasks]).find(p=>p.id===expected.id);
    const error=conflictError(actual);if(error)throw error;
    const file=await this.fresh(expected);
    if(this.projectFiles().map(f=>f.path).sort().join("\n")!==paths)throw pbError("errProjectUpdated");
    const parent=isTask(expected)?all.projects.find(p=>p.id===expected.parent_id&&p.tasks.some(t=>t.id===expected.id&&t.path===expected.path)):null;
    const project=all.projects.find(p=>p.id===expected.id&&p.path===expected.path);
    if(isTask(expected)&&!parent||!isTask(expected)&&!project)throw pbError("errProjectIdPathConflict");
    if(parent?.status==="done"&&values.status!=="done"&&!values.pb_archived)throw pbError("errReopenDoneParent");
    if(project&&values.status==="done"){
      const child=activeTasks(project).find(t=>recordConflicts(t).length);if(child)throw conflictError(child);
      if(activeTasks(project).some(t=>t.status!=="done"))throw pbError("errSubtasksMustBeDone");
    }
    let prevNotes=[],prevFolder="";
    await this.app.fileManager.processFrontMatter(file,fm=>{
      if(file.path!==expected.path||this.projectFiles().map(f=>f.path).sort().join("\n")!==paths||!sameVersion(readRecord(file.path,fm),expected))throw pbError("errProjectUpdated");
      prevNotes=Array.isArray(fm.pb_related_notes)?fm.pb_related_notes.slice():[];
      prevFolder=typeof fm.pb_related_folder==="string"?fm.pb_related_folder:"";
      const statusChanged=fm.status!==values.status;
      for(const k of FIELDS)fm[k]=values[k];
      if(statusChanged&&Object.prototype.hasOwnProperty.call(fm,"pb_board_order"))delete fm.pb_board_order;
      fm.updated_at=new Date().toISOString();
    });
    this.recordSavedRelated("project",expected.id,prevNotes,values.pb_related_notes,prevFolder,values.pb_related_folder);
    this.invalidate(file.path);
  }
  laneSnapshot(cards){
    return JSON.stringify(sortKanbanLane(cards).map(c=>[c.id,c.path,c.status,c.pb_board_order||""]));
  }
  async applyBoardOrderPlan(plan){
    for(const {card} of plan){
      const err=conflictError(card);
      if(err)throw err;
    }
    const prepared=[],virtual=new Map();
    for(const {card,value} of plan){
      let file,raw,fm;
      if(virtual.has(card.path)){
        const prev=virtual.get(card.path);
        file=prev.file;raw=prev.raw;fm=prev.fm;
      }else{
        file=this.app.vault.getAbstractFileByPath(card.path);
        if(!(file instanceof TFile)||file.path!==card.path)throw pbError("errBoardOrderChanged");
        try{raw=await this.app.vault.read(file);}
        catch(_){throw pbError("errProjectUncertainPath",{path:card.path});}
        let rec;
        try{fm=parseFrontmatter(raw);rec=readRecord(file.path,fm);}
        catch(_){throw pbError("errBoardOrderUnsafe",{path:card.path});}
        if(!rec||!sameVersion(rec,card)||rec.pb_board_order!==card.pb_board_order)throw pbError("errBoardOrderChanged");
      }
      let next,nextFm;
      try{next=replaceBoardOrderField(raw,fm,value);nextFm=parseFrontmatter(next);}
      catch(_){throw pbError("errBoardOrderUnsafe",{path:card.path});}
      virtual.set(card.path,{file,raw:next,fm:nextFm});
      prepared.push({file,path:card.path,raw,next});
    }
    const written=[];
    for(let i=0;i<prepared.length;i++){
      const item=prepared[i];
      try{
        if(item.next!==item.raw){
          await this.app.vault.process(item.file,data=>{
            if(data!==item.raw||item.file.path!==item.path||this.app.vault.getAbstractFileByPath(item.path)!==item.file)throw pbError("errBoardOrderChanged");
            return item.next;
          });
        }
        const prevW=written.indexOf(item.path);
        if(prevW>=0)written.splice(prevW,1);
        written.push(item.path);
        this.invalidate(item.path);
      }catch(e){
        for(const x of prepared)this.invalidate(x.path);
        if(!written.length)throw e?.pbKey?e:pbError("boardOrderFailed",{message:e?.message||String(e)});
        const failed=[...new Set(prepared.slice(i).map(x=>x.path))];
        throw pbError("boardOrderPartial",{written:written.join("\n"),failed:failed.join("\n")});
      }
    }
    return {written};
  }
  async reorderLane({parentId="",status,expectedLane,visibleIds,movedId,targetVisIdx}){
    return this.writes.run(async()=>{
      const all=await this.list({fresh:true});
      const unknown=all.issues?.find(x=>x.reason==="unreadable");
      if(unknown)throw pbError("errProjectUncertainPath",{path:unknown.path});
      let source=all.projects;
      if(parentId){
        const parent=all.projects.find(p=>p.id===parentId);
        if(!parent)throw pbError("errBoardOrderChanged");
        const pe=conflictError(parent);if(pe)throw pe;
        source=parent.tasks;
      }
      const diskFull=sortKanbanLane(source.filter(p=>p.status===status));
      if(this.laneSnapshot(diskFull)!==expectedLane)throw pbError("errBoardOrderChanged");
      const visSet=new Set(visibleIds);
      const diskVisible=diskFull.filter(p=>visSet.has(p.id));
      if(diskVisible.length!==visibleIds.length||diskVisible.some((p,i)=>p.id!==visibleIds[i]))throw pbError("errBoardOrderChanged");
      const plan=planBoardOrder(diskFull,diskVisible,movedId,targetVisIdx);
      if(!plan.length)return {written:[]};
      return this.applyBoardOrderPlan(plan);
    });
  }
  async resetLaneOrder({parentId="",status,expectedLane,targetIds}){
    return this.writes.run(async()=>{
      const all=await this.list({fresh:true});
      const unknown=all.issues?.find(x=>x.reason==="unreadable");
      if(unknown)throw pbError("errProjectUncertainPath",{path:unknown.path});
      let source=all.projects;
      if(parentId){
        const parent=all.projects.find(p=>p.id===parentId);
        if(!parent)throw pbError("errBoardOrderChanged");
        const pe=conflictError(parent);if(pe)throw pe;
        source=parent.tasks;
      }
      const diskFull=sortKanbanLane(source.filter(p=>p.status===status));
      if(this.laneSnapshot(diskFull)!==expectedLane)throw pbError("errBoardOrderChanged");
      const targetSet=new Set(targetIds);
      const plan=diskFull.filter(p=>targetSet.has(p.id)&&boardOrderValue(p)!==null).map(card=>({card,value:null}));
      if(!plan.length)return {written:[]};
      return this.applyBoardOrderPlan(plan);
    });
  }
  async reorganize(expected,lang="zh"){
    return this.withWrite(expected.id,expected.parent_id||expected.id,()=>this.reorganizeUnlocked(expected,lang));
  }
  async reorganizeUnlocked(expected,lang){
    const all=await this.list({fresh:true});
    const unknown=all.issues?.find(x=>x.reason==="unreadable");if(unknown)throw pbError("errProjectUncertainPath",{path:unknown.path});
    const actual=all.projects.flatMap(p=>[p,...p.tasks]).find(p=>p.id===expected.id);
    const error=conflictError(actual);if(error)throw error;
    const file=await this.fresh(expected);
    const project=all.projects.find(p=>p.id===expected.id&&p.path===expected.path);
    if(isTask(expected)){
      if(!all.projects.some(p=>p.tasks.some(t=>t.id===expected.id&&t.path===expected.path)))throw pbError("errTaskIdConflict");
      const target=this.freeName(projectFolder(expected)+"/"+safeName(expected.title,lang),".md",expected.path);
      if(target!==expected.path){await renameWithLinks(this.app,file,target);this.invalidate(target,expected.path);}
      return;
    }
    if(!project)throw pbError("errProjectIdConflict");
    const conflictedChild=project.tasks.find(task=>recordConflicts(task).length);
    if(conflictedChild)throw conflictError(conflictedChild);
    const current=projectFolder(expected);
    const target=this.freeName(FOLDER+"/"+safeName(expected.title,lang),"",isLegacy(expected)?"":current);
    if(isLegacy(expected)){
      await this.ensureFolder(target,true);
      const createdFolder=this.app.vault.getAbstractFileByPath(target);
      const dest=target+"/"+target.split("/").pop()+".md";
      try{await renameWithLinks(this.app,file,dest);this.invalidate(dest,expected.path);}
      catch(e){await this.discardEmptyFolder(target,createdFolder);throw e;}
      return;
    }
    const allowed=new Set([expected.path,current+"/Tasks",...project.tasks.map(t=>t.path)]);
    if(this.app.vault.getAllLoadedFiles().some(f=>f.path.startsWith(current+"/")&&!allowed.has(f.path)))
      throw pbError("errFolderHasUnmanaged");
    const renamedFile=current+"/"+target.split("/").pop()+".md";
    if(renamedFile!==expected.path){
      if(this.app.vault.getAbstractFileByPath(renamedFile))throw pbError("errFilenameConflict");
      await renameWithLinks(this.app,file,renamedFile);
      this.invalidate(renamedFile,expected.path);
    }
    if(target!==current){
      try{
        const afterAllowed=new Set([...allowed].map(path=>path===expected.path?renamedFile:path));
        const unexpected=this.app.vault.getAllLoadedFiles().find(f=>f.path.startsWith(current+"/")&&!afterAllowed.has(f.path));
        if(unexpected)throw pbError("errFolderHasUnmanaged");
        await renameWithLinks(this.app,this.app.vault.getAbstractFileByPath(current),target);
        this.invalidate(target,current);
      }
      catch(e){
        const finalPath=target+"/"+target.split("/").pop()+".md";
        if(file.path===finalPath&&this.app.vault.getAbstractFileByPath(finalPath)===file){this.invalidate(target,current);return;}
        if(renamedFile!==expected.path&&file.path===renamedFile){
          try{
            if(this.app.vault.getAbstractFileByPath(expected.path))throw e;
            await renameWithLinks(this.app,file,expected.path);
            this.invalidate(expected.path,renamedFile);
          }catch(_){this.invalidate(target,current);throw pbError("errRenamePartial",{path:file.path});}
        }
        this.invalidate(target,current);
        if(file.path===expected.path&&this.app.vault.getAbstractFileByPath(expected.path)===file)throw pbError("errRenameRestored",{path:file.path});
        throw pbError("errRenamePartial",{path:file.path});
      }
    }
  }
  async openRelated(path) {
    const target=this.app.vault.getAbstractFileByPath(cleanPath(path));
    if(!(target instanceof TFile)||target.path!==path||target.extension.toLowerCase()!=="md") throw pbError("errRelatedNoteNotFound");
    await this.app.workspace.getLeaf(true).openFile(target);
  }
  folderNotes(path) {
    const target=this.app.vault.getAbstractFileByPath(cleanPath(path));
    if(!(target instanceof TFolder)||target.path!==path)throw pbError("errRelatedFolderNotFound");
    return getNotePaths(this.app).filter(p=>p.startsWith(path+"/"));
  }
  async open(expected) {
    const file = this.app.vault.getAbstractFileByPath(expected.path);
    if (!(file instanceof TFile) || !sameVersion(readRecord(file.path, parseFrontmatter(await this.app.vault.read(file))),expected)) throw pbError("errProjectNoteNotFound");
    await this.app.workspace.getLeaf(true).openFile(file);
  }
}

function field(root, label, tag, attrs = {}) {
  const wrapper = root.createDiv({ cls:"pb-field" });
  const el = wrapper.createEl("label", {text:label});
  return el.createEl(tag, {attr:attrs});
}
function setFieldLabel(control, label) {
  const el = control.parentElement || control.parent;
  if (!el) return;
  if (el.firstChild && el.firstChild.nodeType === 3) el.firstChild.nodeValue = label;
  else el.textContent = label;
}
function addOption(select, value, label) { select.createEl("option", {attr:{value}, text:label}); }

// Icons are supplied by the Obsidian host; no bundled artwork. Text remains usable without icons.
function iconButton(button, icon) {
  button.addClass("pb-ui-button");
  if(typeof setIcon!=="function")return button;
  const slot=button.createEl("span",{cls:"pb-icon",attr:{"aria-hidden":"true"}});
  try{setIcon(slot,icon);}catch{slot.hidden=true;}
  return button;
}
function buttonLabel(button,label,icon){
  // Preserve the button itself (including focus and event listeners).
  if(button._pbLabel===label)return;
  button.empty();button.textContent=label;button._pbLabel=label;
  iconButton(button,icon);
}
const VIEW_ICONS={cards:"layout-grid",kanban:"columns",gantt:"gantt-chart",todo:"list-checks",dashboard:"bar-chart-3",myday:"sun",calendar:"calendar"};
const VIEW_LABELS={cards:"viewCards",kanban:"viewKanban",gantt:"viewGantt",todo:"viewTodo",dashboard:"viewDashboard",myday:"viewMyDay",calendar:"viewCalendar"};

// Display preferences are local to this Obsidian installation and vault.
const DISPLAY_KEY="project-board-display-v1";
const DISPLAY_DEFAULT=Object.freeze({lang:"auto",font:100,density:"standard",columns:"auto",timeline:"auto",fontFamily:"system",iconSize:"medium",cardMode:"standard",look:"classic",remind:"7"});
function displayValues(raw){
  if(typeof raw==="string"){try{raw=JSON.parse(raw);}catch{raw=null;}}
  raw=raw&&typeof raw==="object"?raw:{};
  return {lang:["auto","zh","en"].includes(raw.lang)?raw.lang:"auto",
    font:Number.isInteger(raw.font)&&raw.font>=80&&raw.font<=140&&raw.font%5===0?raw.font:100,
    density:["compact","standard","comfortable"].includes(raw.density)?raw.density:"standard",
    columns:["auto","1","2","3","list"].includes(raw.columns)?raw.columns:"auto",
    timeline:["auto","compact","table"].includes(raw.timeline)?raw.timeline:"auto",
    fontFamily:["system","sans","serif"].includes(raw.fontFamily)?raw.fontFamily:"system",
    iconSize:["small","medium","large"].includes(raw.iconSize)?raw.iconSize:"medium",
    cardMode:["compact","standard","detailed"].includes(raw.cardMode)?raw.cardMode:"standard",
    look:["classic","blueprint"].includes(raw.look)?raw.look:"classic",
    remind:["off","0","3","7"].includes(raw.remind)?raw.remind:"7"};
}
function readDisplay(app){try{return displayValues(app.loadLocalStorage(DISPLAY_KEY));}catch{return {...DISPLAY_DEFAULT};}}
function applyDisplay(root,prefs){
  root.setAttribute("data-pb-font",String(prefs.font));
  root.setAttribute("data-pb-density",prefs.density);
  root.setAttribute("data-pb-font-family",prefs.fontFamily);
  root.setAttribute("data-pb-icon-size",prefs.iconSize);
  root.setAttribute("data-pb-card-mode",prefs.cardMode);
  root.setAttribute("data-pb-look",prefs.look);
}
// Only our actual Obsidian Modal instances get a coloured/safe-area frame.
// The settings preview may share content styles, but must never colour the host settings modal.
function applyModalDisplay(modal,prefs){
  applyDisplay(modal.contentEl,prefs);
  modal.modalEl?.classList.add("pb-dialog-frame");
  modal.modalEl?.setAttribute("data-pb-look",prefs.look);
  modal.containerEl?.classList.add("pb-dialog-container");
}
// Keep language labels recognizable in any UI language.
const LANG_SETTING_NAME="語言 / Language";
const LANG_OPTIONS=[["auto","自動 / Auto"],["zh","繁體中文"],["en","English"]];
function displayGroups(lang){
  const l=key=>t(lang,key);
  return [
    [l("groupAppearance"),[
      ["look",l("settingLookName"),l("settingLookDesc"),[["classic",l("optLookClassic")],["blueprint",l("optLookBlueprint")]]],
      ["font",l("settingFontName"),l("settingFontDesc"),Array.from({length:13},(_,i)=>{const n=80+i*5;return [String(n),n+"%"];})],
      ["fontFamily",l("settingFontFamilyName"),l("settingFontFamilyDesc"),[["system",l("optFontSystem")],["sans",l("optFontSans")],["serif",l("optFontSerif")]]],
      ["iconSize",l("settingIconSizeName"),l("settingIconSizeDesc"),[["small",l("optIconSmall")],["medium",l("optIconMedium")],["large",l("optIconLarge")]]]
    ]],
    [l("groupLayout"),[
      ["density",l("settingDensityName"),l("settingDensityDesc"),[["compact",l("optDensityCompact")],["standard",l("optDensityStandard")],["comfortable",l("optDensityComfortable")]]],
      ["columns",l("settingColumnsName"),l("settingColumnsDesc"),[["auto",l("optColumnsAuto")],["1",l("optColumns1")],["2",l("optColumns2")],["3",l("optColumns3")],["list",l("optColumnsList")]]],
      ["timeline",l("settingTimelineName"),l("settingTimelineDesc"),[["auto",l("optTimelineAuto")],["compact",l("optTimelineCompact")],["table",l("optTimelineTable")]]],
      ["cardMode",l("settingCardModeName"),l("settingCardModeDesc"),[["compact",l("optCardCompact")],["standard",l("optCardStandard")],["detailed",l("optCardDetailed")]]]
    ]],
    [l("groupRemind"),[
      ["remind",l("settingRemindName"),l("settingRemindDesc"),[["7",l("optRemind7")],["3",l("optRemind3")],["0",l("optRemind0")],["off",l("optRemindOff")]]]
    ]]
  ];
}
class BoardSettingTab extends PluginSettingTab{
  constructor(app,plugin){super(app,plugin);this.plugin=plugin;}
  display(){
    this.hide();
    if(this.plugin.unloaded)return;
    const host=this.containerEl,lang=this.plugin.lang(),groups=displayGroups(lang);
    const root=this.root=host.createDiv({cls:"pb-settings"});
    const controls=new Map();
    // Stale controls from an earlier display() or from a disabled plugin cannot change anything.
    const active=()=>this.root===root&&!this.plugin.unloaded;
    const addDropdown=(key,name,desc,options)=>{
      new Setting(root).setName(name).setDesc(desc).addDropdown(control=>{
        for(const [value,label] of options)control.addOption(value,label);
        control.setValue(String(this.plugin.display[key]));
        control.selectEl.setAttribute("data-pb-setting",key);
        controls.set(key,control);
        control.onChange(value=>save({...this.plugin.display,[key]:key==="font"?Number(value):value}));
      });
    };
    addDropdown("lang",LANG_SETTING_NAME,t(lang,"settingLangDesc"),LANG_OPTIONS);
    root.createEl("p",{text:t(lang,"settingsIntro")});
    const preview=root.createDiv({cls:"pb-settings-preview pb-modal"});
    const err=root.createEl("p",{cls:"pb-settings-error",attr:{role:"alert"}});
    const optionText=(key,value)=>groups.flatMap(([,rows])=>rows).find(([k])=>k===key)[3].find(([v])=>v===value)[1];
    const sync=()=>{
      const prefs=this.plugin.display,cur=this.plugin.lang();
      for(const [key,control] of controls)control.setValue(String(prefs[key]));
      applyDisplay(preview,prefs);
      preview.setAttribute("data-pb-lang",prefs.lang);
      preview.setAttribute("data-pb-columns",prefs.columns);
      preview.setAttribute("data-pb-timeline",prefs.timeline);
      preview.setAttribute("data-pb-remind",prefs.remind);
      preview.empty();
      if(prefs.columns==="list"){
        const row=preview.createDiv({cls:"pb-list-row",attr:{"data-status":"active"}});
        const first=row.createDiv({cls:"pb-list-main"});
        first.createEl("span",{cls:"pb-list-title",text:t(cur,"previewTitle")});
        first.createEl("strong",{cls:"pb-list-percent",text:"40%"});
        const second=row.createDiv({cls:"pb-list-meta"});
        second.createEl("span",{cls:"pb-list-status",text:t(cur,"previewMeta")});
        second.createEl("span",{cls:"pb-list-next",text:t(cur,"noDueDate")});
      }else{
        const card=preview.createDiv({cls:"pb-card",attr:{"data-status":"active"}});
        card.createEl("h3",{text:t(cur,"previewTitle")});
        card.createEl("p",{text:t(cur,"previewMeta"),cls:"pb-meta"});
        const label=card.createDiv({cls:"pb-progress-label"});label.createEl("span",{text:t(cur,"previewProgress")});label.createEl("strong",{text:"40%"});
        card.createEl("progress",{attr:{value:"40",max:"100"}});
        if(prefs.look==="classic"&&prefs.cardMode!=="compact")card.createEl("p",{text:t(cur,"previewDetail"),cls:"pb-meta"});
        if(prefs.look==="classic"&&prefs.cardMode==="detailed")card.createEl("p",{text:t(cur,"previewMore"),cls:"pb-meta"});
        iconButton(card.createEl("button",{text:t(cur,"previewButton"),attr:{type:"button",disabled:"true"}}),"pencil");
      }
      preview.createEl("p",{cls:"pb-meta",text:t(cur,"previewCaption",{
        columnsLabel:t(cur,"settingColumnsShort"),columns:optionText("columns",prefs.columns),
        timelineLabel:t(cur,"settingTimelineShort"),timeline:optionText("timeline",prefs.timeline),
        remindLabel:t(cur,"settingRemindShort"),remind:optionText("remind",prefs.remind)
      })});
      this._syncCatLook?.();
    };
    const save=raw=>{
      if(!active())return;
      err.textContent="";
      const beforeLang=this.plugin.lang();
      try{this.plugin.saveDisplay(raw);}
      catch(e){const cur=this.plugin.lang();err.textContent=t(cur,"settingsSaveFailed",{message:errText(e,cur)});new Notice(err.textContent);}
      if(this.plugin.lang()!==beforeLang){this.display();return;}
      sync(); // Storage failure restores all controls and the preview to the last saved values.
    };
    for(const [heading,rows] of groups){
      root.createEl("h3",{text:heading});
      for(const [key,name,desc,options] of rows)addDropdown(key,name,desc,options);
    }
    new Setting(root).setName(t(lang,"settingCheckNowName")).setDesc(t(lang,"settingCheckNowDesc"))
      .addButton(button=>button.setButtonText(t(lang,"settingCheckNowBtn")).onClick(()=>{if(active())return this.plugin.checkReminder({force:true});}));
    let resetPanel;
    new Setting(root).setName(t(lang,"settingResetName")).setDesc(t(lang,"settingResetDesc"))
      .addButton(button=>button.setButtonText(t(lang,"settingResetBtn")).onClick(()=>{if(active()){resetPanel.hidden=false;}}));
    resetPanel=root.createDiv({cls:"pb-settings-confirm",attr:{role:"group","aria-label":t(lang,"settingResetAria")}});
    resetPanel.hidden=true;
    resetPanel.createEl("p",{text:t(lang,"settingResetConfirmMsg")});
    resetPanel.createEl("button",{text:t(lang,"cancel"),attr:{type:"button"}}).addEventListener("click",()=>{resetPanel.hidden=true;});
    resetPanel.createEl("button",{text:t(lang,"settingResetConfirmBtn"),cls:"mod-cta",attr:{type:"button"}}).addEventListener("click",()=>{if(active()&&!resetPanel.hidden){resetPanel.hidden=true;save(DISPLAY_DEFAULT);}});

    const catSection=root.createDiv({cls:"pb-cat-settings"});
    catSection.createEl("h3",{text:t(lang,"settingCatColorsHeading")});
    catSection.createEl("p",{cls:"pb-muted pb-cat-settings-desc",text:t(lang,"settingCatColorsDesc")});
    const catErr=catSection.createEl("p",{cls:"pb-error pb-cat-settings-error",attr:{"aria-live":"assertive"}});
    const catList=catSection.createDiv({cls:"pb-cat-color-list"});
    const pendingCats=new Set();
    let catSerial=0,currentColors=new Map(),catSig="",needsUnusedRefresh=false;
    const syncCatLook=()=>{
      catSection.setAttribute("data-pb-look",this.plugin.display.look);
      catSection.style?.setProperty("--pb-scale",String(this.plugin.display.font/100));
    };
    const renderCatRows=(usedSet,state,keepErr=false)=>{
      if(!active())return;
      const cur=this.plugin.lang();
      const doc=catList.ownerDocument;
      const focusedCat=doc?.activeElement?.getAttribute?.("data-pb-cat-select")||"";
      const allCats=[...new Set([...usedSet,...state.colors.keys()])].sort(cmpZh);
      const nextSig=JSON.stringify([cur,allCats.map(c=>[c,state.colors.get(c)||"",usedSet.has(c)]),state.error?errText(state.error,cur):"",state.writeError?errText(state.writeError,cur):"",state.projectError?errText(state.projectError,cur):""]);
      if(nextSig===catSig&&!keepErr)return;
      catSig=nextSig;
      currentColors=new Map(state.colors);
      if(!keepErr){
        const errObj=state.error||state.writeError||state.projectError||null;
        catErr.textContent=errObj?(state.projectError&&!state.error&&!state.writeError?t(cur,"settingCatColorsProjectsFailed",{message:errText(state.projectError,cur)}):errText(errObj,cur)):"";
      }
      catList.empty();
      if(!allCats.length){
        catList.createEl("p",{cls:"pb-muted pb-cat-empty",text:t(cur,"settingCatColorsEmpty")});
        return;
      }
      const options=categoryColorOptions(cur);
      const blocked=!!state.writeError;
      for(const cat of allCats){
        const color=state.colors.get(cat)||"";
        const unused=!usedSet.has(cat);
        const row=catList.createDiv({cls:"pb-cat-color-row"});
        const info=row.createDiv({cls:"pb-cat-color-info"});
        const badge=info.createEl("span",{cls:"pb-cat-badge pb-cat-preview",text:cat,attr:{title:cat}});
        if(color)badge.setAttribute("data-pb-cat-color",color);
        if(unused)info.createEl("small",{cls:"pb-muted pb-cat-unused",text:t(cur,"settingCatUnused")});
        const ctrl=row.createDiv({cls:"pb-cat-color-control"});
        const sel=ctrl.createEl("select",{cls:"pb-cat-color-select",attr:{"data-pb-cat-select":cat,"aria-label":t(cur,"settingCatColorSelectAria",{category:cat})}});
        for(const [val,label] of options)addOption(sel,val,label);
        sel.value=color;
        if(blocked||pendingCats.has(cat))sel.disabled=true;
        sel.addEventListener("change",async()=>{
          if(!active()||pendingCats.has(cat))return;
          const nextColor=sel.value,expected=currentColors.get(cat)||"";
          pendingCats.add(cat);sel.disabled=true;catErr.textContent="";
          try{
            const res=await this.plugin.categoryColorsStore.setColor(cat,nextColor,expected,this.plugin.lang());
            if(!active())return;
            if(nextColor){currentColors.set(cat,nextColor);badge.setAttribute("data-pb-cat-color",nextColor);}
            else{currentColors.delete(cat);badge.removeAttribute?.("data-pb-cat-color");}
            if(res?.changed){
              for(const leaf of this.plugin.app.workspace.getLeavesOfType(TYPE)){
                if(leaf.view instanceof BoardView&&leaf.view.alive)leaf.view.reload();
              }
            }
            if(unused&&!nextColor)needsUnusedRefresh=true;
            else catSig=JSON.stringify([cur,allCats.map(c=>[c,currentColors.get(c)||"",usedSet.has(c)]),state.error?errText(state.error,cur):"",state.writeError?errText(state.writeError,cur):"",state.projectError?errText(state.projectError,cur):""]);
          }catch(e){
            if(!active())return;
            sel.value=expected;
            if(expected)badge.setAttribute("data-pb-cat-color",expected);
            else badge.removeAttribute?.("data-pb-cat-color");
            const curLang=this.plugin.lang();
            const msg=e?.pbKey?errText(e,curLang):t(curLang,"categoryColorSaveFailed",{message:errText(e,curLang)});
            catErr.textContent=msg;
            new Notice(msg);
            if(e?.pbKey==="errCategoryColorChanged"||/^errCategoryColors/.test(e?.pbKey||"")){
              pendingCats.delete(cat);
              await loadCategoryColors(true);
              return;
            }
          }finally{
            pendingCats.delete(cat);
            if(active()&&sel.isConnected!==false&&!blocked)sel.disabled=false;
            if(active()&&needsUnusedRefresh&&!pendingCats.size){
              needsUnusedRefresh=false;
              loadCategoryColors(false);
            }
          }
        });
      }
      if(focusedCat&&typeof catList.querySelectorAll==="function"){
        const match=[...catList.querySelectorAll(".pb-cat-color-select")].find(el=>el.getAttribute("data-pb-cat-select")===focusedCat);
        if(match&&!match.disabled)match.focus?.({preventScroll:true});
      }
    };
    const loadCategoryColors=(keepErr=false)=>{
      const serial=++catSerial;
      const work=(async()=>{
        if(!active())return;
        const usedSet=new Set();
        let projectError=null;
        try{
          if(this.plugin.store?.list){
            const {projects}=await this.plugin.store.list();
            for(const p of projects||[]){
              const pc=normalizeCategoryKey(p.category);if(pc)usedSet.add(pc);
              for(const task of p.tasks||[]){const tc=normalizeCategoryKey(task.category);if(tc)usedSet.add(tc);}
            }
          }
        }catch(e){projectError=e;}
        let state={exists:false,colors:new Map(),error:null,writeError:null,conflicts:[]};
        try{
          if(this.plugin.categoryColorsStore?.load)state=await this.plugin.categoryColorsStore.load();
        }catch(e){state={exists:false,colors:new Map(),error:e,writeError:e,conflicts:[]};}
        if(!active()||serial!==catSerial)return;
        renderCatRows(usedSet,{...state,projectError},keepErr);
      })();
      this.categoryColorsReady=work;
      return work;
    };
    this._refreshCategoryColors=()=>{if(active()&&!pendingCats.size)return loadCategoryColors(false);};
    const origSync=sync;
    const syncAll=()=>{origSync();syncCatLook();};
    syncAll();
    loadCategoryColors(false);
    this._syncCatLook=syncCatLook;
  }
  refreshCategoryColors(){return this._refreshCategoryColors?.();}
  hide(){
    // The host owns containerEl. Only remove the contents we created.
    this._refreshCategoryColors=null;this._syncCatLook=null;
    if(this.root){this.root.empty();this.root.remove();this.root=null;}
  }
}

// Project templates: built-in ones live here; the user's own are plain notes, named by file name.
const TEMPLATE_FOLDER="Project Board Templates", TEMPLATE_MARKER="project-board-template-v1";
const TEMPLATES_DATA=[
  {
    id:"conference",
    zh:{name:"研討會論文",category:"學術研究",description:"",tasks:["1. 摘要","2. 文獻探討","3. 研究方法","4. 結果與討論","5. 全文定稿","6. 簡報"],milestones:["摘要截止","全文截止","發表日"]},
    en:{name:"Conference paper",category:"Academic research",description:"",tasks:["1. Abstract","2. Literature review","3. Methodology","4. Results and discussion","5. Full manuscript","6. Presentation"],milestones:["Abstract due","Full paper due","Presentation date"]}
  },
  {
    id:"journal",
    zh:{name:"期刊論文",category:"學術研究",description:"",tasks:["1. 選定期刊","2. 文獻探討","3. 研究方法","4. 結果與討論","5. 全文定稿","6. 投稿文件","7. 回覆審查意見"],milestones:["投稿日","修改稿截止"]},
    en:{name:"Journal article",category:"Academic research",description:"",tasks:["1. Select journal","2. Literature review","3. Methodology","4. Results and discussion","5. Full manuscript","6. Submission package","7. Respond to reviewers"],milestones:["Submission date","Revision due"]}
  }
];
function builtinTemplates(lang="zh"){
  const l=lang==="en"?"en":"zh";
  return TEMPLATES_DATA.map(def=>({id:def.id,aliases:[def.zh.name,def.en.name],...def[l],tasks:[...def[l].tasks],milestones:[...def[l].milestones]}));
}
function templateNames(raw,kind){
  const isM=kind==="milestone"||kind==="里程碑";
  const list=raw===undefined||raw===null?[]:Array.isArray(raw)?raw:[raw];
  const names=[];
  for(const item of list){
    if(item===null||item==="")continue;
    if(typeof item!=="string"&&typeof item!=="number")throw pbError(isM?"errTemplateMilestonesList":"errTemplateTasksList");
    const name=String(item).trim();
    if(!name)continue;
    if(name.length>120||/[\r\n]/.test(name))throw pbError(isM?"errTemplateMilestonesName":"errTemplateTasksName");
    names.push(name);
  }
  if(names.length>30)throw pbError(isM?"errTemplateMilestonesLimit":"errTemplateTasksLimit");
  return names;
}
function readTemplate(path,fm){
  if(!fm||fm.pb_managed!==TEMPLATE_MARKER)return null;
  const category=fm.category??"一般",description=fm.description??"";
  if(typeof category!=="string"||!category.trim()||category.trim().length>60||/[\r\n]/.test(category.trim()))throw pbError("errTemplateCategoryFormat");
  if(typeof description!=="string"||description.trim().length>1000)throw pbError("errTemplateDescFormat");
  return {name:path.split("/").pop().replace(/\.md$/i,""),path,category:category.trim(),description:description.trim(),
    tasks:templateNames(fm.pb_template_tasks,"subtask"),milestones:templateNames(fm.pb_template_milestones,"milestone")};
}
class TemplateStore{
  constructor(app,projects){this.app=app;this.projects=projects;}
  // A note with the same name (in either zh or en) replaces the built-in template. Unreadable notes are reported, never changed.
  async list(lang="zh"){
    const own=[],warnings=[],key=n=>n.normalize("NFC").toLowerCase();
    for(const f of this.app.vault.getMarkdownFiles()){
      const parts=f.path.split("/");if(parts.length!==2||parts[0]!==TEMPLATE_FOLDER)continue;
      try{const tpl=readTemplate(f.path,parseFrontmatter(await this.app.vault.read(f)));if(tpl)own.push(tpl);}catch(_){warnings.push(f.path);}
    }
    own.sort((a,b)=>a.name.localeCompare(b.name,"zh-Hant"));
    const names=new Set(own.map(tpl=>key(tpl.name)));
    return {templates:[...builtinTemplates(lang).filter(tpl=>!tpl.aliases.some(a=>names.has(key(a)))),...own],warnings};
  }
  async saveCopy(tpl,lang="zh"){
    await this.projects.ensureFolder(TEMPLATE_FOLDER);
    const path=TEMPLATE_FOLDER+"/"+safeName(tpl.name,lang)+".md";
    if(this.projects.freeName(TEMPLATE_FOLDER+"/"+safeName(tpl.name,lang),".md")!==path)throw pbError("errTemplateExists",{path});
    const fm={pb_managed:TEMPLATE_MARKER,category:tpl.category,description:tpl.description,pb_template_tasks:tpl.tasks,pb_template_milestones:tpl.milestones};
    const help=t(lang,"templateCopyHelp",{name:tpl.name});
    await this.app.vault.create(path,"---\n"+stringifyYaml(fm).trimEnd()+"\n---\n\n"+help);
    return path;
  }
  // The project comes first; if a subtask fails, everything already created stays and the count is reported.
  async createProject(data,tasks,lang="zh"){
    const names=templateNames(tasks,"subtask"),values=normalize(data);
    if(names.length&&values.status==="done")throw pbError("errTemplateDoneWithTasks");
    const project=await this.projects.create(values,null,lang);
    let count=0;
    try{
      for(const title of names){await this.projects.create({title,category:values.category,status:"planned",progress:0,description:""},project,lang);count++;}
    }catch(e){return {project,count,total:names.length,error:e};}
    return {project,count,total:names.length,error:null};
  }
}

// Three-way form rebase: latest replaces untouched fields, drafts keep local edits.
const equalField=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function mergeFields(base,draft,latest){
  const values={},conflicts=[];
  for(const key of Object.keys(draft)){
    if(equalField(draft[key],base[key]))values[key]=latest[key];
    else if(equalField(latest[key],base[key])||equalField(draft[key],latest[key]))values[key]=draft[key];
    else{values[key]=draft[key];conflicts.push({key,other:latest[key]});}
  }
  return {values,conflicts};
}
// Milestones have no persistent IDs. Match rows only if their title/date supplies
// an unambiguous anchor; otherwise treat the list as one field and ask explicitly.
function mergeMilestoneDraft(base,draft,latest){
  const result=mergeFields({pb_milestones:base},{pb_milestones:draft},{pb_milestones:latest});
  if(!result.conflicts.length||base.length!==draft.length||base.length!==latest.length)return result;
  const align=rows=>{
    const used=new Set(),out=[];
    for(const row of base){
      const same=(key)=>rows.map((r,i)=>r[key]===row[key]?i:-1).filter(i=>i>=0);
      const title=same("title"),date=same("date"),both=title.filter(i=>date.includes(i));
      const candidates=both.length===1?both:[...new Set([...(title.length===1?title:[]),...(date.length===1?date:[])])];
      if(candidates.length!==1||used.has(candidates[0]))return null;
      used.add(candidates[0]);out.push(rows[candidates[0]]);
    }
    return out;
  };
  const mine=align(draft),theirs=align(latest);
  if(!mine||!theirs)return result;
  const values=[],conflicts=[];
  base.forEach((row,i)=>{
    const r=mergeFields(row,mine[i],theirs[i]);values.push(r.values);
    conflicts.push(...r.conflicts.map(x=>({...x,row:i+1})));
  });
  return {values:{pb_milestones:values},conflicts};
}
function revisionValue(value,lang,key){
  if(key==="status")return statusLabel(value,lang);
  if(key==="pb_priority")return priorityLabel(value,lang);
  if(key==="pb_schedule_mode")return t(lang,value==="children"?"optScheduleChildren":"optScheduleManual");
  if(Array.isArray(value)&&key==="pb_milestones")return value.length?"\n"+value.map(m=>"• "+milestoneLine(m,lang)).join("\n"):t(lang,"revisionBlank");
  if(Array.isArray(value)&&key==="pb_related_notes")return value.length?"\n"+value.map(path=>"• "+path).join("\n"):t(lang,"revisionBlank");
  if(value==="")return t(lang,"revisionBlank");
  if(typeof value==="boolean")return t(lang,value?"revisionTrue":"revisionFalse");
  return typeof value==="object"?JSON.stringify(value):String(value??"");
}
const revisionKeys=new Set(["errProjectUpdatedClose","errProjectUpdated","errTodoUpdated","errProjectNotFound","errTodoNotFound","errTodoFolderUpdated"]);
function revisionControls({panel,lang,base,readDraft,readLatest,snapshot,apply,labels,save,cancel,msg,alive,merge=mergeFields}){
  let blocked=false,loading=false;
  const state={get blocked(){return blocked||loading;},failure(e){
    if(!revisionKeys.has(e?.pbKey))return false;
    blocked=true;panel.hidden=false;panel.empty();msg.textContent=t(lang,"revisionInstructions");
    const reload=panel.createEl("button",{text:t(lang,"reloadLatest"),attr:{type:"button"}});
    reload.addEventListener("click",async()=>{
      if(loading||!alive())return;
      loading=true;reload.disabled=save.disabled=cancel.disabled=true;
      try{
        const latest=await readLatest();
        if(!alive())return;
        const nextBase=snapshot(latest),result=merge(base,readDraft(),nextBase);
        apply(result.values,latest);base=nextBase;
        panel.empty();msg.textContent=t(lang,"revisionLoaded");
        blocked=!!result.conflicts.length;
        if(blocked){
          panel.createEl("p",{text:t(lang,"revisionConflicts")});
          for(const conflict of result.conflicts){
            let field=t(lang,labels[conflict.key]||"revisionMilestones");
            if(conflict.row)field=t(lang,"revisionMilestoneField",{n:conflict.row,field});
            panel.createEl("p",{cls:"pb-revision-other",text:t(lang,"revisionOtherValue",{field,value:revisionValue(conflict.other,lang,conflict.key)})});
          }
          const confirm=panel.createEl("button",{text:t(lang,"revisionConfirm"),attr:{type:"button"}});
          confirm.addEventListener("click",()=>{if(!alive())return;blocked=false;panel.empty();panel.hidden=true;msg.textContent=t(lang,"revisionConfirmed");save.disabled=false;});
        }else panel.hidden=true;
      }catch(error){if(alive()){msg.textContent=errText(error,lang);reload.disabled=false;}}
      finally{loading=false;if(alive()){cancel.disabled=false;save.disabled=blocked;}}
    });
    return true;
  }};
  return state;
}
function relatedPathLabel(app,path,lang,folder=false){
  const target=app.vault.getAbstractFileByPath(path);
  const exists=target?.path===path&&(folder?target instanceof TFolder:target instanceof TFile&&target.extension.toLowerCase()==="md");
  return exists?path:t(lang,"relatedMissing",{path});
}
function relatedNotePicker(root,app,lang,initial=[]){
    const related=field(root,t(lang,"fieldSearchNotes"),"input",{type:"search",placeholder:t(lang,"fieldSearchNotesPlaceholder")});
    const results=root.createDiv({cls:"pb-picker-results"});
    const links=root.createDiv({cls:"pb-links"});
    let selected=[...initial];
    const added=new Map();
    const followAdded=()=>{
      const next=new Map();
      selected=[...new Set(selected.map(path=>{
        const file=added.get(path);
        if(!file)return path;
        const current=file.path;
        if(app.vault.getAbstractFileByPath(current)!==file||!current.toLowerCase().endsWith(".md")){next.set(path,file);return path;}
        next.set(current,file);return current;
      }))];added.clear();for(const [path,file] of next)added.set(path,file);
      return selected.slice();
    };
    const updateLinks=()=>{
      links.empty();links.createEl("p",{cls:"pb-muted",text:t(lang,"linkedNotesCount",{n:selected.length})});
      for(const path of selected){
        const row=links.createDiv({cls:"pb-link-row"});
        row.createEl("span",{text:relatedPathLabel(app,path,lang)});
        const remove=row.createEl("button",{text:t(lang,"removeBtn")});
        remove.addEventListener("click",()=>{selected=selected.filter(x=>x!==path);added.delete(path);updateLinks();searchNotes();});
      }
    };
    const searchNotes=()=>{
      results.empty();
      const q=related.value.trim().toLocaleLowerCase();
      if(!q)return;
      const matches=getNotePaths(app).filter(path=>path.toLowerCase().endsWith(".md")&&path.toLocaleLowerCase().includes(q)&&!selected.includes(path));
      results.createEl("p",{cls:"pb-muted",text:matches.length?t(lang,matches.length===1?"matchingNotesOne":"matchingNotesOther",{n:matches.length}):t(lang,"noMatchingNotes")});
      for(const path of matches.slice(0,50)){
        const button=results.createEl("button",{cls:"pb-pick-item",attr:{type:"button","aria-label":t(lang,"addNoteAria",{path})}});
        button.createEl("strong",{text:path.split("/").pop()});
        button.createEl("small",{text:path});
        button.addEventListener("click",()=>{
          if(selected.length>=30){new Notice(t(lang,"errRelatedLimit"));return;}
          if(!selected.includes(path)){selected.push(path);const file=app.vault.getAbstractFileByPath(path);if(file instanceof TFile)added.set(path,file);}
          updateLinks();searchNotes();
        });
      }
    };
    related.addEventListener("input",searchNotes);updateLinks();searchNotes();
  return {get:()=>{const before=selected.join("\0"),paths=followAdded();if(before!==paths.join("\0")){updateLinks();searchNotes();}return paths;},set:paths=>{followAdded();selected=paths.slice();for(const key of added.keys())if(!selected.includes(key))added.delete(key);updateLinks();searchNotes();}};
}
class ProjectModal extends Modal {
  constructor(app, store, expected, onSaved, categories, parent=null) {
    super(app); this.displayApp=app; this.store=store; this.expected=expected; this.onSaved=onSaved; this.categories=categories; this.busy=false; this.closed=false; this.parent=parent;
  }
  onOpen() {
    this.closed=false;
    const root=this.contentEl,prefs=readDisplay(this.displayApp),lang=resolveLang(prefs.lang);
    root.empty(); root.addClass("pb-modal");applyModalDisplay(this,prefs);
    root.createEl("h2", {text:t(lang,this.parent||this.expected?.parent_id ? (this.expected?"editSubtaskBtn":"newSubtask") : (this.expected ? "editProjectBtn" : "newProject"))});
    const p=this.expected || {title:"",category:this.parent?.category||t(lang,"defaultCategoryNew"),status:"planned",progress:0,description:"",...extraValues({})};
    const tabs=root.createDiv({cls:"pb-edit-tabs"});
    const panes=[], tabButtons=[];
    for(const key of ["modalTabBasic","modalTabTiming","modalTabRelations"]){
      const b=tabs.createEl("button",{text:t(lang,key),attr:{type:"button","aria-pressed":"false"}});
      tabButtons.push(b);
    }
    const basic=root.createDiv({cls:"pb-edit-pane"}), timing=root.createDiv({cls:"pb-edit-pane"}), relations=root.createDiv({cls:"pb-edit-pane"});
    panes.push(basic,timing,relations);
    const showPane=i=>{panes.forEach((pane,j)=>{pane.hidden=i!==j;tabButtons[j].setAttribute("aria-pressed",String(i===j));});};
    tabButtons.forEach((b,i)=>b.addEventListener("click",()=>showPane(i)));showPane(0);
    const title=field(basic,t(lang,"fieldProjectTitle"),"input",{type:"text",maxlength:"120"});
    title.value=p.title;
    const templateArea=this.expected||this.parent?null:basic.createDiv({cls:"pb-template"});
    const category=field(basic,t(lang,"fieldCategoryNew"),"input",{type:"text",maxlength:"60"});
    category.value=p.category;
    if (this.categories.length) {
      const suggestions=basic.createDiv({cls:"pb-suggestions"});
      for(const name of this.categories.slice(0,10)){
        const b=suggestions.createEl("button",{text:name}); b.addEventListener("click",()=>{category.value=name;});
      }
    }
    const status=field(timing,t(lang,"statusLabel"),"select");
    for(const [value,label] of statusOptions(lang)) addOption(status,value,label);
    status.value=p.status;
    const progress=field(timing,t(lang,"fieldProgressPct"),"input",{type:"number",min:"0",max:"100",step:"1",inputmode:"numeric"});
    progress.value=String(p.progress);
    if(activeTasks(p).length)timing.createEl("p",{cls:"pb-muted",text:t(lang,"modalSubtaskAvgNote",{progress:displayProgress(p)})});
    // Leaving done in this form: restore the value from before it was ticked here, else restart planned at 0.
    let lastStatus=p.status,beforeDone=null;
    status.addEventListener("change",()=>{
      if(status.value==="done"&&lastStatus!=="done"){beforeDone=progress.value;progress.value="100";}
      else if(lastStatus==="done"&&status.value!=="done"){
        if(beforeDone!==null)progress.value=beforeDone;else if(status.value==="planned")progress.value="0";
      }
      lastStatus=status.value;
    });
    const desc=field(basic,t(lang,"fieldProjectDesc"),"textarea",{rows:"4",maxlength:"1000"});
    desc.value=p.description;
    const template=templateArea?this.templateFields(templateArea,category,desc,lang):null;
    const start=field(timing,t(lang,"fieldStartDate"),"input",{type:"date"});
    start.value=p.pb_start_date;
    const due=field(timing,t(lang,"fieldDueDate"),"input",{type:"date"});
    due.value=p.pb_due_date;
    const priority=field(timing,t(lang,"priorityLabel"),"select");
    for(const [value,label] of priorityOptions(lang))addOption(priority,value,label);
    priority.value=p.pb_priority;
    let scheduleMode=null,syncSchedule=()=>{};
    if(!this.parent&&!p.parent_id){
      scheduleMode=field(timing,t(lang,"fieldScheduleMode"),"select");addOption(scheduleMode,"manual",t(lang,"optScheduleManual"));addOption(scheduleMode,"children",t(lang,"optScheduleChildren"));
      scheduleMode.value=p.pb_schedule_mode||"manual";
      const help=timing.createEl("p",{cls:"pb-muted"});
      syncSchedule=()=>{const auto=scheduleMode.value==="children";help.textContent=t(lang,auto?"scheduleModeHelpAuto":"scheduleModeHelpManual");};
      scheduleMode.addEventListener("change",syncSchedule);syncSchedule();
    }
    const archived=field(timing,t(lang,"fieldArchived"),"input",{type:"checkbox"});
    archived.checked=p.pb_archived;
    const notePicker=relatedNotePicker(relations,this.store.app,lang,p.pb_related_notes);
    const folder=field(relations,t(lang,"fieldRelatedFolder"),"input",{type:"text",placeholder:t(lang,"fieldRelatedFolderPlaceholder")});
    folder.value=p.pb_related_folder;
    const folderStatus=relations.createEl("p",{cls:"pb-muted"});
    const checkFolder=()=>{const label=folder.value?relatedPathLabel(this.store.app,folder.value,lang,true):"";folderStatus.textContent=label!==folder.value?label:"";folderStatus.hidden=!folderStatus.textContent;};
    checkFolder();
    const folderResults=relations.createDiv({cls:"pb-picker-results"});
    const searchFolders=()=>{
      checkFolder();folderResults.empty();
      const q=folder.value.trim().toLocaleLowerCase();
      const matches=getFolderPaths(this.store.app).filter(path=>!q||path.toLocaleLowerCase().includes(q));
      folderResults.createEl("p",{cls:"pb-muted",text:matches.length?t(lang,matches.length===1?"matchingFoldersOne":"matchingFoldersOther",{n:matches.length}):t(lang,"noMatchingFolders")});
      for(const path of matches.slice(0,50)){
        const b=folderResults.createEl("button",{cls:"pb-pick-item",text:path,attr:{type:"button"}});
        b.addEventListener("click",()=>{folder.value=path;checkFolder();folderResults.empty();});
      }
    };
    folder.addEventListener("input",searchFolders);
    const chooseFolder=relations.createEl("button",{text:t(lang,"browseFoldersBtn"),attr:{type:"button"}});
    chooseFolder.addEventListener("click",searchFolders);
    const clearFolder=relations.createEl("button",{text:t(lang,"clearFolderBtn"),attr:{type:"button"}});
    clearFolder.addEventListener("click",()=>{folder.value="";checkFolder();folderResults.empty();});
    relations.createEl("p",{cls:"pb-muted",text:t(lang,"relationsNote")});
    root.createEl("p",{cls:"pb-muted",text:t(lang,"managedNoteNotice")});
    const panel=root.createDiv({cls:"pb-revision"});panel.hidden=true;
    const msg=root.createEl("p",{cls:"pb-error",attr:{role:"alert","aria-live":"polite"}});
    root.addClass("pb-has-footer");
    const actions=root.createDiv({cls:"pb-actions"});
    const cancel=actions.createEl("button",{text:t(lang,"cancel")});
    const save=actions.createEl("button",{text:t(lang,"saveProjectBtn"),cls:"mod-cta"});
    const controls={title,category,status,progress,description:desc,pb_start_date:start,pb_due_date:due,pb_priority:priority,pb_related_folder:folder};
    if(scheduleMode)controls.pb_schedule_mode=scheduleMode;
    const snapshot=record=>Object.fromEntries([...Object.keys(controls).map(key=>[key,key==="progress"?String(record[key]):record[key]]),["pb_archived",record.pb_archived],["pb_related_notes",record.pb_related_notes.slice()]]);
    const readDraft=()=>Object.fromEntries([...Object.entries(controls).map(([key,el])=>[key,el.value]),["pb_archived",!!archived.checked],["pb_related_notes",notePicker.get()]]);
    const recovery=this.expected?revisionControls({panel,lang,base:snapshot(this.expected),readDraft,readLatest:()=>this.store.latest(this.expected),snapshot,
      apply:(values,latest)=>{
        this.expected=latest;
        for(const [key,el] of Object.entries(controls))el.value=values[key];
        lastStatus=status.value;beforeDone=null;syncSchedule();
        archived.checked=values.pb_archived;notePicker.set(values.pb_related_notes);checkFolder();folderResults.empty();
      },
      labels:{title:"fieldProjectTitle",category:"fieldCategoryNew",status:"statusLabel",progress:"fieldProgressPct",description:"fieldProjectDesc",pb_start_date:"fieldStartDate",pb_due_date:"fieldDueDate",pb_priority:"priorityLabel",pb_related_folder:"fieldRelatedFolder",pb_schedule_mode:"fieldScheduleMode",pb_archived:"fieldArchived",pb_related_notes:"fieldSearchNotes"},
      save,cancel,msg,alive:()=>!this.closed}):null;
    cancel.addEventListener("click",()=>this.close());
    save.addEventListener("click",async()=>{
      if(this.busy||this.closed||recovery?.blocked)return;
      msg.textContent="";
      try{
        if(!progress.value.trim())throw pbError("errProgressRequired");
        const data=normalize({title:title.value,category:category.value,status:status.value,progress:Number(progress.value),description:desc.value,pb_start_date:start.value,pb_due_date:due.value,pb_schedule_mode:scheduleMode?.value||"manual",pb_milestones:template?template.milestones():(this.expected||p).pb_milestones,pb_priority:priority.value,pb_archived:!!archived.checked,pb_related_notes:notePicker.get(),pb_related_folder:folder.value.trim()});
        this.busy=true; save.disabled=cancel.disabled=true;
        let message=t(lang,"projectSaved");
        if(this.expected)await this.store.update(this.expected,data);
        else if(template){
          const r=await this.templates.createProject(data,template.tasks(),lang);
          if(r.error)message=t(lang,"projectSavedPartial",{count:r.count,total:r.total,message:errText(r.error,lang)});
          else if(r.total)message=t(lang,r.total===1?"projectSavedWithTasksOne":"projectSavedWithTasksOther",{n:r.total});
        }
        else await this.store.create(data,this.parent,lang);
        new Notice(message);
        if(!this.closed)this.close();
        this.onSaved();
      } catch(e){
        const text=errText(e,lang,"projectSaveFailed");
        if(!this.closed){if(!recovery?.failure(e))msg.textContent=text;}
        else new Notice(text);
      } finally {
        this.busy=false;
        if(!this.closed){save.disabled=!!recovery?.blocked;cancel.disabled=false;}
      }
    });
  }
  // Template picker for new projects. Nothing is written until the form is saved.
  templateFields(root,category,desc,lang="zh"){
    this.templates=new TemplateStore(this.store.app,this.store);
    const normKey=n=>n.normalize("NFC").toLowerCase();
    let list=builtinTemplates(lang),tasks=[],marks=[],shown=null,applied={category:category.value,description:""};
    const kept=new Map(); // Entries per template, so switching away and back loses nothing.
    const entries=()=>({off:tasks.map(x=>!x.box.checked),dates:marks.map(m=>m.date.value)});
    const select=field(root,t(lang,"fieldTemplate"),"select"),detail=root.createDiv({cls:"pb-template-detail"}),late=root.createEl("p",{cls:"pb-muted"}),note=root.createEl("p",{cls:"pb-muted"});
    const show=()=>{
      if(shown)kept.set(shown,entries());
      detail.empty();late.textContent="";tasks=[];marks=[];
      const tpl=shown=list.find(x=>x.name===select.value)||null,old=kept.get(tpl);
      // Replace only what a template filled in, never what the user typed.
      if(category.value===applied.category){category.value=tpl?tpl.category:this.initialCategory;applied.category=category.value;}
      if(desc.value===applied.description){desc.value=tpl?tpl.description:"";applied.description=desc.value;}
      if(!tpl)return;
      if(tpl.tasks.length)detail.createEl("p",{cls:"pb-template-label",text:t(lang,"templateTasksLabel")});
      for(const name of tpl.tasks){
        const row=detail.createEl("label",{cls:"pb-template-task"}),box=row.createEl("input",{attr:{type:"checkbox"}});box.checked=!old?.off[tasks.length];
        row.createEl("span",{text:name});tasks.push({name,box});
      }
      if(tpl.milestones.length)detail.createEl("p",{cls:"pb-template-label",text:t(lang,"templateMilestonesLabel")});
      for(const name of tpl.milestones){const date=field(detail,name,"input",{type:"date"});date.value=old?.dates[marks.length]||"";marks.push({name,date});}
      if(tpl.path)detail.createEl("p",{cls:"pb-muted",text:t(lang,"templateLocation",{path:tpl.path})});
      else{
        const copy=detail.createEl("button",{text:t(lang,"saveTemplateCopyBtn"),attr:{type:"button"}});
        copy.addEventListener("click",async()=>{
          if(this.closed)return;
          if(copy.hidden){new Notice(t(lang,"errTemplateExists",{path:TEMPLATE_FOLDER+"/"+safeName(tpl.name,lang)+".md"}));return;}
          if(copy.disabled)return;
          copy.disabled=true;
          try{const path=await this.templates.saveCopy(tpl,lang);new Notice(t(lang,"templateSavedNotice",{path}));copy.hidden=true;detail.createEl("p",{cls:"pb-muted",text:t(lang,"templateSavedLocation",{path})});}
          catch(e){copy.disabled=false;new Notice(errText(e,lang,"templateSaveFailed"));}
        });
      }
    };
    const fill=()=>{const current=select.value;select.empty();addOption(select,"",t(lang,"optNoTemplate"));for(const tpl of list)addOption(select,tpl.name,tpl.name);select.value=list.some(x=>x.name===current)?current:"";};
    this.initialCategory=category.value;fill();select.value="";
    select.addEventListener("change",show);
    this.templatesReady=this.templates.list(lang).then(r=>{
      if(this.closed)return;
      if(r.warnings.length)note.textContent=t(lang,r.warnings.length===1?"templateSkippedOne":"templateSkippedOther",{n:r.warnings.length,names:r.warnings.map(p=>p.split("/").pop()).join(t(lang,"listSep"))});
      list=r.templates;fill();
      // The user picked a built-in one before their own note of the same name (in either language) was read.
      if(shown&&!list.includes(shown)){
        const now=entries();
        if(now.off.some(Boolean)||now.dates.some(Boolean)||marks.some(m=>m.date.validity?.badInput))late.textContent=t(lang,"templateLateOwned",{name:shown.name});
        else{
          const ownMatch=list.find(x=>x.path&&shown.aliases?.some(a=>normKey(a)===normKey(x.name)));
          if(ownMatch)select.value=ownMatch.name;
          shown=null;show();
        }
      }
    }).catch(e=>{if(!this.closed)note.textContent=t(lang,"templateLoadFailed",{message:errText(e,lang)});});
    return {
      tasks:()=>tasks.filter(x=>x.box.checked).map(x=>x.name),
      milestones:()=>{
        const bad=marks.find(m=>m.date.validity?.badInput);
        if(bad)throw pbError("errTemplateMilestoneIncomplete",{name:bad.name});
        return marks.filter(m=>m.date.value).map(m=>({title:m.name,date:m.date.value,done:false}));
      }
    };
  }
  onClose(){this.closed=true;this.contentEl.empty();}
}

class MilestoneModal extends Modal{
  constructor(app,store,p,onSaved){super(app);this.displayApp=app;this.store=store;this.record=p;this.onSaved=onSaved;this.busy=false;this.closed=false;}
  onOpen(){
    this.closed=false;const root=this.contentEl,prefs=readDisplay(this.displayApp),lang=resolveLang(prefs.lang);
    root.empty();root.addClass("pb-modal");applyModalDisplay(this,prefs);
    root.createEl("h2",{text:t(lang,"milestoneModalTitle")});
    const recordTitle=root.createEl("p",{text:this.record.title});
    root.createEl("p",{cls:"pb-muted",text:t(lang,"milestoneModalIntro")});
    const list=root.createDiv({cls:"pb-milestone-list"}), drafts=[];
    const addRow=m=>{
      const row=list.createDiv({cls:"pb-milestone-edit"});
      const title=field(row,t(lang,"fieldMilestoneTitle"),"input",{type:"text",maxlength:"120"});title.value=m.title;
      const date=field(row,t(lang,"fieldMilestoneDate"),"input",{type:"date"});date.value=m.date;
      const done=field(row,t(lang,"milestoneDone"),"input",{type:"checkbox"});done.checked=m.done;
      const draft={title,date,done,row,removed:false};drafts.push(draft);
      row.createEl("button",{text:t(lang,"removeBtn"),attr:{type:"button"}}).addEventListener("click",()=>{draft.removed=true;row.hidden=true;});
    };
    for(const m of milestones(this.record))addRow(m);
    root.createEl("button",{text:t(lang,"addMilestoneBtn"),attr:{type:"button"}}).addEventListener("click",()=>{
      if(drafts.filter(d=>!d.removed).length>=30){new Notice(t(lang,"milestoneLimitNotice"));return;}
      addRow({title:"",date:localToday(),done:false});
    });
    const panel=root.createDiv({cls:"pb-revision"});panel.hidden=true;
    const msg=root.createEl("p",{cls:"pb-error",attr:{role:"alert"}});
    root.addClass("pb-has-footer");
    const actions=root.createDiv({cls:"pb-actions"});
    const cancel=actions.createEl("button",{text:t(lang,"cancel")}),save=actions.createEl("button",{text:t(lang,"saveMilestonesBtn"),cls:"mod-cta"});
    const readDraft=()=>({pb_milestones:drafts.filter(d=>!d.removed).map(d=>({title:d.title.value,date:d.date.value,done:!!d.done.checked}))});
    const snapshot=record=>({pb_milestones:milestones(record)});
    const recovery=revisionControls({panel,lang,base:snapshot(this.record),readDraft,readLatest:()=>this.store.latest(this.record),snapshot,
      apply:(values,latest)=>{this.record=latest;recordTitle.textContent=latest.title;list.empty();drafts.length=0;for(const row of values.pb_milestones)addRow(row);},
      merge:(base,draft,latest)=>mergeMilestoneDraft(base.pb_milestones,draft.pb_milestones,latest.pb_milestones),
      labels:{pb_milestones:"revisionMilestones",title:"fieldMilestoneTitle",date:"fieldMilestoneDate",done:"milestoneDone"},
      save,cancel,msg,alive:()=>!this.closed});
    cancel.addEventListener("click",()=>this.close());
    save.addEventListener("click",async()=>{
      if(this.busy||this.closed||recovery.blocked)return;msg.textContent="";
      try{
        const values=milestoneValues(readDraft().pb_milestones);
        this.busy=true;save.disabled=cancel.disabled=true;
        await this.store.update(this.record,{pb_milestones:values});
        new Notice(t(lang,"milestonesSaved"));if(!this.closed)this.close();this.onSaved();
      }catch(e){const text=errText(e,lang);if(!this.closed){if(!recovery.failure(e))msg.textContent=text;}else new Notice(text);}
      finally{this.busy=false;if(!this.closed){save.disabled=recovery.blocked;cancel.disabled=false;}}
    });
  }
  onClose(){this.closed=true;this.contentEl.empty();}
}

class ReorganizeModal extends Modal {
  constructor(app,store,p,onSaved){super(app);this.displayApp=app;this.store=store;this.p=p;this.onSaved=onSaved;}
  onOpen(){
    const root=this.contentEl,prefs=readDisplay(this.displayApp),lang=resolveLang(prefs.lang);
    root.addClass("pb-modal");applyModalDisplay(this,prefs);
    root.createEl("h2",{text:t(lang,"reorgTitle")});
    root.createEl("p",{text:t(lang,"reorgSource",{path:this.p.path})});
    root.createEl("p",{text:t(lang,"reorgBody")});
    const msg=root.createEl("p",{cls:"pb-error"});
    const cancel=root.createEl("button",{text:t(lang,"cancel")});
    const go=root.createEl("button",{text:t(lang,"confirmOrganizeBtn"),cls:"mod-cta"});
    cancel.addEventListener("click",()=>this.close());
    go.addEventListener("click",async()=>{if(go.disabled||this.closed)return;go.disabled=cancel.disabled=true;try{await this.store.reorganize(this.p,lang);new Notice(t(lang,"reorgDone"));this.close();this.onSaved();}catch(e){msg.textContent=t(lang,"reorgFailed",{message:errText(e,lang)});go.disabled=cancel.disabled=false;this.onSaved();}});
  }
  onClose(){this.contentEl.empty();}
}
const TODO_FOLDER="Project Board To-do", EXPORT_FOLDER="Project Board Exports";
const TODO_MARKER="project-board-todo-v1";
function todoValues(input){
  if(typeof input.title!=="string"||input.notes!==undefined&&typeof input.notes!=="string")throw pbError("errTodoTextFormat");
  const title=input.title.trim(), notes=(input.notes??"").trim(), owner_id=input.owner_id??"", due_date=input.due_date??"", done=input.done??false, pb_my_day=input.pb_my_day??"";
  if(!title||title.length>120||/[\r\n]/.test(title))throw pbError("errTodoTitleLength");
  if(notes.length>1000)throw pbError("errTodoNotesLength");
  if(typeof owner_id!=="string"||owner_id!==""&&!ID_PATTERN.test(owner_id))throw pbError("errTodoOwnerFormat");
  if(typeof due_date!=="string"||due_date!==""&&!validDate(due_date))throw pbError("errTodoDueFormat");
  if(typeof done!=="boolean")throw pbError("errTodoDoneFormat");
  if(typeof pb_my_day!=="string"||pb_my_day!==""&&!validDate(pb_my_day))throw pbError("errTodoMyDayFormat");
  return {title,notes,owner_id,due_date,done,pb_my_day,pb_related_notes:relatedNotes(input.pb_related_notes===""?[]:input.pb_related_notes??[])};
}
// Do not coerce YAML arrays, numbers or objects into a valid ID.
function validTodoId(id){return typeof id==="string"&&ID_PATTERN.exec(id)?.[0]===id;}
// Accept ISO timestamps with seconds, optional milliseconds and an explicit timezone.
// Date.parse alone normalizes impossible dates (e.g. February 30), so validate first.
function todoTimestamp(value){
  if(typeof value!=="string")return NaN;
  const m=/^(\d{4}-\d{2}-\d{2})T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.exec(value);
  return m&&m[0]===value&&validDate(m[1])?Date.parse(value):NaN;
}
function readTodo(path,fm){
  if(!fm||fm.pb_managed!==TODO_MARKER||!validTodoId(fm.todo_id)||!path.startsWith(TODO_FOLDER+"/")||path.split("/").length!==2||!path.endsWith(".md"))return null;
  if(!Number.isFinite(todoTimestamp(fm.created_at))||!Number.isFinite(todoTimestamp(fm.updated_at)))throw pbError("errTodoTimeFormat");
  return {id:fm.todo_id,path,...todoValues(fm),...(typeof fm.pb_related_folder==="string"&&fm.pb_related_folder?{pb_related_folder:fm.pb_related_folder}:{}),created_at:fm.created_at,updated_at:fm.updated_at};
}
function sameTodoVersion(a,b){
  return !!a&&!!b&&["id","path","title","notes","owner_id","due_date","done","pb_my_day","created_at","updated_at"].every(k=>a[k]===b[k])&&JSON.stringify(a.pb_related_notes||[])===JSON.stringify(b.pb_related_notes||[])&&(a.pb_related_folder||"")===(b.pb_related_folder||"");
}
// Keep the old on-disk shape when no links were ever added; preserve explicit empty lists.
function todoWriteValues(values,fm={}){
  const out={...values};
  if(!out.pb_related_notes.length&&!Object.prototype.hasOwnProperty.call(fm,"pb_related_notes"))delete out.pb_related_notes;
  return out;
}
class TodoStore{
  constructor(app,projects){this.app=app;this.projects=projects;this.pendingWrites=new Set();this.cache=new Map();this.cacheGen=new Map();this.clearGen=0;}
  invalidate(path,oldPath){
    const drop=p=>{
      if(!p)return;
      const prefix=p+"/";
      let folderHit=false;
      for(const k of [...this.cache.keys()]){
        if(k===p||k.startsWith(prefix)){this.cache.delete(k);if(k!==p)folderHit=true;}
      }
      this.cacheGen.set(p,(this.cacheGen.get(p)||0)+1);
      if(folderHit||!p.endsWith(".md"))this.clearGen++;
    };
    drop(path);if(oldPath&&oldPath!==path)drop(oldPath);
  }
  clearCache(){this.cache.clear();this.cacheGen.clear();this.clearGen++;}
  parseEntry(file,raw){
    try{const item=readTodo(file.path,parseFrontmatter(raw));if(item)return {kind:"record",record:item};}
    catch(_){}
    return {kind:"invalid",path:file.path,raw};
  }
  async readEntry(file,fresh=false){
    const path=file.path,stat=fileStatKey(file);
    if(!fresh&&stat){
      const hit=this.cache.get(path);
      if(hit&&hit.stat===stat)return hit.entry;
    }
    const gen=this.cacheGen.get(path)||0,cgen=this.clearGen;
    let raw;
    try{raw=await this.app.vault.read(file);}
    catch(_){return {kind:"unreadable",path};}
    const entry=this.parseEntry(file,raw);
    const afterStat=fileStatKey(file);
    if(afterStat&&stat===afterStat&&file.path===path&&(this.cacheGen.get(path)||0)===gen&&this.clearGen===cgen&&this.app.vault.getAbstractFileByPath(path)===file){
      this.cache.set(path,{stat:afterStat,entry});
    }
    return entry;
  }
  async list({fresh=false}={}){
    const folder=this.app.vault.getAbstractFileByPath(TODO_FOLDER);
    if(folder&&!(folder instanceof TFolder))throw pbError("errTodoFolderConflict");
    if(!folder){this.clearCache();return {items:[],warnings:[],issues:[]};}
    const files=this.todoFiles(),cgen=this.clearGen;
    const entries=await mapLimit(files,READ_CONCURRENCY,f=>this.readEntry(f,fresh));
    if(this.clearGen===cgen){
      const live=new Set(files.map(f=>f.path));
      for(const k of this.cache.keys())if(!live.has(k))this.cache.delete(k);
    }
    return this.collectEntries(entries);
  }
  collectEntries(entries,{sort=true}={}){
    const records=[],issues=[],invalid=[];
    for(const entry of entries){
      if(entry.kind==="record")records.push(cloneTodoRecord(entry.record));
      else if(entry.kind==="unreadable")issues.push(issue(entry.path,"unreadable"));
      else{issues.push(issue(entry.path,"format"));invalid.push({path:entry.path,raw:entry.raw});}
    }
    const {chosen:items}=chooseRecords(records,invalid,issues,(a,b)=>todoTimestamp(b.updated_at)-todoTimestamp(a.updated_at)||(a.path<b.path?-1:a.path>b.path?1:0));
    if(sort)items.sort((a,b)=>Number(a.done)-Number(b.done)||(a.due_date||"9999").localeCompare(b.due_date||"9999")||cmpZh(a.title,b.title));
    return {items,warnings:resultWarnings(issues),issues};
  }
  async latest(expected){
    const all=await this.list({fresh:true}),current=all.items.find(t=>t.id===expected.id);
    if(!current||current.created_at!==expected.created_at)throw pbError("errRevisionIdentity",{path:expected.path});
    await this.assertWritable(current);
    return current;
  }
  // File names follow the title; identity stays in todo_id, so renaming never affects links to projects.
  pathFor(title,current="",lang="zh",knownPaths=null){return this.projects.freeName(TODO_FOLDER+"/"+safeName(title,lang),".md",current,knownPaths);}
  misnamed(items){
    if(!items.length)return [];
    const knownPaths=this.projects.pathKeySet();
    return items.filter(item=>this.pathFor(item.title,item.path,"zh",knownPaths)!==item.path&&this.pathFor(item.title,item.path,"en",knownPaths)!==item.path);
  }
  // Protect both edit and rename against duplicate IDs, including invalid managed copies.
  todoFiles(){return this.app.vault.getMarkdownFiles().filter(f=>f.path.startsWith(TODO_FOLDER+"/")&&f.path.split("/").length===2&&f.path.endsWith(".md"));}
  async withWrite(expected,action){
    if(!expected||!validTodoId(expected.id))throw pbError("errTodoIdFormat");
    if(this.pendingWrites.has(expected.id))throw pbError("errTodoBusy");
    this.pendingWrites.add(expected.id);
    try{return await this.projects.writes.run(action);}finally{this.pendingWrites.delete(expected.id);}
  }
  async assertWritable(expected,checkedPaths=null){
    const f=this.app.vault.getAbstractFileByPath(expected.path);
    if(!(f instanceof TFile))throw pbError("errTodoNotFound");
    const files=this.todoFiles(), paths=files.map(x=>x.path).sort(),duplicates=[],uncertain=[];
    const others=files.filter(other=>other.path!==expected.path);
    const scanned=await mapLimit(others,READ_CONCURRENCY,async other=>{
      const path=other.path,stat=fileStatKey(other),gen=this.cacheGen.get(path)||0,cgen=this.clearGen;
      let raw,fm,record;
      try{raw=await this.app.vault.read(other);}
      catch(_){return {path,kind:"uncertain"};}
      try{fm=parseFrontmatter(raw);record=readTodo(path,fm);}catch(_){}
      const afterStat=fileStatKey(other);
      if(afterStat&&stat===afterStat&&other.path===path&&(this.cacheGen.get(path)||0)===gen&&this.clearGen===cgen&&this.app.vault.getAbstractFileByPath(path)===other){
        this.cache.set(path,{stat:afterStat,entry:record?{kind:"record",record}:{kind:"invalid",path,raw}});
      }
      if(fm?.pb_managed===TODO_MARKER&&fm.todo_id===expected.id)return {path,kind:"duplicate"};
      if(!record&&raw.includes(expected.id))return {path,kind:"uncertain"};
      return null;
    });
    for(const r of scanned){
      if(!r)continue;
      if(r.kind==="duplicate")duplicates.push(r.path);
      else uncertain.push(r.path);
    }
    if(duplicates.length)throw pbError("errTodoConflictPath",{path:[...duplicates,...uncertain].sort().join("\n")});
    if(uncertain.length)throw pbError("errTodoUncertainPath",{path:uncertain.sort().join("\n")});
    let current;
    try{current=readTodo(f.path,parseFrontmatter(await this.app.vault.read(f)));}
    catch(_){throw pbError("errTodoUncertainPath",{path:expected.path});}
    if(!sameTodoVersion(current,expected))throw pbError("errTodoUpdated");
    if(this.app.vault.getAbstractFileByPath(expected.path)!==f||JSON.stringify(this.todoFiles().map(x=>x.path).sort())!==JSON.stringify(paths))
      throw pbError("errTodoFolderUpdated");
    if(checkedPaths)checkedPaths.push(...paths);
    return f;
  }
  async open(expected){
    const f=this.app.vault.getAbstractFileByPath(expected.path);
    if(!(f instanceof TFile)||f.path!==expected.path)throw pbError("errTodoNoteNotFound",{path:expected.path});
    let record;
    try{record=readTodo(f.path,parseFrontmatter(await this.app.vault.read(f)));}catch(_){}
    if(!record||record.id!==expected.id||record.created_at!==expected.created_at)throw pbError("errTodoNoteNotFound",{path:expected.path});
    await this.app.workspace.getLeaf(true).openFile(f);
  }
  async renameToTitle(expected,lang="zh"){return this.withWrite(expected,()=>this.renameUnlocked(expected,lang));}
  async renameUnlocked(expected,lang){
    const f=await this.assertWritable(expected);
    const target=this.pathFor(expected.title,expected.path,lang);
    if(target!==expected.path){await renameWithLinks(this.app,f,target);this.invalidate(target,expected.path);}
  }
  async renameManyToTitle(items,lang){
    const accepted=[],failed=[];let done=0;
    for(const item of items){
      if(!validTodoId(item.id)||this.pendingWrites.has(item.id)){failed.push([item,pbError("errTodoBusy")]);continue;}
      this.pendingWrites.add(item.id);accepted.push(item);
    }
    try{
      await this.projects.writes.run(async()=>{
        for(const item of accepted){try{await this.renameUnlocked(item,lang);done++;}catch(e){failed.push([item,e]);}}
      });
    }finally{for(const item of accepted)this.pendingWrites.delete(item.id);}
    return {done,failed};
  }
  async validateOwner(v,old=""){
    if(!v.owner_id||v.owner_id===old)return;
    const {projects}=await this.projects.list({fresh:true});
    if(!projects.flatMap(p=>[p,...p.tasks]).some(p=>p.id===v.owner_id))throw pbError("errTodoOwnerNotFound");
  }
  async create(input,lang="zh"){return this.projects.writes.run(()=>this.createUnlocked(input,lang));}
  async createUnlocked(input,lang){
    const v=todoValues(input);await this.validateOwner(v);
    await this.projects.ensureFolder(TODO_FOLDER);
    const id="pb-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,12).padEnd(10,"0");
    const path=this.pathFor(v.title,"",lang),now=new Date().toISOString();
    const fm={pb_managed:TODO_MARKER,todo_id:id,...todoWriteValues(v),created_at:now,updated_at:now};
    await this.app.vault.create(path,"---\n"+stringifyYaml(fm).trimEnd()+"\n---\n\n# "+t(lang,"todoNoteHeading")+"\n");
    this.projects.recordSavedRelated("todo",id,[],v.pb_related_notes);
    this.invalidate(path);
    return readTodo(path,fm);
  }
  async update(expected,input){
    return this.withWrite(expected,async()=>{
      const v=todoValues({...expected,...input});await this.validateOwner(v,expected.owner_id);
      const paths=[],f=await this.assertWritable(expected,paths);
      let prevNotes=[];
      await this.app.fileManager.processFrontMatter(f,fm=>{
        const current=readTodo(f.path,fm);
        if(JSON.stringify(this.todoFiles().map(x=>x.path).sort())!==JSON.stringify(paths))throw pbError("errTodoFolderUpdated");
        if(!sameTodoVersion(current,expected))throw pbError("errTodoUpdated");
        prevNotes=Array.isArray(fm.pb_related_notes)?fm.pb_related_notes.slice():[];
        Object.assign(fm,todoWriteValues(v,fm),{updated_at:new Date().toISOString()});
      });
      this.projects.recordSavedRelated("todo",expected.id,prevNotes,v.pb_related_notes);
      this.invalidate(f.path);
    });
  }
}
// A rename event is an ordered, case-sensitive path transformation, never a
// basename search. Apply the complete sequence before removing new duplicates.
function renamedPath(path,events){
  for(const e of events)if(path===e.oldPath||e.folder&&path.startsWith(e.oldPath+"/"))path=e.newPath+path.slice(e.oldPath.length);
  return path;
}
function renamedPathAfter(path,events,minSeq=0){
  for(const e of events){
    if(minSeq&&(e.seq||0)<=minSeq)continue;
    if(path===e.oldPath||e.folder&&path.startsWith(e.oldPath+"/"))path=e.newPath+path.slice(e.oldPath.length);
  }
  return path;
}
function relatedRenamePatch(fm,events,saved=null){
  const patch={};
  if(Array.isArray(fm.pb_related_notes)){
    const mapped=fm.pb_related_notes.map(path=>renamedPathAfter(path,events,saved?.notes.get(path)||0));
    if(mapped.some((path,i)=>path!==fm.pb_related_notes[i]))patch.pb_related_notes=relatedNotes([...new Set(mapped)]);
  }
  if(typeof fm.pb_related_folder==="string"&&fm.pb_related_folder){
    const minSeq=saved?.folder?.path===fm.pb_related_folder?saved.folder.seq:0;
    const path=renamedPathAfter(fm.pb_related_folder,events,minSeq);
    if(path!==fm.pb_related_folder)patch.pb_related_folder=cleanPath(path);
  }
  return patch;
}
// Locate only root JSON property value spans (JSON is also valid YAML). This
// preserves unrelated whitespace, comments outside the header and note body.
function jsonValueSpans(header){
  JSON.parse(header);
  const spans=new Map();let i=0;
  const ws=()=>{while(/\s/.test(header[i]||"")&&i<header.length)i++;};
  const quoted=()=>{const m=/^"(?:[^"\\]|\\[\s\S])*"/.exec(header.slice(i));if(!m)throw Error("JSON key");i+=m[0].length;return JSON.parse(m[0]);};
  ws();if(header[i++]!=="{")throw Error("JSON object");
  ws();
  while(header[i]!=="}"){
    const keyFrom=i,key=quoted();ws();if(header[i++]!==":")throw Error("JSON colon");ws();const from=i;
    let depth=0,quote=false,escape=false;
    for(;i<header.length;i++){
      const c=header[i];
      if(quote){if(escape)escape=false;else if(c==="\\")escape=true;else if(c==='"')quote=false;continue;}
      if(c==='"'){quote=true;continue;}
      if(c==="["||c==="{"){depth++;continue;}
      if(c==="]"||c==="}"){if(!depth)break;depth--;continue;}
      if(c===","&&!depth)break;
    }
    let to=i;while(to>from&&/\s/.test(header[to-1]))to--;
    if(spans.has(key))throw Error("duplicate key");
    spans.set(key,{keyFrom,from,to});
    if(header[i]===","){i++;ws();continue;}if(header[i]!=="}")throw Error("JSON value");break;
  }
  return spans;
}
// For block YAML, edit only explicitly addressed root scalar/sequence fields.
// Uncertain constructs (multiline folded values, aliases affecting other keys,
// ambiguous indentation) are not rewritten. Parsing again validates the whole
// document with every other field unchanged before any write is attempted.
function yamlValueEdits(header,key,value){
  const lines=Array.from(header.matchAll(/[^\r\n]*(?:\r?\n|$)/g)).filter(m=>m[0].length).map(m=>({from:m.index,raw:m[0],text:m[0].replace(/\r?\n$/,"")}));
  const significant=lines.filter(l=>l.text.trim()&&!/^\s*#/.test(l.text));
  const indent=Math.min(...significant.map(l=>l.text.match(/^ */)[0].length));
  const prefix=" ".repeat(indent),pattern=new RegExp("^"+prefix+"(?:"+key+'|"'+key+'"|\''+key+"')[ \\t]*:");
  const indices=lines.map((l,i)=>pattern.test(l.text)?i:-1).filter(i=>i>=0);
  if(indices.length!==1)throw Error("ambiguous YAML key");
  const index=indices[0],line=lines[index],at=pattern.exec(line.text)[0].length,rest=line.text.slice(at);
  // Find comments only outside quoted strings. Retain the target key's
  // trailing comment, as well as untouched standalone comments/blank lines.
  let quote="",comment=-1,escaped=false;
  for(let i=0;i<rest.length;i++){
    const c=rest[i];
    if(quote==='"'){if(escaped)escaped=false;else if(c==="\\")escaped=true;else if(c==='"')quote="";continue;}
    if(quote==="'"){if(c==="'"&&rest[i+1]==="'"){i++;continue;}if(c==="'")quote="";continue;}
    if(c==='"'||c==="'"){quote=c;continue;}
    if(c==="#"&&(i===0||/\s/.test(rest[i-1]))){comment=i;break;}
  }
  const part=comment<0?rest:rest.slice(0,comment),inline=part.trim();
  if(/^[|>]/.test(inline))throw Error("multiline YAML value");
  const suffix=comment<0?"":(part.match(/[ \t]*$/)[0]||" ")+rest.slice(comment);
  const edits=[{from:line.from+at,to:line.from+line.text.length,text:" "+JSON.stringify(value)+suffix}];
  for(let j=index+1;j<lines.length;j++){
    const l=lines[j],body=l.text;
    if(!body.trim()||/^\s*#/.test(body))continue;
    const spaces=body.match(/^ */)[0].length;
    if(spaces<=indent&&!body.slice(indent).startsWith("- "))break;
    if(!inline&&Array.isArray(value)&&spaces>=indent&&/^\s*-[ \t]+\S/.test(body)){
      if(/\s#/.test(body))throw Error("YAML sequence comment");
      edits.push({from:l.from,to:l.from+l.raw.length,text:""});continue;
    }
    throw Error("ambiguous YAML continuation");
  }
  return edits;
}
function replaceRelatedFields(raw,fm,patch){
  const match=/^(\uFEFF?---[ \t]*\r?\n)([\s\S]*?)(^---[ \t]*(?:\r?\n|$))/m.exec(raw);
  if(!match||match.index!==0)throw Error("frontmatter boundaries");
  const header=match[2],offset=match[1].length;
  let spans=null;
  // If this is a JSON object, never fall back to line-based YAML on ambiguity.
  if(header.trimStart().startsWith("{"))spans=jsonValueSpans(header);
  const edits=[];
  for(const [key,value] of Object.entries(patch)){
    if(!Object.prototype.hasOwnProperty.call(fm,key))throw Error("missing field");
    if(spans){const span=spans.get(key);if(!span)throw Error("missing JSON key");edits.push({from:span.from,to:span.to,text:JSON.stringify(value)});}
    else edits.push(...yamlValueEdits(header,key,value));
  }
  let result=raw,last=header.length;
  for(const edit of edits.sort((a,b)=>b.from-a.from)){
    if(edit.to>last||edit.from<0||edit.to<edit.from)throw Error("overlapping edit");
    result=result.slice(0,offset+edit.from)+edit.text+result.slice(offset+edit.to);
    last=edit.from;
  }
  const parsed=parseFrontmatter(result);
  if(JSON.stringify(parsed)!==JSON.stringify({...fm,...patch}))throw Error("unexpected YAML change");
  return result;
}
// Insert, update, or remove pb_board_order without disturbing any other field,
// comment, whitespace, or note body. Refuses to write on any uncertain YAML.
function replaceBoardOrderField(raw,fm,nextValue){
  const hasKey=Object.prototype.hasOwnProperty.call(fm,"pb_board_order");
  if(nextValue===null&&!hasKey)return raw;
  const match=/^(\uFEFF?---[ \t]*\r?\n)([\s\S]*?)(^---[ \t]*(?:\r?\n|$))/m.exec(raw);
  if(!match||match.index!==0)throw Error("frontmatter boundaries");
  const header=match[2],offset=match[1].length,body=raw.slice(match[0].length);
  const edits=[];
  if(header.trimStart().startsWith("{")){
    const spans=jsonValueSpans(header);
    if(nextValue===null){
      const span=spans.get("pb_board_order");if(!span)throw Error("missing JSON key");
      let after=span.to;while(after<header.length&&/\s/.test(header[after]))after++;
      if(header[after]===","){
        let end=after+1;while(end<header.length&&/[ \t]/.test(header[end]))end++;
        edits.push({from:span.keyFrom,to:end,text:""});
      }else{
        let before=span.keyFrom-1;while(before>=0&&/\s/.test(header[before]))before--;
        if(before>=0&&header[before]===",")edits.push({from:before,to:span.to,text:""});
        else edits.push({from:span.keyFrom,to:span.to,text:""});
      }
    }else if(hasKey){
      const span=spans.get("pb_board_order");if(!span)throw Error("missing JSON key");
      edits.push({from:span.from,to:span.to,text:JSON.stringify(nextValue)});
    }else{
      const close=header.lastIndexOf("}");if(close<0)throw Error("JSON object");
      edits.push({from:close,to:close,text:(spans.size?",":"")+JSON.stringify("pb_board_order")+":"+JSON.stringify(nextValue)});
    }
  }else{
    const lines=Array.from(header.matchAll(/[^\r\n]*(?:\r?\n|$)/g)).filter(m=>m[0].length).map(m=>({from:m.index,raw:m[0],text:m[0].replace(/\r?\n$/,"")}));
    const significant=lines.filter(l=>l.text.trim()&&!/^\s*#/.test(l.text));
    if(!significant.length||significant.some(l=>l.text.startsWith("\t")))throw Error("ambiguous YAML indent");
    const indent=Math.min(...significant.map(l=>l.text.match(/^ */)[0].length));
    if(nextValue===null){
      const prefix=" ".repeat(indent),pattern=new RegExp("^"+prefix+'(?:pb_board_order|"pb_board_order"|\'pb_board_order\')[ \\t]*:');
      const indices=lines.map((l,i)=>pattern.test(l.text)?i:-1).filter(i=>i>=0);
      if(indices.length!==1)throw Error("ambiguous YAML key");
      const index=indices[0],line=lines[index],at=pattern.exec(line.text)[0].length,rest=line.text.slice(at);
      let quote="",comment=-1,escaped=false;
      for(let i=0;i<rest.length;i++){
        const c=rest[i];
        if(quote==='"'){if(escaped)escaped=false;else if(c==="\\")escaped=true;else if(c==='"')quote="";continue;}
        if(quote==="'"){if(c==="'"&&rest[i+1]==="'"){i++;continue;}if(c==="'")quote="";continue;}
        if(c==='"'||c==="'"){quote=c;continue;}
        if(c==="#"&&(i===0||/\s/.test(rest[i-1]))){comment=i;break;}
      }
      if(comment>=0)throw Error("YAML comment on removed key");
      if(/^[|>]/.test(rest.trim()))throw Error("multiline YAML value");
      for(let j=index+1;j<lines.length;j++){
        const l=lines[j].text;if(!l.trim()||/^\s*#/.test(l))continue;
        const spaces=l.match(/^ */)[0].length;
        if(spaces<=indent&&!l.slice(indent).startsWith("- "))break;
        throw Error("ambiguous YAML continuation");
      }
      edits.push({from:line.from,to:line.from+line.raw.length,text:""});
    }else if(hasKey){
      edits.push(...yamlValueEdits(header,"pb_board_order",nextValue));
    }else{
      if(lines.some(l=>/^\s*\.\.\.[ \t]*$/.test(l.text)))throw Error("YAML document end");
      if(header.length&&!header.endsWith("\n"))throw Error("frontmatter newline");
      const eol=match[1].includes("\r\n")?"\r\n":"\n";
      edits.push({from:header.length,to:header.length,text:" ".repeat(indent)+"pb_board_order: "+JSON.stringify(nextValue)+eol});
    }
  }
  let result=raw,last=header.length;
  for(const edit of edits.sort((a,b)=>b.from-a.from)){
    if(edit.to>last||edit.from<0||edit.to<edit.from)throw Error("overlapping edit");
    result=result.slice(0,offset+edit.from)+edit.text+result.slice(offset+edit.to);
    last=edit.from;
  }
  const afterMatch=/^(\uFEFF?---[ \t]*\r?\n)([\s\S]*?)(^---[ \t]*(?:\r?\n|$))/m.exec(result);
  if(!afterMatch||afterMatch.index!==0||result.slice(afterMatch[0].length)!==body)throw Error("unexpected body change");
  const expected={...fm};
  if(nextValue===null)delete expected.pb_board_order;else expected.pb_board_order=nextValue;
  const parsed=parseFrontmatter(result);
  if(JSON.stringify(parsed)!==JSON.stringify(expected))throw Error("unexpected YAML change");
  return result;
}
// 0.19.0: Vault-synced category colors stored in Project Board Settings/Category Colors.md.
const SETTINGS_FOLDER="Project Board Settings";
const CATEGORY_COLORS_PATH=SETTINGS_FOLDER+"/Category Colors.md";
const CATEGORY_COLORS_MARKER="project-board-category-colors-v1";
const CATEGORY_COLOR_KEYS=["red","orange","yellow","green","teal","blue","purple","pink"];
const CATEGORY_COLOR_SET=new Set(CATEGORY_COLOR_KEYS);
function isSettingsScope(path){return !!path&&(path===SETTINGS_FOLDER||path.startsWith(SETTINGS_FOLDER+"/"));}
function normalizeCategoryKey(raw){return typeof raw==="string"?raw.trim():"";}
function categoryColorOptions(lang="zh"){
  return [
    ["",t(lang,"colorNone")],
    ["red",t(lang,"colorRed")],
    ["orange",t(lang,"colorOrange")],
    ["yellow",t(lang,"colorYellow")],
    ["green",t(lang,"colorGreen")],
    ["teal",t(lang,"colorTeal")],
    ["blue",t(lang,"colorBlue")],
    ["purple",t(lang,"colorPurple")],
    ["pink",t(lang,"colorPink")]
  ];
}
function parseCategoryColorEntries(rawList){
  const map=new Map();
  if(!Array.isArray(rawList))return map;
  for(const item of rawList){
    if(!item||typeof item!=="object"||Array.isArray(item))continue;
    const cat=normalizeCategoryKey(item.category);
    if(!cat||cat.length>60||/[\r\n]/.test(cat))continue;
    if(typeof item.color!=="string"||!CATEGORY_COLOR_SET.has(item.color))continue;
    if(map.has(cat))continue;
    map.set(cat,item.color);
  }
  return map;
}
function mergeCategoryColorEntries(rawList,category,nextColor){
  const cat=normalizeCategoryKey(category);
  const src=Array.isArray(rawList)?rawList:[];
  const matches=item=>!!item&&typeof item==="object"&&!Array.isArray(item)&&typeof item.category==="string"&&item.category.trim()===cat;
  if(!nextColor)return src.filter(item=>!matches(item));
  const out=[];let placed=false;
  for(const item of src){
    if(matches(item)){
      if(!placed){out.push({category:cat,color:nextColor});placed=true;}
    }else out.push(item);
  }
  if(!placed)out.push({category:cat,color:nextColor});
  return out;
}
function hasUnquotedYamlComment(s){
  let quote="",escaped=false;
  for(let i=0;i<s.length;i++){
    const c=s[i];
    if(quote==='"'){if(escaped)escaped=false;else if(c==="\\")escaped=true;else if(c==='"')quote="";continue;}
    if(quote==="'"){if(c==="'"&&s[i+1]==="'"){i++;continue;}if(c==="'")quote="";continue;}
    if(c==='"'||c==="'"){quote=c;continue;}
    if(c==="#"&&(i===0||/\s/.test(s[i-1])))return true;
  }
  return false;
}
// Partially replace or insert pb_category_colors in YAML or JSON frontmatter while
// preserving unrelated fields, comments, whitespace, CRLF, and the note body verbatim.
function replaceCategoryColorsField(raw,fm,nextList){
  const hasKey=Object.prototype.hasOwnProperty.call(fm,"pb_category_colors");
  const match=/^(\uFEFF?---[ \t]*\r?\n)([\s\S]*?)(^---[ \t]*(?:\r?\n|$))/m.exec(raw);
  if(!match||match.index!==0)throw Error("frontmatter boundaries");
  const header=match[2],offset=match[1].length,body=raw.slice(match[0].length);
  const eol=match[1].includes("\r\n")?"\r\n":"\n";
  const edits=[];
  if(header.trimStart().startsWith("{")){
    const spans=jsonValueSpans(header);
    if(hasKey){
      const span=spans.get("pb_category_colors");if(!span)throw Error("missing JSON key");
      edits.push({from:span.from,to:span.to,text:JSON.stringify(nextList)});
    }else{
      const close=header.lastIndexOf("}");if(close<0)throw Error("JSON object");
      edits.push({from:close,to:close,text:(spans.size?",":"")+JSON.stringify("pb_category_colors")+":"+JSON.stringify(nextList)});
    }
  }else{
    const lines=Array.from(header.matchAll(/[^\r\n]*(?:\r?\n|$)/g)).filter(m=>m[0].length).map(m=>({from:m.index,raw:m[0],text:m[0].replace(/\r?\n$/,"")}));
    const significant=lines.filter(l=>l.text.trim()&&!/^\s*#/.test(l.text));
    if(!significant.length||significant.some(l=>l.text.startsWith("\t")))throw Error("ambiguous YAML indent");
    const indent=Math.min(...significant.map(l=>l.text.match(/^ */)[0].length));
    const formatBlock=(items,suffix)=>{
      if(!items.length)return " []"+suffix;
      const pad=" ".repeat(indent+2),pad2=" ".repeat(indent+4);
      const rows=items.map(item=>{
        if(item&&typeof item==="object"&&!Array.isArray(item)&&typeof item.category==="string"&&typeof item.color==="string"){
          const keys=Object.keys(item);
          if(keys.length===2){
            const colorText=/^[a-z]+$/.test(item.color)?item.color:JSON.stringify(item.color);
            if(keys[0]==="category"&&keys[1]==="color")return pad+"- category: "+JSON.stringify(item.category)+eol+pad2+"color: "+colorText;
            if(keys[0]==="color"&&keys[1]==="category")return pad+"- color: "+colorText+eol+pad2+"category: "+JSON.stringify(item.category);
          }
        }
        return pad+"- "+JSON.stringify(item);
      });
      return suffix+eol+rows.join(eol);
    };
    if(!hasKey){
      if(lines.some(l=>/^\s*\.\.\.[ \t]*$/.test(l.text)))throw Error("YAML document end");
      if(header.length&&!header.endsWith("\n"))throw Error("frontmatter newline");
      edits.push({from:header.length,to:header.length,text:" ".repeat(indent)+"pb_category_colors:"+formatBlock(nextList,"")+eol});
    }else{
      const prefix=" ".repeat(indent),pattern=new RegExp("^"+prefix+'(?:pb_category_colors|"pb_category_colors"|\'pb_category_colors\')[ \\t]*:');
      const indices=lines.map((l,i)=>pattern.test(l.text)?i:-1).filter(i=>i>=0);
      if(indices.length!==1)throw Error("ambiguous YAML key");
      const index=indices[0],line=lines[index],at=pattern.exec(line.text)[0].length,rest=line.text.slice(at);
      let quote="",comment=-1,escaped=false;
      for(let i=0;i<rest.length;i++){
        const c=rest[i];
        if(quote==='"'){if(escaped)escaped=false;else if(c==="\\")escaped=true;else if(c==='"')quote="";continue;}
        if(quote==="'"){if(c==="'"&&rest[i+1]==="'"){i++;continue;}if(c==="'")quote="";continue;}
        if(c==='"'||c==="'"){quote=c;continue;}
        if(c==="#"&&(i===0||/\s/.test(rest[i-1]))){comment=i;break;}
      }
      const part=comment<0?rest:rest.slice(0,comment),inline=part.trim();
      if(/^[|>]/.test(inline))throw Error("multiline YAML value");
      const suffix=comment<0?"":(part.match(/[ \t]*$/)[0]||" ")+rest.slice(comment);
      let lastChild=index,sawInnerComment=false;
      for(let j=index+1;j<lines.length;j++){
        const text=lines[j].text;
        if(!text.trim())continue;
        if(/^\s*#/.test(text)){sawInnerComment=true;continue;}
        if(text.startsWith("\t"))throw Error("ambiguous YAML continuation");
        const spaces=text.match(/^ */)[0].length;
        if(spaces<indent)break;
        if(spaces===indent&&!text.slice(indent).startsWith("-"))break;
        if(sawInnerComment||hasUnquotedYamlComment(text))throw Error("YAML comment inside category colors");
        lastChild=j;
      }
      const endPos=lines[lastChild].from+lines[lastChild].text.length;
      edits.push({from:line.from+at,to:endPos,text:formatBlock(nextList,suffix)});
    }
  }
  let result=raw,last=header.length;
  for(const edit of edits.sort((a,b)=>b.from-a.from)){
    if(edit.to>last||edit.from<0||edit.to<edit.from)throw Error("overlapping edit");
    result=result.slice(0,offset+edit.from)+edit.text+result.slice(offset+edit.to);
    last=edit.from;
  }
  const afterMatch=/^(\uFEFF?---[ \t]*\r?\n)([\s\S]*?)(^---[ \t]*(?:\r?\n|$))/m.exec(result);
  if(!afterMatch||afterMatch.index!==0||result.slice(afterMatch[0].length)!==body)throw Error("unexpected body change");
  const parsed=parseFrontmatter(result);
  const expected={...fm,pb_category_colors:nextList};
  if(JSON.stringify(parsed)!==JSON.stringify(expected))throw Error("unexpected YAML change");
  return result;
}
class CategoryColorsStore{
  constructor(app,projects){this.app=app;this.projects=projects;this.cache=new Map();this.cacheGen=new Map();this.clearGen=0;}
  invalidate(...paths){
    for(const p of paths){
      if(!p)continue;
      if(p===SETTINGS_FOLDER){this.clearCache();return;}
      this.cache.delete(p);
      this.cacheGen.set(p,(this.cacheGen.get(p)||0)+1);
      const prefix=p+"/";
      for(const key of [...this.cache.keys()])if(key.startsWith(prefix)){this.cache.delete(key);this.cacheGen.set(key,(this.cacheGen.get(key)||0)+1);}
    }
  }
  clearCache(){this.cache.clear();this.clearGen++;}
  settingsMarkdownFiles(){
    if(typeof this.app.vault?.getMarkdownFiles!=="function")return [];
    return this.app.vault.getMarkdownFiles().filter(f=>f.path.startsWith(SETTINGS_FOLDER+"/")&&f.path.endsWith(".md")).sort((a,b)=>a.path.localeCompare(b.path));
  }
  async readEntry(file,fresh=false){
    const key=file.path,stat=fileStatKey(file),gen=this.cacheGen.get(key)||0,cgen=this.clearGen;
    if(!fresh&&stat){
      const hit=this.cache.get(key);
      if(hit&&hit.stat===stat&&hit.gen===gen&&hit.cgen===cgen)return hit;
    }
    let raw;
    try{raw=await this.app.vault.read(file);}
    catch(_){return {unreadable:true,path:key};}
    let fm=null,parseErr=null;
    try{fm=parseFrontmatter(raw);}
    catch(e){parseErr=e;}
    const hasMarker=!!fm&&typeof fm==="object"&&!Array.isArray(fm)&&fm.pb_managed===CATEGORY_COLORS_MARKER;
    const suspectMarker=!hasMarker&&typeof raw==="string"&&raw.includes(CATEGORY_COLORS_MARKER);
    const entry={unreadable:false,path:key,raw,fm,parseErr,hasMarker,suspectMarker,stat,gen,cgen};
    const afterStat=fileStatKey(file);
    if(stat&&afterStat===stat&&(this.cacheGen.get(key)||0)===gen&&this.clearGen===cgen&&this.app.vault.getAbstractFileByPath(key)===file){
      this.cache.set(key,entry);
    }
    return entry;
  }
  async inspect({fresh=false}={}){
    if(typeof this.app.vault?.getAbstractFileByPath!=="function"){
      return {exists:false,colors:new Map(),rawList:[],file:null,raw:"",fm:null,error:null,writeError:null,conflicts:[]};
    }
    const folderNode=this.app.vault.getAbstractFileByPath(SETTINGS_FOLDER);
    if(folderNode&&!(folderNode instanceof TFolder)){
      const err=pbError("errCategoryColorsOccupied",{path:SETTINGS_FOLDER});
      return {exists:false,colors:new Map(),rawList:[],file:null,raw:"",fm:null,error:err,writeError:err,conflicts:[]};
    }
    const fixedNode=this.app.vault.getAbstractFileByPath(CATEGORY_COLORS_PATH);
    const peers=this.settingsMarkdownFiles().filter(f=>f.path!==CATEGORY_COLORS_PATH);
    const peerEntries=await mapLimit(peers,8,f=>this.readEntry(f,fresh));
    const conflictPeers=[],unreadablePeers=[];
    for(const e of peerEntries){
      if(e.unreadable)unreadablePeers.push(e.path);
      else if(e.hasMarker||e.suspectMarker)conflictPeers.push(e.path);
    }
    if(!fixedNode){
      const writeError=conflictPeers.length
        ?pbError("errCategoryColorsConflict",{paths:conflictPeers.slice().sort().join("\n")})
        :unreadablePeers.length?pbError("errCategoryColorsUnreadable",{path:unreadablePeers[0]}):null;
      return {exists:false,colors:new Map(),rawList:[],file:null,raw:"",fm:null,error:writeError,writeError,conflicts:conflictPeers};
    }
    if(!(fixedNode instanceof TFile)){
      const err=pbError("errCategoryColorsOccupied",{path:CATEGORY_COLORS_PATH});
      return {exists:false,colors:new Map(),rawList:[],file:null,raw:"",fm:null,error:err,writeError:err,conflicts:conflictPeers};
    }
    const entry=await this.readEntry(fixedNode,fresh);
    if(entry.unreadable){
      const err=pbError("errCategoryColorsUnreadable",{path:CATEGORY_COLORS_PATH});
      return {exists:true,colors:new Map(),rawList:[],file:fixedNode,raw:"",fm:null,error:err,writeError:err,conflicts:conflictPeers};
    }
    if(entry.parseErr||!entry.fm||typeof entry.fm!=="object"||Array.isArray(entry.fm)){
      const err=pbError(entry.raw.trim()===""||entry.suspectMarker?"errCategoryColorsFormat":"errCategoryColorsOccupied",{path:CATEGORY_COLORS_PATH});
      return {exists:true,colors:new Map(),rawList:[],file:fixedNode,raw:entry.raw,fm:null,error:err,writeError:err,conflicts:conflictPeers};
    }
    if(entry.fm.pb_managed!==CATEGORY_COLORS_MARKER){
      const err=pbError("errCategoryColorsOccupied",{path:CATEGORY_COLORS_PATH});
      return {exists:true,colors:new Map(),rawList:[],file:fixedNode,raw:entry.raw,fm:entry.fm,error:err,writeError:err,conflicts:conflictPeers};
    }
    if(entry.fm.pb_category_colors!==undefined&&entry.fm.pb_category_colors!==null&&!Array.isArray(entry.fm.pb_category_colors)){
      const err=pbError("errCategoryColorsFormat",{path:CATEGORY_COLORS_PATH});
      return {exists:true,colors:new Map(),rawList:[],file:fixedNode,raw:entry.raw,fm:entry.fm,error:err,writeError:err,conflicts:conflictPeers};
    }
    const rawList=Array.isArray(entry.fm.pb_category_colors)?entry.fm.pb_category_colors:[];
    const colors=parseCategoryColorEntries(rawList);
    const writeError=conflictPeers.length
      ?pbError("errCategoryColorsConflict",{paths:[CATEGORY_COLORS_PATH,...conflictPeers].sort().join("\n")})
      :unreadablePeers.length?pbError("errCategoryColorsUnreadable",{path:unreadablePeers[0]}):null;
    return {exists:true,colors,rawList,file:fixedNode,raw:entry.raw,fm:entry.fm,error:null,writeError,conflicts:conflictPeers};
  }
  async load(){
    const res=await this.inspect({fresh:false});
    return {exists:res.exists,colors:new Map(res.colors),error:res.error,writeError:res.writeError,conflicts:res.conflicts.slice()};
  }
  async setColor(category,nextColor,expectedColor="",lang="zh"){
    const cat=normalizeCategoryKey(category);
    const next=nextColor==null?"":String(nextColor);
    const expected=expectedColor==null?"":String(expectedColor);
    if(!cat||cat.length>60||/[\r\n]/.test(cat)||(next!==""&&!CATEGORY_COLOR_SET.has(next)))throw pbError("errCategoryColorInvalid");
    return this.projects.writes.run(async()=>{
      const state=await this.inspect({fresh:true});
      if(state.writeError)throw state.writeError;
      const diskColor=state.colors.get(cat)||"";
      if(diskColor!==expected)throw pbError("errCategoryColorChanged");
      if(!state.exists){
        if(!next)return {changed:false,created:false};
        await this.projects.ensureFolder(SETTINGS_FOLDER);
        if(this.app.vault.getAbstractFileByPath(CATEGORY_COLORS_PATH))throw pbError("errCategoryColorChanged");
        const fm={pb_managed:CATEGORY_COLORS_MARKER,pb_category_colors:[{category:cat,color:next}]};
        const content="---\n"+stringifyYaml(fm).trimEnd()+"\n---\n\n"+t(lang,"categoryColorsNoteBody")+"\n";
        await this.app.vault.create(CATEGORY_COLORS_PATH,content);
        this.invalidate(CATEGORY_COLORS_PATH);
        return {changed:true,created:true};
      }
      const nextList=mergeCategoryColorEntries(state.rawList,cat,next);
      if(JSON.stringify(nextList)===JSON.stringify(state.rawList))return {changed:false,created:false};
      let nextRaw;
      try{nextRaw=replaceCategoryColorsField(state.raw,state.fm,nextList);}
      catch(_){throw pbError("errCategoryColorsUnsafe",{path:CATEGORY_COLORS_PATH});}
      await this.app.vault.process(state.file,data=>{
        if(data!==state.raw||state.file.path!==CATEGORY_COLORS_PATH||this.app.vault.getAbstractFileByPath(CATEGORY_COLORS_PATH)!==state.file)throw pbError("errCategoryColorChanged");
        return nextRaw;
      });
      this.invalidate(CATEGORY_COLORS_PATH);
      return {changed:true,created:false};
    });
  }
}
// A private, per-rename index built from direct disk reads, never the display
// cache. Restat and check event generations whenever the write queue is entered;
// reread changed entries only. No queue lock is held while scanning or waiting.
class RelatedRenameIndex{
  constructor(source,kind){Object.assign(this,{source,kind,storeRef:kind==="project"?source:source.projects,entries:new Map(),done:new Set(),retries:new Map(),skipped:new Map(),entriesGen:0,collected:null,collectedGen:-1});}
  files(){return this.kind==="project"?this.source.projectFiles():this.source.todoFiles();}
  stamp(file){return file.path+"\0"+fileStatKey(file)+"\0"+(this.source.cacheGen.get(file.path)||0)+"\0"+this.source.clearGen;}
  current(file,entry){return !!entry&&entry.stamp===this.stamp(file)&&this.source.app.vault.getAbstractFileByPath(file.path)===file;}
  stable(){
    const files=this.files();
    return files.length===this.entries.size&&files.every(f=>this.current(f,this.entries.get(f)));
  }
  async refresh(){
    const files=this.files(),live=new Set(files);
    let changed=false;
    for(const f of this.entries.keys())if(!live.has(f)){this.entries.delete(f);changed=true;}
    const stale=files.filter(f=>!this.current(f,this.entries.get(f)));
    if(stale.length)changed=true;
    await mapLimit(stale,READ_CONCURRENCY,async file=>{
      const path=file.path,stamp=this.stamp(file);let raw,entry,fm=null,fmOk=false;
      try{
        raw=await this.source.app.vault.read(file);
        entry=this.source.parseEntry(file,raw);
        if(entry.kind==="invalid"){try{fm=parseFrontmatter(raw);fmOk=!!(fm&&typeof fm==="object");}catch(_){}}
      }
      catch(_){
        // Same managed-location boundary as ProjectStore.readEntry.
        const parts=path.split("/"),managed=this.kind==="todo"||parts.length===2&&ID_PATTERN.test(file.basename)||parts.length===3||parts.length===4&&parts[2]==="Tasks";
        entry=managed?{kind:"unreadable",path}:{kind:"ignored"};
      }
      this.entries.set(file,{stamp,raw,entry,fm,fmOk,affKey:"",affVal:false});
    });
    if(changed)this.entriesGen++;
    return this.stable();
  }
  // Invalid and duplicate copies are reported only when their own reference
  // matches. Ordinary notes without managed fields are not rename candidates.
  affected(value,events){
    if(value.raw===undefined)return value.entry.kind==="unreadable";
    if(!["record","invalid"].includes(value.entry.kind))return false;
    const saved=value.entry.kind==="record"?this.storeRef.savedRelatedFor(this.kind,value.entry.record.id):null;
    const key=events.length+":"+(saved?this.storeRef.savedRelatedRev:0);
    if(value.affKey===key)return value.affVal;
    let hit=false;
    if(value.entry.kind==="record"){
      const rec=value.entry.record;
      const notes=rec.pb_related_notes||[],folder=rec.pb_related_folder||"";
      hit=notes.some(path=>renamedPathAfter(path,events,saved?.notes.get(path)||0)!==path)
        ||(!!folder&&renamedPathAfter(folder,events,saved?.folder?.path===folder?saved.folder.seq:0)!==folder);
    }else if(value.fmOk){
      const fm=value.fm;
      const notes=Array.isArray(fm.pb_related_notes)?fm.pb_related_notes:[fm.pb_related_notes];
      hit=notes.some(path=>typeof path==="string"&&renamedPathAfter(path,events,0)!==path)
        ||(typeof fm.pb_related_folder==="string"&&renamedPathAfter(fm.pb_related_folder,events,0)!==fm.pb_related_folder);
    }else{
      // Malformed YAML: check only the header and exact path boundaries, not
      // ordinary body text or a similarly named file. Uncertain candidate => skip.
      const header=projectHeader(value.raw);
      if(/pb_related_(?:notes|folder)/.test(header)){
        hit=events.some(e=>{
          let i=-1;
          while((i=header.indexOf(e.oldPath,i+1))!==-1){
            const before=header[i-1]||"",after=header[i+e.oldPath.length]||"";
            if((!before||/[\s"'[,:]/.test(before))&&(!after||/[\s"',\]#}]/.test(after)||e.folder&&after==="/"))return true;
          }
          return false;
        });
      }
    }
    value.affKey=key;value.affVal=hit;
    return hit;
  }
  collectState(){
    if(this.collected&&this.collectedGen===this.entriesGen)return this.collected;
    const all=this.source.collectEntries([...this.entries.values()].map(x=>x.entry),{sort:false});
    const records=this.kind==="project"?all.projects.flatMap(p=>[p,...p.tasks]):all.items;
    this.collected={byPath:new Map(records.map(r=>[r.path,r])),unknown:all.issues.some(x=>x.reason==="unreadable")};
    this.collectedGen=this.entriesGen;
    return this.collected;
  }
  candidates(events){
    let state=null;
    for(const [file,value] of this.entries){
      if(this.done.has(file)||!this.affected(value,events))continue;
      if(!state)state=this.collectState();
      const record=state.byPath.get(file.path);
      if(!record||state.unknown||conflictError(record)){this.skipped.set(file,file.path);this.done.add(file);continue;}
      return {file,value,record};
    }
    return null;
  }
}
async function updateRenamedLinks(plugin,events){
  const {app,store,todoStore}=plugin,indices=[new RelatedRenameIndex(store,"project"),new RelatedRenameIndex(todoStore,"todo")];
  const stopped=()=>plugin.unloaded||plugin.store!==store;
  // Accumulate all events during the initial read. Once writes start, later
  // events form the next ordered batch; completed notes never replay swaps.
  let sealed=false;
  const seal=()=>{if(!sealed){sealed=true;if(plugin.relatedRenameBatch===events)plugin.relatedRenameBatch=[];}};
  let stalls=0;
  while(!stopped()){
    const eventCount=events.length;let complete=true,progress=false;
    for(const index of indices){
      if(stopped())break;
      if(!await index.refresh()){complete=false;continue;}
      const writeOne=async()=>{
        if(stopped())return "done";
        if(!index.stable())return "retry";
        const candidate=index.candidates(events);
        if(!candidate)return "done";
        seal();
        const {file,value,record}=candidate,path=file.path;
        let raw;
        const retry=()=>({relatedRetry:true});
        const race=()=>({relatedRace:true});
        try{
          raw=await app.vault.read(file);
          if(!index.stable()||file.path!==path)throw race();
          if(raw!==value.raw)throw retry();
          const fm=parseFrontmatter(raw),current=index.kind==="project"?readRecord(path,fm):readTodo(path,fm);
          if(!(index.kind==="project"?sameVersion:sameTodoVersion)(current,record))throw retry();
          if(Object.prototype.hasOwnProperty.call(fm,"pb_related_folder")&&typeof fm.pb_related_folder!=="string")throw Error("invalid folder");
          const saved=store.savedRelatedFor(index.kind,record.id);
          const patch=relatedRenamePatch(fm,events,saved);
          if(Object.keys(patch).length){
            const next=replaceRelatedFields(raw,fm,patch);
            if(next!==raw){
              await app.vault.process(file,data=>{
                if(stopped())throw Error("unloaded");
                if(data!==raw)throw retry();
                if(file.path!==path||app.vault.getAbstractFileByPath(path)!==file||!index.stable())throw race();
                return next;
              });
            }
          }
          index.done.add(file);return "progress";
        }catch(e){
          if(e?.relatedRetry){
            const n=(index.retries.get(file)||0)+1;index.retries.set(file,n);
            if(n<3)return "retry";
          }else if(e?.relatedRace)return "retry";
          index.skipped.set(file,file.path);index.done.add(file);return "progress";
        }finally{
          // Invalidate the private snapshot even if the host omitted a modify
          // event or the write failed. Next validation rereads it from disk.
          index.entries.delete(file);index.entriesGen++;index.source.invalidate(file.path);
        }
      };
      const result=await store.writes.run(async()=>{
        const lease=store.writes.tail;let progressed=false;
        // Small bounded bursts avoid a queue handoff for every file on large
        // vaults. Yield immediately to any waiting user operation or race.
        for(let i=0;i<4;i++){
          const state=await writeOne();
          if(state!=="progress")return progressed?"progress":state;
          progressed=true;
          if(i===3||store.writes.tail!==lease)break;
          const files=index.files(),missing=files.filter(f=>!index.current(f,index.entries.get(f)));
          if(missing.length!==1||index.entries.size!==files.length-1)break;
          if(!await index.refresh()||store.writes.tail!==lease)break;
        }
        return "progress";
      });
      if(result!=="done")complete=false;
      if(result==="progress")progress=true;
    }
    // If another scope sealed later, or changed while the other one was
    // checked, inspect it again before completing this batch.
    if(complete&&eventCount===events.length&&indices.every(i=>i.stable()))break;
    if(progress)stalls=0;
    else if(++stalls>=4){stalls=0;if(!stopped())await new Promise(resolve=>setTimeout(resolve,25));}
  }
  const skipped=new Set();
  for(const index of indices)for(const [file,path] of index.skipped){
    // Report only actual affected/unreadable files at the end, not unrelated
    // duplicates or metadata that was removed by an external edit.
    const value=index.entries.get(file);
    if(value&&index.affected(value,events))skipped.add(file.path||path);
  }
  if(skipped.size&&!stopped())new Notice(t(plugin.lang(),"relatedRenameSkipped",{n:skipped.size,paths:[...skipped].sort().join("\n")}));
}
class TodoRenameModal extends Modal{
  constructor(app,store,items,onSaved){super(app);this.displayApp=app;Object.assign(this,{store,items,onSaved});}
  onOpen(){
    const root=this.contentEl,prefs=readDisplay(this.displayApp),lang=resolveLang(prefs.lang);
    root.empty();root.addClass("pb-modal");applyModalDisplay(this,prefs);
    root.createEl("h2",{text:t(lang,"todoRenameTitle")});
    root.createEl("p",{text:t(lang,this.items.length===1?"todoRenameIntroOne":"todoRenameIntroOther",{n:this.items.length})});
    const list=root.createEl("ul");
    for(const item of this.items.slice(0,50))list.createEl("li",{text:item.path.split("/").pop()+" → "+safeName(item.title,lang)+".md"});
    if(this.items.length>50)root.createEl("p",{cls:"pb-muted",text:t(lang,"todoRenameLimit")});
    const err=root.createEl("p",{cls:"pb-error",attr:{role:"alert"}});
    root.addClass("pb-has-footer");
    const actions=root.createDiv({cls:"pb-actions"});
    const cancel=actions.createEl("button",{text:t(lang,"cancel")}),go=actions.createEl("button",{text:t(lang,"confirmOrganizeBtn"),cls:"mod-cta"});
    cancel.addEventListener("click",()=>this.close());
    go.addEventListener("click",async()=>{
      if(go.disabled)return;
      go.disabled=cancel.disabled=true;
      const result=await this.store.renameManyToTitle(this.items,lang),done=result.done;
      const failed=result.failed.map(([item,e])=>t(lang,"todoRenameFailItem",{title:item.title,message:errText(e,lang)}));
      await this.onSaved();
      if(!failed.length){new Notice(t(lang,done===1?"todoRenameDoneOne":"todoRenameDoneOther",{n:done}));this.close();return;}
      err.textContent=t(lang,"todoRenamePartial",{done,failed:failed.length,details:failed.slice(0,5).join(t(lang,"todoRenameFailSep"))});cancel.disabled=false;
    });
  }
  onClose(){this.contentEl.empty();}
}
function owners(projects){return projects.flatMap(p=>[[p.id,p.title],...p.tasks.map(t=>[t.id,p.title+" / "+t.title])]);}
function ownerMap(projects){
  const map=new Map();
  for(const p of projects){
    map.set(p.id,p.title);
    for(const task of p.tasks)map.set(task.id,p.title+" / "+task.title);
  }
  return map;
}
// A parent's to-do scope includes its unarchived subtasks; a subtask or personal scope is itself only.
function todoScopeIds(projects,scope){const p=projects.find(p=>p.id===scope);return p?[p.id,...activeTasks(p).map(t=>t.id)]:[scope];}
function todoOwner(todo,projects,lang="zh",map=null){
  if(!todo.owner_id)return t(lang,"todoOwnerPersonal");
  const label=map?map.get(todo.owner_id):owners(projects).find(([id])=>id===todo.owner_id)?.[1];
  return label||t(lang,"todoOwnerMissing",{id:todo.owner_id});
}
function filterTodos(items,scope,filter,query=""){
  const today=localToday(), q=query.trim().toLowerCase();
  const scopeSet=scope==="all"?null:new Set([].concat(scope));
  return items.filter(t=>(!scopeSet||scopeSet.has(t.owner_id))&&(!q||[t.title,t.notes].some(s=>s.toLowerCase().includes(q)))&&
    (filter==="all"||filter==="done"&&t.done||!t.done&&(filter==="open"||filter==="today"&&t.due_date===today||filter==="overdue"&&t.due_date&&t.due_date<today||filter==="upcoming"&&t.due_date>today)));
}
// Both views derive their data from the current Vault snapshot, not from project filters.
function overview(projects,todos,today=localToday()){
  const parents=[],tasks=[],archived=new Set();
  for(const p of projects){
    if(p.pb_archived){
      archived.add(p.id);
      for(const task of p.tasks)archived.add(task.id);
    }else{
      parents.push(p);
      for(const task of p.tasks){
        if(task.pb_archived)archived.add(task.id);
        else tasks.push(task);
      }
    }
  }
  const available=todos.filter(t=>!archived.has(t.owner_id));
  const entries=[],milestoneEntries=[];
  const collectProject=p=>{
    if(p.status!=="done"){
      const due=effectiveDates(p).due;
      if(due)entries.push({type:"project",item:p,date:due});
    }
    for(const m of milestones(p))if(!m.done)milestoneEntries.push({type:"milestone",item:m,owner:p,date:m.date});
  };
  for(const p of parents)collectProject(p);
  for(const task of tasks)collectProject(task);
  for(const item of available)if(!item.done&&item.due_date)entries.push({type:"todo",item,date:item.due_date});
  for(const m of milestoneEntries)entries.push(m);
  entries.sort((a,b)=>a.date.localeCompare(b.date)||cmpZh(a.item.title,b.item.title));
  const end=dayText(dayIndex(today)+7);
  const overdue=[],due=[],upcoming=[],pinned=[],completed=[];
  let next=null;
  for(const e of entries){
    if(e.date<today)overdue.push(e);
    else{
      if(!next)next=e;
      if(e.date===today)due.push(e);
      else if(e.date<=end)upcoming.push(e);
    }
  }
  for(const item of available){
    if(item.done){
      if(item.pb_my_day===today||item.due_date===today)completed.push(item);
    }else if(item.pb_my_day===today&&(!item.due_date||item.due_date>today)){
      pinned.push(item);
    }
  }
  return {today,parents,tasks,available,overdue,due,upcoming,pinned,completed,next,
    average:parents.length?Math.round(parents.reduce((sum,p)=>sum+displayProgress(p),0)/parents.length):null};
}
// Text of the due-date reminder, from the same data as the overview page.
const REMIND_KEY="project-board-reminded-v1", REMIND_LINES=5;
function reminderEntry(e,projects,today,lang="zh"){
  const days=dayIndex(e.date)-dayIndex(today);
  const when=days<0?t(lang,-days===1?"reminderDaysOverdueOne":"reminderDaysOverdueOther",{n:-days}):days===0?t(lang,"reminderToday"):t(lang,days===1?"reminderDaysLeftOne":"reminderDaysLeftOther",{n:days});
  if(e.type==="milestone")return t(lang,"reminderEntryMilestone",{when,owner:e.owner.title,title:e.item.title});
  if(e.type==="todo")return t(lang,"reminderEntryTodo",{when,title:e.item.title});
  if(isTask(e.item))return t(lang,"reminderEntrySubtask",{when,owner:projects.find(p=>p.tasks.some(x=>x.id===e.item.id))?.title||"",title:e.item.title});
  return t(lang,"reminderEntryProject",{when,title:e.item.title});
}
function buildReminder(projects,todos,days,today=localToday(),lang="zh"){
  const d=overview(projects,todos,today),end=dayText(dayIndex(today)+days),soon=d.upcoming.filter(e=>e.date<=end),all=[...d.overdue,...d.due,...soon];
  const counts=[];
  if(d.overdue.length)counts.push(t(lang,"reminderCountOverdue",{n:d.overdue.length}));
  if(d.due.length)counts.push(t(lang,"reminderCountToday",{n:d.due.length}));
  if(soon.length)counts.push(t(lang,days===1?"reminderCountSoonOne":"reminderCountSoonOther",{days,n:soon.length}));
  const lines=all.slice(0,REMIND_LINES).map(e=>reminderEntry(e,projects,today,lang));
  if(all.length>REMIND_LINES){const extra=all.length-REMIND_LINES;lines.push(t(lang,extra===1?"reminderMoreOne":"reminderMoreOther",{n:extra}));}
  return {total:all.length,title:t(lang,"reminderTitle",{counts:counts.join(t(lang,"reminderCountSep"))}),lines};
}
class TodoModal extends Modal{
  constructor(app,store,projects,t,scope,onSaved,myDay=false){super(app);this.displayApp=app;Object.assign(this,{store,projects,t,scope,onSaved,myDay});}
  onOpen(){
    const root=this.contentEl,prefs=readDisplay(this.displayApp),lang=resolveLang(prefs.lang);
    root.empty();root.addClass("pb-modal");applyModalDisplay(this,prefs);
    root.createEl("h2",{text:t(lang,this.t?"todoModalEditTitle":"newTodo")});
    const title=field(root,t(lang,"fieldTodoTitle"),"input",{type:"text"});title.value=this.t?.title||"";
    const owner=field(root,t(lang,"fieldTodoOwner"),"select");addOption(owner,"",t(lang,"todoOwnerPersonal"));
    for(const [id,label] of owners(this.projects))addOption(owner,id,label);
    const selected=this.t?.owner_id??(this.scope==="all"?"":this.scope);
    if(selected&&!owners(this.projects).some(([id])=>id===selected))addOption(owner,selected,t(lang,"todoOwnerMissing",{id:selected}));
    owner.value=selected;
    const due=field(root,t(lang,"fieldTodoDue"),"input",{type:"date"});due.value=this.t?.due_date||"";
    const notes=field(root,t(lang,"fieldTodoNotes"),"textarea");notes.value=this.t?.notes||"";
    const notePicker=relatedNotePicker(root,this.store.app,lang,this.t?.pb_related_notes||[]);
    const panel=root.createDiv({cls:"pb-revision"});panel.hidden=true;
    const err=root.createEl("p",{cls:"pb-error"});
    root.addClass("pb-has-footer");
    const actions=root.createDiv({cls:"pb-actions"});
    const cancel=actions.createEl("button",{text:t(lang,"cancel")}),save=actions.createEl("button",{text:t(lang,"saveTodoBtn"),cls:"mod-cta"});
    this.closed=false;
    const readDraft=()=>({title:title.value,owner_id:owner.value,due_date:due.value,notes:notes.value,pb_related_notes:notePicker.get()});
    const snapshot=record=>({title:record.title,owner_id:record.owner_id,due_date:record.due_date,notes:record.notes,pb_related_notes:(record.pb_related_notes||[]).slice()});
    const recovery=this.t?revisionControls({panel,lang,base:snapshot(this.t),readDraft,readLatest:()=>this.store.latest(this.t),snapshot,
      apply:(values,latest)=>{
        this.t=latest;title.value=values.title;due.value=values.due_date;notes.value=values.notes;
        if(values.owner_id&&!(Array.from(owner.options||owner.children||[]).some(o=>(o.value||o.opts?.attr?.value)===values.owner_id)))addOption(owner,values.owner_id,t(lang,"todoOwnerMissing",{id:values.owner_id}));
        owner.value=values.owner_id;notePicker.set(values.pb_related_notes);
      },labels:{title:"fieldTodoTitle",owner_id:"fieldTodoOwner",due_date:"fieldTodoDue",notes:"fieldTodoNotes",pb_related_notes:"fieldSearchNotes"},save,cancel,msg:err,alive:()=>!this.closed}):null;
    cancel.addEventListener("click",()=>this.close());
    save.addEventListener("click",async()=>{
      if(save.disabled||this.closed||recovery?.blocked)return;
      save.disabled=cancel.disabled=true;try{
        const input=readDraft();
        if(this.t)await this.store.update(this.t,input);else await this.store.create({...input,pb_my_day:this.myDay?localToday():""},lang);
        if(!this.closed)this.close();await this.onSaved();
      }catch(e){if(!this.closed){if(!recovery?.failure(e))err.textContent=errText(e,lang);save.disabled=!!recovery?.blocked;cancel.disabled=false;}else new Notice(errText(e,lang));}
    });
  }
  onClose(){this.closed=true;this.contentEl.empty();}
}
// Offline PDF: raster pages avoid depending on installed PDF fonts or desktop-only APIs.
function encodePDF(images,w,h){
  const enc=new TextEncoder(),chunks=[],offsets=[0];let pos=0;
  const push=x=>{const bytes=typeof x==="string"?enc.encode(x):x;chunks.push(bytes);pos+=bytes.length;};
  const obj=(id,body)=>{offsets[id]=pos;push(id+" 0 obj\n");push(body);push("\nendobj\n");};
  const stream=(id,dict,bytes)=>{offsets[id]=pos;push(id+" 0 obj\n<< "+dict+" /Length "+bytes.length+" >>\nstream\n");push(bytes);push("\nendstream\nendobj\n");};
  push("%PDF-1.4\n");
  obj(1,"<< /Type /Catalog /Pages 2 0 R >>");
  obj(2,"<< /Type /Pages /Count "+images.length+" /Kids ["+images.map((_,i)=>(3+i*3)+" 0 R").join(" ")+"] >>");
  images.forEach((jpeg,i)=>{const page=3+i*3,img=page+1,content=page+2;
    obj(page,"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im "+img+" 0 R >> >> /Contents "+content+" 0 R >>");
    stream(img,"/Type /XObject /Subtype /Image /Width "+w+" /Height "+h+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode",jpeg);
    stream(content,"",enc.encode("q\n595.28 0 0 841.89 0 0 cm\n/Im Do\nQ\n"));
  });
  const xref=pos;push("xref\n0 "+offsets.length+"\n0000000000 65535 f \n");
  for(let i=1;i<offsets.length;i++)push(String(offsets[i]).padStart(10,"0")+" 00000 n \n");
  push("trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n");
  const result=new Uint8Array(pos);let at=0;for(const c of chunks){result.set(c,at);at+=c.length;}return result;
}
function renderPDF(title,rows,lang="zh"){
  const w=1190,h=1684,m=80,images=[];let canvas,ctx,y,page=0;
  const font=(size,bold=false)=>{ctx.font=(bold?"bold ":"")+size+"px -apple-system, BlinkMacSystemFont, 'PingFang TC', 'Noto Sans CJK TC', sans-serif";};
  const line=(s,size=30,bold=false,color="#26354a")=>{
    font(size,bold);ctx.fillStyle=color;ctx.fillText(s,m,y);y+=size+14;
  };
  const finish=()=>{font(22);ctx.fillStyle="#64748b";ctx.fillText(t(lang,"pdfFooter",{app:APP_NAME,page}),m,h-55);
    const raw=atob(canvas.toDataURL("image/jpeg",.92).split(",")[1]);images.push(Uint8Array.from(raw,c=>c.charCodeAt(0)));};
  const start=()=>{canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;ctx=canvas.getContext("2d");if(!ctx)throw pbError("errPdfCanvas");ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);ctx.textBaseline="top";page++;y=m;line(APP_NAME,25,true,"#426488");line(localToday(),23,false,"#64748b");};
  function wrap(s,size,bold){
    font(size,bold);const maxW=w-2*m,out=[];
    const breakLong=word=>{
      let cur="";
      for(const c of word){if(cur&&ctx.measureText(cur+c).width>maxW){out.push(cur);cur=c;}else cur+=c;}
      return cur;
    };
    for(const paragraph of String(s).split("\n")){
      if(!paragraph){out.push("");continue;}
      let cur="";
      // Wrap English words at spaces first, breaking long unspaced words/URLs by character; CJK wraps per character.
      const tokens=paragraph.match(/[ \t]+|[A-Za-z0-9_'".,:;!?()[\]{}\/\\@#$%^&*+=<>~`-]+|./gu)||[];
      for(const tok of tokens){
        if(/^[ \t]+$/.test(tok)){
          if(!cur)continue;
          if(ctx.measureText(cur+tok).width<=maxW)cur+=tok;
          else{out.push(cur.trimEnd());cur="";}
          continue;
        }
        if(ctx.measureText(cur+tok).width<=maxW){cur+=tok;continue;}
        if(cur.trim()){out.push(cur.trimEnd());cur="";}
        if(ctx.measureText(tok).width<=maxW)cur=tok;
        else cur=breakLong(tok);
      }
      out.push(cur.trimEnd());
    }
    return out;
  }
  function paragraph(s,size,bold,color){for(const l of wrap(s,size,bold)){if(y+size+14>h-110){finish();start();}line(l,size,bold,color);}}
  start();paragraph(title,48,true,"#152c45");y+=20;
  for(const r of rows){
    if(r.heading){if(y+120>h-110){finish();start();}y+=10;paragraph(r.heading,36,true,"#152c45");}
    if(r.text)paragraph(r.text,29,false,r.overdue?"#b42318":"#26354a");
    if(r.bar){if(y+55>h-110){finish();start();}const bw=w-2*m;ctx.fillStyle="#e2e8f0";ctx.fillRect(m,y,bw,30);ctx.fillStyle="#a6c2e1";ctx.fillRect(m+bw*r.bar.left/100,y,bw*r.bar.width/100,30);ctx.fillStyle="#426488";ctx.fillRect(m+bw*r.bar.left/100,y,bw*r.bar.width*r.bar.filled/10000,30);y+=45;}
    if(r.marker){if(y+55>h-110){finish();start();}const bw=w-2*m,x=m+bw*r.marker.left/100;ctx.fillStyle="#e2e8f0";ctx.fillRect(m,y,bw,30);ctx.save();ctx.translate(x,y+15);ctx.rotate(Math.PI/4);ctx.fillStyle=r.marker.done?"#419b82":"#a66b21";ctx.fillRect(-8,-8,16,16);ctx.restore();y+=45;}
    y+=8;
  }
  finish();return encodePDF(images,w,h);
}

// Confirmation dialog before clearing manual order in a Kanban lane.
class ResetLaneOrderModal extends Modal{
  constructor(app,view,status,targets){super(app);this.displayApp=app;this.view=view;this.status=status;this.targets=targets;this.closed=false;}
  onOpen(){
    this.closed=false;
    const root=this.contentEl,prefs=readDisplay(this.displayApp),lang=resolveLang(prefs.lang);
    root.empty();root.addClass("pb-modal");applyModalDisplay(this,prefs);
    root.createEl("h2",{text:t(lang,"resetLaneOrderTitle")});
    const statusText=statusLabel(this.status,lang),n=this.targets.length;
    root.createEl("p",{text:t(lang,n===1?"resetLaneOrderBodyOne":"resetLaneOrderBodyOther",{status:statusText,n})});
    const err=root.createEl("p",{cls:"pb-error",attr:{role:"alert","aria-live":"polite"}});
    root.addClass("pb-has-footer");
    const actions=root.createDiv({cls:"pb-actions"});
    const cancel=actions.createEl("button",{text:t(lang,"cancel"),attr:{type:"button"}});
    const confirm=actions.createEl("button",{text:t(lang,"confirmResetOrderBtn"),cls:"mod-cta",attr:{type:"button"}});
    cancel.addEventListener("click",()=>this.close());
    confirm.addEventListener("click",async()=>{
      if(confirm.disabled||this.closed)return;
      confirm.disabled=cancel.disabled=true;err.textContent="";
      try{
        const res=await this.view.resetLaneOrder(this.status,this.targets);
        if(!this.closed)this.close();
        if(res?.written?.length){
          const c=res.written.length;
          new Notice(t(lang,c===1?"boardOrderResetOne":"boardOrderResetOther",{status:statusText,n:c}));
        }
      }catch(e){
        const text=errText(e,lang,"boardOrderFailed");
        if(!this.closed){err.textContent=text;cancel.disabled=false;confirm.disabled=false;}
        else new Notice(text);
      }
    });
  }
  onClose(){this.closed=true;this.contentEl.empty();}
}
// Full card for the blueprint look, where the board itself shows short cards.
class CardModal extends Modal{
  constructor(app,view,p){super(app);this.view=view;this.record=p;}
  key(p){
    const ord=this.view.kanbanOrderState(p);
    return JSON.stringify([this.view.lang(),p,this.view.categoryColor(p.category),ord?[ord.idx,ord.len,ord.busy]:null,filterTodos(this.view.todos,isTask(p)?p.id:todoScopeIds([p],p.id),"all")]);
  }
  // Follow file changes while open, so the sheet never shows older numbers than the board.
  refresh(){
    const p=this.view.projects.flatMap(x=>[x,...x.tasks]).find(x=>x.id===this.record.id);
    if(!p){this.close();new Notice(t(this.view.lang(),"sheetClosedUnavailable"));return;}
    if(this.key(p)===this.shown)return;
    this.record=p;this.draw();
  }
  onOpen(){this.view.sheet=this;this.draw();}
  draw(){
    this.shown=this.key(this.record);
    const root=this.contentEl,scrollers=[root,this.modalEl].filter(Boolean),tops=scrollers.map(e=>e.scrollTop);
    const activeAction=root.ownerDocument?.activeElement?.closest?.(".pb-order-btn")?.getAttribute?.("data-order-action")||"";
    const details=()=>typeof root.querySelectorAll==="function"?[...root.querySelectorAll("details")]:[],opened=new Map(details().map(d=>[d.className,d.open]));
    root.empty();root.addClass("pb-modal");root.addClass("pb-sheet");applyModalDisplay(this,this.view.plugin.display);
    this.modalEl?.classList?.add("pb-sheet-frame");
    this.view.renderCard(root,this.record,false,()=>this.close());
    // Redrawing must not fold sections or lose the reading position.
    for(const d of details())if(opened.has(d.className))d.open=opened.get(d.className);
    scrollers.forEach((e,i)=>{if(tops[i])e.scrollTop=tops[i];});
    if(activeAction&&typeof root.querySelector==="function"){
      const btn=root.querySelector('.pb-order-btn[data-order-action="'+activeAction+'"]:not(:disabled)')||root.querySelector(".pb-order-btn:not(:disabled)");
      btn?.focus?.();
    }
  }
  onClose(){if(this.view.sheet===this)this.view.sheet=null;this.contentEl.empty();}
}
class BoardView extends ItemView {
  constructor(leaf, plugin){super(leaf);this.plugin=plugin;this.store=plugin.store;this.filter={query:"",status:"",category:"",archive:"active",priority:""};this.projects=[];this.categoryColors=new Map();this.alive=false;this.serial=0;this.mode="cards";this.columns=plugin.display.columns;this.timelineDays=28;this.timelineStart=dayIndex(localToday())-7;this.pending=new Set();this.lanePending=new Set();this.selectedProject="";this.lane="auto";this.expanded=new Set();this.filtersOpen=false;this.narrow=false;this.timelineLayout=plugin.display.timeline;this.todos=[];this.todoScope="all";this.todoFilter="open";this.todoQuery="";this.calendarMode="month";this.calendarAnchor=dayIndex(localToday());this.calendarSelected=this.calendarAnchor;this.toolsOpen=false;this.noticeState=null;this.loadedEventSeq=-1;this.lastDataSig=null;}
  categoryColor(category){const k=normalizeCategoryKey(category);return k?(this.categoryColors?.get(k)||""):"";}
  lang(){return this.plugin.lang();}
  getViewType(){return TYPE;}
  getDisplayText(){return APP_NAME;}
  getIcon(){return "layout-grid";}
  async onOpen(){
    this.alive=true;this.lastDataSig=null;
    const root=this.contentEl,lang=this.lang();
    root.empty(); root.addClass("pb-board");
    applyDisplay(root,this.plugin.display);root.setAttribute("data-pb-tools",String(this.toolsOpen));this.updateNarrow();
    if(typeof ResizeObserver!=="undefined"){
      this.resizeObserver=new ResizeObserver(()=>{
        const before=this.narrow;this.updateNarrow();
        if(before!==this.narrow&&this.grid)this.renderCards();
      });
      this.resizeObserver.observe(root);
    }
    const header=root.createDiv({cls:"pb-header"});
    const title=header.createDiv();
    title.createEl("h2",{text:APP_NAME});
    this.summary=title.createEl("p",{cls:"pb-muted pb-summary",text:t(lang,"loading")});
    const actions=header.createDiv({cls:"pb-actions"});
    const toolsToggle=actions.createEl("button",{cls:"pb-tools-toggle",attr:{"aria-expanded":"false"}});
    buttonLabel(toolsToggle,t(lang,"tools"),"ellipsis");this.toolsToggle=toolsToggle;toolsToggle.addEventListener("click",()=>{this.toolsOpen=!this.toolsOpen;root.setAttribute("data-pb-tools",String(this.toolsOpen));toolsToggle.setAttribute("aria-expanded",String(this.toolsOpen));});
    const refresh=actions.createEl("button",{cls:"pb-refresh-button"});
    const add=actions.createEl("button",{text:t(lang,"newProjectInitial"),cls:"mod-cta"});
    buttonLabel(refresh,t(lang,"refresh"),"refresh-cw");this.refreshButton=refresh;refresh.addEventListener("click",()=>this.reload({clearCache:true}));
    add.addEventListener("click",()=>{if(this.mode==="todo"||this.mode==="myday"){this.editTodo(null);return;}if(this.mode==="dashboard"||this.mode==="calendar"){this.edit(null);return;}const parent=this.projects.find(p=>p.id===this.selectedProject);this.edit(null,parent||null);});
    this.addButton=add;
    const searchbar=root.createDiv({cls:"pb-searchbar"});
    this.searchbar=searchbar;const query=field(searchbar,t(lang,"searchLabel"),"input",{type:"search",placeholder:t(lang,"searchPlaceholder"),"aria-label":t(lang,"searchAria")});
    this.queryInput=query;
    this.filterButton=searchbar.createEl("button",{cls:"pb-filter-toggle",attr:{"aria-expanded":"false"}});
    buttonLabel(this.filterButton,t(lang,"filter"),"sliders-horizontal");
    const filters=root.createDiv({cls:"pb-filters",attr:{"data-collapsed":String(!this.filtersOpen)}});
    this.filtersPanel=filters;
    this.filterButton.addEventListener("click",()=>{
      this.filtersOpen=!this.filtersOpen;
      filters.setAttribute("data-collapsed",String(!this.filtersOpen));
      this.filterButton.setAttribute("aria-expanded",String(this.filtersOpen));
    });
    query.value=this.filter.query;
    const category=field(filters,t(lang,"categoryLabel"),"select");
    this.categorySelect=category;
    const status=field(filters,t(lang,"statusLabel"),"select");this.statusSelect=status;
    const priority=field(filters,t(lang,"priorityLabel"),"select");this.prioritySelect=priority;
    const archive=field(filters,t(lang,"archiveLabel"),"select");this.archiveSelect=archive;
    priority.addEventListener("change",()=>{this.filter.priority=priority.value;this.renderCards();});
    archive.addEventListener("change",()=>{this.filter.archive=archive.value;this.renderCards();});
    query.addEventListener("input",()=>{this.filter.query=query.value;this.renderCards();});
    category.addEventListener("change",()=>{this.filter.category=category.value;this.renderCards();});
    status.addEventListener("change",()=>{this.filter.status=status.value;this.renderCards();});
    const scope=field(root,t(lang,"scopeLabel"),"select");this.scope=scope;scope.addEventListener("change",()=>{this.selectedProject=scope.value;this.renderCards();});
    const viewbar=root.createDiv({cls:"pb-viewbar"});
    this.viewbar=viewbar;this.lastScrolledTab="";this.viewbarTouching=false;this.viewbarUserScrollAt=0;this.viewbarAutoAt=0;
    viewbar.addEventListener("pointerdown",()=>{this.viewbarTouching=true;},{passive:true});
    viewbar.addEventListener("pointerup",()=>{this.viewbarTouching=false;this.viewbarUserScrollAt=Date.now();},{passive:true});
    viewbar.addEventListener("pointercancel",()=>{this.viewbarTouching=false;},{passive:true});
    viewbar.addEventListener("touchstart",()=>{this.viewbarTouching=true;},{passive:true});
    viewbar.addEventListener("touchend",()=>{this.viewbarTouching=false;this.viewbarUserScrollAt=Date.now();},{passive:true});
    viewbar.addEventListener("touchcancel",()=>{this.viewbarTouching=false;},{passive:true});
    viewbar.addEventListener("wheel",()=>{this.viewbarUserScrollAt=Date.now();},{passive:true});
    viewbar.addEventListener("scroll",()=>{if(Date.now()-(this.viewbarAutoAt||0)>100)this.viewbarUserScrollAt=Date.now();},{passive:true});
    this.viewButtons=[];
    for(const mode of ["cards","kanban","gantt","todo","dashboard","myday","calendar"]){
      const b=viewbar.createEl("button",{attr:{"aria-pressed":String(mode===this.mode)}});
      buttonLabel(b,t(lang,VIEW_LABELS[mode]),VIEW_ICONS[mode]);
      this.viewButtons.push([mode,b]);
      b.addEventListener("click",()=>{this.viewbarTouching=false;this.mode=mode;this.renderCards();this.ensureActiveTabVisible(true);});
    }
    const layoutControl=viewbar.createDiv({cls:"pb-layout-control"});this.layoutField=field(layoutControl,t(lang,"cardColumnsLabel"),"select");
    this.layoutField.addEventListener("change",()=>{this.columns=this.layoutField.value;this.renderCards();});
    const exportbar=root.createDiv({cls:"pb-exportbar"});
    this.exportButtons=[];
    for(const kind of ["report","view"]){
      const b=exportbar.createEl("button",{});
      buttonLabel(b,t(lang,kind==="report"?"exportReportPdf":"exportViewPdf"),"file-down");
      b.addEventListener("click",()=>this.exportPDF(kind,b));
      this.exportButtons.push([kind,b]);
    }
    this.notice=root.createEl("p",{cls:"pb-error",attr:{role:"status","aria-live":"polite"}});
    this.issueHost=root.createDiv({cls:"pb-file-issues"});this.issueHost.hidden=true;
    this.grid=root.createDiv({cls:"pb-grid"});
    this.updateChrome();
    await this.reload();
  }
  populateScope(){
    const lang=this.lang();
    this.scope.empty();addOption(this.scope,"",t(lang,"scopeAllProjects"));
    for(const p of this.projects)addOption(this.scope,p.id,t(lang,"scopeProjectTasks",{title:p.title}));
    if(!this.projects.some(p=>p.id===this.selectedProject))this.selectedProject="";
    this.scope.value=this.selectedProject;
  }
  populateCategories(){
    const lang=this.lang(),categories=this.categories();
    if(!categories.includes(this.filter.category))this.filter.category="";
    this.categorySelect.empty();
    addOption(this.categorySelect,"",t(lang,"allCategories"));
    for(const c of categories)addOption(this.categorySelect,c,c);
    this.categorySelect.value=this.filter.category;
  }
  renderNotice(){
    if(!this.notice)return;
    const lang=this.lang(),st=this.noticeState;
    const opened=!!this.issueDetails?.open;
    if(this.issueHost){this.issueHost.empty();this.issueHost.hidden=true;}
    if(!st){this.notice.textContent="";return;}
    if(st.fatal!==undefined){this.notice.textContent=errText(st.fatal,lang,"loadFailed");return;}
    let todoWarning="";
    if(st.todoError!==undefined)todoWarning=t(lang,"warnTodoLoadFailed",{message:errText(st.todoError,lang)});
    else if(st.todoWarnings)todoWarning=t(lang,st.todoWarnings===1?"warnSkippedTodosOne":"warnSkippedTodosOther",{n:st.todoWarnings});
    this.notice.textContent=st.projectWarnings?t(lang,st.projectWarnings===1?"warnSkippedProjectsOne":"warnSkippedProjectsOther",{n:st.projectWarnings})+todoWarning:todoWarning;
    const problems=[...(st.projectIssues||[]),...(st.todoIssues||[])].filter(x=>x.path.startsWith(FOLDER+"/")||x.path.startsWith(TODO_FOLDER+"/"));
    if(problems.length&&this.issueHost){
      this.issueHost.hidden=false;
      const details=this.issueDetails=this.issueHost.createEl("details");details.open=opened;
      details.createEl("summary",{text:t(lang,"issueList",{n:problems.length})});
      const keys={duplicate:"issueDuplicate",format:"issueFormat",orphan:"issueOrphan",unreadable:"issueUnreadable"};
      for(const x of problems){
        const row=details.createDiv({cls:"pb-file-issue"});
        row.createEl("small",{text:t(lang,keys[x.reason]||"issueFormat")});
        const btn=row.createEl("button",{text:x.path,attr:{type:"button","aria-label":t(lang,"issueOpen",{path:x.path})}});
        btn.addEventListener("click",()=>this.store.openRelated(x.path).catch(e=>new Notice(errText(e,this.lang()))));
      }
    }
  }
  // Header, search, filters, scope, view tabs and export bar are built once in onOpen; refresh them on language switches.
  updateChrome(){
    const lang=this.lang();
    buttonLabel(this.toolsToggle,t(lang,"tools"),"ellipsis");
    buttonLabel(this.refreshButton,t(lang,"refresh"),"refresh-cw");
    setFieldLabel(this.queryInput,t(lang,"searchLabel"));
    this.queryInput.setAttribute("placeholder",t(lang,"searchPlaceholder"));
    this.queryInput.setAttribute("aria-label",t(lang,"searchAria"));
    setFieldLabel(this.categorySelect,t(lang,"categoryLabel"));
    this.populateCategories();
    setFieldLabel(this.statusSelect,t(lang,"statusLabel"));
    this.statusSelect.empty();addOption(this.statusSelect,"",t(lang,"allStatuses"));
    for(const [v,l] of statusOptions(lang))addOption(this.statusSelect,v,l);
    this.statusSelect.value=this.filter.status;
    setFieldLabel(this.prioritySelect,t(lang,"priorityLabel"));
    this.prioritySelect.empty();addOption(this.prioritySelect,"",t(lang,"allPriorities"));
    for(const [v,l] of priorityOptions(lang))addOption(this.prioritySelect,v,l);
    this.prioritySelect.value=this.filter.priority;
    setFieldLabel(this.archiveSelect,t(lang,"archiveLabel"));
    this.archiveSelect.empty();
    addOption(this.archiveSelect,"active",t(lang,"archiveActive"));
    addOption(this.archiveSelect,"archived",t(lang,"archiveArchived"));
    addOption(this.archiveSelect,"all",t(lang,"archiveAll"));
    this.archiveSelect.value=this.filter.archive;
    setFieldLabel(this.scope,t(lang,"scopeLabel"));
    this.populateScope();
    for(const [mode,b] of this.viewButtons)buttonLabel(b,t(lang,VIEW_LABELS[mode]),VIEW_ICONS[mode]);
    setFieldLabel(this.layoutField,t(lang,"cardColumnsLabel"));
    this.layoutField.empty();
    for(const [v,k] of [["auto","optColumnsAuto"],["1","optColumns1"],["2","optColumns2"],["3","optColumns3"],["list","optColumnsList"]])addOption(this.layoutField,v,t(lang,k));
    this.layoutField.value=this.columns;
    for(const [kind,b] of this.exportButtons)buttonLabel(b,t(lang,kind==="report"?"exportReportPdf":"exportViewPdf"),"file-down");
    this.renderNotice();
  }
  updateNarrow(){
    const width=this.contentEl.clientWidth;
    this.narrow=!!width&&width<=Math.max(610,610*this.plugin.display.font/100);
    this.contentEl.setAttribute("data-pb-narrow",String(this.narrow));
    const scale=this.plugin.display.font/100;
    this.contentEl.setAttribute("data-pb-nav",width>=740*scale?"wide":width>=300*scale?"split":"small");
  }
  // Scroll only the horizontal blueprint tab bar so the active tab is fully visible, without moving the page or fighting manual scrolling.
  ensureActiveTabVisible(force=false){
    const bar=this.viewbar;
    if(!bar||this.plugin.display.look!=="blueprint"){this.lastScrolledTab="";return;}
    if(this.viewbarTouching)return;
    const key=this.plugin.display.look+":"+this.mode;
    if(!force&&(this.lastScrolledTab===key||Date.now()-(this.viewbarUserScrollAt||0)<400))return;
    const btn=this.viewButtons?.find(([m])=>m===this.mode)?.[1];
    if(!btn||typeof bar.getBoundingClientRect!=="function"||typeof btn.getBoundingClientRect!=="function")return;
    if(bar.scrollWidth<=bar.clientWidth+1){this.lastScrolledTab=key;return;}
    const br=bar.getBoundingClientRect(),tr=btn.getBoundingClientRect();
    if(!br.width||!tr.width)return;
    let next=bar.scrollLeft;
    if(tr.left<br.left)next+=tr.left-br.left;
    else if(tr.right>br.right)next+=tr.right-br.right;
    next=Math.max(0,Math.min(next,bar.scrollWidth-bar.clientWidth));
    if(Math.abs(next-bar.scrollLeft)>0.5){
      this.viewbarAutoAt=Date.now();
      bar.scrollLeft=next;
    }
    this.lastScrolledTab=key;
  }
  // Preserve open <details> on Classic cards and horizontal Gantt scroll across live display/language updates (S1).
  captureViewState(){
    const details=new Map();
    const walkDetails=el=>{
      if(!el)return;
      for(const c of el.children||[]){
        if(c.tagName==="DETAILS"||c.tag==="details"){
          const card=c.closest?.(".pb-card")||c.parent;
          const pid=card?.getAttribute?.("data-project-id")||card?.["data-project-id"];
          const cls=c.className||c.opts?.cls;
          if(pid&&cls)details.set(pid+"\0"+cls,!!c.open);
        }
        walkDetails(c);
      }
    };
    walkDetails(this.grid);
    let ganttLeft=0;
    const findGantt=el=>{
      if(!el||ganttLeft)return;
      if((el.classList?.contains?.("pb-gantt-scroll")||el.opts?.cls==="pb-gantt-scroll")&&el.scrollLeft)ganttLeft=el.scrollLeft;
      for(const c of el.children||[])findGantt(c);
    };
    findGantt(this.grid);
    return {details,ganttLeft};
  }
  restoreViewState(snap,restoreDetails=true){
    if(!snap)return;
    const walkRestore=el=>{
      if(!el)return;
      for(const c of el.children||[]){
        if(restoreDetails&&(c.tagName==="DETAILS"||c.tag==="details")){
          const card=c.closest?.(".pb-card")||c.parent;
          const pid=card?.getAttribute?.("data-project-id")||card?.["data-project-id"];
          const cls=c.className||c.opts?.cls;
          if(pid&&cls&&snap.details.has(pid+"\0"+cls))c.open=snap.details.get(pid+"\0"+cls);
        }
        if(snap.ganttLeft&&(c.classList?.contains?.("pb-gantt-scroll")||c.opts?.cls==="pb-gantt-scroll"))c.scrollLeft=snap.ganttLeft;
        walkRestore(c);
      }
    };
    walkRestore(this.grid);
  }
  applyDisplaySettings(previous){
    const langChanged=resolveLang(previous.lang)!==this.lang();
    const top=this.contentEl.scrollTop,snap=this.alive&&this.grid?this.captureViewState():null;
    applyDisplay(this.contentEl,this.plugin.display);this.updateNarrow();
    if(previous.columns!==this.plugin.display.columns){this.columns=this.plugin.display.columns;if(this.layoutField)this.layoutField.value=this.columns;}
    if(previous.timeline!==this.plugin.display.timeline)this.timelineLayout=this.plugin.display.timeline;
    if(previous.look!==this.plugin.display.look||langChanged)this.lastScrolledTab="";
    if(this.alive&&this.grid){
      if(langChanged)this.updateChrome();
      this.renderCards();this.restoreViewState(snap,previous.cardMode===this.plugin.display.cardMode);
      this.sheet?.draw();
      if(top)this.contentEl.scrollTop=top;
    }
  }
  async onClose(){this.alive=false;this.lastDataSig=null;this.cancelDrag();this.sheet?.close();this.serial++;this.resizeObserver?.disconnect();this.contentEl.empty();}
  categories(){return [...new Set(this.projects.flatMap(p=>[p.category,...p.tasks.map(t=>t.category)]))].sort(cmpZh);}
  detachedDiv(cls){
    if(typeof document!=="undefined"&&typeof HTMLElement!=="undefined"&&this.grid instanceof HTMLElement&&typeof document.createElement==="function"){
      const el=document.createElement("div");
      if(cls)el.className=cls;
      return {host:el,mount:()=>this.grid.append(el)};
    }
    return {host:this.grid.createDiv({cls}),mount:()=>{}};
  }
  dataSignature(projects,todos,state,colors){
    return JSON.stringify([localToday(),this.lang(),projects,todos,Array.from((colors||this.categoryColors||new Map()).entries()),{
      pw:state.projectWarnings||0,pi:state.projectIssues||[],
      tw:state.todoWarnings||0,ti:state.todoIssues||[],
      te:state.todoError?errText(state.todoError,this.lang()):"",
      fe:state.fatal?errText(state.fatal,this.lang()):""
    }]);
  }
  allowChange(p){const error=conflictError(p);if(error){new Notice(errText(error,this.lang()));return false;}return true;}
  editMilestones(p){if(this.allowChange(p))new MilestoneModal(this.app,this.store,p,()=>this.reload()).open();}
  edit(p,parent=null){if(this.allowChange(p||parent))new ProjectModal(this.app,this.store,p,()=>this.reload(),this.categories(),parent).open();}
  async reload({clearCache=false,forceRender=false}={}){
    if(!this.alive)return;
    if(clearCache){this.store.clearCache();this.plugin.todoStore.clearCache();this.plugin.categoryColorsStore?.clearCache();this.lastDataSig=null;}
    const serial=++this.serial,seq=this.plugin.vaultEventSeq||0;
    try{
      const {projects,warnings,issues}=await this.store.list();
      if(!this.alive||serial!==this.serial)return;
      const state={projectWarnings:warnings.length,projectIssues:issues||[],todoWarnings:0};
      let todos=[];
      try{const result=await this.plugin.todoStore.list();if(!this.alive||serial!==this.serial)return;todos=result.items;state.todoWarnings=result.warnings.length;state.todoIssues=[...(result.issues||[])];
        const ownerIds=new Set(projects.flatMap(p=>[p.id,...p.tasks.map(t=>t.id)]));
        for(const item of todos)if(item.owner_id&&!ownerIds.has(item.owner_id))state.todoIssues.push(issue(item.path,"orphan"));}
      catch(e){todos=[];state.todoError=e;}
      if(!this.alive||serial!==this.serial)return;
      let colors=new Map();
      try{
        if(this.plugin.categoryColorsStore?.load){
          const colorRes=await this.plugin.categoryColorsStore.load();
          if(!this.alive||serial!==this.serial)return;
          colors=colorRes.colors;
        }
      }catch(_){colors=new Map();}
      if(!this.alive||serial!==this.serial)return;
      this.loadedEventSeq=seq;
      const sig=this.dataSignature(projects,todos,state,colors);
      this.projects=projects;this.todos=todos;this.noticeState=state;this.categoryColors=colors;
      if(!clearCache&&!forceRender&&this.lastDataSig===sig)return;
      this.lastDataSig=sig;
      const listPosition=this.captureListPosition();
      this.populateScope();
      this.renderNotice();
      this.populateCategories();
      this.renderCards(listPosition);
    } catch(e){
      if(!this.alive||serial!==this.serial)return;
      this.loadedEventSeq=seq;
      this.projects=[];this.todos=[];this.noticeState={fatal:e};this.lastDataSig=null;this.renderCards();this.renderNotice();
    }
    // Outside the load above: a problem in the open sheet must never blank the board.
    try{this.sheet?.refresh();}catch(e){this.sheet?.close();new Notice(errText(e,this.lang(),"sheetUpdateFailed"));}
  }
  // Keep each label/count or date together, preserving the original separators.
  setSummary(parts,separator){
    this.summary.empty();
    for(const [i,part] of parts.entries()){
      if(i)this.summary.createEl("span",{text:separator});
      this.summary.createEl("span",{cls:"pb-summary-part",text:part});
    }
  }
  // Capture a visible list row before changing DOM, including notices above the grid.
  // Only used by the list layout; other views retain their existing scroll behavior.
  captureListPosition(){
    if(this.mode!=="cards"||this.columns!=="list")return null;
    const scrollTop=this.contentEl.scrollTop;
    const anchors=[];
    if(scrollTop&&this.grid?.querySelectorAll&&this.grid.getAttribute("data-mode")==="cards"&&this.grid.getAttribute("data-columns")==="list"){
      const viewport=this.contentEl.getBoundingClientRect();
      for(const row of this.grid.querySelectorAll(".pb-list-row")){
        const box=row.getBoundingClientRect();
        if(box.bottom>viewport.top&&box.top<viewport.bottom)anchors.push({id:row.getAttribute("data-project-id"),order:row.getAttribute("data-pb-order"),top:box.top});
      }
    }
    return {scrollTop,anchors};
  }
  renderCards(listPosition=null){
    if(!this.alive)return;
    const lang=this.lang();
    if(this.drag)new Notice(t(lang,"dragCancelledUpdated"));
    this.cancelDrag();
    this.contentEl.setAttribute("data-pb-mode",this.mode);
    if(["todo","dashboard","myday","calendar"].includes(this.mode)){
      buttonLabel(this.addButton,t(lang,["dashboard","calendar"].includes(this.mode)?"newProject":"newTodo"),"plus");this.addButton.disabled=false;
      this.grid.empty();this.grid.setAttribute("data-mode",this.mode);
      this.layoutField.hidden=true;if(this.layoutField.parentElement?.parentElement)this.layoutField.parentElement.parentElement.hidden=true;
      for(const [mode,b] of this.viewButtons)b.setAttribute("aria-pressed",String(mode===this.mode));
      this.ensureActiveTabVisible(false);
      if(this.mode==="dashboard")this.renderDashboard();else if(this.mode==="myday")this.renderMyDay();else if(this.mode==="calendar")this.renderCalendar();else this.renderTodos();return;
    }
    const listMode=this.mode==="cards"&&this.columns==="list";
    const {scrollTop:listTop=0,anchors:listAnchors=[]}=listMode?(listPosition||this.captureListPosition()):{};
    const keepCards=this.mode==="cards"&&!listMode&&this.grid.getAttribute?.("data-mode")==="cards"&&this.grid.getAttribute?.("data-columns")!=="list";
    const cardsTop=keepCards?this.contentEl.scrollTop:0;
    const cardsSnap=keepCards?this.captureViewState():null;
    const keepKanban=this.mode==="kanban"&&this.grid.getAttribute?.("data-mode")==="kanban";
    const kanbanTop=keepKanban?this.contentEl.scrollTop:0;
    const kanbanLeft=keepKanban&&this.board?this.board.scrollLeft:0;
    const kanbanSnap=keepKanban?this.captureViewState():null;
    const parent=this.projects.find(p=>p.id===this.selectedProject);
    const source=parent?parent.tasks:this.projects;
    buttonLabel(this.addButton,t(lang,parent?"newSubtask":"newProject"),"plus");
    this.addButton.disabled=!!parent&&(isLegacy(parent)||parent.status==="done"||!!conflictError(parent));
    const visible=filterProjects(source,this.filter);
    const done=source.filter(p=>p.status==="done").length;
    this.setSummary([
      t(lang,"summaryAll",{n:source.length}),
      t(lang,"summaryShown",{n:visible.length}),
      t(lang,"summaryDone",{n:done}),
      t(lang,"summaryArchived",{n:source.filter(p=>p.pb_archived).length})
    ],t(lang,"summarySepWide"));
    const count=[this.filter.category,this.filter.status,this.filter.priority,this.filter.archive!=="active"].filter(Boolean).length;
    this.contentEl.setAttribute("data-pb-filtered",String(!!count||!!this.filter.query.trim()));this.contentEl.setAttribute("data-pb-scoped",String(!!parent));
    buttonLabel(this.filterButton,count?t(lang,"filterCount",{n:count}):t(lang,"filter"),"sliders-horizontal");
    this.grid.empty();
    if(parent&&conflictError(parent))this.grid.createEl("p",{cls:"pb-error",text:errText(conflictError(parent),lang)});
    if(parent&&(isLegacy(parent)||parent.status==="done"))this.grid.createEl("p",{cls:"pb-empty",text:t(lang,isLegacy(parent)?"legacyParentHint":"doneParentHint")});
    if(parent){const back=this.grid.createEl("button",{text:t(lang,"backAllProjects"),cls:"pb-back"});back.addEventListener("click",()=>{this.selectedProject="";this.scope.value="";this.renderCards();});}
    this.grid.setAttribute("data-mode",this.mode);
    this.grid.setAttribute("data-columns",this.columns);
    this.layoutField.hidden=this.mode!=="cards";
    if(this.layoutField.parentElement?.parentElement)this.layoutField.parentElement.parentElement.hidden=this.mode!=="cards";
    for(const [mode,b] of this.viewButtons)b.setAttribute("aria-pressed",String(mode===this.mode));
    this.ensureActiveTabVisible(false);
    if(this.mode==="kanban"){
      this.renderKanban(visible,source);
      if(kanbanSnap)this.restoreViewState(kanbanSnap,true);
      if(kanbanTop)this.contentEl.scrollTop=kanbanTop;
      if(kanbanLeft&&this.board)this.board.scrollLeft=kanbanLeft;
      return;
    }
    if(this.mode==="gantt"){this.renderGantt(visible);return;}
    if(!visible.length){
      this.grid.createEl("p",{cls:"pb-empty",text:t(lang,source.length?"emptyFilteredProjects":"emptyNoProjects")});
      return;
    }
    for(const p of visible){
      if(listMode)this.renderListRow(this.grid,p);else this.renderCard(this.grid,p,false);
    }
    if(cardsSnap)this.restoreViewState(cardsSnap,true);
    if(cardsTop)this.contentEl.scrollTop=cardsTop;
    if(listTop){
      const rows=listAnchors.length?new Map(Array.from(this.grid.querySelectorAll(".pb-list-row"),e=>[e.getAttribute("data-project-id"),e])):new Map();
      const anchor=listAnchors.find(a=>rows.get(a.id)?.getAttribute("data-pb-order")===a.order);
      if(anchor)this.contentEl.scrollTop+=rows.get(anchor.id).getBoundingClientRect().top-anchor.top;
      else this.contentEl.scrollTop=listTop;
    }
  }
  // One short line about the nearest open date: an unfinished milestone or the due date.
  nextDue(p){
    const lang=this.lang();
    if(p.status==="done")return {text:"",tone:""};
    const due=effectiveDates(p).due,list=milestones(p).filter(m=>!m.done).map(m=>({date:m.date,title:m.title,isDue:false}));
    if(due)list.push({date:due,title:t(lang,"due"),isDue:true});
    if(!list.length)return {text:t(lang,"noDueDate"),tone:""};
    const next=list.sort((a,b)=>a.date.localeCompare(b.date))[0],today=localToday();
    const [y,m,d]=next.date.split("-");
    const late=next.date<today&&!p.pb_archived;
    const date=(y===today.slice(0,4)?"":y+"/")+Number(m)+"/"+Number(d);
    const key=next.isDue?(late?"nextDueDateLate":"nextDueDateNormal"):(late?"nextDueLate":"nextDueNormal");
    return {text:t(lang,key,{date,title:next.title}),tone:late?"late":!p.pb_archived&&dayIndex(next.date)-dayIndex(today)<=3?"soon":""};
  }
  // Blueprint artwork. The light theme shows the axis, the dark theme the house; both carry the same number.
  renderProgressArt(parent,value){
    const axis=parent.createDiv({cls:"pb-axis",attr:{"aria-hidden":"true"}});
    const line=axis.createDiv({cls:"pb-axis-line"}),knob=axis.createDiv({cls:"pb-axis-knob",text:String(value)});
    if(line.style){line.style.width="calc((100% - 32px) * "+value/100+" + 16px)";knob.style.left="calc((100% - 32px) * "+value/100+")";}
    if(value===100)knob.addClass("pb-axis-done");
    const house=parent.createDiv({cls:"pb-house",attr:{"aria-hidden":"true"}}),doc=house.ownerDocument;
    if(!doc?.createElementNS)return;
    const ns="http://www.w3.org/2000/svg",svg=doc.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 104 84");
    for(const [from,d] of [[1,"M4 78H100"],[20,"M20 78V40M84 78V40M44 78V56H60V78"],[40,"M20 40H84M28 62V50H38V62ZM66 62V50H76V62Z"],[70,"M8 40C24 37 40 26 52 14C64 26 80 37 96 40Z"],[100,"M2 34C6 38 10 40 14 40M102 34C98 38 94 40 90 40M52 14V6M34 30V40M52 14V40M70 30V40"]]){
      const path=doc.createElementNS(ns,"path");path.setAttribute("d",d);path.setAttribute("class",value>=from?"pb-built":"pb-planned");svg.appendChild(path);
    }
    house.appendChild(svg);
  }
  renderMini(parent,p,kanban){
    const lang=this.lang(),value=displayProgress(p),next=this.nextDue(p),catColor=this.categoryColor(p.category);
    const statusParts=[statusLabel(p.status,lang)];
    if(["high","urgent"].includes(p.pb_priority))statusParts.push(priorityLabel(p.pb_priority,lang));
    if(p.pb_archived)statusParts.push(t(lang,"archived"));
    const status=statusParts.join(t(lang,"miniSep"));
    const baseAria=next.text?t(lang,"miniAriaWithNext",{title:p.title,status,progress:value,next:next.text}):t(lang,"miniAriaNoNext",{title:p.title,status,progress:value});
    const aria=catColor?baseAria+t(lang,"miniSep")+p.category:baseAria;
    const card=parent.createDiv({cls:catColor?"pb-card pb-mini pb-mini-has-cat":"pb-card pb-mini",attr:{role:"button",tabindex:"0","aria-label":aria,"data-project-id":p.id}});
    decorateStatus(card,p);
    const top=card.createDiv({cls:"pb-mini-status"});top.createEl("span",{text:status});top.createEl("strong",{cls:"pb-mini-value",text:value+"%"});
    if(conflictError(p)){
      const label=t(lang,recordConflicts(p).length?"duplicateFiles":"parentDuplicateFiles");
      top.createEl("small",{cls:"pb-conflict-badge",text:label,attr:{title:errText(conflictError(p),lang)}});
      card.setAttribute("aria-label",aria+" · "+label);
    }
    card.createDiv({cls:"pb-mini-next",text:next.text,attr:{"data-tone":next.tone}});
    card.createEl("h3",{text:p.title});
    if(catColor){
      const catRow=card.createDiv({cls:"pb-mini-cat"});
      catRow.createEl("span",{cls:"pb-cat-badge",text:p.category,attr:{"data-pb-cat-color":catColor,title:p.category}});
    }
    this.renderProgressArt(card,value);
    const open=()=>{if(!this.sheet&&!this.drag&&!this.pending.has(p.id)&&Date.now()-(this.dragEnded||0)>300)new CardModal(this.app,this,p).open();};
    card.addEventListener("click",open);
    card.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();if(!e.repeat)open();}});
    if(kanban)this.enableDrag(card,p);
  }
  // List rows share the compact card's next-date and accessibility labels, not its artwork.
  renderListRow(parent,p){
    const lang=this.lang(),value=displayProgress(p),next=this.nextDue(p),catColor=this.categoryColor(p.category);
    const statusParts=[statusLabel(p.status,lang)];
    if(["high","urgent"].includes(p.pb_priority))statusParts.push(priorityLabel(p.pb_priority,lang));
    if(p.pb_archived)statusParts.push(t(lang,"archived"));
    const status=statusParts.join(t(lang,"miniSep"));
    const baseAria=next.text?t(lang,"miniAriaWithNext",{title:p.title,status,progress:value,next:next.text}):t(lang,"miniAriaNoNext",{title:p.title,status,progress:value});
    const aria=catColor?baseAria+t(lang,"miniSep")+p.category:baseAria;
    const row=parent.createDiv({cls:"pb-list-row",attr:{role:"button",tabindex:"0","aria-label":aria,"data-project-id":p.id,"data-pb-order":JSON.stringify(isTask(p)?[p.title]:[p.updated_at,p.title])}});
    decorateStatus(row,p);
    const first=row.createDiv({cls:"pb-list-main"});
    first.createEl("span",{cls:"pb-list-title",text:p.title,attr:{title:p.title}});
    first.createEl("strong",{cls:"pb-list-percent",text:value+"%"});
    const second=row.createDiv({cls:"pb-list-meta"});
    second.createEl("span",{cls:"pb-list-status",text:status,attr:{title:status}});
    if(catColor)second.createEl("span",{cls:"pb-list-cat pb-cat-badge",text:p.category,attr:{"data-pb-cat-color":catColor,title:p.category}});
    second.createEl("span",{cls:"pb-list-next",text:next.text,attr:{"data-tone":next.tone,title:next.text}});
    const conflict=conflictError(p);
    if(conflict){
      const label=t(lang,recordConflicts(p).length?"duplicateFiles":"parentDuplicateFiles");
      row.createEl("small",{cls:"pb-conflict-badge",text:label,attr:{title:errText(conflict,lang)}});
      row.setAttribute("aria-label",aria+" · "+label);
    }
    const open=()=>{if(!this.sheet&&!this.drag&&!this.pending.has(p.id)&&Date.now()-(this.dragEnded||0)>300)new CardModal(this.app,this,p).open();};
    row.addEventListener("click",open);
    row.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();if(!e.repeat)open();}});
  }
  kanbanOrderState(p){
    if(this.mode!=="kanban"||!p)return null;
    const parent=this.projects.find(x=>x.id===this.selectedProject);
    const source=parent?parent.tasks:this.projects;
    if(!source.some(x=>x.id===p.id))return null;
    const fullLane=sortKanbanLane(source.filter(x=>x.status===p.status));
    const visibleLane=sortKanbanLane(filterProjects(source,this.filter).filter(x=>x.status===p.status));
    const idx=visibleLane.findIndex(x=>x.id===p.id);
    if(idx<0)return null;
    const laneKey=(this.selectedProject||"")+":"+p.status;
    const busy=this.lanePending.has(laneKey)||this.pending.has(p.id);
    return {fullLane,visibleLane,idx,len:visibleLane.length,canTop:idx>0,canUp:idx>0,canDown:idx<visibleLane.length-1,busy};
  }
  renderOrderButtons(container,p,inSheet=false){
    const state=this.kanbanOrderState(p);
    if(!state)return;
    const lang=this.lang(),conflict=!!conflictError(p);
    const group=container.createDiv({cls:"pb-order-actions",attr:{role:"group","aria-label":t(lang,"orderSectionLabel")}});
    for(const [action,key,enabled,targetIdx] of [
      ["top","moveTopBtn",state.canTop,0],
      ["up","moveUpBtn",state.canUp,state.idx-1],
      ["down","moveDownBtn",state.canDown,state.idx+2]
    ]){
      const b=group.createEl("button",{cls:"pb-order-btn",text:t(lang,key),attr:{type:"button","data-order-action":action}});
      if(!enabled||state.busy||conflict)b.disabled=true;
      b.addEventListener("click",()=>this.reorderCard(p,targetIdx,{action,inSheet}));
    }
  }
  restoreOrderButtonFocus({id,action,inSheet}){
    if(!this.alive)return;
    const doc=this.contentEl?.ownerDocument;
    if(!doc)return;
    let root=null;
    if(inSheet){
      if(this.sheet&&this.sheet.record?.id===id)root=this.sheet.contentEl;
    }else if(this.board&&typeof this.board.querySelectorAll==="function"){
      root=[...this.board.querySelectorAll(".pb-card")].find(el=>el.getAttribute("data-project-id")===id)||null;
    }
    if(!root||typeof root.querySelector!=="function")return;
    const ae=doc.activeElement;
    if(ae&&ae!==doc.body&&ae!==doc.documentElement&&!root.contains(ae)&&!(this.contentEl?.contains?.(ae)&&ae.closest?.(".pb-order-actions")))return;
    const order=action==="down"?["down","up","top"]:action==="top"?["top","up","down"]:["up","down","top"];
    let btn=null;
    for(const act of order){
      btn=root.querySelector('.pb-order-btn[data-order-action="'+act+'"]:not(:disabled)');
      if(btn)break;
    }
    if(!btn)return;
    btn.focus?.({preventScroll:true});
    if(!inSheet&&typeof btn.getBoundingClientRect==="function"&&typeof this.contentEl?.getBoundingClientRect==="function"){
      const br=btn.getBoundingClientRect(),vr=this.contentEl.getBoundingClientRect();
      if(br.top<vr.top||br.bottom>vr.bottom)btn.scrollIntoView?.({block:"nearest"});
    }
  }
  // sheet: closes the detail dialog before an action opens something else.
  renderCard(parent,p,kanban,sheet=null){
      if(!sheet&&this.plugin.display.look==="blueprint"){this.renderMini(parent,p,kanban);return;}
      const lang=this.lang();
      const act=fn=>()=>{sheet?.();return fn();};
      const card=parent.createDiv({cls:"pb-card"});
      card.setAttribute("data-project-id",p.id);
      const visual=decorateStatus(card,p),conflict=conflictError(p);
      const mode=this.plugin.display.cardMode;
      const top=card.createDiv({cls:"pb-card-top"});
      const catColor=this.categoryColor(p.category);
      top.createEl("span",{cls:catColor?"pb-category pb-cat-badge":"pb-category",text:p.category,attr:catColor?(sheet?{"data-pb-cat-color":catColor}:{"data-pb-cat-color":catColor,title:p.category}):undefined});
      if(!sheet)top.createEl("span",{cls:"pb-status",text:statusLabel(p.status,lang)}); // The sheet shows it in the status row.
      overdueBadge(top,visual,lang);
      card.createEl("h3",{text:p.title});
      if(conflict){
        card.createEl("strong",{cls:"pb-conflict-badge",text:t(lang,recordConflicts(p).length?"duplicateFiles":"parentDuplicateFiles")});
        card.createEl("p",{cls:"pb-error",text:errText(conflict,lang)});
      }
      const context=mode==="compact"?card.createEl("details",{cls:"pb-card-context"}):card;
      if(mode==="compact")context.createEl("summary",{text:t(lang,"cardInfoSummary")});
      const meta=context.createDiv({cls:"pb-meta"});
      meta.createEl("span",{cls:"pb-priority",text:t(lang,"cardPriority",{priority:priorityLabel(p.pb_priority,lang)})});
      const dates=effectiveDates(p);
      if(dates.start)meta.createEl("span",{cls:"pb-card-date",text:t(lang,"cardStart",{date:dates.start})});
      if(dates.due)meta.createEl("span",{cls:"pb-card-date",text:t(lang,"cardDue",{date:dates.due})});
      if(dates.derived)meta.createEl("span",{text:t(lang,"cardDerivedDates")});
      if(p.pb_archived)meta.createEl("span",{text:t(lang,"archived")});
      if(p.description)context.createEl("p",{cls:"pb-description",text:p.description});
      const figure=sheet?card.createDiv({cls:"pb-sheet-progress"}):card;
      const progress=figure.createDiv({cls:"pb-progress-label"});
      progress.createEl("span",{text:t(lang,activeTasks(p).length?"progressSubtaskAvg":"progressLabel")});progress.createEl("strong",{text:displayProgress(p)+"%"});
      if(sheet&&this.plugin.display.look==="blueprint")this.renderProgressArt(figure,displayProgress(p));
      const bar=card.createEl("progress",{attr:{max:"100",value:String(displayProgress(p)),"aria-label":t(lang,"progressAria",{title:p.title})}});
      bar.value=displayProgress(p);
      if(p.pb_related_notes.length || p.pb_related_folder){
        const related=card.createEl("details",{cls:"pb-related"});if(mode==="detailed")related.open=true;
        const n=p.pb_related_notes.length;
        const relKey=p.pb_related_folder?(n===1?"relatedSummaryFolderOne":"relatedSummaryFolderOther"):(n===1?"relatedSummaryOne":"relatedSummaryOther");
        related.createEl("summary",{text:t(lang,relKey,{n})});
        const openRelated=path=>act(()=>this.store.openRelated(path).catch(e=>new Notice(errText(e,this.lang()))))();
        for(const path of p.pb_related_notes){
          const b=related.createEl("button",{text:relatedPathLabel(this.app,path,lang)});b.addEventListener("click",()=>openRelated(path));
        }
        if(p.pb_related_folder){
          const folder=related.createEl("button",{text:t(lang,"browseFolder",{folder:relatedPathLabel(this.app,p.pb_related_folder,lang,true)})});
          const results=related.createDiv({cls:"pb-folder-results"});
          folder.addEventListener("click",()=>{
            results.empty();
            try{
              const paths=this.store.folderNotes(p.pb_related_folder);
              const countKey=paths.length>100?"folderNotesCapped":paths.length===1?"folderNotesOne":"folderNotesOther";
              results.createEl("p",{text:t(lang,countKey,{n:paths.length})});
              for(const path of paths.slice(0,100)){const b=results.createEl("button",{text:path});b.addEventListener("click",()=>openRelated(path));}
            }catch(e){results.createEl("p",{text:errText(e,this.lang())});}
          });
        }
      }
      if(sheet){
        const states=card.createDiv({cls:"pb-states",attr:{role:"group","aria-label":t(lang,"statusLabel")}});
        for(const [value,label] of statusOptions(lang)){
          const b=states.createEl("button",{text:label,attr:{type:"button","aria-pressed":String(value===p.status)}});
          if(conflict)b.disabled=true;
          b.addEventListener("click",()=>value===p.status?undefined:act(()=>this.moveStatus(p,value))());
        }
        if(this.mode==="kanban")this.renderOrderButtons(card,p,true);
      }else if(kanban){
        const move=field(card,t(lang,"moveToStatus"),"select",{"aria-label":t(lang,"moveToStatusAria",{title:p.title})});
        for(const [v,l] of statusOptions(lang))addOption(move,v,l);
        move.value=p.status;move.disabled=this.pending.has(p.id)||!!conflict;
        move.addEventListener("change",async()=>{
          if(move.value===p.status||this.pending.has(p.id))return;
          move.disabled=true;await this.moveStatus(p,move.value);
        });
        this.enableDrag(card,p);
      }
      const shortcuts=card.createDiv({cls:"pb-card-shortcuts"});
      if(!isTask(p)){
        const taskBtn=shortcuts.createEl("button",{text:taskCount(p,lang)});
        iconButton(taskBtn,"list-tree");taskBtn.addEventListener("click",act(()=>{this.selectedProject=p.id;this.scope.value=p.id;this.renderCards();}));
      }
      const ms=milestones(p);
      const milestoneButton=shortcuts.createEl("button",{text:t(lang,"milestonesBtn",{done:ms.filter(m=>m.done).length,total:ms.length})});
      iconButton(milestoneButton,"flag");if(conflict)milestoneButton.disabled=true;milestoneButton.addEventListener("click",act(()=>this.editMilestones(p)));
      const ownTodos=filterTodos(this.todos,isTask(p)?p.id:todoScopeIds([p],p.id),"all");
      const todo=shortcuts.createEl("button",{text:t(lang,"todosBtn",{done:ownTodos.filter(x=>x.done).length,total:ownTodos.length})});
      iconButton(todo,"list-checks");todo.addEventListener("click",act(()=>{this.todoScope=p.id;this.todoFilter="open";this.todoQuery="";this.mode="todo";this.renderCards();}));
      const next=ms.find(m=>!m.done);
      if(next)card.createEl("small",{cls:"pb-milestone-caption",text:t(lang,next.date<localToday()?"nextMilestoneOverdue":"nextMilestone",{date:next.date,title:next.title})});
      const tools=card.createEl("details",{cls:"pb-card-tools"});if(mode==="detailed")tools.open=true;
      tools.createEl("summary",{text:t(lang,"moreActions")});
      if(!sheet&&kanban)this.renderOrderButtons(tools,p,false);
      if(!isTask(p)&&!isLegacy(p)){const addTask=tools.createEl("button",{text:t(lang,"addSubtaskBtn")});if(conflict)addTask.disabled=true;addTask.addEventListener("click",act(()=>this.edit(null,p)));}
      const organize=tools.createEl("button",{text:t(lang,isLegacy(p)?"convertLegacyBtn":"organizePathBtn")});
      if(conflict)organize.disabled=true;
      organize.addEventListener("click",act(()=>{if(this.allowChange(p))new ReorganizeModal(this.app,this.store,p,()=>this.reload()).open();}));
      const buttons=card.createDiv({cls:"pb-actions"});
      const open=buttons.createEl("button",{text:t(lang,"openNoteBtn")});
      const edit=buttons.createEl("button",{text:t(lang,isTask(p)?"editSubtaskBtn":"editProjectBtn")});
      iconButton(open,"file-text");iconButton(edit,"pencil");if(conflict)edit.disabled=true;
      open.addEventListener("click",act(async()=>{try{await this.store.open(p);}catch(e){new Notice(errText(e,this.lang()));}}));
      edit.addEventListener("click",act(()=>this.edit(p)));
  }
  // Shared by the status menu and dragging, so both follow the same rules.
  async moveStatus(p,next){
    if(next===p.status||this.pending.has(p.id)||!this.allowChange(p))return;
    const lang=this.lang();
    this.pending.add(p.id);
    // The value before completion is not stored: planned restarts at 0, other states keep 100 and say so.
    const progress=next==="done"?100:p.status==="done"&&next==="planned"?0:p.progress;
    const check=p.status==="done"&&progress===100&&!activeTasks(p).length;
    let failed=false;
    try{await this.store.update(p,{...p,status:next,progress});new Notice(t(lang,check?"movedToStatusCheck100":"movedToStatus",{status:statusLabel(next,lang)}));}
    catch(e){failed=true;new Notice(errText(e,lang,"statusChangeFailed"));}
    finally{this.pending.delete(p.id);await this.reload({forceRender:failed});}
  }
  async reorderCard(p,targetVisIdx,focusCtx=null){
    const state=this.kanbanOrderState(p);
    if(!state||!this.allowChange(p))return;
    const lang=this.lang(),laneKey=(this.selectedProject||"")+":"+p.status;
    if(this.lanePending.has(laneKey)){new Notice(t(lang,"errBoardOrderBusy"));return;}
    const wantFocus=focusCtx?{id:p.id,action:focusCtx.action,inSheet:!!focusCtx.inSheet}:null;
    if(wantFocus)this.pendingOrderFocus=wantFocus;
    this.lanePending.add(laneKey);
    this.sheet?.refresh();
    try{
      const res=await this.store.reorderLane({
        parentId:this.selectedProject||"",
        status:p.status,
        expectedLane:this.store.laneSnapshot(state.fullLane),
        visibleIds:state.visibleLane.map(x=>x.id),
        movedId:p.id,
        targetVisIdx
      });
      if(res.written.length)new Notice(t(lang,"boardOrderSaved"));
    }catch(e){
      new Notice(errText(e,lang,"boardOrderFailed"));
    }finally{
      this.lanePending.delete(laneKey);
      await this.reload({forceRender:true});
      if(wantFocus&&this.pendingOrderFocus===wantFocus){
        this.pendingOrderFocus=null;
        this.restoreOrderButtonFocus(wantFocus);
      }
    }
  }
  async resetLaneOrder(status,targets){
    const parent=this.projects.find(p=>p.id===this.selectedProject);
    const source=parent?parent.tasks:this.projects;
    const fullLane=sortKanbanLane(source.filter(p=>p.status===status));
    const laneKey=(this.selectedProject||"")+":"+status;
    if(this.lanePending.has(laneKey))throw pbError("errBoardOrderBusy");
    this.lanePending.add(laneKey);
    try{
      return await this.store.resetLaneOrder({
        parentId:this.selectedProject||"",
        status,
        expectedLane:this.store.laneSnapshot(fullLane),
        targetIds:targets.map(x=>x.id)
      });
    }finally{
      this.lanePending.delete(laneKey);
      await this.reload({forceRender:true});
    }
  }
  // Mouse: drag after a small move. Touch: hold first, so an ordinary swipe still scrolls.
  // Listeners stay on the card because a touch keeps its original target until it ends.
  enableDrag(card,p){
    if(this.pending.has(p.id)||conflictError(p))return;
    const blocked=e=>this.drag||this.pending.has(p.id)||!!e.target?.closest?.("button,select,input,textarea,a,summary,label");
    const far=(a,b,limit)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)>limit;
    card.addEventListener("mousedown",e=>{
      if(e.button!==0||blocked(e))return;
      const doc=card.ownerDocument,origin={clientX:e.clientX,clientY:e.clientY};let own=null;
      const stop=()=>{doc.removeEventListener("mousemove",move);doc.removeEventListener("mouseup",up);if(this.mouseStop===stop)this.mouseStop=null;};
      const move=ev=>{
        if(!(ev.buttons&1)){stop();if(own&&this.drag===own)this.endDrag();return;}
        if(!own){if(!far(ev,origin,6))return;if(this.drag){stop();return;}own=this.startDrag(card,p,origin);}
        if(this.drag!==own)return; // Cancelled: keep listening, so the release is not taken for a click.
        ev.preventDefault();this.moveDrag(ev);
      };
      const up=ev=>{if(ev.button!==0)return;stop();if(own)this.dragEnded=Date.now();if(own&&this.drag===own)this.dropDrag(ev);};
      this.mouseStop?.();this.mouseStop=stop;
      doc.addEventListener("mousemove",move);doc.addEventListener("mouseup",up);
    });
    let origin=null,held=null,watch=null;
    const release=()=>{clearTimeout(this.holdTimer);origin=null;held=null;if(watch){card.ownerDocument.removeEventListener("touchstart",watch,true);watch=null;}};
    const abort=()=>{const own=held;release();if(own&&this.drag===own)this.endDrag();};
    card.addEventListener("touchstart",e=>{
      if(e.touches.length!==1){abort();return;}
      if(blocked(e))return;
      const t=e.touches[0];origin={clientX:t.clientX,clientY:t.clientY};held=null;clearTimeout(this.holdTimer);
      // A second finger anywhere means a gesture, not a drag; the card alone would not see it.
      if(!watch){watch=ev=>{if(ev.touches.length>1)abort();};card.ownerDocument.addEventListener("touchstart",watch,{capture:true,passive:true});}
      this.holdTimer=setTimeout(()=>{if(!origin||this.drag||!this.alive||!card.isConnected)return;held=this.startDrag(card,p,origin);this.moveDrag(origin);},350);
    },{passive:true});
    card.addEventListener("touchmove",e=>{
      const t=e.touches[0];
      if(held){if(e.cancelable)e.preventDefault();e.stopPropagation();if(this.drag===held)this.moveDrag(t);return;}
      if(origin&&far(t,origin,8))release();
    },{passive:false});
    card.addEventListener("touchend",e=>{
      const own=held;release();
      if(own){if(e.cancelable)e.preventDefault();e.stopPropagation();if(this.drag===own)this.dropDrag(e.changedTouches[0]);}
    });
    card.addEventListener("touchcancel",abort);
    card.addEventListener("contextmenu",e=>{if(held)e.preventDefault();});
  }
  // Keep the tray away from the pointer: docked at the bottom, else lifted above it, else the same with one compact row.
  placeTray(tray,y,height){
    const fits=()=>{
      if(y<tray.getBoundingClientRect().top-24)return true;
      tray.classList.add("pb-drag-tray-raised");
      const own=tray.getBoundingClientRect().height;
      tray.style.bottom=Math.max(0,Math.min(height-y+40,height-own))+"px";
      return y-40>=own;
    };
    if(fits())return;
    tray.classList.remove("pb-drag-tray-raised");tray.style.bottom="";tray.classList.add("pb-drag-tray-compact");
    fits();
  }
  startDrag(card,p,origin){
    this.endDrag();clearTimeout(this.holdTimer);
    const doc=card.ownerDocument,win=doc.defaultView,board=this.board,lang=this.lang();
    // Attached to body: the board's own container styles would otherwise shift fixed positions.
    const layer=doc.body.createDiv({cls:"pb-drag-layer"});
    layer.setAttribute("data-pb-look",this.plugin.display.look);
    layer.style.setProperty("--pb-scale",String(this.plugin.display.font/100));
    const line=layer.createDiv({cls:"pb-drop-line"});line.hidden=true;
    const targets=[];let tray=null;
    // Not every lane is reachable in single-lane or scrolled boards, so offer all four statuses.
    if(board.getAttribute("data-single")==="true"||board.scrollWidth>board.clientWidth+4){
      tray=layer.createDiv({cls:"pb-drag-tray"});
      tray.createDiv({cls:"pb-drag-title",text:t(lang,"dragTitle",{title:p.title})});
      for(const [status,label] of statusOptions(lang)){
        const el=tray.createDiv({cls:"pb-drag-target",text:label});
        if(status===p.status){el.addClass("pb-drag-current");el.createEl("span",{text:t(lang,"dragCurrent")});}
        el.setAttribute("data-status",status);targets.push({status,el});
      }
    }
    if(tray)this.placeTray(tray,origin.clientY,win.innerHeight);
    let dragPad=false,prevPad="";
    if(tray&&!tray.classList.contains("pb-drag-tray-raised")){
      const trayRect=tray.getBoundingClientRect();
      const scroller=this.scrollContainerFor(board);
      const laneEl=card.closest?.(".pb-lane");
      const lastCard=laneEl?[...laneEl.children].filter(el=>el.classList?.contains("pb-card")).at(-1):null;
      if(lastCard&&scroller){
        const maxScroll=Math.max(0,scroller.scrollHeight-scroller.clientHeight);
        const atBottomLastBot=lastCard.getBoundingClientRect().bottom-(maxScroll-scroller.scrollTop);
        const need=Math.max(0,Math.ceil(atBottomLastBot-(trayRect.top-16)));
        if(need>0){
          const scrollerBot=scroller===doc.scrollingElement?win.innerHeight:scroller.getBoundingClientRect().bottom;
          const scrollerPad=parseFloat(win?.getComputedStyle?.(scroller)?.paddingBottom)||0;
          const slack=maxScroll>0?0:Math.max(0,Math.ceil(scrollerBot-(board.getBoundingClientRect().bottom+scrollerPad)));
          prevPad=board.style.paddingBottom;
          const curBoardPad=parseFloat(win?.getComputedStyle?.(board)?.paddingBottom)||0;
          board.style.paddingBottom=(curBoardPad+need+slack)+"px";
          dragPad=true;
        }
      }
    }
    const ghost=layer.createDiv({cls:"pb-drag-ghost",text:p.title});ghost.setAttribute("data-status",p.status);
    const lanes=[...board.querySelectorAll(".pb-lane")].map(el=>({status:el.getAttribute("data-lane"),el}));
    const key=e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();this.endDrag();}},blur=()=>this.endDrag();
    const vis=()=>{if(doc.hidden)this.endDrag();};
    // Scrolling moves the lanes under a still pointer, so the highlight must follow.
    const scrolled=()=>{if(this.drag?.point)this.updateDragHighlight(this.drag.point);};
    doc.addEventListener("keydown",key,true);win.addEventListener("blur",blur);doc.addEventListener("visibilitychange",vis);doc.addEventListener("scroll",scrolled,true);
    card.addClass("pb-dragging");board.addClass("pb-drag-active");
    const drag={card,p,origin,moved:false,layer,line,tray,ghost,targets,lanes,board,status:"",reorder:null,scrollDelay:null,scrollTimer:null,scrollSpeed:0,scroller:null,clean:()=>{
      if(drag.scrollDelay){clearTimeout(drag.scrollDelay);drag.scrollDelay=null;}
      if(drag.scrollTimer){clearInterval(drag.scrollTimer);drag.scrollTimer=null;}
      drag.scrollSpeed=0;drag.scroller=null;
      doc.removeEventListener("keydown",key,true);win.removeEventListener("blur",blur);doc.removeEventListener("visibilitychange",vis);doc.removeEventListener("scroll",scrolled,true);
      card.classList.remove("pb-dragging");board.classList.remove("pb-drag-active");
      if(dragPad)board.style.paddingBottom=prevPad;
      for(const x of [...targets,...lanes])x.el.classList.remove("pb-drop-over");
      layer.remove();
    }};
    this.drag=drag;return drag;
  }
  dropStatusAt(point,targets,lanes,board,tray=null){
    const inside=r=>point.clientX>=r.left&&point.clientX<=r.right&&point.clientY>=r.top&&point.clientY<=r.bottom;
    const target=targets.find(t=>inside(t.rect));if(target)return target.status;
    // Gaps and margins of the tray are empty space, not the column hidden behind it.
    if(tray&&inside(tray)||!inside(board))return "";
    // Lanes differ in height; the whole column counts.
    return lanes.find(l=>point.clientX>=l.rect.left&&point.clientX<=l.rect.right)?.status||"";
  }
  sameLaneDrop(point,d,visible){
    const laneObj=d.lanes.find(l=>l.status===d.p.status);
    if(!laneObj)return null;
    const cards=[...laneObj.el.children].filter(el=>el.classList?.contains("pb-card"));
    if(cards.length<2)return null;
    let draggedIdx=cards.indexOf(d.card);
    if(draggedIdx<0)draggedIdx=cards.findIndex(c=>c.getAttribute("data-project-id")===d.p.id);
    if(draggedIdx<0)return null;
    let slot=cards.length;
    for(let i=0;i<cards.length;i++){
      const r=cards[i].getBoundingClientRect();
      if(point.clientY<r.top+r.height/2){slot=i;break;}
    }
    if(slot===draggedIdx||slot===draggedIdx+1)return null;
    const laneRect=laneObj.el.getBoundingClientRect();
    let y;
    if(slot===0)y=cards[0].getBoundingClientRect().top-4;
    else if(slot===cards.length)y=cards[cards.length-1].getBoundingClientRect().bottom+4;
    else y=(cards[slot-1].getBoundingClientRect().bottom+cards[slot].getBoundingClientRect().top)/2;
    y=Math.max(visible.top+2,Math.min(visible.bottom-2,y));
    const left=Math.max(visible.left+4,laneRect.left+8),right=Math.min(visible.right-4,laneRect.right-8);
    return {slot,draggedIdx,left,top:y,width:Math.max(24,right-left)};
  }
  dragResult(point){
    const d=this.drag;
    // Ignore small wobbles after a hold.
    d.moved=d.moved||Math.hypot(point.clientX-d.origin.clientX,point.clientY-d.origin.clientY)>=24;
    if(!d.moved)return {status:"",reorder:null,inTray:false};
    const rects=list=>list.map(x=>({status:x.status,rect:x.el.getBoundingClientRect()}));
    const trayRect=d.tray?.getBoundingClientRect()||null;
    const inside=r=>!!r&&point.clientX>=r.left&&point.clientX<=r.right&&point.clientY>=r.top&&point.clientY<=r.bottom;
    if(trayRect&&inside(trayRect)){
      const target=rects(d.targets).find(t=>inside(t.rect));
      return {status:target?target.status:"",reorder:null,inTray:true};
    }
    const b=d.board.getBoundingClientRect(),v=this.contentEl.getBoundingClientRect();
    const win=d.board.ownerDocument?.defaultView;
    const padBottom=Math.min(32,parseFloat(win?.getComputedStyle?.(this.contentEl)?.paddingBottom)||0);
    let bottom=Math.min(b.bottom+padBottom,v.bottom);
    if(trayRect&&!d.tray.classList.contains("pb-drag-tray-raised"))bottom=Math.min(bottom,trayRect.top);
    const visible={left:Math.max(b.left,v.left),right:Math.min(b.right,v.right),top:Math.max(b.top,v.top),bottom};
    const status=this.dropStatusAt(point,rects(d.targets),rects(d.lanes),visible,trayRect);
    const reorder=status===d.p.status?this.sameLaneDrop(point,d,visible):null;
    return {status,reorder,inTray:false};
  }
  dragStatus(point){return this.dragResult(point).status;}
  scrollContainerFor(el){
    const doc=el?.ownerDocument,win=doc?.defaultView;
    if(this.contentEl&&this.contentEl.scrollHeight>this.contentEl.clientHeight+1)return this.contentEl;
    let cur=el;
    while(cur&&cur!==doc?.body){
      if(cur.scrollHeight>cur.clientHeight+1){
        const ov=win?.getComputedStyle?.(cur)?.overflowY||"";
        if(ov==="auto"||ov==="scroll"||ov==="overlay")return cur;
      }
      cur=cur.parentElement;
    }
    return this.contentEl||doc?.scrollingElement||null;
  }
  updateAutoScroll(point){
    const d=this.drag;if(!d)return;
    const stop=()=>{
      if(d.scrollDelay){clearTimeout(d.scrollDelay);d.scrollDelay=null;}
      if(d.scrollTimer){clearInterval(d.scrollTimer);d.scrollTimer=null;}
      d.scrollSpeed=0;
    };
    if(!d.moved){stop();return;}
    const scroller=this.scrollContainerFor(d.board);
    if(!scroller||scroller.scrollHeight<=scroller.clientHeight+1){stop();return;}
    const doc=d.board.ownerDocument,win=doc.defaultView;
    const trayRect=d.tray?.getBoundingClientRect()||null;
    const inTray=!!trayRect&&point.clientX>=trayRect.left&&point.clientX<=trayRect.right&&point.clientY>=trayRect.top&&point.clientY<=trayRect.bottom;
    if(inTray){stop();return;}
    const vr=scroller===doc.scrollingElement?{left:0,right:win.innerWidth,top:0,bottom:win.innerHeight}:scroller.getBoundingClientRect();
    if(point.clientX<vr.left||point.clientX>vr.right){stop();return;}
    let topBound=Math.max(0,vr.top),bottomBound=Math.min(win.innerHeight,vr.bottom);
    if(trayRect){
      if(!d.tray.classList.contains("pb-drag-tray-raised"))bottomBound=Math.min(bottomBound,trayRect.top);
      else if(trayRect.top<topBound+60)topBound=Math.max(topBound,trayRect.bottom);
    }
    const edge=56;
    let speed=0;
    if(point.clientY>=topBound-40&&point.clientY<topBound+edge){
      const ratio=Math.max(0,Math.min(1,(topBound+edge-point.clientY)/edge));
      speed=-Math.ceil(4+ratio*14);
    }else if(point.clientY>bottomBound-edge&&point.clientY<=bottomBound+40&&(!trayRect||d.tray.classList.contains("pb-drag-tray-raised")||point.clientY<trayRect.top)){
      const ratio=Math.max(0,Math.min(1,(point.clientY-(bottomBound-edge))/edge));
      speed=Math.ceil(4+ratio*14);
    }
    if(speed<0&&scroller.scrollTop<=0||speed>0&&scroller.scrollTop+scroller.clientHeight>=scroller.scrollHeight-1)speed=0;
    if(!speed){stop();return;}
    d.scrollSpeed=speed;d.scroller=scroller;
    if(!d.scrollTimer&&!d.scrollDelay){
      d.scrollDelay=setTimeout(()=>{
        d.scrollDelay=null;
        if(this.drag!==d||!d.scrollSpeed||!d.scroller)return;
        d.scrollTimer=setInterval(()=>{
          if(this.drag!==d||!d.scrollSpeed||!d.scroller){stop();return;}
          const before=d.scroller.scrollTop;
          d.scroller.scrollTop=before+d.scrollSpeed;
          if(d.scroller.scrollTop===before){stop();return;}
          if(d.point)this.updateDragHighlight(d.point);
        },16);
      },120);
    }
  }
  updateDragHighlight(point){
    const d=this.drag;if(!d)return;
    const res=this.dragResult(point);
    d.status=res.status;d.reorder=res.reorder;
    for(const x of [...d.targets,...d.lanes])x.el.classList.toggle("pb-drop-over",x.status===res.status&&res.status!==d.p.status);
    if(res.reorder){
      d.line.hidden=false;
      d.line.style.left=res.reorder.left+"px";
      d.line.style.top=res.reorder.top+"px";
      d.line.style.width=res.reorder.width+"px";
    }else d.line.hidden=true;
  }
  moveDrag(point){
    const d=this.drag;if(!d)return;
    d.point={clientX:point.clientX,clientY:point.clientY};
    // Keep the whole name on screen near the edges.
    const g=d.ghost.getBoundingClientRect(),half=g.width/2+8,vw=d.ghost.ownerDocument.defaultView.innerWidth;
    d.ghost.style.left=Math.max(half,Math.min(point.clientX,Math.max(half,vw-half)))+"px";d.ghost.style.top=Math.max(g.height*1.3+8,point.clientY)+"px";
    const t=d.tray?.getBoundingClientRect();d.ghost.classList.toggle("pb-drag-ghost-hidden",!!t&&point.clientY>=t.top&&point.clientY<=t.bottom+60);
    this.updateDragHighlight(point);
    this.updateAutoScroll(point);
  }
  dropDrag(point){
    const d=this.drag;if(!d)return;
    const res=this.dragResult(point);this.endDrag();
    if(res.status&&res.status!==d.p.status)return this.moveStatus(d.p,res.status);
    if(res.reorder)return this.reorderCard(d.p,res.reorder.slot);
  }
  endDrag(){const d=this.drag;this.drag=null;if(d)d.clean();}
  // A redraw or closing removes the cards, so any unfinished drag is dropped without saving.
  cancelDrag(){clearTimeout(this.holdTimer);this.mouseStop?.();this.endDrag();}
  renderKanban(projects,allSource=projects){
    const lang=this.lang();
    const selector=field(this.grid,t(lang,"kanbanLaneLabel"),"select");
    const autoLane=this.narrow?(["active","review","planned","done"].find(s=>projects.some(p=>p.status===s))||"planned"):"all";
    const selected=this.lane==="auto"?autoLane:this.lane;
    addOption(selector,"auto",t(lang,"kanbanAutoLane",{lane:autoLane==="all"?t(lang,"kanbanAllStatuses"):statusLabel(autoLane,lang)}));
    addOption(selector,"all",t(lang,"kanbanAllStatuses"));for(const [v,l] of statusOptions(lang))addOption(selector,v,l);
    selector.value=this.lane;selector.addEventListener("change",()=>{this.lane=selector.value;this.renderCards();});
    const lanesNav=this.grid.createDiv({cls:"pb-lane-tabs"});
    for(const [value,label] of statusOptions(lang)){
      const b=lanesNav.createEl("button",{text:label+" "+projects.filter(p=>p.status===value).length,attr:{"aria-pressed":String(selected===value)}});
      b.setAttribute("data-status",value);b.addEventListener("click",()=>{this.lane=value;this.renderCards();});
    }
    if(projects.length)this.grid.createEl("p",{cls:"pb-muted pb-drag-hint",text:t(lang,this.plugin.display.look==="blueprint"?"kanbanDragHintBlueprint":"kanbanDragHintClassic")});
    const board=this.grid.createDiv({cls:"pb-kanban",attr:{"data-single":String(selected!=="all")}});this.board=board;

    for(const [status,label] of statusOptions(lang)){
      if(selected!=="all"&&selected!==status)continue;
      const lane=board.createDiv({cls:"pb-lane",attr:{"data-lane":status}});
      lane.setAttribute("data-status",status);
      const group=sortKanbanLane(projects.filter(p=>p.status===status));
      const fullGroup=sortKanbanLane(allSource.filter(p=>p.status===status));
      const head=lane.createDiv({cls:"pb-lane-header"});
      head.createEl("h3",{cls:"pb-lane-heading",text:t(lang,"laneHeading",{status:label,n:group.length})});
      const orderedInLane=fullGroup.filter(p=>boardOrderValue(p)!==null);
      if(orderedInLane.length){
        const resetBtn=head.createEl("button",{cls:"pb-lane-reset",text:t(lang,"resetLaneOrderBtn"),attr:{type:"button"}});
        resetBtn.addEventListener("click",()=>new ResetLaneOrderModal(this.app,this,status,orderedInLane).open());
      }
      if(!group.length)lane.createEl("p",{cls:"pb-muted",text:t(lang,"laneEmpty")});
      for(const p of group)this.renderCard(lane,p,true);
    }
  }
  editTodo(t){if(this.allowChange(t))new TodoModal(this.app,this.plugin.todoStore,this.projects,t,this.mode==="myday"?"all":this.todoScope,()=>this.reload(),this.mode==="myday").open();}
  async changeTodo(t,patch,control){
    if(control.disabled||!this.allowChange(t))return;
    control.disabled=true;
    let failed=false;
    try{await this.plugin.todoStore.update(t,patch);}catch(e){failed=true;new Notice(errText(e,this.lang()));}finally{await this.reload({forceRender:failed});}
  }
  renderTodoRow(list,item,ctx=null){
    const lang=ctx?ctx.lang:this.lang(),today=ctx?ctx.today:localToday(),map=ctx?ctx.owners:null;
    const row=list.createDiv({cls:"pb-todo-row",attr:{"data-done":String(item.done)}});
    decorateStatus(row,item,"todo",today);
    const check=row.createEl("input",{attr:{type:"checkbox","aria-label":t(lang,"completeTodoAria",{title:item.title})}});check.checked=item.done;
    const conflict=conflictError(item);
    if(conflict)check.disabled=true;
    check.addEventListener("change",()=>this.changeTodo(item,{done:check.checked},check));
    const info=row.createDiv({cls:"pb-todo-info"});info.createEl("strong",{text:item.title});
    if(conflict){info.createEl("small",{cls:"pb-conflict-badge",text:t(lang,"duplicateFiles")});info.createEl("p",{cls:"pb-error",text:errText(conflict,lang)});}
    const meta=[todoOwner(item,this.projects,lang,map)];
    if(item.due_date)meta.push(!item.done&&item.due_date<today?t(lang,"todoDueOverdue",{date:item.due_date}):item.due_date);
    if(item.pb_my_day===today)meta.push(t(lang,"todoPlannedToday"));
    info.createEl("small",{text:meta.join(" · ")});
    if(item.notes)info.createEl("p",{text:item.notes});
    if(item.pb_related_notes?.length){
      const related=info.createEl("details",{cls:"pb-related"}),n=item.pb_related_notes.length;
      const opened=this.todoRelatedOpen??=new Set();related.open=opened.has(item.id);
      related.addEventListener("toggle",()=>{if(related.open)opened.add(item.id);else opened.delete(item.id);});
      related.createEl("summary",{text:t(lang,n===1?"relatedSummaryOne":"relatedSummaryOther",{n})});
      for(const path of item.pb_related_notes){
        const b=related.createEl("button",{text:relatedPathLabel(this.app,path,lang)});
        b.addEventListener("click",()=>this.store.openRelated(path).catch(e=>new Notice(errText(e,this.lang()))));
      }
    }
    const actions=row.createDiv({cls:"pb-todo-actions"});
    const edit=iconButton(actions.createEl("button",{text:t(lang,"editBtn")}),"pencil");if(conflict)edit.disabled=true;edit.addEventListener("click",()=>this.editTodo(item));
    if(!item.done){const pinned=item.pb_my_day===today;
      const pin=iconButton(actions.createEl("button",{text:t(lang,pinned?"unpinTodayBtn":"pinTodayBtn")}),pinned?"sun":"calendar-plus");
      if(conflict)pin.disabled=true;
      pin.addEventListener("click",()=>this.changeTodo(item,{pb_my_day:pinned?"":localToday()},pin));
    }
    const open=iconButton(actions.createEl("button",{text:t(lang,"openNoteBtn")}),"file-text");
    open.addEventListener("click",()=>this.plugin.todoStore.open(item).catch(e=>new Notice(errText(e,this.lang()))));
  }
  overviewSection(host,title,entries,ctx=null){
    const lang=ctx?ctx.lang:this.lang(),today=ctx?ctx.today:localToday();
    const rowCtx=ctx||{lang,today,owners:ownerMap(this.projects)};
    const section=host.createDiv({cls:"pb-overview-section"});
    section.createEl("h3",{text:t(lang,"sectionHeading",{title,n:entries.length})});
    if(!entries.length)section.createEl("p",{cls:"pb-empty",text:t(lang,"sectionEmpty")});
    for(const e of entries){
      if(e.type==="todo"){this.renderTodoRow(section,e.item,rowCtx);continue;}
      if(e.type==="milestone"){
        const row=section.createDiv({cls:"pb-agenda-row"}),info=row.createDiv();
        info.createEl("strong",{text:e.item.title});overdueBadge(info,decorateStatus(row,e.item,"milestone",today,e.date),lang);info.createEl("small",{text:t(lang,"overviewMilestoneCaption",{date:e.date,owner:e.owner.title})});
        row.createEl("button",{text:t(lang,"editMilestonesBtn")}).addEventListener("click",()=>this.editMilestones(e.owner));continue;
      }
      const p=e.item,row=section.createDiv({cls:"pb-agenda-row"});
      const info=row.createDiv();info.createEl("strong",{text:p.title});overdueBadge(info,decorateStatus(row,p,"project",today,e.date),lang);
      info.createEl("small",{text:t(lang,"overviewProjectCaption",{kind:t(lang,isTask(p)?"subtask":"project"),date:e.date,status:statusLabel(p.status,lang),progress:displayProgress(p)})});
      const edit=row.createEl("button",{text:t(lang,"editScheduleBtn")});edit.addEventListener("click",()=>this.edit(p));
    }
  }
  showOverview(){
    this.sheet?.close();this.mode="dashboard";
    if(this.alive&&this.grid)this.renderCards();
  }
  renderDashboard(){
    const lang=this.lang(),today=localToday(),d=overview(this.projects,this.todos,today),{host,mount}=this.detachedDiv("pb-overview");
    const ctx={lang,today,owners:ownerMap(this.projects)};
    this.setSummary([t(lang,"summaryDashboardAll"),d.today]," · ");
    const stats=host.createDiv({cls:"pb-metrics"});
    let openTodos=0;for(const x of d.available)if(!x.done)openTodos++;
    for(const [key,label,value] of [
      ["parents",t(lang,"metricProjects"),d.parents.length],
      ["tasks",t(lang,"metricSubtasks"),d.tasks.length],
      ["average",t(lang,"metricAvgProgress"),d.average===null?"—":d.average+"%"],
      ["openTodos",t(lang,"metricOpenTodos"),openTodos],
      ["overdue",t(lang,"metricOverdue"),d.overdue.length],
      ["dueToday",t(lang,"metricDueToday"),d.due.length]
    ]){
      const metric=stats.createDiv({cls:"pb-metric"});if(key==="overdue"&&value>0)metric.setAttribute("data-overdue","true");metric.createEl("small",{text:label});metric.createEl("strong",{text:String(value)});
    }
    const status=host.createDiv({cls:"pb-overview-section"});status.createEl("h3",{text:t(lang,"overviewProjectStatus")});
    const statusCounts={planned:0,active:0,review:0,done:0};for(const p of d.parents)statusCounts[p.status]=(statusCounts[p.status]||0)+1;
    for(const [key,label] of statusOptions(lang)){const count=statusCounts[key]||0,row=status.createDiv({cls:"pb-status-count"});row.setAttribute("data-status",key);row.createEl("span",{text:label});row.createEl("strong",{text:String(count)});}
    this.overviewSection(host,t(lang,"sectionOverdue"),d.overdue,ctx);
    this.overviewSection(host,t(lang,"sectionDueToday"),d.due,ctx);
    this.overviewSection(host,t(lang,"sectionUpcoming7"),d.upcoming,ctx);
    mount();
  }
  renderMyDay(){
    const lang=this.lang(),today=localToday(),d=overview(this.projects,this.todos,today),{host,mount}=this.detachedDiv("pb-overview");
    const ctx={lang,today,owners:ownerMap(this.projects)};
    this.setSummary([d.today,t(lang,"summaryMyDayPending",{n:d.overdue.length+d.due.length+d.pinned.length})]," · ");
    host.createEl("p",{cls:"pb-muted",text:t(lang,"myDayIntro")});
    this.overviewSection(host,t(lang,"sectionDueToday"),d.due,ctx);
    this.overviewSection(host,t(lang,"sectionOverdue"),d.overdue,ctx);
    this.overviewSection(host,t(lang,"sectionPlannedToday"),d.pinned.map(item=>({type:"todo",item})),ctx);
    this.overviewSection(host,t(lang,"sectionCompletedToday"),d.completed.map(item=>({type:"todo",item})),ctx);
    const more=host.createEl("button",{text:t(lang,"pickFromTodoBtn")});more.addEventListener("click",()=>{this.mode="todo";this.todoScope="all";this.todoFilter="open";this.todoQuery="";this.renderCards();});
    mount();
  }
  renderTodos(){
    const lang=this.lang(),today=localToday(),map=ownerMap(this.projects),{host,mount}=this.detachedDiv("pb-todo");
    const controls=host.createDiv({cls:"pb-todo-controls"});
    const scope=field(controls,t(lang,"todoScopeLabel"),"select");addOption(scope,"all",t(lang,"todoScopeAll"));addOption(scope,"",t(lang,"todoOwnerPersonal"));
    for(const p of this.projects){
      addOption(scope,p.id,activeTasks(p).length>0?t(lang,"todoScopeWithSubtasks",{label:p.title}):p.title);
      for(const task of p.tasks)addOption(scope,task.id,p.title+" / "+task.title);
    }
    if(this.todoScope!=="all"&&this.todoScope&&!map.has(this.todoScope))addOption(scope,this.todoScope,t(lang,"todoScopeMissing"));
    scope.value=this.todoScope;scope.addEventListener("change",()=>{this.todoScope=scope.value;this.renderCards();});
    const state=field(controls,t(lang,"todoFilterLabel"),"select");
    for(const [v,k] of [["open","todoFilterOpen"],["today","todoFilterToday"],["overdue","todoFilterOverdue"],["upcoming","todoFilterUpcoming"],["done","todoFilterDone"],["all","todoFilterAll"]])addOption(state,v,t(lang,k));
    state.value=this.todoFilter;state.addEventListener("change",()=>{this.todoFilter=state.value;this.renderCards();});
    const q=field(controls,t(lang,"todoSearchLabel"),"input",{type:"search"});q.value=this.todoQuery;
    const misnamed=this.plugin.todoStore.misnamed(this.todos);
    if(misnamed.length)iconButton(host.createEl("button",{text:t(lang,"todoRenameBtn",{n:misnamed.length}),cls:"pb-todo-rename"}),"file-pen").addEventListener("click",()=>new TodoRenameModal(this.app,this.plugin.todoStore,misnamed,()=>this.reload()).open());
    const list=host.createDiv({cls:"pb-todo-list"});
    const ctx={lang,today,owners:map};
    const draw=()=>{
      list.empty();const ids=this.todoScope==="all"?"all":todoScopeIds(this.projects,this.todoScope),items=filterTodos(this.todos,ids,this.todoFilter,this.todoQuery),all=filterTodos(this.todos,ids,"all");
      this.setSummary([t(lang,"summaryTodos",{n:all.length}),t(lang,"summaryShown",{n:items.length}),t(lang,"summaryDone",{n:all.filter(x=>x.done).length})],t(lang,"summarySepWide"));
      if(!items.length)list.createEl("p",{cls:"pb-empty",text:t(lang,"emptyTodos")});
      for(const item of items)this.renderTodoRow(list,item,ctx);
    };
    q.addEventListener("input",()=>{this.todoQuery=q.value;draw();});draw();
    mount();
  }
  renderCalendar(){
    const lang=this.lang(),today=localToday(),map=ownerMap(this.projects),{host,mount}=this.detachedDiv("pb-calendar");
    const range=calendarRange(this.calendarAnchor,this.calendarMode);
    const events=calendarEvents(this.projects,this.todos,range.begin,range.end,lang);
    this.setSummary([t(lang,events.length===1?"summaryCalEventsOne":"summaryCalEventsOther",{n:events.length})]," ");
    const controls=host.createDiv({cls:"pb-cal-controls"});
    const modes=controls.createDiv({cls:"pb-cal-nav"});
    for(const [mode,k] of [["month","calMonth"],["week","calWeek"],["day","calDay"]]){
      const b=modes.createEl("button",{text:t(lang,k),attr:{"aria-pressed":String(this.calendarMode===mode)}});
      b.addEventListener("click",()=>{this.calendarMode=mode;this.calendarAnchor=this.calendarSelected;this.renderCards();});
    }
    const nav=controls.createDiv({cls:"pb-cal-nav"});
    const move=delta=>{
      if(this.calendarMode==="month"){const d=new Date(range.begin*DAY);d.setUTCMonth(d.getUTCMonth()+delta);this.calendarAnchor=Math.floor(d.getTime()/DAY);}
      else this.calendarAnchor+=delta*(this.calendarMode==="week"?7:1);
      this.calendarSelected=this.calendarAnchor;this.renderCards();
    };
    nav.createEl("button",{text:t(lang,"navPrev")}).addEventListener("click",()=>move(-1));
    nav.createEl("button",{text:t(lang,"navToday")}).addEventListener("click",()=>{this.calendarAnchor=this.calendarSelected=dayIndex(localToday());this.renderCards();});
    nav.createEl("button",{text:t(lang,"navNext")}).addEventListener("click",()=>move(1));
    const jump=field(controls,t(lang,"jumpToDate"),"input",{type:"date"});jump.value=dayText(this.calendarSelected);
    jump.addEventListener("change",()=>{if(validDate(jump.value)){this.calendarAnchor=this.calendarSelected=dayIndex(jump.value);this.renderCards();}});
    host.createEl("h3",{text:this.calendarMode==="month"?dayText(range.begin).slice(0,7):range.end===range.begin?dayText(range.begin):t(lang,"dateRange",{start:dayText(range.begin),end:dayText(range.end)})});
    const byDate=new Map();
    for(const e of events){if(!byDate.has(e.date))byDate.set(e.date,[]);byDate.get(e.date).push(e);}
    if(this.calendarMode!=="day"){
      const dates=host.createDiv({cls:"pb-cal-grid"});
      for(const k of ["weekdayMon","weekdayTue","weekdayWed","weekdayThu","weekdayFri","weekdaySat","weekdaySun"])dates.createEl("span",{cls:"pb-cal-weekday",text:t(lang,k)});
      const offset=(new Date(range.begin*DAY).getUTCDay()+6)%7;
      for(let i=0;i<offset;i++)dates.createDiv({cls:"pb-cal-blank"});
      for(let d=range.begin;d<=range.end;d++){
        const date=dayText(d),count=(byDate.get(date)||[]).length;
        const b=dates.createEl("button",{cls:"pb-cal-date",attr:{"aria-label":t(lang,count===1?"calDayAriaOne":"calDayAriaOther",{date,n:count}),"aria-pressed":String(d===this.calendarSelected),"data-today":String(date===today)}});
        b.createEl("strong",{text:String(Number(date.slice(8)))});if(count)b.createEl("small",{text:t(lang,"calDayCount",{n:count})});
        b.addEventListener("click",()=>{this.calendarSelected=d;this.renderCards();});
      }
    }
    const agenda=host.createDiv({cls:"pb-overview-section"});
    const selectedDate=dayText(this.calendarSelected),items=byDate.get(selectedDate)||[];
    agenda.createEl("h3",{text:t(lang,"calDayHeading",{date:selectedDate,n:items.length})});
    if(!items.length)agenda.createEl("p",{cls:"pb-muted",text:t(lang,"calDayEmpty")});
    for(const e of items){
      const row=agenda.createDiv({cls:"pb-agenda-row"});
      const info=row.createDiv();info.createEl("strong",{text:e.item.title});overdueBadge(info,decorateStatus(row,e.item,e.type,today),lang);
      const caption=e.type==="milestone"
        ?t(lang,"calAgendaMilestone",{label:e.label,owner:e.owner.title,state:t(lang,e.item.done?"milestoneDone":"milestoneOpen")})
        :e.type==="todo"
          ?t(lang,e.item.done?"calAgendaTodoDone":"calAgendaTodo",{label:e.label,owner:todoOwner(e.item,this.projects,lang,map)})
          :t(lang,"calAgendaProject",{label:e.label,status:statusLabel(e.item.status,lang)});
      info.createEl("small",{text:caption});
      row.createEl("button",{text:t(lang,"editBtn")}).addEventListener("click",()=>e.type==="milestone"?this.editMilestones(e.owner):e.type==="todo"?this.editTodo(e.item):this.edit(e.item));
    }
    host.createEl("p",{cls:"pb-muted",text:t(lang,"calFooter")});
    mount();
  }
  pdfTitle(kind,lang=this.lang()){
    const key=kind==="report"?"pdfTitleReport":({cards:"pdfTitleCards",kanban:"pdfTitleKanban",gantt:"pdfTitleGantt",todo:"pdfTitleTodo",dashboard:"pdfTitleDashboard",myday:"pdfTitleMyDay",calendar:"pdfTitleCalendar"}[this.mode]);
    return t(lang,key);
  }
  pdfRows(kind,lang=this.lang()){
    const rows=[],parent=this.projects.find(p=>p.id===this.selectedProject);
    const source=parent?parent.tasks:this.projects,visible=filterProjects(source,this.filter);
    const overdueTag=t(lang,"pdfOverdueTag");
    const todoLine=item=>(item.done?t(lang,"pdfTodoDoneTag"):t(lang,"pdfTodoOpenTag"))+item.title+(item.due_date?" · "+item.due_date:"")+" · "+todoOwner(item,this.projects,lang)+(item.notes?"\n"+item.notes:"");
    // Overdue is written out as well as coloured, so it survives black-and-white printing.
    const todoRow=item=>{const {overdue}=statusVisual(item,"todo");return {text:(overdue?overdueTag:"")+todoLine(item),overdue};};
    const milestoneRow=(m,suffix="")=>{const {overdue}=statusVisual(m,"milestone");return {text:(overdue?overdueTag:"")+milestoneLine(m,lang)+suffix,overdue};};
    const add=(p,report=false,gantt=false)=>{
      const dates=effectiveDates(p);
      rows.push({
        heading:(isTask(p)?t(lang,"pdfSubtaskPrefix"):"")+p.title,
        text:t(lang,"pdfProjectMeta",{status:statusLabel(p.status,lang),progress:displayProgress(p),category:p.category,priority:priorityLabel(p.pb_priority,lang)})+"\n"
          +t(lang,"dateRange",{start:dates.start||t(lang,"pdfUnset"),end:dates.due||t(lang,"pdfUnset")})
          +(dates.derived?t(lang,"pdfDerivedSuffix"):"")+(p.pb_archived?t(lang,"pdfArchivedSuffix"):"")+(p.description?"\n"+p.description:"")
      });
      if(statusVisual(p).overdue)rows.push({text:t(lang,"pdfOverdueDue",{date:dates.due}),overdue:true});
      if(gantt){const bar=clipSchedule(p,this.timelineStart,this.timelineDays);if(bar)rows.push({bar});else rows.push({text:t(lang,schedule(p)?"pdfOutsideRange":"ganttUnscheduled")});}
      else rows.push({bar:{left:0,width:100,filled:displayProgress(p)}});
      for(const m of milestones(p)){
        const inside=dayIndex(m.date)>=this.timelineStart&&dayIndex(m.date)<this.timelineStart+this.timelineDays;
        rows.push(milestoneRow(m));
        if(gantt&&inside)rows.push({marker:{left:100*(dayIndex(m.date)-this.timelineStart+.5)/this.timelineDays,done:m.done}});
      }
      if(report){for(const item of this.todos.filter(x=>x.owner_id===p.id))rows.push(todoRow(item));if(p.pb_related_notes.length||p.pb_related_folder)rows.push({text:t(lang,"pdfRelated",{items:[...p.pb_related_notes,p.pb_related_folder].filter(Boolean).join("\n")})});}
    };
    if(kind==="report"){
      const linked=this.mode==="todo"&&this.todoScope!=="all"&&this.todoScope?this.projects.find(p=>p.id===this.todoScope||p.tasks.some(x=>x.id===this.todoScope)):null;
      for(const p of ["dashboard","myday","calendar"].includes(this.mode)?overview(this.projects,this.todos).parents:linked?[linked]:parent?[parent]:visible){add(p,true);for(const sub of p.tasks||[])if(!["dashboard","myday","calendar"].includes(this.mode)||!sub.pb_archived)add(sub,true);}
    }
    else if(this.mode==="calendar"){
      const range=calendarRange(this.calendarAnchor,this.calendarMode);
      rows.push({heading:t(lang,"pdfCalHeading"),text:t(lang,"dateRange",{start:dayText(range.begin),end:dayText(range.end)})});
      for(const e of calendarEvents(this.projects,this.todos,range.begin,range.end,lang)){const {overdue}=statusVisual(e.item,e.type);rows.push({overdue,text:(overdue?overdueTag:"")+e.date+" · "+e.label+" · "+e.item.title+(e.type==="milestone"?" · "+e.owner.title+" · "+t(lang,e.item.done?"milestoneDone":"milestoneOpen"):e.type==="todo"?" · "+todoOwner(e.item,this.projects,lang):" · "+statusLabel(e.item.status,lang))});}
    }
    else if(["dashboard","myday"].includes(this.mode)){
      const d=overview(this.projects,this.todos);
      rows.push({text:t(lang,"pdfOverviewDate",{date:d.today})});
      if(this.mode==="dashboard"){
        rows.push({heading:t(lang,"pdfTitleDashboard"),text:t(lang,"pdfDashboardSummary",{parents:d.parents.length,tasks:d.tasks.length,avg:d.average===null?"—":d.average+"%",todos:d.available.filter(x=>!x.done).length})});
        rows.push({text:statusOptions(lang).map(([key,label])=>label+" "+d.parents.filter(p=>p.status===key).length).join(" · ")});
      }
      const groups=this.mode==="dashboard"?[[t(lang,"sectionOverdue"),d.overdue],[t(lang,"sectionDueToday"),d.due],[t(lang,"sectionUpcoming7"),d.upcoming]]:[[t(lang,"sectionDueToday"),d.due],[t(lang,"sectionOverdue"),d.overdue],[t(lang,"sectionPlannedToday"),d.pinned.map(item=>({type:"todo",item}))],[t(lang,"sectionCompletedToday"),d.completed.map(item=>({type:"todo",item}))]];
      for(const [label,entries] of groups){rows.push({heading:t(lang,"sectionHeading",{title:label,n:entries.length})});for(const e of entries){if(e.type==="todo")rows.push(todoRow(e.item));else if(e.type==="milestone")rows.push(milestoneRow(e.item," · "+e.owner.title));else add(e.item);}}
    }
    else if(this.mode==="todo"){for(const item of filterTodos(this.todos,this.todoScope==="all"?"all":todoScopeIds(this.projects,this.todoScope),this.todoFilter,this.todoQuery))rows.push(todoRow(item));}
    else if(this.mode==="kanban"){
      const selected=this.lane==="auto"?(this.narrow?(["active","review","planned","done"].find(s=>visible.some(p=>p.status===s))||"planned"):"all"):this.lane;
      for(const [v,l] of statusOptions(lang)){if(selected!=="all"&&selected!==v)continue;rows.push({heading:l});for(const p of visible.filter(p=>p.status===v))add(p);}
    }else if(this.mode==="gantt"){
      rows.push({text:t(lang,"pdfGanttRange",{start:dayText(this.timelineStart),end:dayText(this.timelineStart+this.timelineDays-1)})});
      for(const p of visible.flatMap(p=>[p,...(this.expanded.has(p.id)?p.tasks||[]:[])]))add(p,false,true);
    }else for(const p of visible)add(p);
    if(!rows.length)rows.push({text:t(lang,"pdfEmpty")});return rows;
  }
  async exportPDF(kind,button){
    const lang=this.lang();
    button.disabled=true;
    try{
      const title=this.pdfTitle(kind,lang);
      const pdf=renderPDF(title,this.pdfRows(kind,lang),lang);
      await this.store.ensureFolder(EXPORT_FOLDER);
      const path=this.store.freeName(EXPORT_FOLDER+"/"+localToday()+" "+title,".pdf");
      const file=await this.app.vault.createBinary(path,pdf.buffer);
      new Notice(t(lang,"pdfSaved",{path}));
      try{await this.app.workspace.getLeaf(true).openFile(file);}catch(_){new Notice(t(lang,"pdfOpenFallback"));}
    }catch(e){new Notice(t(lang,"pdfFailed",{message:errText(e,lang)}));}finally{button.disabled=false;}
  }
  renderGantt(projects){
    const lang=this.lang(),{host,mount}=this.detachedDiv("pb-gantt");
    const range=host.createDiv({cls:"pb-gantt-toolbar"});
    const nav=range.createDiv({cls:"pb-gantt-nav"});
    const prev=nav.createEl("button",{text:t(lang,"navPrev")}), today=nav.createEl("button",{text:t(lang,"navToday")}), next=nav.createEl("button",{text:t(lang,"navNext")});
    const fields=range.createDiv({cls:"pb-gantt-fields"});
    const span=field(fields,t(lang,"ganttRangeLabel"),"select");
    for(const [v,k] of [["14","ganttWeeks2"],["28","ganttWeeks4"],["84","ganttWeeks12"],["182","ganttWeeks26"]])addOption(span,v,t(lang,k));
    span.value=String(this.timelineDays);
    const jump=field(fields,t(lang,"jumpToDate"),"input",{type:"date"});jump.value=dayText(this.timelineStart);
    const layout=field(fields,t(lang,"ganttLayoutLabel"),"select");
    for(const [v,k] of [["auto","optTimelineAuto"],["compact","optTimelineCompact"],["table","ganttLayoutTable"]])addOption(layout,v,t(lang,k));
    layout.value=this.timelineLayout;layout.addEventListener("change",()=>{this.timelineLayout=layout.value;this.renderCards();});
    const compact=this.timelineLayout==="compact"||this.timelineLayout==="auto"&&this.narrow;
    const begin=this.timelineStart,days=this.timelineDays, end=begin+days-1;
    const todayStr=localToday(),todayIdx=dayIndex(todayStr);
    const beginStr=dayText(begin),endStr=dayText(end),beginYear=beginStr.slice(0,4);
    prev.addEventListener("click",()=>{this.timelineStart-=this.timelineDays;this.renderCards();});
    next.addEventListener("click",()=>{this.timelineStart+=this.timelineDays;this.renderCards();});
    today.addEventListener("click",()=>{this.timelineStart=dayIndex(localToday());this.renderCards();});
    span.addEventListener("change",()=>{const v=Number(span.value);if([14,28,84,182].includes(v)){this.timelineDays=v;this.renderCards();}});
    jump.addEventListener("change",()=>{if(validDate(jump.value)){this.timelineStart=dayIndex(jump.value);this.renderCards();}});
    const scheduled=[],unscheduled=[];
    for(const root of projects){
      const open=this.expanded.has(root.id);
      const list=open&&root.tasks?.length?[root,...root.tasks]:[root];
      for(const p of list){
        const effective=effectiveDates(p),sched=effective.start&&effective.due?{start:dayIndex(effective.start),end:dayIndex(effective.due)}:null,ms=milestones(p);
        if(sched||ms.length||p.tasks?.length&&this.expanded.has(p.id))scheduled.push({p,effective,sched,ms});
        else unscheduled.push(p);
      }
    }
    const toggle=(p,container)=>{
      if(!p.tasks?.length)return;
      const active=activeTasks(p).length,archived=p.tasks.length-active,open=this.expanded.has(p.id);
      const key=open?(archived?"ganttCollapseTasksArchived":"ganttCollapseTasks"):(archived?"ganttExpandTasksArchived":"ganttExpandTasks");
      const b=container.createEl("button",{cls:"pb-gantt-toggle",text:t(lang,key,{active,archived})});
      b.addEventListener("click",()=>{if(this.expanded.has(p.id))this.expanded.delete(p.id);else this.expanded.add(p.id);this.renderCards();});
    };

    host.createEl("p",{cls:"pb-muted pb-gantt-period",text:t(lang,"ganttPeriodLegend",{start:beginStr,end:endStr})});
    const scroller=host.createDiv({cls:"pb-gantt-scroll"});
    const chart=scroller.createDiv({cls:"pb-gantt-chart",attr:{"data-layout":compact?"compact":"table"}});
    const header=chart.createDiv({cls:"pb-gantt-row pb-gantt-header"});
    header.createEl("div",{cls:"pb-gantt-name",text:t(lang,"ganttColProject")});
    const ruler=header.createDiv({cls:"pb-gantt-ruler"});
    const step=days<=28?7:days<=84?(compact?28:14):(compact?56:28);
    const lineStyles=[];
    for(let i=0;i<days;i+=step){
      const style="left:"+(i/days*100)+"%";
      lineStyles.push(style);
      ruler.createEl("span",{text:dayText(begin+i).slice(5),attr:{style}});
    }
    const todayStyle=todayIdx>=begin&&todayIdx<=end?"left:"+((todayIdx-begin)/days*100)+"%":null;
    const unschedText=t(lang,"ganttUnscheduled"),derivedShort=t(lang,"ganttDerivedShort");
    const jumpProjectText=t(lang,"ganttJumpProject"),jumpMilestoneText=t(lang,"ganttJumpMilestone");
    const msDoneText=t(lang,"milestoneDone"),msOpenText=t(lang,"milestoneOpen");
    for(const {p,effective,sched,ms} of scheduled){
      const row=chart.createDiv({cls:"pb-gantt-row","attr":{"data-project":p.id}});
      const visual=decorateStatus(row,p,"project",todayStr,effective.due);
      const name=row.createDiv({cls:"pb-gantt-name"});
      toggle(p,name);const b=name.createEl("button",{cls:"pb-gantt-title",text:(isTask(p)?"↳ ":"")+p.title});b.addEventListener("click",()=>this.edit(p));
      overdueBadge(name,visual,lang);
      const dates=name.createEl("small",{cls:"pb-gantt-dates"});
      const rangeText=sched?t(lang,"dateRange",{start:effective.start,end:effective.due}):unschedText;
      dates.createEl("span",{cls:"pb-date-full",text:rangeText});
      const sameYear=sched&&effective.start.slice(0,4)===effective.due.slice(0,4)&&effective.start.slice(0,4)===beginYear;
      dates.createEl("span",{cls:"pb-date-short",text:sameYear?effective.start.slice(5)+"–"+effective.due.slice(5):rangeText,attr:{title:rangeText}});
      const prog=displayProgress(p);
      dates.createEl("strong",{cls:"pb-gantt-percent",text:prog+"%"});if(effective.derived)dates.createEl("span",{cls:"pb-muted",text:derivedShort});
      const cell=row.createDiv({cls:"pb-gantt-track"});
      const clip=clipSchedule(p,begin,days,sched,prog);
      if(clip){
        for(const s of lineStyles)cell.createDiv({cls:"pb-gantt-line",attr:{style:s}});
        if(todayStyle)cell.createDiv({cls:"pb-gantt-today",attr:{style:todayStyle}});
        const bar=cell.createEl("button",{cls:"pb-gantt-bar",attr:{"data-status":p.status,style:"left:"+clip.left+"%;width:"+clip.width+"%","aria-label":p.title+" "+prog+"%","title":rangeText}});
        bar.setAttribute("data-status",visual.status);bar.setAttribute("data-overdue",String(visual.overdue));bar.createDiv({cls:"pb-gantt-fill",attr:{style:"width:"+clip.filled+"%"}});
        bar.createEl("span",{text:prog+"%"});bar.addEventListener("click",()=>this.edit(p));
      }else if(!sched){
        cell.setAttribute("data-empty","true");
        cell.createEl("span",{cls:"pb-muted",text:unschedText});
      }else{
        cell.setAttribute("data-empty","true");
        const goto=cell.createEl("button",{cls:"pb-gantt-outside",text:jumpProjectText});goto.addEventListener("click",()=>{this.timelineStart=sched.start;this.renderCards();});
      }
      for(const m of ms){
        const mr=chart.createDiv({cls:"pb-gantt-row pb-milestone-row"});
        const mv=decorateStatus(mr,m,"milestone",todayStr);
        const label=mr.createDiv({cls:"pb-gantt-name"});
        label.createEl("button",{cls:"pb-gantt-title",text:"◇ "+m.title}).addEventListener("click",()=>this.editMilestones(p));
        label.createEl("small",{text:t(lang,"ganttMilestoneMeta",{date:m.date,state:m.done?msDoneText:msOpenText})});overdueBadge(label,mv,lang);
        const track=mr.createDiv({cls:"pb-gantt-track"});
        const date=dayIndex(m.date);
        if(date>=begin&&date<=end){
          for(const s of lineStyles)track.createDiv({cls:"pb-gantt-line",attr:{style:s}});
          if(todayStyle)track.createDiv({cls:"pb-gantt-today",attr:{style:todayStyle}});
          const line=milestoneLine(m,lang);
          const marker=track.createEl("button",{cls:"pb-milestone-marker",attr:{style:"left:"+((date-begin+.5)/days*100)+"%","data-done":String(m.done),"aria-label":line,title:line}});
          marker.setAttribute("data-status",mv.status);marker.setAttribute("data-overdue",String(mv.overdue));marker.createEl("span");marker.addEventListener("click",()=>this.editMilestones(p));
        }else{
          track.setAttribute("data-empty","true");
          track.createEl("button",{cls:"pb-gantt-outside",text:jumpMilestoneText}).addEventListener("click",()=>{this.timelineStart=date;this.renderCards();});
        }
      }
    }
    if(!scheduled.length)host.createEl("p",{cls:"pb-muted",text:t(lang,"ganttNoScheduled")});
    if(unscheduled.length){
      const missing=host.createDiv({cls:"pb-unscheduled"});missing.createEl("h3",{text:t(lang,"ganttUnscheduledHeading",{n:unscheduled.length})});
      for(const p of unscheduled){toggle(p,missing);const b=missing.createEl("button",{text:t(lang,"ganttAddDatesBtn",{title:p.title})});b.addEventListener("click",()=>this.edit(p));}
    }
    mount();
  }
}

class ProjectBoard extends Plugin {
  lang(){return resolveLang(this.display?.lang);}
  onload(){
    this.unloaded=false;this.relatedRenameBatch=null;this.relatedViewDirty=false;this.settingsDirty=false;this.display=readDisplay(this.app);this.vaultEventSeq=0;this.queueFirstAt=0;
    this.store=new ProjectStore(this.app);this.todoStore=new TodoStore(this.app,this.store);this.categoryColorsStore=new CategoryColorsStore(this.app,this.store);
    this.registerView(TYPE,leaf=>new BoardView(leaf,this));
    const show=()=>this.activate().catch(e=>new Notice(errText(e,this.lang(),"openBoardFailed")));
    this.addRibbonIcon("layout-grid",APP_NAME,show);
    this.settingsTab=new BoardSettingTab(this.app,this);this.addSettingTab(this.settingsTab);
    this.addCommand({id:"check-reminder",name:t(this.lang(),"cmdCheckReminder"),callback:()=>this.checkReminder({force:true})});
    this.addCommand({id:"open-board",name:t(this.lang(),"cmdOpenBoard"),callback:show});
    const isTodoScope=p=>!!p&&(p===TODO_FOLDER||p.startsWith(TODO_FOLDER+"/"));
    const queue=(file,oldPath,event)=>{
      const p=file?.path;
      const inProject=!!p&&isScope(p)||!!oldPath&&isScope(oldPath),inTodo=isTodoScope(p)||isTodoScope(oldPath),inSettings=isSettingsScope(p)||isSettingsScope(oldPath);
      if(inProject||inTodo){
        if(inProject)this.store.invalidate(p,oldPath);
        if(inTodo)this.todoStore.invalidate(p,oldPath);
        this.vaultEventSeq=(this.vaultEventSeq||0)+1;
        this.invalidateReminderCheck();
        if(this.remindTimer)this.planReminder(3000);
      }
      if(inSettings){
        this.categoryColorsStore.invalidate(p,oldPath);
        if(!(inProject||inTodo))this.vaultEventSeq=(this.vaultEventSeq||0)+1;
      }
      if(inProject||inSettings)this.settingsDirty=true;
      if(event!=="modify"){
        const affected=path=>[p,oldPath].some(q=>q&&(path===q||path.startsWith(q+"/")));
        for(const leaf of this.app.workspace.getLeavesOfType(TYPE)){
          const v=leaf.view;
          if(v instanceof BoardView&&v.alive&&[...v.projects.flatMap(p=>[p,...p.tasks]),...v.todos].some(r=>[...(r.pb_related_notes||[]),r.pb_related_folder||""].some(affected)))this.relatedViewDirty=true;
        }
      }
      if(inProject||inTodo||inSettings||this.relatedViewDirty)this.scheduleVaultReload();
    };
    for(const event of ["create","modify","delete","rename"])this.registerEvent(this.app.vault.on(event,(file,oldPath)=>{
      if(event==="rename")this.queueRelatedRename(file,oldPath);
      queue(file,oldPath,event);
    }));
    // Obsidian must be open for a reminder: check after start and whenever it comes back to the front.
    this.app.workspace.onLayoutReady?.(()=>this.planReminder(5000));
    if(typeof document!=="undefined")this.registerDomEvent?.(document,"visibilitychange",()=>{if(document.visibilityState==="visible")this.planReminder(5000);});
    // A desktop window left open overnight is never hidden, but it does regain focus.
    if(typeof window!=="undefined")this.registerDomEvent?.(window,"focus",()=>this.planReminder(5000));
  }
  scheduleVaultReload(){
    const now=Date.now();if(!this.queueFirstAt)this.queueFirstAt=now;
    clearTimeout(this.timer);this.timer=null;
    // A folder rename can produce many child events plus our own modify
    // events. Wait for the ordered rename work, then refresh once.
    if(this.relatedRenameBatch)return;
    const wait=Math.max(0,Math.min(150,this.queueFirstAt+1000-now));
    this.timer=setTimeout(()=>{
      this.timer=null;this.queueFirstAt=0;if(this.unloaded)return;
      const seq=this.vaultEventSeq,force=this.relatedViewDirty,refreshSettings=this.settingsDirty;this.relatedViewDirty=false;this.settingsDirty=false;
      for(const leaf of this.app.workspace.getLeavesOfType(TYPE)){
        if(leaf.view instanceof BoardView&&(force||leaf.view.loadedEventSeq!==seq))leaf.view.reload({forceRender:!!force});
      }
      if(refreshSettings)this.settingsTab?.refreshCategoryColors?.();
    },wait);
  }
  queueRelatedRename(file,oldPath){
    if(this.unloaded||!oldPath||!file?.path||oldPath===file.path||!(file instanceof TFile||file instanceof TFolder))return;
    // Non-Markdown file renames cannot affect either supported reference type.
    if(file instanceof TFile&&!oldPath.toLowerCase().endsWith(".md")&&!file.path.toLowerCase().endsWith(".md"))return;
    const owner=this.store;
    const event={oldPath,newPath:file.path,folder:file instanceof TFolder,seq:++owner.renameSeq};
    owner.renameActive=true;
    if(this.relatedRenameBatch){this.relatedRenameBatch.push(event);return;}
    this.relatedRenameBatch=[event];
    this.relatedRenameWork=(async()=>{
      // Respect an already-running save, without occupying its queue.
      await owner.writes.tail;
      while(!this.unloaded&&this.store===owner&&this.relatedRenameBatch?.length){
        const batch=this.relatedRenameBatch;
        await updateRenamedLinks(this,batch);
        owner.pruneSavedRelated(batch.reduce((m,e)=>Math.max(m,e.seq||0),0));
        if(this.relatedRenameBatch===batch)this.relatedRenameBatch=[];
      }
    })().catch(e=>{if(!this.unloaded&&this.store===owner)new Notice(errText(e,this.lang()));}).finally(()=>{
      if(this.store!==owner)return;
      this.relatedRenameBatch=null;
      owner.renameActive=false;
      owner.pruneSavedRelated(owner.renameSeq);
      if(!this.unloaded)this.scheduleVaultReload();
    });
  }
  remindedToday(){if(this.remindedOn===localToday())return true;try{return this.app.loadLocalStorage(REMIND_KEY)===localToday();}catch{return false;}}
  invalidateReminderCheck(){this.remindRevision=(this.remindRevision||0)+1;this.remindQuietDay=null;}
  quietReminderToday(){return this.remindQuietDay===localToday();}
  planReminder(delay){
    if(this.unloaded||this.display.remind==="off"||this.remindedToday()||this.quietReminderToday())return;
    const now=Date.now();
    if(!this.remindTimer)this.remindLimit=now+30000;
    clearTimeout(this.remindTimer);
    const wait=Math.max(0,Math.min(delay,this.remindLimit-now));
    this.remindTimer=setTimeout(()=>{
      this.remindTimer=null;
      // Far too late means the device slept: files may be old, so wait again for a sync.
      if(Date.now()-now-wait>5000)this.planReminder(5000);else this.checkReminder();
    },wait);
  }
  // Reads only. Cache a quiet result in memory, never a failed or outdated read.
  async checkReminder({force=false,days}={}){
    if(this.unloaded||!force&&(this.display.remind==="off"||this.remindedToday()||this.quietReminderToday()))return;
    const turn=this.remindTurn=(this.remindTurn||0)+1,day=localToday(),revision=this.remindRevision,setting=this.display.remind,settingRevision=this.remindSettingRevision;
    this.remindQuietDay=null; // Even a forced recheck must invalidate the previous result on failure.
    try{
      const {projects,warnings:projectWarnings}=await this.store.list(),{items,warnings:todoWarnings}=await this.todoStore.list();
      if(this.unloaded||turn!==this.remindTurn||!force&&(this.display.remind==="off"||this.remindedToday()))return;
      const contextCurrent=day===localToday()&&setting===this.display.remind&&settingRevision===this.remindSettingRevision;
      if(!contextCurrent){
        if(force)return this.checkReminder({force,days});
        this.planReminder(3000);return;
      }
      const lang=this.lang(),unchanged=revision===this.remindRevision,selectedDays=days??setting;
      const range=selectedDays==="off"?7:Number(selectedDays),r=buildReminder(projects,items,range,localToday(),lang);
      if(!r.total){
        if(!unchanged)this.planReminder(3000);
        if(unchanged&&setting!=="off"&&range>=Number(setting)&&!projectWarnings?.length&&!todoWarnings?.length)this.remindQuietDay=day;
        if(!force)return;
        const next=overview(projects,items).next;
        const msg=next
          ?range
            ?t(lang,range===1?"reminderNoneRangeNextOne":"reminderNoneRangeNextOther",{days:range,date:next.date,entry:reminderEntry(next,projects,localToday(),lang)})
            :t(lang,"reminderNoneTodayNext",{date:next.date,entry:reminderEntry(next,projects,localToday(),lang)})
          :range
            ?t(lang,range===1?"reminderNoneRangeOne":"reminderNoneRangeOther",{days:range})
            :t(lang,"reminderNoneToday");
        new Notice(msg,8000);return;
      }
      this.showReminder(r);
      // A manual look counts only if reminders are enabled and it covers the current range.
      if(setting==="off"||force&&range<Number(setting))return;
      this.remindedOn=localToday();
      try{this.app.saveLocalStorage(REMIND_KEY,this.remindedOn);}catch{/* Reminding again is better than not at all. */}
    }catch(e){if(force){const cur=this.lang();new Notice(t(cur,"reminderCheckFailed",{message:errText(e,cur)}));}}
  }
  showReminder(r){
    this.reminder?.hide?.();
    const doc=typeof document==="undefined"?null:document;
    if(!doc?.createDocumentFragment){this.reminder=new Notice([r.title,...r.lines].join("\n"),0);return;}
    const lang=this.lang();
    const message=doc.createDocumentFragment(),add=(parent,tag,cls,text)=>{const el=doc.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;parent.appendChild(el);return el;};
    const box=add(message,"div","pb-reminder");
    add(box,"strong","",r.title);
    const list=add(box,"ul","");for(const line of r.lines)add(list,"li","",line);
    const open=add(box,"button","mod-cta",t(lang,"reminderViewList"));open.type="button";
    open.addEventListener("click",()=>this.openOverview().catch(e=>new Notice(errText(e,this.lang(),"openBoardFailed"))));
    // Stays until tapped, so it is not missed while a sync message comes and goes.
    this.reminder=new Notice(message,0);
  }
  async openOverview(){
    await this.activate();
    const leaf=this.app.workspace.getLeavesOfType(TYPE)[0];
    if(leaf?.view instanceof BoardView)leaf.view.showOverview();
  }
  saveDisplay(raw){
    const next=displayValues(raw),previous=this.display;
    this.app.saveLocalStorage(DISPLAY_KEY,next);
    this.display=next;
    if(previous.remind!==next.remind){this.remindSettingRevision=(this.remindSettingRevision||0)+1;this.invalidateReminderCheck();}
    for(const leaf of this.app.workspace.getLeavesOfType(TYPE))if(leaf.view instanceof BoardView)leaf.view.applyDisplaySettings(previous);
  }
  async activate(){
    const ws=this.app.workspace;
    let leaf=ws.getLeavesOfType(TYPE)[0];
    if(!leaf){leaf=ws.getLeaf(true);await leaf.setViewState({type:TYPE,active:true});}
    await ws.revealLeaf(leaf);
  }
  onunload(){
    // Leave open boards in place; Obsidian restores them when the plugin is reloaded or updated.
    clearTimeout(this.timer);this.timer=null;this.queueFirstAt=0;clearTimeout(this.remindTimer);this.remindTimer=null;this.unloaded=true;if(this.store){this.store.renameActive=false;this.store.savedRelatedSeq.clear();this.store.clearCache();}this.todoStore?.clearCache();this.categoryColorsStore?.clearCache();this.settingsTab?.hide();this.reminder?.hide?.();
  }
}
module.exports=ProjectBoard;
