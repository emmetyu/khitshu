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
    settingThemeName: "明暗",
    settingThemeDesc: "只影響起厝的畫面與視窗，Obsidian 的標題列、工具列與通知不會改變；設定只存在這台裝置。",
    optThemeAuto: "跟隨 Obsidian",
    optThemeLight: "淺色",
    optThemeDark: "深色",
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
    openProjectNote:"開啟專案筆記", excludeProgress:"不計入專案進度", excluded:"不計入進度",
    noteTemplate:"筆記範本", noNoteTemplate:"不使用筆記範本", otherNote:"選擇其他筆記…",
    narrowNotes:"只列出前 50 筆，請輸入更多字。", skipFields:"以下起厝欄位不會帶入：{keys}",
    badTemplate:"筆記範本 {path}：{reason}", badMapping:"請使用名稱與值組成的 YAML 屬性。", badRoundtrip:"寫入前核對屬性失敗。", missingSource:"找不到或無法使用這篇筆記。",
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
    errSubtaskTitleLength: "子任務名稱須為 1 至 120 字元。",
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
    errCountedIncomplete:"計入進度且未封存的子任務完成後才能完成母專案。",
    countedAverage:"母專案顯示計入進度且未封存的子任務平均進度 {progress}%；此欄保留手動值。",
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
    daysList: "屬性必須是清單",
    daysFormat: "請填「名稱 | 天數」或「名稱 | 開始天數-到期天數」",
    daysMissing: "找不到完全相同的名稱",
    daysDuplicate: "重複設定天數",
    daysAmbiguous: "範本中有同名項目",
    notesList: "屬性必須是清單",
    notesFormat: "請填「名稱 | 筆記範本完整路徑」",
    notesMissing: "找不到完全相同的名稱",
    notesDuplicate: "重複設定筆記範本",
    notesAmbiguous: "範本中有同名項目",
    notesPathBar: "檔名或資料夾含直線（| 或 ｜），無法存入專案範本。請改名或改選筆記：{path}",
    notesPathInvalid: "筆記路徑無效，或位於起厝資料夾內",
    tplApplyNoteAllBtn: "套用到全部子任務",
    tplApplyNoteAllSame: "其他子任務都已經是相同的筆記範本設定。",
    tplApplyNoteAllConfirmOverwrite: "將把「{label}」套用到其他子任務，會取代 {changed} 項設定（包含 {existing} 項已指定的筆記範本）。確定套用嗎？",
    tplApplyNoteAllConfirmBlank: "將把「{label}」套用到其他子任務，會取代 {changed} 項設定（目前皆為不使用筆記範本）。確定套用嗎？",
    tplApplyNoteAllSkipDup: "另有 {n} 個同名子任務已停用，不會變動。",
    tplApplyNoteAllConfirmBtn: "確定套用",
    tplApplyNoteAllDone: "已套用到 {n} 個子任務。",
    tplDropDuplicateNotes: "同名項目「{name}」全部改名或刪除，儲存時會移除原本共用的筆記範本設定：{lines}",
    tplReloadNotesDetail: "筆記範本 {value}",
    tplNotePickBtn: "選擇筆記範本",
    tplNoteChangeBtn: "更改",
    tplNoteClearBtn: "不使用",
    tplNoteNoneSummary: "筆記範本：不使用筆記範本",
    tplNoteLabelPrefix: "筆記範本：",
    tplNoteMissingSummary: "筆記範本找不到：{path}",
    tplNoteRecentHeading: "最近使用的筆記範本",
    tplNoteClosePickerBtn: "收起",
    errTemplateTaskNotesFailed: "以下子任務的筆記範本無法使用，尚未建立專案或任何檔案：\n{items}\n請先改選其他筆記或選「不使用筆記範本」後再建立。",
    daysSingle: "里程碑只能填一個整數",
    daysRange: "天數須為 1–3650，開始不可晚於到期",
    daysMode: "排法",
    daysForward: "從開始日往後排",
    daysBackward: "從截止日往回推",
    daysTarget: "截止項目",
    daysStart: "開始日",
    daysDue: "到期日",
    daysDeadline: "截止日",
    daysTask: "子任務",
    daysMark: "里程碑",
    daysOption: "{kind} · 第 {day} 天 · {name}",
    daysHint: "請填{date}以推算日期。",
    daysReset: "全部重新推算",
    daysPast: "有 {n} 項早於今天，最早是 {date}。",
    daysLate: "有 {n} 項晚於專案到期日，最早是 {date}。",
    daysInvalid: "{name}：請填完整日期（0001–9999 年）或清空。",
    daysOverflow: "{name}：推算日期超出範圍（0001–9999 年）。",
    setTemplateDaysBtn: "設定天數",
    templateIssuesFixHint: "可以按「設定天數」修正天數問題或移除多餘的行。",
    daysIncompleteBeforeEdit: "{name}：日期尚未填完，請先填完或清空，再開啟設定天數。",
    daysModalTitle: "設定範本天數：{name}",
    daysModalIntro: "第 1 天是專案開始日，按日曆天計算（1–3650）；留空就不推算。",
    daysModalBuiltinNote: "這是內建範本。儲存後會在「{path}」建立同名範本筆記，之後改用那份筆記；按取消不會建立檔案。",
    daysModalLoading: "讀取範本筆記中…",
    daysModalTasksHeading: "子任務",
    daysModalMilestonesHeading: "里程碑",
    daysFieldStart: "第幾天開始（選填）",
    daysFieldDue: "第幾天到期",
    daysFieldDay: "第幾天",
    daysItemDuplicate: "範本中有同名項目，無法判斷天數屬於哪一個，因此停用。",
    daysItemOriginal: "原本內容：{raw}（{reason}）",
    daysItemClearBtn: "清除原設定",
    daysItemUndoBtn: "復原",
    daysItemClearedHint: "儲存後將清空為沒有天數。",
    daysUnmatchedHeading: "對不到項目的設定行",
    daysUnmatchedIntro: "以下內容對不到目前的子任務或里程碑；未按移除會原樣保留。",
    daysUnmatchedRemoveBtn: "移除",
    daysUnmatchedUndoBtn: "復原",
    daysMissingAfterReloadHeading: "以下曾修改的項目在最新範本中已無法套用",
    daysMissingAfterReloadNote: "{kind}「{name}」已不存在（原本輸入：{value}）。",
    daysMissingDuplicateNote: "{kind}「{name}」在最新範本中有同名項目，無法套用（原本輸入：{value}）。",
    daysReloadBtn: "重新讀取",
    daysReloadedNotice: "已重新讀取最新範本內容；你修改過的項目已保留輸入。",
    daysSaveBtn: "儲存天數",
    daysSavedNotice: "已儲存範本天數：{path}",
    daysCreatedNotice: "已建立範本筆記並儲存天數：{path}",
    daysNoChangesNotice: "沒有修改天數，未寫入檔案。",
    daysConfirmDiscardMsg: "尚有未儲存的修改，確定要放棄嗎？",
    daysConfirmDiscardKeepBtn: "繼續編輯",
    daysConfirmDiscardBtn: "放棄修改",
    daysConfirmLostDatesMsg: "儲存後以下手動填寫的日期將因欄位不再存在而清除，確定要繼續嗎？\n{items}",
    daysConfirmLostDatesBackBtn: "返回修改",
    daysConfirmLostDatesSaveBtn: "確定儲存",
    daysTargetFallbackNotice: "原本選的截止項目「{old}」已沒有天數，已改用預設的截止項目「{next}」。",
    daysTargetFallbackWithDateNotice: "原本選的截止項目「{old}」已沒有天數，已改用預設的截止項目「{next}」，並沿用原截止日（{date}）。",
    daysTargetFallbackKeptManualNotice: "原本選的截止項目「{old}」已沒有天數，已改用預設的截止項目「{next}」（原截止日 {date} 已保留於「{old}」）。",
    daysTargetFallbackUseExistingNotice: "原本選的截止項目「{old}」已沒有天數，已改用預設的截止項目「{next}」，並沿用它原本的手動日期（{date}）。",
    daysErrInt: "請填 1–3650 的整數。",
    daysErrNeedDue: "填了「第幾天開始」時，也請填「第幾天到期」。",
    daysErrOrder: "第幾天開始不可大於第幾天到期。",
    errTemplateDaysNotFound: "找不到範本筆記，未寫入：{path}",
    errTemplateDaysDeleted: "範本筆記已被刪除，未寫入：{path}",
    errTemplateDaysMoved: "範本筆記已改名或搬移，未寫入：{path}",
    errTemplateDaysReplaced: "範本筆記已被其他檔案取代，未寫入：{path}",
    errTemplateDaysChanged: "範本筆記內容已在其他地方變更，未寫入：{path}",
    errTemplateDaysUnreadable: "無法讀取範本筆記，未寫入：{path}",
    errTemplateDaysInvalid: "範本筆記格式錯誤，未寫入：{path}",
    errTemplateDaysNotTemplate: "檔案已不再是起厝範本筆記，未寫入：{path}",
    errTemplateDaysNotList: "天數屬性不是清單，無法安全改寫，未寫入：{path}",
    errTemplateDaysUnsafe: "無法在不影響註解或其他內容的情況下安全改寫 YAML，未寫入：{path}",
    errTemplateDaysUnloaded: "外掛已停用，已取消寫入。",
    errTemplateDaysSaveFailed: "無法儲存範本天數：{message}",
    newTemplateBtn: "新增範本",
    editTemplateBtn: "編輯範本",
    tplIncompleteBeforeEdit: "{name}：日期尚未填完，請先填完或清空，再開啟範本畫面。",
    tplModalNewTitle: "新增範本",
    tplModalEditTitle: "編輯範本：{name}",
    tplModalNewIntro: "設定範本名稱、分類、說明、子任務、里程碑與天數（第 1 天是專案開始日，1–3650，留空就不推算）。",
    tplModalEditIntro: "修改分類、說明、子任務、里程碑與天數（第 1 天是專案開始日，1–3650，留空就不推算）。只改寫有變動的屬性。",
    tplFieldName: "範本名稱（檔名）",
    tplFieldNamePlaceholder: "輸入範本名稱",
    tplFieldStartFrom: "起點",
    tplStartBlank: "空白範本",
    tplStartCurrent: "從目前範本複製：{name}",
    tplLostChecksNotice: "無法對應以下原先取消勾選的子任務，請重新確認勾選：\n{items}",
    tplConfirmLostChecksMsg: "以下原先取消勾選的子任務無法對應，儲存後請重新確認勾選。確定要繼續嗎？\n{items}",
    tplStartSwitchConfirm: "切換起點會取代目前編輯中的分類、說明與項目（範本名稱會保留），確定要切換嗎？",
    tplStartSwitchConfirmBtn: "確定切換",
    tplStartSwitchCancelBtn: "保留目前內容",
    tplNameBuiltinOverride: "與內建範本「{builtin}」同名。儲存後會建立「{path}」，並取代選單裡的內建範本。",
    tplSourceLoadFailed: "無法讀取原範本「{path}」，已改用空白範本開始。",
    tplFieldCategory: "分類",
    tplFieldDesc: "說明（選填）",
    tplTasksHeading: "子任務（{n} / 30）",
    tplMilestonesHeading: "里程碑（{n} / 30）",
    tplAddTaskBtn: "新增子任務",
    tplAddMilestoneBtn: "新增里程碑",
    tplLimitReached: "已達 30 個上限。",
    tplItemNameLabel: "名稱",
    tplItemNamePlaceholder: "輸入項目名稱",
    tplItemUpBtn: "上移",
    tplItemDownBtn: "下移",
    tplItemDeleteBtn: "刪除",
    tplItemUndoDeleteBtn: "復原",
    tplItemDeletedLabel: "已標記刪除：{name}",
    tplItemBlankLabel: "（未命名項目）",
    tplSaveBtn: "儲存範本",
    tplSavedNotice: "已儲存範本：{path}",
    tplCreatedNotice: "已建立範本：{path}",
    tplNoChangesNotice: "沒有修改範本，未寫入檔案。",
    tplReloadedNotice: "已重新讀取最新範本內容；你的修改已保留。",
    tplReloadHeading: "以下修改與最新範本無法自動對應或有衝突，請確認",
    tplReloadCategoryConflict: "分類保留你的輸入「{mine}」（另一端改為「{other}」）。",
    tplReloadDescConflict: "說明保留你的輸入（另一端已改為其他內容）。",
    tplReloadMissingItem: "{kind}「{name}」在最新範本中已不存在，未套用你的修改（{detail}）。",
    tplReloadDupItem: "{kind}「{name}」在最新範本中有同名項目，無法自動對應（{detail}）。",
    tplReloadAddedLimit: "新增的{kind}「{name}」因最新範本已達 30 個上限，未能加入（{detail}）。",
    tplReloadAddedExists: "新增的{kind}「{name}」與最新範本中已存在的項目同名，已保留你的輸入供確認。",
    tplReloadPosition: "{kind}「{name}」無法確定原本的插入位置（第 {n} 位），請確認順序。",
    tplDropDuplicateDays: "原本名為「{name}」的項目都已改名或刪除。儲存時會移除以下天數行：{lines}",
    tplReloadReview: "已重新讀取，請確認下列變動。",
    tplReloadOrderConflict: "{kind}順序在另一端也有變動，已保留你的調整。",
    tplReloadRenamedDetail: "改名為「{name}」",
    tplReloadDaysDetail: "天數：{value}",
    tplReloadDeletedDetail: "已刪除",
    tplTargetDeletedNotice: "原本選的截止項目「{old}」已移除，已改用預設的截止項目「{next}」。",
    tplTargetDeletedWithDateNotice: "原本選的截止項目「{old}」已移除，已改用預設的截止項目「{next}」，並沿用原截止日（{date}）。",
    tplTargetDeletedUseExistingNotice: "原本選的截止項目「{old}」已移除，已改用預設的截止項目「{next}」，並沿用它原本的手動日期（{date}）。",
    tplErrNameBlank: "請輸入範本名稱。",
    tplErrNameChars: "名稱不可包含檔名不能用的字元（如 / \\ : * ? \" < > | # ^ [ ] 或換行）。",
    tplErrNameEdge: "名稱開頭或結尾不可有空白或句點。",
    tplErrNameLength: "範本名稱最多 75 個字元。",
    tplErrNameReserved: "這是系統保留檔名，請換一個名稱。",
    tplErrCategoryBlank: "請輸入分類。",
    tplErrCategoryFormat: "分類須為 1–60 字且不可換行。",
    tplErrDescLength: "說明最多 1,000 字。",
    tplErrNeedItem: "至少要有一個子任務或里程碑。",
    tplErrItemLimit: "最多 30 個項目。",
    tplErrItemNameBlank: "請輸入項目名稱。",
    tplErrItemNameLength: "項目名稱須為 1–120 字且不可換行。",
    tplErrItemDuplicate: "同一清單中已有同名項目，請換一個名稱。",
    tplErrMatchUnmatched: "下方「對不到項目的設定行」已有同名設定「{raw}」。為避免默默套用舊天數，請先按「移除」再儲存。",
    tplErrUndoDuplicate: "清單中已有同名項目「{name}」，請先改名或刪除再復原。",
    tplErrUndoLimit: "已達 30 個上限，請先刪除其他項目再復原。",
    errTemplatePropNotList: "項目清單屬性不是清單，無法安全改寫，未寫入：{path}",
    errTemplateEditSaveFailed: "無法儲存範本：{message}",
    templateCopyHelp: "# {name}\n\n這是起厝的專案範本，檔名就是範本名稱。修改上方屬性即可（也可以在新增專案時按「設定天數」）：\n\n- category：分類\n- description：專案說明\n- pb_template_tasks：子任務名稱，一項一個\n- pb_template_milestones：里程碑名稱，日期在新增專案時填\n- pb_template_task_days：名稱 | 開始日數-到期日數（如 1. 摘要 | 1-7）或只有到期日數（如 6. 簡報 | 60）\n- pb_template_milestone_days：名稱 | 天數（如 摘要截止 | 7）\n\n名稱要完全相同。開始日算第 1 天，按日曆天計算（1–3650），直線後留空就不推算。新增專案時可從開始日往後排，或指定一項截止日往回推。\n\n複製這份筆記並改檔名，就是新的範本。修改範本不影響已建立的專案。\n",
    defaultCategoryNew: "一般",
    modalTabBasic: "基本資料",
    modalTabTiming: "進度與時程",
    modalTabRelations: "關聯資料",
    fieldProjectTitle: "專案名稱",
    fieldSubtaskTitle: "子任務名稱",
    fieldCategoryNew: "分類（可以輸入新分類）",
    fieldProgressPct: "進度（%）",
    modalSubtaskAvgNote: "母專案顯示未封存子任務的平均進度 {progress}%；此欄保留手動值。",
    fieldProjectDesc: "專案說明",
    fieldSubtaskDesc: "子任務說明",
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
    searchResultsTitle: "搜尋結果",
    pickerAddAction: "＋ 加入",
    linkedNotesHeading: "已關聯的筆記（{n} / 30）",
    noLinkedNotesYet: "尚未關聯筆記",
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
    managedSubtaskNoteNotice: "只會新增或更新此外掛管理的子任務筆記。原筆記正文不會被改寫。",
    saveProjectBtn: "儲存專案",
    saveSubtaskBtn: "儲存子任務",
    projectSaved: "專案已儲存。",
    subtaskSaved: "子任務已儲存。",
    projectSavedPartial: "專案已建立，但子任務只建立了 {count}／{total} 個：{message} 其餘請到專案內手動新增。",
    projectSavedPartialRemaining: "專案已建立，但子任務只建立了 {count}／{total} 個：{message} 尚未建立：{remaining}。其餘請到專案內手動新增。",
    projectSavedWithTasksOne: "專案已儲存，並建立 {n} 個子任務。",
    projectSavedWithTasksOther: "專案已儲存，並建立 {n} 個子任務。",
    projectSaveFailed: "無法儲存專案。",
    subtaskSaveFailed: "無法儲存子任務。",
    createSubtasksFromNotesBtn: "從筆記建立子任務",
    todosLoadFailedBtn: "待辦讀取失敗",
    batchModalTitle: "從筆記建立子任務",
    batchModalIntro: "從現有筆記一次替「{project}」建立子任務，並將各筆記放入對應子任務的關聯資料。原筆記不會被修改。",
    batchSearchNotesLabel: "搜尋筆記並加入",
    batchSearchPlaceholder: "輸入檔名或路徑",
    batchSearchTooMany: "符合 {n} 篇筆記，僅顯示前 50 篇，請輸入更多字縮小範圍。",
    batchSearchNoMatch: "找不到符合的可加入筆記。",
    batchFolderLabel: "從資料夾加入筆記",
    batchFolderRoot: "Vault 最上層",
    batchFolderIncludeSub: "包含子資料夾",
    batchFolderPreview: "將加入 {addable} 篇筆記（此範圍共 {total} 篇）。",
    batchFolderPreviewNone: "此資料夾沒有可加入的筆記。",
    batchAddFolderBtn: "加入資料夾筆記（{n}）",
    batchListHeading: "確認要建立的子任務",
    batchSelectAllBtn: "全選",
    batchDeselectAllBtn: "全不選",
    batchListEmpty: "尚未加入筆記。請從上方搜尋或選擇資料夾加入。",
    batchSummary: "清單共 {total} 篇，已勾選 {selected} 篇（單次上限 50 篇）。",
    batchOverLimit: "一次最多建立 50 個子任務，目前已勾選 {n} 個，請取消勾選部分項目再建立。",
    batchCreateBtnZero: "建立子任務",
    batchCreateBtnOne: "建立 1 個子任務",
    batchCreateBtnOther: "建立 {n} 個子任務",
    batchCreatingProgress: "建立中 {done} / {total}",
    batchCreatedNoticeOne: "已建立 1 個子任務。",
    batchCreatedNoticeOther: "已建立 {n} 個子任務。",
    batchExistingLinked: "已有子任務：{names}",
    batchDupTitleHint: "名稱重複，檔名將自動加上編號 (2)、(3)。",
    batchNoteDeleted: "原筆記已刪除或已移至保留資料夾，已取消勾選。",
    batchRowCreated: "已建立：{path}",
    batchRowTitleAria: "{path} 的子任務名稱",
    batchRowCheckAria: "選取 {path}",
    batchSyncDupNotice: "另一端已新增關聯到部分筆記的子任務，清單已更新並取消勾選該項目，尚未建立任何檔案，請確認後再建立。",
    batchPartialHeader: "建立中途停止：{message}",
    batchPartialCreated: "已建立（{n}）",
    batchPartialRemaining: "尚未建立（{n}）",
    batchDiscardTitle: "確定要放棄目前的清單嗎？已加入但尚未建立的筆記不會建立子任務。",
    batchDiscardStay: "繼續編輯",
    batchDiscardConfirm: "放棄並關閉",
    errBatchLimit: "一次最多建立 50 個子任務，目前選取了 {n} 個。",
    errBatchNoteMissing: "原筆記不存在或無法使用：{path}",
    errBatchUnloaded: "外掛已停用，已停止建立剩餘子任務。",
    errBatchTitleNewline: "子任務名稱不可包含換行。",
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
    todoNoteHeading: "待辦筆記",
    progressFilterLabel: "進度計算",
    progressFilterAll: "全部",
    progressFilterCounted: "計入專案進度",
    progressFilterExcluded: "不計入專案進度",
    excludedGroupHeading: "不計入專案進度（{total}，已完成 {done}）",
    excludedGroupForcedHint: "有搜尋文字或篩選不計入項目時一律展開",
    manageSubtasksBtn: "整理子任務",
    manageSubtasksNoTasksHint: "這個專案目前沒有子任務。",
    manageModalTitle: "整理子任務：{title}",
    manageSearchLabel: "搜尋名稱",
    manageSearchPlaceholder: "輸入子任務名稱篩選",
    manageSelectAllVisible: "全選",
    manageDeselectAll: "全部取消勾選",
    manageSelNone: "尚未選擇子任務",
    manageSelCount: "已選 {n} 項",
    manageSelCountHidden: "已選 {n} 項，其中 {hidden} 項目前沒有列出",
    manageEmptyList: "沒有符合條件的子任務。",
    manageActionLabel: "批次動作",
    manageActionStatus: "改狀態",
    manageActionArchive: "封存",
    manageActionUnarchive: "取消封存",
    manageActionExclude: "不計入專案進度",
    manageActionInclude: "計入專案進度",
    manageTargetStatusLabel: "目標狀態",
    manageNextBtn: "下一步",
    manageBackBtn: "返回",
    manageApplyBtn: "修改 {n} 項",
    manageConfirmActionSummary: "動作：{action}",
    manageConfirmChangeTitle: "將修改 {n} 項",
    manageConfirmUnchangedTitle: "已有 {n} 項原本就是這樣（不會寫入）",
    manageConfirmBlockedTitle: "{n} 項無法修改",
    manageConfirmNothing: "目前選取的項目中沒有可修改的子任務。",
    manageProgressStatus: "已修改 {done} / {total}",
    manageUpdatedNoticeOne: "已修改 {n} 個子任務",
    manageUpdatedNoticeOther: "已修改 {n} 個子任務",
    manageVaultChangedNotice: "資料已在其他地方更新，請重新確認清單與設定。",
    managePartialHeader: "寫入中斷：{message}",
    managePartialFailedItem: "中止於：{title}（{path}）",
    managePartialUpdatedTitle: "已修改（{n} 項）",
    managePartialRemainingTitle: "未修改（{n} 項）",
    manageReloadBtn: "重新讀取",
    errBatchUnsafeYaml: "無法安全保留此筆記的 YAML 格式或註解，未寫入：{path}",
    errSubtaskMissingOrMoved: "找不到子任務筆記，可能已改名或刪除：{path}"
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
    settingThemeName: "Light or dark",
    settingThemeDesc: "Affects only Khitshu's views and dialogs. Obsidian's title bar, toolbars, and notices stay unchanged. Stored on this device only.",
    optThemeAuto: "Follow Obsidian",
    optThemeLight: "Light",
    optThemeDark: "Dark",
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
    openProjectNote:"Open project note", excludeProgress:"Exclude from project progress", excluded:"Excluded from progress",
    noteTemplate:"Note template", noNoteTemplate:"No note template", otherNote:"Choose another note…",
    narrowNotes:"Showing the first 50 matches. Type more to narrow the results.", skipFields:"Khitshu fields omitted: {keys}",
    badTemplate:"Note template {path}: {reason}", badMapping:"Use a YAML mapping of property names to values.", badRoundtrip:"Property verification failed before writing.", missingSource:"Note missing or unavailable.",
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
    errSubtaskTitleLength: "Subtask title must be 1–120 characters.",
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
    errCountedIncomplete:"Complete all unarchived subtasks that count toward progress first.",
    countedAverage:"This project averages unarchived subtasks that count toward progress ({progress}%). This field keeps the manual value.",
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
    daysList: "Expected a list",
    daysFormat: "Use title | day or title | start-end",
    daysMissing: "No matching title",
    daysDuplicate: "Repeated day setting",
    daysAmbiguous: "Multiple items have this title",
    notesList: "Expected a list",
    notesFormat: "Use title | full note template path",
    notesMissing: "No matching title",
    notesDuplicate: "Repeated note template",
    notesAmbiguous: "Multiple items have this title",
    notesPathBar: "The file or folder name contains a vertical bar (| or ｜). Rename it or choose another note before saving the project template: {path}",
    notesPathInvalid: "Invalid note path or inside a Khitshu folder",
    tplApplyNoteAllBtn: "Apply to all subtasks",
    tplApplyNoteAllSame: "All other subtasks already have this note template setting.",
    tplApplyNoteAllConfirmOverwrite: "Apply “{label}” to all other subtasks? This will replace {changed} item(s) ({existing} already had a note template).",
    tplApplyNoteAllConfirmBlank: "Apply “{label}” to all other subtasks? This will replace {changed} item(s) (currently set to no note template).",
    tplApplyNoteAllSkipDup: "{n} duplicate-named subtask(s) are disabled and will not change.",
    tplApplyNoteAllConfirmBtn: "Apply",
    tplApplyNoteAllDone: "Applied to {n} subtask(s).",
    tplDropDuplicateNotes: "All duplicate “{name}” items were renamed or deleted. Saving will remove their shared note template setting: {lines}",
    tplReloadNotesDetail: "note template {value}",
    tplNotePickBtn: "Choose note template",
    tplNoteChangeBtn: "Change",
    tplNoteClearBtn: "Don't use",
    tplNoteNoneSummary: "Note template: No note template",
    tplNoteLabelPrefix: "Note template: ",
    tplNoteMissingSummary: "Note template missing: {path}",
    tplNoteRecentHeading: "Recent note templates",
    tplNoteClosePickerBtn: "Close",
    errTemplateTaskNotesFailed: "Could not use the note templates for these subtasks (no project or files were created):\n{items}\nChoose another note or “No note template” and try again.",
    daysSingle: "Milestones require a single integer",
    daysRange: "Use days 1–3650 with start no later than due",
    daysMode: "Scheduling",
    daysForward: "Forward from start date",
    daysBackward: "Back from deadline",
    daysTarget: "Deadline item",
    daysStart: "Start date",
    daysDue: "Due date",
    daysDeadline: "Deadline",
    daysTask: "Subtask",
    daysMark: "Milestone",
    daysOption: "{kind} · Day {day} · {name}",
    daysHint: "Enter a date in “{date}” to calculate dates.",
    daysReset: "Recalculate all dates",
    daysPast: "{n} item(s) before today. Earliest date: {date}.",
    daysLate: "{n} item(s) after the project due date. Earliest date: {date}.",
    daysInvalid: "{name}: Enter a complete date (years 0001–9999) or clear it.",
    daysOverflow: "{name}: Calculated date outside years 0001–9999.",
    setTemplateDaysBtn: "Set days",
    templateIssuesFixHint: "Click “Set days” to fix day settings or remove unmatched lines.",
    daysIncompleteBeforeEdit: "{name}: Date is incomplete. Finish or clear it before opening Set days.",
    daysModalTitle: "Set template days: {name}",
    daysModalIntro: "Day 1 is the project start date, counted in calendar days (1–3650). Leave blank to skip calculation.",
    daysModalBuiltinNote: "This is a built-in template. Saving creates a template note at “{path}” and switches to it. Cancelling creates no file.",
    daysModalLoading: "Loading template note…",
    daysModalTasksHeading: "Subtasks",
    daysModalMilestonesHeading: "Milestones",
    daysFieldStart: "Start day (optional)",
    daysFieldDue: "Due day",
    daysFieldDay: "Day",
    daysItemDuplicate: "Multiple items in this template share this title, so days cannot be assigned.",
    daysItemOriginal: "Current line: {raw} ({reason})",
    daysItemClearBtn: "Clear line",
    daysItemUndoBtn: "Undo",
    daysItemClearedHint: "Will be cleared to no day setting when saved.",
    daysUnmatchedHeading: "Unmatched lines",
    daysUnmatchedIntro: "These entries do not match any current subtask or milestone. Unless removed, they will be kept as-is.",
    daysUnmatchedRemoveBtn: "Remove",
    daysUnmatchedUndoBtn: "Undo",
    daysMissingAfterReloadHeading: "Edited items that could not be applied to the latest template",
    daysMissingAfterReloadNote: "{kind} “{name}” no longer exists (your input: {value}).",
    daysMissingDuplicateNote: "{kind} “{name}” now has duplicate titles and cannot be applied (your input: {value}).",
    daysReloadBtn: "Reload latest",
    daysReloadedNotice: "Reloaded the latest template note. Your edited items were kept.",
    daysSaveBtn: "Save days",
    daysSavedNotice: "Saved template days: {path}",
    daysCreatedNotice: "Created template note with days: {path}",
    daysNoChangesNotice: "No day changes to save.",
    daysConfirmDiscardMsg: "You have unsaved changes. Discard them?",
    daysConfirmDiscardKeepBtn: "Keep editing",
    daysConfirmDiscardBtn: "Discard changes",
    daysConfirmLostDatesMsg: "Saving will remove the fields for these manually entered dates. Continue?\n{items}",
    daysConfirmLostDatesBackBtn: "Back to editing",
    daysConfirmLostDatesSaveBtn: "Save anyway",
    daysTargetFallbackNotice: "The previous deadline item “{old}” no longer has days. Switched to the default deadline item “{next}”.",
    daysTargetFallbackWithDateNotice: "The previous deadline item “{old}” no longer has days. Switched to the default deadline item “{next}” and kept the deadline ({date}).",
    daysTargetFallbackKeptManualNotice: "The previous deadline item “{old}” no longer has days. Switched to the default deadline item “{next}” (the previous deadline {date} remains on “{old}”).",
    daysTargetFallbackUseExistingNotice: "The previous deadline item “{old}” no longer has days. Switched to the default deadline item “{next}” using its existing manual date ({date}).",
    daysErrInt: "Enter a whole number from 1 to 3650.",
    daysErrNeedDue: "Enter a due day when a start day is set.",
    daysErrOrder: "Start day cannot be greater than due day.",
    errTemplateDaysNotFound: "Template note not found; nothing written: {path}",
    errTemplateDaysDeleted: "Template note was deleted; nothing written: {path}",
    errTemplateDaysMoved: "Template note was renamed or moved; nothing written: {path}",
    errTemplateDaysReplaced: "Template note was replaced by another file; nothing written: {path}",
    errTemplateDaysChanged: "Template note changed elsewhere; nothing written: {path}",
    errTemplateDaysUnreadable: "Could not read template note; nothing written: {path}",
    errTemplateDaysInvalid: "Template note has an invalid format; nothing written: {path}",
    errTemplateDaysNotTemplate: "File is no longer a Khitshu template note; nothing written: {path}",
    errTemplateDaysNotList: "Day property is not a list and cannot be rewritten safely; nothing written: {path}",
    errTemplateDaysUnsafe: "Cannot safely rewrite YAML without affecting comments or other content; nothing written: {path}",
    errTemplateDaysUnloaded: "Plugin was disabled; write cancelled.",
    errTemplateDaysSaveFailed: "Could not save template days: {message}",
    newTemplateBtn: "New template",
    editTemplateBtn: "Edit template",
    tplIncompleteBeforeEdit: "{name}: Date is incomplete. Finish or clear it before opening the template screen.",
    tplModalNewTitle: "New template",
    tplModalEditTitle: "Edit template: {name}",
    tplModalNewIntro: "Set template name, category, description, subtasks, milestones, and days (day 1 is the project start date, 1–3650; leave blank to skip calculation).",
    tplModalEditIntro: "Edit category, description, subtasks, milestones, and days (day 1 is the project start date, 1–3650; leave blank to skip calculation). Only changed properties are rewritten.",
    tplFieldName: "Template name (filename)",
    tplFieldNamePlaceholder: "Enter template name",
    tplFieldStartFrom: "Start from",
    tplStartBlank: "Blank template",
    tplStartCurrent: "Copy from current template: {name}",
    tplLostChecksNotice: "These previously unchecked subtasks could not be matched. Please review their checkboxes:\n{items}",
    tplConfirmLostChecksMsg: "These previously unchecked subtasks cannot be matched. Please review their checkboxes after saving. Continue?\n{items}",
    tplStartSwitchConfirm: "Switching the starting point will replace the category, description, and items you are editing (the template name stays). Continue?",
    tplStartSwitchConfirmBtn: "Switch anyway",
    tplStartSwitchCancelBtn: "Keep current edits",
    tplNameBuiltinOverride: "Matches built-in template “{builtin}”. Saving creates “{path}” and replaces the built-in template in the menu.",
    tplSourceLoadFailed: "Could not read source template “{path}”. Started with a blank template instead.",
    tplFieldCategory: "Category",
    tplFieldDesc: "Description (optional)",
    tplTasksHeading: "Subtasks ({n} / 30)",
    tplMilestonesHeading: "Milestones ({n} / 30)",
    tplAddTaskBtn: "Add subtask",
    tplAddMilestoneBtn: "Add milestone",
    tplLimitReached: "Maximum of 30 items reached.",
    tplItemNameLabel: "Title",
    tplItemNamePlaceholder: "Enter item title",
    tplItemUpBtn: "Move up",
    tplItemDownBtn: "Move down",
    tplItemDeleteBtn: "Delete",
    tplItemUndoDeleteBtn: "Undo",
    tplItemDeletedLabel: "Marked for deletion: {name}",
    tplItemBlankLabel: "(Untitled item)",
    tplSaveBtn: "Save template",
    tplSavedNotice: "Saved template: {path}",
    tplCreatedNotice: "Created template: {path}",
    tplNoChangesNotice: "No template changes to save.",
    tplReloadedNotice: "Reloaded the latest template note. Your edits were kept.",
    tplReloadHeading: "These edits could not be matched automatically or conflicted with the latest template",
    tplReloadCategoryConflict: "Kept your category “{mine}” (changed elsewhere to “{other}”).",
    tplReloadDescConflict: "Kept your description (changed elsewhere to different text).",
    tplReloadMissingItem: "{kind} “{name}” no longer exists in the latest template; your edit was not applied ({detail}).",
    tplReloadDupItem: "{kind} “{name}” now has duplicate titles in the latest template and could not be matched ({detail}).",
    tplReloadAddedLimit: "Added {kind} “{name}” could not be included because the latest template already has 30 items ({detail}).",
    tplReloadAddedExists: "Added {kind} “{name}” matches an item added elsewhere; your row was kept for review.",
    tplReloadPosition: "Could not confirm the original position ({n}) of {kind} “{name}”. Check the order before saving.",
    tplDropDuplicateDays: "None of the original items still has the name “{name}”. Saving will remove these day entries: {lines}",
    tplReloadReview: "Reloaded the template. Please review the changes below.",
    tplReloadOrderConflict: "{kind} order also changed elsewhere; your order was kept.",
    tplReloadRenamedDetail: "renamed to “{name}”",
    tplReloadDaysDetail: "days: {value}",
    tplReloadDeletedDetail: "deleted",
    tplTargetDeletedNotice: "The previous deadline item “{old}” was removed. Switched to the default deadline item “{next}”.",
    tplTargetDeletedWithDateNotice: "The previous deadline item “{old}” was removed. Switched to the default deadline item “{next}” and kept the deadline ({date}).",
    tplTargetDeletedUseExistingNotice: "The previous deadline item “{old}” was removed. Switched to the default deadline item “{next}” using its existing manual date ({date}).",
    tplErrNameBlank: "Please enter a template name.",
    tplErrNameChars: "Name cannot contain characters disallowed in filenames (such as / \\ : * ? \" < > | # ^ [ ] or line breaks).",
    tplErrNameEdge: "Name cannot start or end with a space or period.",
    tplErrNameLength: "Template name can be at most 75 characters.",
    tplErrNameReserved: "This is a reserved filename. Please choose another name.",
    tplErrCategoryBlank: "Please enter a category.",
    tplErrCategoryFormat: "Category must be 1–60 characters with no line breaks.",
    tplErrDescLength: "Description can be at most 1,000 characters.",
    tplErrNeedItem: "Add at least one subtask or milestone.",
    tplErrItemLimit: "Maximum of 30 items.",
    tplErrItemNameBlank: "Please enter an item title.",
    tplErrItemNameLength: "Item title must be 1–120 characters with no line breaks.",
    tplErrItemDuplicate: "Another item in this list already has this title.",
    tplErrMatchUnmatched: "Unmatched line “{raw}” below has the same title. Click “Remove” on that line before saving so old days are not applied silently.",
    tplErrUndoDuplicate: "An item named “{name}” already exists in this list. Rename or delete it before undoing.",
    tplErrUndoLimit: "Maximum of 30 items reached. Delete another item before undoing.",
    errTemplatePropNotList: "Item list property is not a list and cannot be rewritten safely; nothing written: {path}",
    errTemplateEditSaveFailed: "Could not save template: {message}",
    templateCopyHelp: "# {name}\n\nThis is a Khitshu project template. The filename is the template name. Edit the properties above (you can also click \"Set days\" when creating a project):\n\n- category: Category\n- description: Project description\n- pb_template_tasks: Subtask titles, one per item\n- pb_template_milestones: Milestone titles (fill in dates when creating a project)\n- pb_template_task_days: title | start-end (e.g. 1. Abstract | 1-7) or due day only (e.g. 6. Presentation | 60)\n- pb_template_milestone_days: title | day (e.g. Abstract due | 7)\n\nMatch titles exactly. The start date is day 1. Use calendar days 1–3650 or leave the day blank. Schedule forward from the start or back from one deadline when creating the project.\n\nDuplicate and rename this note to create a new template. Editing a template does not affect existing projects.\n",
    defaultCategoryNew: "General",
    modalTabBasic: "Basics",
    modalTabTiming: "Schedule",
    modalTabRelations: "Related",
    fieldProjectTitle: "Project title",
    fieldSubtaskTitle: "Subtask title",
    fieldCategoryNew: "Category (or enter a new one)",
    fieldProgressPct: "Progress (%)",
    modalSubtaskAvgNote: "This project shows the average of unarchived subtasks ({progress}%). This field keeps the manual value.",
    fieldProjectDesc: "Description",
    fieldSubtaskDesc: "Description",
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
    searchResultsTitle: "Search results",
    pickerAddAction: "+ Add",
    linkedNotesHeading: "Linked notes ({n} / 30)",
    noLinkedNotesYet: "No linked notes yet",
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
    managedSubtaskNoteNotice: "Only creates or updates subtask notes managed by this plugin. Note body content is preserved.",
    saveProjectBtn: "Save project",
    saveSubtaskBtn: "Save subtask",
    projectSaved: "Project saved.",
    subtaskSaved: "Subtask saved.",
    projectSavedPartial: "Project created, but only {count}/{total} subtasks were created: {message}. Add the rest manually inside the project.",
    projectSavedPartialRemaining: "Project created, but only {count}/{total} subtasks were created: {message}. Not created: {remaining}. Add the rest manually inside the project.",
    projectSavedWithTasksOne: "Project saved with {n} subtask.",
    projectSavedWithTasksOther: "Project saved with {n} subtasks.",
    projectSaveFailed: "Could not save project.",
    subtaskSaveFailed: "Could not save subtask.",
    createSubtasksFromNotesBtn: "Create subtasks from notes",
    todosLoadFailedBtn: "To-dos unavailable",
    batchModalTitle: "Create subtasks from notes",
    batchModalIntro: "Create subtasks in \"{project}\" from existing notes, linking each note in Related materials. Original notes are never modified.",
    batchSearchNotesLabel: "Search notes to add",
    batchSearchPlaceholder: "Type filename or path",
    batchSearchTooMany: "{n} matching notes (showing first 50). Type more characters to narrow results.",
    batchSearchNoMatch: "No matching notes available to add.",
    batchFolderLabel: "Add notes from folder",
    batchFolderRoot: "Vault root",
    batchFolderIncludeSub: "Include subfolders",
    batchFolderPreview: "{addable} note(s) will be added ({total} in scope).",
    batchFolderPreviewNone: "No notes available to add in this folder.",
    batchAddFolderBtn: "Add folder notes ({n})",
    batchListHeading: "Subtasks to create",
    batchSelectAllBtn: "Select all",
    batchDeselectAllBtn: "Deselect all",
    batchListEmpty: "No notes added yet. Search or choose a folder above to add notes.",
    batchSummary: "{total} in list, {selected} selected (limit 50 per batch).",
    batchOverLimit: "You can create at most 50 subtasks at once ({n} selected). Uncheck some items before continuing.",
    batchCreateBtnZero: "Create subtasks",
    batchCreateBtnOne: "Create 1 subtask",
    batchCreateBtnOther: "Create {n} subtasks",
    batchCreatingProgress: "Creating {done} / {total}",
    batchCreatedNoticeOne: "Created 1 subtask.",
    batchCreatedNoticeOther: "Created {n} subtasks.",
    batchExistingLinked: "Already linked to subtask: {names}",
    batchDupTitleHint: "Duplicate title; filename will be numbered automatically.",
    batchNoteDeleted: "Source note was deleted or moved into a reserved folder and has been unchecked.",
    batchRowCreated: "Created: {path}",
    batchRowTitleAria: "Subtask title for {path}",
    batchRowCheckAria: "Select {path}",
    batchSyncDupNotice: "Another device already linked subtasks to some of these notes. The list has been updated and those items unchecked without writing any files. Review and confirm again.",
    batchPartialHeader: "Stopped mid-batch: {message}",
    batchPartialCreated: "Created ({n})",
    batchPartialRemaining: "Not created ({n})",
    batchDiscardTitle: "Discard this list? Added notes that have not been created yet will not be saved.",
    batchDiscardStay: "Keep editing",
    batchDiscardConfirm: "Discard and close",
    errBatchLimit: "At most 50 subtasks can be created at once ({n} selected).",
    errBatchNoteMissing: "Source note is missing or unavailable: {path}",
    errBatchUnloaded: "Plugin was unloaded; stopped creating remaining subtasks.",
    errBatchTitleNewline: "Subtask title cannot contain line breaks.",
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
    todoNoteHeading: "To-do notes",
    progressFilterLabel: "Progress",
    progressFilterAll: "All",
    progressFilterCounted: "Counts toward progress",
    progressFilterExcluded: "Excluded from progress",
    excludedGroupHeading: "Excluded from progress ({total}, {done} done)",
    excludedGroupForcedHint: "Always expanded while searching or filtering excluded subtasks",
    manageSubtasksBtn: "Manage subtasks",
    manageSubtasksNoTasksHint: "This project has no subtasks yet.",
    manageModalTitle: "Manage subtasks: {title}",
    manageSearchLabel: "Search title",
    manageSearchPlaceholder: "Filter by subtask title",
    manageSelectAllVisible: "Select all",
    manageDeselectAll: "Deselect all",
    manageSelNone: "No subtasks selected",
    manageSelCount: "{n} selected",
    manageSelCountHidden: "{n} selected ({hidden} not currently shown)",
    manageEmptyList: "No matching subtasks.",
    manageActionLabel: "Action",
    manageActionStatus: "Change status",
    manageActionArchive: "Archive",
    manageActionUnarchive: "Unarchive",
    manageActionExclude: "Exclude from progress",
    manageActionInclude: "Count toward progress",
    manageTargetStatusLabel: "Target status",
    manageNextBtn: "Next",
    manageBackBtn: "Back",
    manageApplyBtn: "Update {n}",
    manageConfirmActionSummary: "Action: {action}",
    manageConfirmChangeTitle: "Will update {n}",
    manageConfirmUnchangedTitle: "{n} already match (will not be written)",
    manageConfirmBlockedTitle: "{n} cannot be updated",
    manageConfirmNothing: "None of the selected subtasks can be updated.",
    manageProgressStatus: "Updated {done} / {total}",
    manageUpdatedNoticeOne: "Updated {n} subtask.",
    manageUpdatedNoticeOther: "Updated {n} subtasks.",
    manageVaultChangedNotice: "Data changed elsewhere. Please review the updated list before confirming again.",
    managePartialHeader: "Update stopped: {message}",
    managePartialFailedItem: "Stopped at: {title} ({path})",
    managePartialUpdatedTitle: "Updated ({n})",
    managePartialRemainingTitle: "Not updated ({n})",
    manageReloadBtn: "Reload",
    errBatchUnsafeYaml: "Could not safely preserve YAML formatting or comments in this note; nothing was written: {path}",
    errSubtaskMissingOrMoved: "Subtask note not found; it may have been renamed or deleted: {path}"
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
// Cross-device deterministic natural path sort (numbers compared numerically, independent of OS ICU collator).
function cmpNaturalPath(a,b){
  const sa=String(a??"").normalize("NFC").split(/(\d+)/),sb=String(b??"").normalize("NFC").split(/(\d+)/);
  const len=Math.min(sa.length,sb.length);
  for(let i=0;i<len;i++){
    const xa=sa[i],xb=sb[i];
    if(xa===xb)continue;
    if(/^\d+$/.test(xa)&&/^\d+$/.test(xb)){
      const na=BigInt(xa),nb=BigInt(xb);
      if(na!==nb)return na<nb?-1:1;
      if(xa.length!==xb.length)return xa.length-xb.length;
    }else{
      const la=xa.toLowerCase(),lb=xb.toLowerCase();
      if(la!==lb)return la<lb?-1:1;
      if(xa!==xb)return xa<xb?-1:1;
    }
  }
  return sa.length-sb.length;
}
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

function normalize(input, subtask = false) {
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const category = typeof input.category === "string" ? input.category.trim() : "";
  const description = typeof input.description === "string" ? input.description.trim() : "";
  if (!title || title.length > 120) throw pbError(subtask ? "errSubtaskTitleLength" : "errTitleLength");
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
function progressTasks(p){return activeTasks(p).filter(task=>!task.pb_exclude_progress);}
function displayProgress(p){const tasks=progressTasks(p);return tasks.length?Math.round(tasks.reduce((n,t)=>n+t.progress,0)/tasks.length):p.progress;}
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
  const values = normalize(fm, fm.pb_kind === "task");
  if (typeof fm.created_at !== "string" || typeof fm.updated_at !== "string") throw pbError("errDateFieldFormat");
  let pb_note_template="";
  if(fm.pb_kind==="task"&&typeof fm.pb_note_template==="string"&&/\.md$/i.test(fm.pb_note_template)){
    try{pb_note_template=cleanPath(fm.pb_note_template);}catch(_){}
  }
  return { pb_note_template,pb_exclude_progress:fm.pb_kind==="task"&&fm.pb_exclude_progress===true,pb_from_notes:fm.pb_kind==="task"&&fm.pb_from_notes===true,id: fm.project_id, path, parent_id:fm.pb_kind==="task"?fm.pb_parent_id:"", ...values, pb_board_order:validBoardOrderString(fm.pb_board_order), created_at: fm.created_at, updated_at: fm.updated_at };
}
function parseFrontmatter(raw) {
  const info = getFrontMatterInfo(raw);
  if (!info.exists) return null;
  return parseYaml(info.frontmatter);
}
function sameVersion(a, b) {
  return a && b && a.id === b.id && a.parent_id === b.parent_id && a.path === b.path && a.updated_at === b.updated_at
    && a.created_at === b.created_at && !!a.pb_exclude_progress===!!b.pb_exclude_progress && FIELDS.every(k => JSON.stringify(a[k]) === JSON.stringify(b[k]));
}
function filterProjects(list, filter) {
  const q = filter.query.trim().toLocaleLowerCase();
  return list.filter(p => (filter.archive==="all" || (filter.archive==="archived" ? p.pb_archived : !p.pb_archived))
    && (!filter.priority || p.pb_priority===filter.priority)
    && (!filter.category || p.category === filter.category)
    && (!filter.status || p.status === filter.status)
    && (!filter.progress || (filter.progress==="counted" ? !p.pb_exclude_progress : !!p.pb_exclude_progress))
    && (!q || [p.title, p.category, p.description, p.id, p.pb_related_folder, ...p.pb_related_notes].some(s => s.toLocaleLowerCase().includes(q))));
}
// Shared by single-card status moves and batch subtask updates.
function nextProgressForStatus(currentStatus, currentProgress, nextStatus) {
  return nextStatus === "done" ? 100 : (currentStatus === "done" && nextStatus === "planned" ? 0 : currentProgress);
}
// Shared by ProjectStore.updateUnlocked and batch subtask updates.
function validateSubtaskInDoneParent(parent, values, excluded) {
  if (!excluded && parent?.status === "done" && values.status !== "done" && !values.pb_archived) {
    return pbError("errReopenDoneParent");
  }
  return null;
}
function evaluateSubtaskBatchAction(task, parent, action) {
  const conflict = conflictError(task);
  if (conflict) return { kind: "blocked", reason: conflict };
  if (!action || !action.type) return { kind: "unchanged" };
  const patch = {};
  let removeBoardOrder = false;
  if (action.type === "status") {
    const nextStatus = action.status;
    if (!STATUS_KEYS[nextStatus] || task.status === nextStatus) return { kind: "unchanged" };
    patch.status = nextStatus;
    const nextProg = nextProgressForStatus(task.status, task.progress, nextStatus);
    if (nextProg !== task.progress) patch.progress = nextProg;
    removeBoardOrder = true;
  } else if (action.type === "archive") {
    if (task.pb_archived) return { kind: "unchanged" };
    patch.pb_archived = true;
  } else if (action.type === "unarchive") {
    if (!task.pb_archived) return { kind: "unchanged" };
    patch.pb_archived = false;
  } else if (action.type === "exclude") {
    if (task.pb_exclude_progress) return { kind: "unchanged" };
    patch.pb_exclude_progress = true;
  } else if (action.type === "include") {
    if (!task.pb_exclude_progress) return { kind: "unchanged" };
    patch.pb_exclude_progress = false;
  } else {
    return { kind: "unchanged" };
  }
  const nextValues = normalize({ ...task, ...patch }, true);
  const nextExcluded = Object.prototype.hasOwnProperty.call(patch, "pb_exclude_progress") ? patch.pb_exclude_progress === true : !!task.pb_exclude_progress;
  const doneParentErr = validateSubtaskInDoneParent(parent, nextValues, nextExcluded);
  if (doneParentErr) return { kind: "blocked", reason: doneParentErr };
  return { kind: "change", patch, nextValues, nextExcluded, removeBoardOrder };
}
function orderSubtasksWithExcludedLast(list) {
  const counted = [], excluded = [];
  for (const item of list) {
    if (item.pb_exclude_progress) excluded.push(item);
    else counted.push(item);
  }
  return { counted, excluded, ordered: [...counted, ...excluded] };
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
  constructor(app) { this.app = app;this.pendingWrites=new Set();this.writes=new WriteQueue();this.cache=new Map();this.cacheGen=new Map();this.clearGen=0;this.renameSeq=0;this.renameActive=false;this.savedRelatedSeq=new Map();this.savedRelatedRev=0;this.unloaded=false;this.activeDaysModals=new Set();this.batchActive=0;this.onBatchDone=null; }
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
    if(existing instanceof TFolder&&!exclusive)return false;
    if(existing)throw pbError("errFolderTaken",{path});
    try{await this.app.vault.createFolder(path);return true;}
    catch(_){
      // Obsidian may not have indexed a directory that already exists on disk.
      for(let i=0;i<3;i++){
        await new Promise(resolve=>setTimeout(resolve,60));
        const current=this.app.vault.getAbstractFileByPath(path);
        if(current instanceof TFolder&&!exclusive)return false;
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
    const values=normalize(input,!!parent);
    const preloaded=parent&&input._preloadedTemplate;
    const rawSource=!preloaded&&parent&&input.noteTemplate;
    const source=preloaded?preloaded.source:(rawSource?resolveSource(this.app,rawSource,lang):null);
    const template=preloaded?preloaded.rendered:(source?await readNoteTemplate(this.app,source,values.title,lang):null);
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
    if(parent&&input.pb_exclude_progress===true)fm.pb_exclude_progress=true;
    if(template)fm.pb_note_template=source.path;
    let content=template?templateContent(template,fm,path,lang):"---\n"+stringifyYaml(fm).trimEnd()+"\n---\n\n# "+t(lang,parent?"subtaskNoteHeading":"projectNoteHeading")+"\n\n";
    if(parent){
      if(template)checkSource(this.app,source,lang);
      if(await this.ensureFolder(base))createdFolder=this.app.vault.getAbstractFileByPath(base);
    }
    try{
      if(template){
        checkSource(this.app,source,lang);
        if(source.path!==fm.pb_note_template){
          fm.pb_note_template=source.path;
          content=templateContent(template,fm,path,lang);
        }
      }
      await this.app.vault.create(path,content);
    }catch(e){if(createdFolder)await this.discardEmptyFolder(base,createdFolder);throw e;}
    this.recordSavedRelated("project",id,[],values.pb_related_notes,"",values.pb_related_folder);
    this.invalidate(path);
    return readRecord(path,fm);
  }
  async createSubtasksFromNotes({parent,items,excludeProgress=false,knownExistingPaths=new Set(),lang="zh",onProgress=null}){
    if(!parent)throw pbError("errProjectNotFound");
    const list=Array.isArray(items)?items:[];
    if(!list.length)return {created:[],remaining:[],failedItem:null,error:null,syncConflicts:null};
    if(list.length>50)throw pbError("errBatchLimit",{n:list.length});
    for(const item of list){
      const title=typeof item?.title==="string"?item.title.trim():"";
      if(!title||title.length>120)throw pbError("errSubtaskTitleLength");
      if(/[\r\n]/.test(title))throw pbError("errBatchTitleNewline");
    }
    const deduped=[],seenFiles=new Set(),seenPaths=new Set();
    for(const item of list){
      const f=item?.file,p=f?.path||item?.path||"";
      if((f&&seenFiles.has(f))||(p&&seenPaths.has(p)))continue;
      if(f)seenFiles.add(f);
      if(p)seenPaths.add(p);
      deduped.push(item);
    }
    const knownSnapshot=new Set(knownExistingPaths||[]);
    return this.withWrite(null,parent.id,()=>this.createSubtasksFromNotesUnlocked({parent,items:deduped,excludeProgress:!!excludeProgress,knownExistingPaths:knownSnapshot,lang,onProgress}));
  }
  async createSubtasksFromNotesUnlocked({parent,items,excludeProgress,knownExistingPaths,lang,onProgress}){
    this.batchActive=(this.batchActive||0)+1;
    const created=[];
    let createdFolder=null,base="";
    try{
      if(this.unloaded)throw pbError("errBatchUnloaded");
      const all=await this.list({fresh:true});
      const unknown=all.issues?.find(x=>x.reason==="unreadable");
      if(unknown)throw pbError("errProjectUncertainPath",{path:unknown.path});
      const current=all.projects.find(p=>p.id===parent.id);
      const conflict=conflictError(current);if(conflict)throw conflict;
      if(!current)throw pbError("errProjectNotFound");
      if(isLegacy(current))throw pbError("errConvertLegacyFirst");
      if(!sameVersion(current,parent))throw pbError("errProjectUpdatedClose");
      if(current.status==="done")throw pbError("errParentMustBeActive");
      // Re-check linked notes against latest disk state before writing anything.
      const existingByNote=new Map();
      for(const tk of current.tasks||[]){
        for(const np of tk.pb_related_notes||[]){
          const arr=existingByNote.get(np)||[];
          arr.push(tk.title);
          existingByNote.set(np,arr);
        }
      }
      const newlyLinked=[];
      for(const item of items){
        const np=item.file?.path||item.path;
        if(existingByNote.has(np)&&!knownExistingPaths.has(np))newlyLinked.push(np);
      }
      if(newlyLinked.length){
        return {created:[],remaining:items.slice(),failedItem:null,error:null,syncConflicts:{existingByNote,newlyLinked,latestParent:current}};
      }
      const ids=new Set(all.ids||all.projects.flatMap(p=>[p.id,...p.tasks.map(tk=>tk.id)]));
      const parentPath=current.path,parentDir=projectFolder(current);
      base=parentDir+"/Tasks";
      const initialProjectFiles=new Set(this.projectFiles().filter(f=>!f.path.includes("/Tasks/")).map(f=>f.path));
      if(await this.ensureFolder(base))createdFolder=this.app.vault.getAbstractFileByPath(base);
      let lastMs=Date.now()-1;
      for(let i=0;i<items.length;i++){
        const item=items[i];
        try{
          if(this.unloaded)throw pbError("errBatchUnloaded");
          // Re-read ONLY the parent project note (not the whole Vault) and check for newly appeared project-level duplicates.
          const pFile=this.app.vault.getAbstractFileByPath(parentPath);
          if(!(pFile instanceof TFile)||pFile.path!==parentPath)throw pbError("errProjectNotFound");
          let pRec;
          try{pRec=readRecord(pFile.path,parseFrontmatter(await this.app.vault.read(pFile)));}
          catch(_){throw pbError("errProjectUncertainPath",{path:parentPath});}
          if(pRec.status==="done")throw pbError("errParentMustBeActive");
          if(!sameVersion(pRec,current))throw pbError("errProjectUpdatedClose");
          for(const f of this.projectFiles()){
            if(f.path===parentPath||f.path.includes("/Tasks/")||initialProjectFiles.has(f.path))continue;
            let dupRec=null;
            try{dupRec=readRecord(f.path,parseFrontmatter(await this.app.vault.read(f)));}catch(_){}
            if(dupRec&&dupRec.id===current.id)throw pbError("conflictReadOnly",{paths:[parentPath,f.path].sort().join("\n")});
          }
          // Verify source note by path/object only; never read or modify source note content.
          const src=item.file;
          const notePath=src?.path||item.path||"";
          if(!src||!availableNote(src)||this.app.vault.getAbstractFileByPath(src.path)!==src){
            throw pbError("errBatchNoteMissing",{path:notePath});
          }
          const effectiveTitle=item.titleEdited===false&&src.path!==item.path?batchNoteBaseName(src.path):item.title;
          const values=normalize({
            title:effectiveTitle,
            category:current.category,
            status:"planned",
            progress:0,
            description:"",
            pb_start_date:"",
            pb_due_date:"",
            pb_priority:"normal",
            pb_archived:false,
            pb_related_notes:[src.path],
            pb_related_folder:"",
            pb_schedule_mode:"manual",
            pb_milestones:[]
          },true);
          const targetPath=this.freeName(base+"/"+safeName(values.title,lang),".md");
          if(this.app.vault.getAbstractFileByPath(targetPath))throw pbError("errFolderTaken",{path:targetPath});
          const nowMs=Math.max(Date.now(),lastMs+1);
          lastMs=nowMs;
          const now=new Date(nowMs).toISOString();
          let id="";
          for(let k=0;k<10;k++){
            const candidate="pb-"+nowMs.toString(36)+"-"+Math.random().toString(36).slice(2,12).padEnd(10,"0");
            if(!ids.has(candidate)){id=candidate;ids.add(candidate);break;}
          }
          if(!id)throw pbError("errUniqueProjectId");
          const fm={pb_managed:MARKER,project_id:id,pb_kind:"task",pb_parent_id:current.id,...values,pb_from_notes:true,created_at:now,updated_at:now};
          if(excludeProgress)fm.pb_exclude_progress=true;
          const content="---\n"+stringifyYaml(fm).trimEnd()+"\n---\n\n# "+t(lang,"subtaskNoteHeading")+"\n\n";
          onProgress?.(i+1,items.length);
          await this.app.vault.create(targetPath,content);
          this.recordSavedRelated("project",id,[],[src.path],"","");
          this.invalidate(targetPath);
          created.push({item,record:readRecord(targetPath,fm),path:targetPath,notePath:src.path});
        }catch(e){
          if(!created.length&&createdFolder)await this.discardEmptyFolder(base,createdFolder);
          return {created,remaining:items.slice(i),failedItem:item,error:e,syncConflicts:null};
        }
      }
      return {created,remaining:[],failedItem:null,error:null,syncConflicts:null};
    }catch(e){
      if(!created.length&&createdFolder)await this.discardEmptyFolder(base,createdFolder);
      throw e;
    }finally{
      this.batchActive=Math.max(0,(this.batchActive||1)-1);
      if(this.batchActive===0)this.onBatchDone?.(created.length);
    }
  }
  async update(expected,input){
    return this.withWrite(expected.id,expected.parent_id||expected.id,()=>this.updateUnlocked(expected,input));
  }
  async updateUnlocked(expected,input){
    const values=normalize({...expected,...input},isTask(expected));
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
    const excluded=isTask(expected)&&(Object.hasOwn(input,"pb_exclude_progress")?input:expected).pb_exclude_progress===true;
    const doneParentErr=validateSubtaskInDoneParent(parent,values,excluded);if(doneParentErr)throw doneParentErr;
    if(project&&values.status==="done"){
      const child=activeTasks(project).find(t=>recordConflicts(t).length);if(child)throw conflictError(child);
      if(progressTasks(project).some(t=>t.status!=="done"))throw pbError(activeTasks(project).some(t=>t.pb_exclude_progress)?"errCountedIncomplete":"errSubtasksMustBeDone");
    }
    let prevNotes=[],prevFolder="";
    await this.app.fileManager.processFrontMatter(file,fm=>{
      if(file.path!==expected.path||this.projectFiles().map(f=>f.path).sort().join("\n")!==paths||!sameVersion(readRecord(file.path,fm),expected))throw pbError("errProjectUpdated");
      prevNotes=Array.isArray(fm.pb_related_notes)?fm.pb_related_notes.slice():[];
      prevFolder=typeof fm.pb_related_folder==="string"?fm.pb_related_folder:"";
      const statusChanged=fm.status!==values.status;
      for(const k of FIELDS)fm[k]=values[k];
      if(excluded)fm.pb_exclude_progress=true;
      else if(isTask(expected))delete fm.pb_exclude_progress;
      if(statusChanged&&Object.prototype.hasOwnProperty.call(fm,"pb_board_order"))delete fm.pb_board_order;
      fm.updated_at=new Date().toISOString();
    });
    this.recordSavedRelated("project",expected.id,prevNotes,values.pb_related_notes,prevFolder,values.pb_related_folder);
    this.invalidate(file.path);
  }
  async batchUpdateSubtasks({parent,items,action,onProgress=null}){
    if(!parent||isTask(parent))throw pbError("errProjectNotFound");
    if(isLegacy(parent))throw pbError("errConvertLegacyFirst");
    const seen=new Set(),deduped=[];
    for(const item of items||[]){
      if(!item||!item.id||seen.has(item.id))continue;
      seen.add(item.id);
      deduped.push(item);
    }
    return this.withWrite(null,parent.id,()=>this.batchUpdateSubtasksUnlocked({parent,items:deduped,action,onProgress}));
  }
  async batchUpdateSubtasksUnlocked({parent,items,action,onProgress}){
    this.batchActive=(this.batchActive||0)+1;
    const updated=[],skipped=[];
    try{
      if(this.unloaded)throw pbError("errBatchUnloaded");
      // Snapshot known paths BEFORE the initial full disk read so any duplicate file
      // arriving during await this.list({fresh:true}) is detected before writing.
      const initialFiles=new Set(this.projectFiles().map(f=>f.path));
      // One full disk read at batch start (never per item).
      const all=await this.list({fresh:true});
      const unknown=all.issues?.find(x=>x.reason==="unreadable");
      if(unknown)throw pbError("errProjectUncertainPath",{path:unknown.path});
      const currentParent=all.projects.find(p=>p.id===parent.id);
      const pConflict=conflictError(currentParent);if(pConflict)throw pConflict;
      if(!currentParent)throw pbError("errProjectNotFound");
      if(isLegacy(currentParent))throw pbError("errConvertLegacyFirst");
      if(!sameVersion(currentParent,parent))throw pbError("errProjectUpdatedClose");
      const parentPath=currentParent.path;
      const tasksById=new Map((currentParent.tasks||[]).map(tk=>[tk.id,tk]));
      let lastMs=Date.now()-1;
      for(let i=0;i<items.length;i++){
        const item=items[i];
        try{
          if(this.unloaded)throw pbError("errBatchUnloaded");
          // Re-read only the parent project note directly from disk.
          const pFile=this.app.vault.getAbstractFileByPath(parentPath);
          if(!(pFile instanceof TFile)||pFile.path!==parentPath)throw pbError("errProjectNotFound");
          let pRec;
          try{pRec=readRecord(pFile.path,parseFrontmatter(await this.app.vault.read(pFile)));}
          catch(_){throw pbError("errProjectUncertainPath",{path:parentPath});}
          if(!pRec||!sameVersion(pRec,currentParent))throw pbError("errProjectUpdatedClose");
          const initialTask=tasksById.get(item.id);
          const tConflict=conflictError(initialTask);if(tConflict)throw tConflict;
          if(!initialTask||initialTask.path!==item.path)throw pbError("errSubtaskMissingOrMoved",{path:item.path});
          const tFile=this.app.vault.getAbstractFileByPath(item.path);
          if(!(tFile instanceof TFile)||tFile.path!==item.path)throw pbError("errSubtaskMissingOrMoved",{path:item.path});
          // Check only newly appeared files under Project Board Projects/ for duplicate IDs.
          for(const f of this.projectFiles()){
            if(initialFiles.has(f.path))continue;
            let rawDup="",fmDup=null,recDup=null;
            try{rawDup=await this.app.vault.read(f);fmDup=parseFrontmatter(rawDup);recDup=readRecord(f.path,fmDup);}
            catch(_){
              if(rawDup&&rawDup.includes(currentParent.id))throw pbError("conflictReadOnly",{paths:[parentPath,f.path].sort().join("\n")});
              if(rawDup&&rawDup.includes(item.id))throw pbError("conflictReadOnly",{paths:[item.path,f.path].sort().join("\n")});
              continue;
            }
            if(recDup&&recDup.id===currentParent.id)throw pbError("conflictReadOnly",{paths:[parentPath,f.path].sort().join("\n")});
            if(recDup&&recDup.id===item.id)throw pbError("conflictReadOnly",{paths:[item.path,f.path].sort().join("\n")});
            const badIds=malformedProjectIds(rawDup,fmDup);
            if(badIds.has(currentParent.id))throw pbError("conflictReadOnly",{paths:[parentPath,f.path].sort().join("\n")});
            if(badIds.has(item.id))throw pbError("conflictReadOnly",{paths:[item.path,f.path].sort().join("\n")});
          }
          // Re-read only this subtask note directly from disk and verify it matches confirmed version.
          let raw,fm,tRec;
          try{raw=await this.app.vault.read(tFile);fm=parseFrontmatter(raw);tRec=readRecord(tFile.path,fm);}
          catch(_){throw pbError("errProjectUncertainPath",{path:item.path});}
          if(!tRec||!isTask(tRec)||tRec.parent_id!==currentParent.id||!sameVersion(tRec,item)||tRec.pb_board_order!==item.pb_board_order){
            throw pbError("errProjectUpdated");
          }
          const evalRes=evaluateSubtaskBatchAction(tRec,pRec,action);
          if(evalRes.kind==="blocked")throw evalRes.reason;
          if(evalRes.kind==="unchanged"){
            skipped.push({item,path:item.path,record:tRec});
            continue;
          }
          const changes={};
          if(Object.prototype.hasOwnProperty.call(evalRes.patch,"status"))changes.status=evalRes.patch.status;
          if(Object.prototype.hasOwnProperty.call(evalRes.patch,"progress"))changes.progress=evalRes.patch.progress;
          if(Object.prototype.hasOwnProperty.call(evalRes.patch,"pb_archived"))changes.pb_archived=evalRes.patch.pb_archived;
          if(Object.prototype.hasOwnProperty.call(evalRes.patch,"pb_exclude_progress")){
            changes.pb_exclude_progress=evalRes.patch.pb_exclude_progress===true?true:null;
          }
          if(evalRes.removeBoardOrder&&Object.prototype.hasOwnProperty.call(fm,"pb_board_order")){
            changes.pb_board_order=null;
          }
          const nowMs=Math.max(Date.now(),lastMs+1);
          lastMs=nowMs;
          changes.updated_at=new Date(nowMs).toISOString();
          let nextRaw;
          try{nextRaw=replaceSubtaskBatchFields(raw,fm,changes);}
          catch(_){throw pbError("errBatchUnsafeYaml",{path:item.path});}
          await this.app.vault.process(tFile,data=>{
            if(data!==raw||tFile.path!==item.path||this.app.vault.getAbstractFileByPath(item.path)!==tFile)throw pbError("errProjectUpdated");
            return nextRaw;
          });
          this.invalidate(tFile.path);
          const nextRec=readRecord(tFile.path,parseFrontmatter(nextRaw));
          updated.push({item,path:tFile.path,record:nextRec});
          onProgress?.(updated.length,items.length);
        }catch(e){
          return {updated,skipped,remaining:items.slice(i),failedItem:item,error:e};
        }
      }
      return {updated,skipped,remaining:[],failedItem:null,error:null};
    }finally{
      this.batchActive=Math.max(0,(this.batchActive||1)-1);
      if(this.batchActive===0)this.onBatchDone?.(updated.length);
    }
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
  const ctrl = el.createEl(tag, {attr:attrs});
  ctrl._pbFieldWrap = wrapper;
  return ctrl;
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
const DISPLAY_DEFAULT=Object.freeze({lang:"auto",font:100,density:"standard",columns:"auto",timeline:"auto",fontFamily:"system",iconSize:"medium",cardMode:"standard",look:"classic",theme:"auto",remind:"7"});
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
    theme:["auto","light","dark"].includes(raw.theme)?raw.theme:"auto",
    remind:["off","0","3","7"].includes(raw.remind)?raw.remind:"7"};
}
function readDisplay(app){try{return displayValues(app.loadLocalStorage(DISPLAY_KEY));}catch{return {...DISPLAY_DEFAULT};}}
const COLLAPSED_KEY="project-board-collapsed-v1";
function readCollapsedExcluded(app){
  try{
    let raw=app.loadLocalStorage(COLLAPSED_KEY);
    if(typeof raw==="string")raw=JSON.parse(raw);
    if(!Array.isArray(raw))return new Set();
    return new Set(raw.filter(x=>typeof x==="string"&&x.trim()));
  }catch{return new Set();}
}
function saveCollapsedExcluded(app,set){
  try{
    const list=[...set].filter(x=>typeof x==="string"&&x.trim());
    app.saveLocalStorage(COLLAPSED_KEY,JSON.stringify(list));
    return true;
  }catch{return false;}
}
function hostTheme(el){
  const doc=el?.ownerDocument||(typeof document!=="undefined"?document:null);
  return doc?.body?.classList?.contains?.("theme-dark")?"dark":"light";
}
function resolveTheme(prefs,el){
  const host=hostTheme(el),choice=prefs?.theme==="light"||prefs?.theme==="dark"?prefs.theme:"auto";
  const effective=choice==="auto"?host:choice;
  const override=choice!=="auto"&&choice!==host?choice:"";
  return {host,choice,effective,override};
}
function applyThemeAttrs(el,prefs){
  if(!el||typeof el.setAttribute!=="function")return;
  const {choice,effective,override}=resolveTheme(prefs,el);
  el.setAttribute("data-pb-theme",choice);
  el.setAttribute("data-pb-effective-theme",effective);
  if(override)el.setAttribute("data-pb-theme-override",override);
  else if(typeof el.removeAttribute==="function")el.removeAttribute("data-pb-theme-override");
  else if("data-pb-theme-override" in el)delete el["data-pb-theme-override"];
}
const APP_MODALS=new WeakMap();
function modalSetFor(app){
  if(!app||typeof app!=="object")return null;
  let s=APP_MODALS.get(app);
  if(!s){s=new Set();APP_MODALS.set(app,s);}
  return s;
}
function attachMobileStickyHeader(modal){
  modal._pbStickyClean?.();modal._pbStickyClean=null;
  const root=modal?.contentEl,doc=root?.ownerDocument;
  if(!root||!doc?.body?.classList?.contains?.("is-mobile")||doc.body.classList.contains("is-phone"))return;
  if(typeof root.querySelector!=="function"||typeof root.getBoundingClientRect!=="function")return;
  const getHeader=()=>root.querySelector(":scope > h2:first-child")||(root.classList.contains("pb-sheet")?root.querySelector(".pb-card-top"):null);
  let observedHeader=null,ro=null,rafId=0;
  const sync=()=>{
    const head=getHeader();
    if(!head)return;
    const h=head.getBoundingClientRect().height;
    if(h>0)root.style.setProperty("--pb-sticky-head-h",Math.max(52,Math.ceil(h)+8)+"px");
    if(ro&&observedHeader!==head){
      if(observedHeader)try{ro.unobserve(observedHeader);}catch(_){}
      observedHeader=head;
      try{ro.observe(head);}catch(_){}
    }
  };
  const scheduleSync=()=>{
    if(typeof requestAnimationFrame==="function"){
      if(rafId)cancelAnimationFrame(rafId);
      rafId=requestAnimationFrame(()=>{rafId=0;sync();});
    }else sync();
  };
  if(typeof ResizeObserver==="function"){
    ro=new ResizeObserver(()=>sync());
    try{ro.observe(root);}catch(_){}
  }
  const onFocusIn=e=>{
    sync();
    const target=e?.target,head=getHeader();
    if(!target||!head||target===head||head.contains(target)||target.closest?.(".pb-actions,.modal-close-button"))return;
    if(typeof target.getBoundingClientRect!=="function")return;
    const hr=head.getBoundingClientRect(),tr=target.getBoundingClientRect();
    if(hr.height>0&&tr.top<hr.bottom){
      root.scrollTop=Math.max(0,root.scrollTop-(hr.bottom-tr.top)-8);
    }
  };
  root.addEventListener("focusin",onFocusIn);
  scheduleSync();
  modal._pbStickyClean=()=>{
    if(rafId&&typeof cancelAnimationFrame==="function")cancelAnimationFrame(rafId);
    rafId=0;
    ro?.disconnect();ro=null;observedHeader=null;
    root.removeEventListener?.("focusin",onFocusIn);
  };
}
function trackModal(modal){
  const app=modal?.displayApp||modal?.app,set=modalSetFor(app);
  if(!set)return;
  set.add(modal);
  if(!modal._pbUntrackWrapped&&typeof modal.onClose==="function"){
    modal._pbUntrackWrapped=true;
    const orig=modal.onClose;
    modal.onClose=function(...args){this._pbStickyClean?.();this._pbStickyClean=null;set.delete(this);return orig.apply(this,args);};
  }
}
function syncOpenModals(app,prefs){
  const set=APP_MODALS.get(app);
  if(!set)return;
  for(const m of [...set]){
    if(m.contentEl?.isConnected===false){set.delete(m);continue;}
    applyThemeAttrs(m.contentEl,prefs);
    if(m.modalEl)applyThemeAttrs(m.modalEl,prefs);
  }
}
function applyDisplay(root,prefs){
  root.setAttribute("data-pb-font",String(prefs.font));
  root.setAttribute("data-pb-density",prefs.density);
  root.setAttribute("data-pb-font-family",prefs.fontFamily);
  root.setAttribute("data-pb-icon-size",prefs.iconSize);
  root.setAttribute("data-pb-card-mode",prefs.cardMode);
  root.setAttribute("data-pb-look",prefs.look);
  applyThemeAttrs(root,prefs);
}
// Only our actual Obsidian Modal instances get a coloured/safe-area frame.
// The settings preview may share content styles, but must never colour the host settings modal.
function applyModalDisplay(modal,prefs){
  applyDisplay(modal.contentEl,prefs);
  modal.modalEl?.classList.add("pb-dialog-frame");
  modal.modalEl?.setAttribute("data-pb-look",prefs.look);
  if(modal.modalEl)applyThemeAttrs(modal.modalEl,prefs);
  modal.containerEl?.classList.add("pb-dialog-container");
  trackModal(modal);
  attachMobileStickyHeader(modal);
}
// Keep language labels recognizable in any UI language.
const LANG_SETTING_NAME="語言 / Language";
const LANG_OPTIONS=[["auto","自動 / Auto"],["zh","繁體中文"],["en","English"]];
function displayGroups(lang){
  const l=key=>t(lang,key);
  return [
    [l("groupAppearance"),[
      ["look",l("settingLookName"),l("settingLookDesc"),[["classic",l("optLookClassic")],["blueprint",l("optLookBlueprint")]]],
      ["theme",l("settingThemeName"),l("settingThemeDesc"),[["auto",l("optThemeAuto")],["light",l("optThemeLight")],["dark",l("optThemeDark")]]],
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
    this._syncTheme=()=>{if(active())applyThemeAttrs(preview,this.plugin.display);};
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
    let catSerial=0,currentColors=new Map(),catSig="",refreshPending=false;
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
            if(unused&&!nextColor)refreshPending=true;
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
            if(active()&&refreshPending&&!pendingCats.size){
              refreshPending=false;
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
        if(pendingCats.size){refreshPending=true;return;}
        renderCatRows(usedSet,{...state,projectError},keepErr);
      })();
      this.categoryColorsReady=work;
      return work;
    };
    this._refreshCategoryColors=()=>{
      if(!active())return;
      if(pendingCats.size){refreshPending=true;return;}
      return loadCategoryColors(false);
    };
    const origSync=sync;
    const syncAll=()=>{origSync();syncCatLook();};
    syncAll();
    loadCategoryColors(false);
    this._syncCatLook=syncCatLook;
  }
  refreshCategoryColors(){return this._refreshCategoryColors?.();}
  hide(){
    // The host owns containerEl. Only remove the contents we created.
    this._refreshCategoryColors=null;this._syncCatLook=null;this._syncTheme=null;
    if(this.root){this.root.empty();this.root.remove();this.root=null;}
  }
}

const GRAPHEME_SEG=typeof Intl!=="undefined"&&typeof Intl.Segmenter==="function"?new Intl.Segmenter(undefined,{granularity:"grapheme"}):null;
function splitGraphemes(str){
  if(!str)return [];
  if(GRAPHEME_SEG){
    const out=[];
    for(const s of GRAPHEME_SEG.segment(str))out.push(s.segment);
    return out;
  }
  const pts=[...str],out=[];
  for(let i=0;i<pts.length;i++){
    const ch=pts[i];
    if(out.length&&(/[\u0300-\u036F\u1AB0-\u1AFF\u1DC0-\u1DFF\u20D0-\u20FF\uFE00-\uFE0F\uFE20-\uFE2F\u200D\u{1F3FB}-\u{1F3FF}]/u.test(ch)||out[out.length-1].endsWith("\u200D"))){
      out[out.length-1]+=ch;
    }else out.push(ch);
  }
  return out;
}
const WORD_CHAR_RE=/^[A-Za-z0-9\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF'_-]+$/;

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
  return TEMPLATES_DATA.map(def=>({id:def.id,aliases:[def.zh.name,def.en.name],...def[l],tasks:[...def[l].tasks],milestones:[...def[l].milestones],taskNotes:new Map()}));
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
// Keep the title lists authoritative. Invalid entries never change a title
// or disqualify the other names, even if the same key occurs a third time.
function templateDays(raw,names,milestone,issues){
  const days=new Map(),seen=new Set();
  const key=milestone?"pb_template_milestone_days":"pb_template_task_days";
  const report=(value,reason)=>issues.push({key,value:typeof value==="string"?value:JSON.stringify(value),reason});
  if(raw===undefined)return days;
  if(!Array.isArray(raw)){report(raw,"daysList");return days;}
  for(const line of raw){
    if(typeof line!=="string"){report(line,"daysFormat");continue;}
    const bar=Math.max(line.lastIndexOf("|"),line.lastIndexOf("｜"));
    const name=(bar<0?line:line.slice(0,bar)).trim();
    const duplicate=seen.has(name);
    seen.add(name);
    if(duplicate)days.delete(name);
    if(bar<0||!name||/[\r\n]/.test(line)){report(line,"daysFormat");continue;}
    if(!names.includes(name)){report(line,"daysMissing");continue;}
    if(names.indexOf(name)!==names.lastIndexOf(name)){report(line,"daysAmbiguous");continue;}
    if(duplicate){report(line,"daysDuplicate");continue;}
    const text=line.slice(bar+1).trim().replace(/[０-９]/g,c=>String(c.charCodeAt(0)-65296));
    if(!text)continue;
    const match=/^(\d+)(?:\s*[-－–~～]\s*(\d+))?$/.exec(text);
    if(!match||milestone&&match[2]){report(line,milestone?"daysSingle":"daysFormat");continue;}
    const start=match[2]?Number(match[1]):null,end=Number(match[2]||match[1]);
    if(end<1||end>3650||start!==null&&(start<1||start>end)){report(line,"daysRange");continue;}
    days.set(name,{start,end});
  }
  return days;
}
function parseTemplateNotePath(raw){
  const text=String(raw??"").trim();
  if(!text)return "";
  let cleaned;
  try{cleaned=cleanPath(text);}catch(_){return null;}
  if(!/\.md$/i.test(cleaned)||/[\u0000-\u001f\u007f]/.test(cleaned))return null;
  const base=cleaned.split("/").pop().replace(/\.md$/i,"");
  if(!base)return null;
  if([FOLDER,TODO_FOLDER,TEMPLATE_FOLDER,SETTINGS_FOLDER,EXPORT_FOLDER].includes(cleaned.split("/")[0]))return null;
  return cleaned;
}
function formatTemplateNoteLine(name,notePath){
  return name+" | "+notePath;
}
// Project-only overrides use the file directly and never need this serialization check.
function templateNoteLineError(row,lang){
  const path=row.noteFile?.path||row.notePath;
  if(!path)return "";
  const name=row.name.trim()||"_";
  const line=formatTemplateNoteLine(name,path);
  if(templateTaskNotes([line],[name],[]).get(name)===path)return "";
  return t(lang,/[|｜]/.test(path)?"notesPathBar":"notesPathInvalid",{path});
}
function templateTaskNotes(raw,names,issues){
  const notes=new Map(),seen=new Set();
  const key="pb_template_task_notes";
  const report=(value,reason)=>issues.push({key,value:typeof value==="string"?value:JSON.stringify(value),reason});
  if(raw===undefined)return notes;
  if(!Array.isArray(raw)){report(raw,"notesList");return notes;}
  for(const line of raw){
    if(typeof line!=="string"){report(line,"notesFormat");continue;}
    const bar=Math.max(line.lastIndexOf("|"),line.lastIndexOf("｜"));
    const name=(bar<0?line:line.slice(0,bar)).trim();
    const duplicate=seen.has(name);
    seen.add(name);
    if(duplicate)notes.delete(name);
    if(bar<0||!name||/[\r\n]/.test(line)){report(line,"notesFormat");continue;}
    if(!names.includes(name)){report(line,"notesMissing");continue;}
    if(names.indexOf(name)!==names.lastIndexOf(name)){report(line,"notesAmbiguous");continue;}
    if(duplicate){report(line,"notesDuplicate");continue;}
    const pathText=line.slice(bar+1).trim();
    if(!pathText)continue;
    const cleaned=parseTemplateNotePath(pathText);
    if(!cleaned){report(line,"notesPathInvalid");continue;}
    notes.set(name,cleaned);
  }
  return notes;
}
function inspectTemplateTaskNotesList(raw,names){
  const list=Array.isArray(raw)?raw:[];
  const counts=new Map();
  for(const name of names)counts.set(name,(counts.get(name)||0)+1);
  const byName=new Map(),unmatched=[],seen=new Set();
  for(let i=0;i<list.length;i++){
    const entry=list[i];
    if(typeof entry!=="string"){
      unmatched.push({index:i,raw:entry,displayText:JSON.stringify(entry),reason:"notesFormat"});
      continue;
    }
    const bar=Math.max(entry.lastIndexOf("|"),entry.lastIndexOf("｜"));
    const name=(bar<0?entry:entry.slice(0,bar)).trim();
    if(!name||!counts.has(name)){
      const reason=bar<0||!name||/[\r\n]/.test(entry)?"notesFormat":"notesMissing";
      unmatched.push({index:i,raw:entry,displayText:entry,reason});
      continue;
    }
    const dupLine=seen.has(name);
    seen.add(name);
    let reason=null,notePath="";
    if(bar<0||/[\r\n]/.test(entry))reason="notesFormat";
    else if(counts.get(name)>1)reason="notesAmbiguous";
    else if(dupLine)reason="notesDuplicate";
    else{
      const pathText=entry.slice(bar+1).trim();
      if(pathText){
        const cleaned=parseTemplateNotePath(pathText);
        if(!cleaned)reason="notesPathInvalid";
        else notePath=cleaned;
      }
    }
    if(!byName.has(name))byName.set(name,[]);
    byName.get(name).push({index:i,raw:entry,reason,notePath});
  }
  const items=names.map((name,index)=>{
    const disabled=counts.get(name)>1;
    const lines=byName.get(name)||[];
    const dupLines=lines.length>1;
    const validNotePath=!disabled&&!dupLines&&lines.length===1?(lines[0].notePath||""):"";
    const problemLines=!disabled?(dupLines?lines.map(l=>({raw:l.raw,reason:l.reason||"notesDuplicate"})):lines.filter(l=>l.reason).map(l=>({raw:l.raw,reason:l.reason}))):[];
    return {name,index,disabled,lines,validNotePath,hasProblem:problemLines.length>0,problemLines};
  });
  return {list,items,unmatched};
}
function readTemplate(path,fm){
  if(!fm||fm.pb_managed!==TEMPLATE_MARKER)return null;
  const category=fm.category??"一般",description=fm.description??"";
  if(typeof category!=="string"||!category.trim()||category.trim().length>60||/[\r\n]/.test(category.trim()))throw pbError("errTemplateCategoryFormat");
  if(typeof description!=="string"||description.trim().length>1000)throw pbError("errTemplateDescFormat");
  const tasks=templateNames(fm.pb_template_tasks,"subtask"),milestones=templateNames(fm.pb_template_milestones,"milestone"),issues=[];
  const taskDays=templateDays(fm.pb_template_task_days,tasks,false,issues);
  const milestoneDays=templateDays(fm.pb_template_milestone_days,milestones,true,issues);
  const taskNotes=templateTaskNotes(fm.pb_template_task_notes,tasks,issues);
  return {name:path.split("/").pop().replace(/\.md$/i,""),path,category:category.trim(),description:description.trim(),
    tasks,milestones,taskDays,milestoneDays,taskNotes,issues};
}
function normalizeDayInput(raw){
  return String(raw??"").trim().replace(/[０-９]/g,c=>String(c.charCodeAt(0)-65296));
}
function parseTemplateDayInt(s){
  if(!/^\d+$/.test(s))return null;
  const n=Number(s);
  return Number.isSafeInteger(n)&&n>=1&&n<=3650?n:null;
}
function isValidTemplateDaysProp(raw){
  return raw===undefined||raw===null||raw===""||Array.isArray(raw);
}
function formatTemplateDayLine(name,start,end){
  if(end===null||end===undefined)return name+" | ";
  return start!==null&&start!==undefined?name+" | "+start+"-"+end:name+" | "+end;
}
function inspectTemplateDaysList(raw,names,milestone){
  const list=Array.isArray(raw)?raw:[];
  const counts=new Map();
  for(const name of names)counts.set(name,(counts.get(name)||0)+1);
  const byName=new Map(),unmatched=[],seen=new Set();
  for(let i=0;i<list.length;i++){
    const entry=list[i];
    if(typeof entry!=="string"){
      unmatched.push({index:i,raw:entry,displayText:JSON.stringify(entry),reason:"daysFormat"});
      continue;
    }
    const bar=Math.max(entry.lastIndexOf("|"),entry.lastIndexOf("｜"));
    const name=(bar<0?entry:entry.slice(0,bar)).trim();
    if(!name||!counts.has(name)){
      const reason=bar<0||!name||/[\r\n]/.test(entry)?"daysFormat":"daysMissing";
      unmatched.push({index:i,raw:entry,displayText:entry,reason});
      continue;
    }
    const dupLine=seen.has(name);
    seen.add(name);
    let reason=null,days=null;
    if(bar<0||/[\r\n]/.test(entry))reason="daysFormat";
    else if(counts.get(name)>1)reason="daysAmbiguous";
    else if(dupLine)reason="daysDuplicate";
    else{
      const text=entry.slice(bar+1).trim().replace(/[０-９]/g,c=>String(c.charCodeAt(0)-65296));
      if(text){
        const match=/^(\d+)(?:\s*[-－–~～]\s*(\d+))?$/.exec(text);
        if(!match||milestone&&match[2])reason=milestone?"daysSingle":"daysFormat";
        else{
          const start=match[2]?Number(match[1]):null,end=Number(match[2]||match[1]);
          if(end<1||end>3650||start!==null&&(start<1||start>end))reason="daysRange";
          else days={start,end};
        }
      }
    }
    if(!byName.has(name))byName.set(name,[]);
    byName.get(name).push({index:i,raw:entry,reason,days});
  }
  const items=names.map((name,index)=>{
    const disabled=counts.get(name)>1;
    const lines=byName.get(name)||[];
    const dupLines=lines.length>1;
    const validDays=!disabled&&!dupLines&&lines.length===1?lines[0].days:null;
    const problemLines=!disabled?(dupLines?lines.map(l=>({raw:l.raw,reason:l.reason||"daysDuplicate"})):lines.filter(l=>l.reason).map(l=>({raw:l.raw,reason:l.reason}))):[];
    return {name,index,disabled,lines,validDays,hasProblem:problemLines.length>0,problemLines};
  });
  return {list,items,unmatched};
}
function buildNextTemplateDaysList(rawList,items,itemEdits,removedIndices){
  const indexToName=new Map();
  for(const item of items){
    if(item.disabled)continue;
    for(const l of item.lines)indexToName.set(l.index,item.name);
  }
  const out=[],placed=new Set();
  for(let i=0;i<rawList.length;i++){
    if(removedIndices.has(i))continue;
    const name=indexToName.get(i);
    if(name!==undefined&&itemEdits.has(name)){
      if(!placed.has(name)){out.push(itemEdits.get(name));placed.add(name);}
      continue;
    }
    out.push(rawList[i]);
  }
  for(const item of items){
    if(item.disabled)continue;
    if(itemEdits.has(item.name)&&!placed.has(item.name)){
      out.push(itemEdits.get(item.name));
      placed.add(item.name);
    }
  }
  return out;
}
const TEMPLATE_NAME_MAX=75;
const TEMPLATE_NAME_BAD_CHARS=/[<>:"/\\|?*#^\[\]\u0000-\u001f\u007f]/;
const TEMPLATE_NAME_RESERVED=/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;
function validateTemplateName(raw){
  const text=String(raw??"");
  if(!text.trim())return "tplErrNameBlank";
  if(/[\r\n]/.test(text)||TEMPLATE_NAME_BAD_CHARS.test(text))return "tplErrNameChars";
  if(/^[.\s]|[.\s]$/.test(text))return "tplErrNameEdge";
  const nfc=text.normalize("NFC");
  if(nfc.length>TEMPLATE_NAME_MAX||/[\uD800-\uDBFF]$/.test(nfc))return "tplErrNameLength";
  if(TEMPLATE_NAME_RESERVED.test(nfc))return "tplErrNameReserved";
  return null;
}
function matchingBuiltinTemplate(name,lang="zh"){
  const k=String(name??"").normalize("NFC").toLowerCase();
  if(!k)return null;
  const l=lang==="en"?"en":"zh";
  for(const def of TEMPLATES_DATA){
    if([def.zh.name,def.en.name].some(a=>a.normalize("NFC").toLowerCase()===k))return def[l].name;
  }
  return null;
}
function renameRawDayLine(rawLine,newName){
  if(typeof rawLine!=="string")return rawLine;
  const bar=Math.max(rawLine.lastIndexOf("|"),rawLine.lastIndexOf("｜"));
  if(bar<0)return newName;
  const before=rawLine.slice(0,bar),trail=before.match(/[ \t]*$/)[0];
  return newName+trail+rawLine.slice(bar);
}
function unmatchedDayLineName(rawLine){
  if(typeof rawLine!=="string")return "";
  const bar=Math.max(rawLine.lastIndexOf("|"),rawLine.lastIndexOf("｜"));
  return (bar<0?rawLine:rawLine.slice(0,bar)).trim();
}
function templateNameEntries(raw){
  const list=raw===undefined||raw===null?[]:Array.isArray(raw)?raw:[raw];
  const out=[];
  for(const item of list){
    if(item===null||item==="")continue;
    if(typeof item!=="string"&&typeof item!=="number")continue;
    const name=String(item).trim();
    if(!name)continue;
    out.push({name,raw:item});
  }
  return out;
}
class TemplateStore{
  constructor(app,projects){this.app=app;this.projects=projects;}
  findExistingPath(name){
    const clean=String(name??"").normalize("NFC");
    if(!clean)return null;
    const target=TEMPLATE_FOLDER+"/"+clean+".md";
    const direct=this.app.vault.getAbstractFileByPath(target);
    if(direct)return direct.path;
    const key=target.normalize("NFC").toLowerCase();
    for(const f of this.app.vault.getAllLoadedFiles()){
      if(f.path.normalize("NFC").toLowerCase()===key)return f.path;
    }
    return null;
  }
  // A note with the same name (in either zh or en) replaces the built-in template. Unreadable notes are reported, never changed.
  async list(lang="zh"){
    const own=[],warnings=[],key=n=>n.normalize("NFC").toLowerCase();
    for(const f of this.app.vault.getMarkdownFiles()){
      const parts=f.path.split("/");if(parts.length!==2||parts[0]!==TEMPLATE_FOLDER)continue;
      try{
        const path=f.path,raw=await this.app.vault.read(f),tpl=readTemplate(path,parseFrontmatter(raw));
        if(tpl)own.push(tpl);
      }catch(_){warnings.push(f.path);}
    }
    own.sort((a,b)=>a.name.localeCompare(b.name,"zh-Hant"));
    const names=new Set(own.map(tpl=>key(tpl.name)));
    return {templates:[...builtinTemplates(lang).filter(tpl=>!tpl.aliases.some(a=>names.has(key(a)))),...own],warnings};
  }
  async readRaw(path){
    const file=this.app.vault.getAbstractFileByPath(path);
    if(!(file instanceof TFile))throw pbError("errTemplateDaysNotFound",{path});
    let raw;
    try{raw=await this.app.vault.read(file);}
    catch(_){throw pbError("errTemplateDaysUnreadable",{path});}
    let fm;
    try{fm=parseFrontmatter(raw);}
    catch(_){throw pbError("errTemplateDaysInvalid",{path});}
    if(!fm||typeof fm!=="object"||Array.isArray(fm)||fm.pb_managed!==TEMPLATE_MARKER)throw pbError("errTemplateDaysNotTemplate",{path});
    let tpl;
    try{tpl=readTemplate(path,fm);}
    catch(_){throw pbError("errTemplateDaysInvalid",{path});}
    if(!tpl)throw pbError("errTemplateDaysNotTemplate",{path});
    const nonListError=(!isValidTemplateDaysProp(fm.pb_template_task_days)||!isValidTemplateDaysProp(fm.pb_template_milestone_days))
      ?pbError("errTemplateDaysNotList",{path}):null;
    const nonListNamesError=(!isValidTemplateDaysProp(fm.pb_template_tasks)||!isValidTemplateDaysProp(fm.pb_template_milestones))
      ?pbError("errTemplatePropNotList",{path}):null;
    const nonListNotesError=!isValidTemplateDaysProp(fm.pb_template_task_notes)
      ?pbError("errTemplatePropNotList",{path}):null;
    return {file,path,raw,fm,tpl,nonListError,nonListNamesError,nonListNotesError};
  }
  async saveDays(base,patch){
    return this.projects.writes.run(async()=>{
      if(this.projects.unloaded)throw pbError("errTemplateDaysUnloaded");
      const path=base.path;
      if(base.file.path!==path&&this.app.vault.getAbstractFileByPath(base.file.path)===base.file)throw pbError("errTemplateDaysMoved",{path});
      const current=this.app.vault.getAbstractFileByPath(path);
      if(!current)throw pbError("errTemplateDaysDeleted",{path});
      if(!(current instanceof TFile)||current!==base.file)throw pbError("errTemplateDaysReplaced",{path});
      let diskRaw;
      try{diskRaw=await this.app.vault.read(current);}
      catch(_){throw pbError("errTemplateDaysUnreadable",{path});}
      if(this.projects.unloaded)throw pbError("errTemplateDaysUnloaded");
      if(diskRaw!==base.raw)throw pbError("errTemplateDaysChanged",{path});
      let diskFm;
      try{diskFm=parseFrontmatter(diskRaw);}
      catch(_){throw pbError("errTemplateDaysInvalid",{path});}
      if(!diskFm||typeof diskFm!=="object"||Array.isArray(diskFm)||diskFm.pb_managed!==TEMPLATE_MARKER)throw pbError("errTemplateDaysNotTemplate",{path});
      let diskTpl;
      try{diskTpl=readTemplate(path,diskFm);}
      catch(_){throw pbError("errTemplateDaysInvalid",{path});}
      if(!diskTpl)throw pbError("errTemplateDaysNotTemplate",{path});
      if(!isValidTemplateDaysProp(diskFm.pb_template_task_days)||!isValidTemplateDaysProp(diskFm.pb_template_milestone_days))throw pbError("errTemplateDaysNotList",{path});
      let nextRaw;
      try{nextRaw=replaceTemplateDaysFields(diskRaw,diskFm,patch);}
      catch(_){throw pbError("errTemplateDaysUnsafe",{path});}
      let savedTpl;
      try{savedTpl=readTemplate(path,parseFrontmatter(nextRaw));}
      catch(_){throw pbError("errTemplateDaysUnsafe",{path});}
      if(!savedTpl)throw pbError("errTemplateDaysUnsafe",{path});
      await this.app.vault.process(current,data=>{
        if(this.projects.unloaded)throw pbError("errTemplateDaysUnloaded");
        if(current.path!==path||this.app.vault.getAbstractFileByPath(path)!==current)throw pbError("errTemplateDaysMoved",{path});
        if(data!==base.raw)throw pbError("errTemplateDaysChanged",{path});
        return nextRaw;
      });
      return {path,tpl:savedTpl,raw:nextRaw};
    });
  }
  async saveTemplate(base,patch){
    return this.projects.writes.run(async()=>{
      if(this.projects.unloaded)throw pbError("errTemplateDaysUnloaded");
      const path=base.path;
      if(base.file.path!==path&&this.app.vault.getAbstractFileByPath(base.file.path)===base.file)throw pbError("errTemplateDaysMoved",{path});
      const current=this.app.vault.getAbstractFileByPath(path);
      if(!current)throw pbError("errTemplateDaysDeleted",{path});
      if(!(current instanceof TFile)||current!==base.file)throw pbError("errTemplateDaysReplaced",{path});
      let diskRaw;
      try{diskRaw=await this.app.vault.read(current);}
      catch(_){throw pbError("errTemplateDaysUnreadable",{path});}
      if(this.projects.unloaded)throw pbError("errTemplateDaysUnloaded");
      if(diskRaw!==base.raw)throw pbError("errTemplateDaysChanged",{path});
      let diskFm;
      try{diskFm=parseFrontmatter(diskRaw);}
      catch(_){throw pbError("errTemplateDaysInvalid",{path});}
      if(!diskFm||typeof diskFm!=="object"||Array.isArray(diskFm)||diskFm.pb_managed!==TEMPLATE_MARKER)throw pbError("errTemplateDaysNotTemplate",{path});
      let diskTpl;
      try{diskTpl=readTemplate(path,diskFm);}
      catch(_){throw pbError("errTemplateDaysInvalid",{path});}
      if(!diskTpl)throw pbError("errTemplateDaysNotTemplate",{path});
      if(!Object.keys(patch).length)return {path,tpl:diskTpl,raw:diskRaw};
      for(const k of TEMPLATE_LIST_KEYS){
        if(Object.prototype.hasOwnProperty.call(patch,k)&&!isValidTemplateDaysProp(diskFm[k])){
          throw pbError(TEMPLATE_DAYS_KEYS.includes(k)?"errTemplateDaysNotList":"errTemplatePropNotList",{path});
        }
      }
      let nextRaw;
      try{nextRaw=replaceTemplateFields(diskRaw,diskFm,patch);}
      catch(_){throw pbError("errTemplateDaysUnsafe",{path});}
      let savedTpl;
      try{savedTpl=readTemplate(path,parseFrontmatter(nextRaw));}
      catch(_){throw pbError("errTemplateDaysUnsafe",{path});}
      if(!savedTpl)throw pbError("errTemplateDaysUnsafe",{path});
      await this.app.vault.process(current,data=>{
        if(this.projects.unloaded)throw pbError("errTemplateDaysUnloaded");
        if(current.path!==path||this.app.vault.getAbstractFileByPath(path)!==current)throw pbError("errTemplateDaysMoved",{path});
        if(data!==base.raw)throw pbError("errTemplateDaysChanged",{path});
        return nextRaw;
      });
      return {path,tpl:savedTpl,raw:nextRaw};
    });
  }
  async createTemplate(tpl,taskDaysList,milestoneDaysList,lang="zh",taskNotesList=null){
    return this.projects.writes.run(async()=>{
      if(this.projects.unloaded)throw pbError("errTemplateDaysUnloaded");
      const nameErr=validateTemplateName(tpl.name);
      if(nameErr)throw pbError(nameErr);
      const cleanName=String(tpl.name).normalize("NFC");
      const path=TEMPLATE_FOLDER+"/"+cleanName+".md";
      const existing=this.findExistingPath(cleanName);
      if(existing)throw pbError("errTemplateExists",{path:existing});
      await this.projects.ensureFolder(TEMPLATE_FOLDER);
      if(this.projects.unloaded)throw pbError("errTemplateDaysUnloaded");
      const existingAfter=this.findExistingPath(cleanName);
      if(existingAfter)throw pbError("errTemplateExists",{path:existingAfter});
      const fm={pb_managed:TEMPLATE_MARKER,category:tpl.category,description:tpl.description,pb_template_tasks:tpl.tasks,pb_template_milestones:tpl.milestones,
        pb_template_task_days:taskDaysList,pb_template_milestone_days:milestoneDaysList};
      if(Array.isArray(taskNotesList)&&taskNotesList.length)fm.pb_template_task_notes=taskNotesList;
      const help=t(lang,"templateCopyHelp",{name:cleanName});
      const content="---\n"+stringifyYaml(fm).trimEnd()+"\n---\n\n"+help;
      const savedTpl=readTemplate(path,parseFrontmatter(content));
      await this.app.vault.create(path,content);
      return {path,tpl:savedTpl,raw:content};
    });
  }
  async createWithDays(tpl,taskDaysList,milestoneDaysList,lang="zh"){
    return this.projects.writes.run(async()=>{
      if(this.projects.unloaded)throw pbError("errTemplateDaysUnloaded");
      const base=TEMPLATE_FOLDER+"/"+safeName(tpl.name,lang),path=base+".md";
      if(this.app.vault.getAbstractFileByPath(path)||this.projects.freeName(base,".md")!==path)throw pbError("errTemplateExists",{path});
      await this.projects.ensureFolder(TEMPLATE_FOLDER);
      if(this.projects.unloaded)throw pbError("errTemplateDaysUnloaded");
      if(this.app.vault.getAbstractFileByPath(path)||this.projects.freeName(base,".md")!==path)throw pbError("errTemplateExists",{path});
      const fm={pb_managed:TEMPLATE_MARKER,category:tpl.category,description:tpl.description,pb_template_tasks:tpl.tasks,pb_template_milestones:tpl.milestones,
        pb_template_task_days:taskDaysList,pb_template_milestone_days:milestoneDaysList};
      const help=t(lang,"templateCopyHelp",{name:tpl.name});
      const content="---\n"+stringifyYaml(fm).trimEnd()+"\n---\n\n"+help;
      const savedTpl=readTemplate(path,parseFrontmatter(content));
      await this.app.vault.create(path,content);
      return {path,tpl:savedTpl,raw:content};
    });
  }
  async saveCopy(tpl,lang="zh"){
    await this.projects.ensureFolder(TEMPLATE_FOLDER);
    const path=TEMPLATE_FOLDER+"/"+safeName(tpl.name,lang)+".md";
    if(this.projects.freeName(TEMPLATE_FOLDER+"/"+safeName(tpl.name,lang),".md")!==path)throw pbError("errTemplateExists",{path});
    const fm={pb_managed:TEMPLATE_MARKER,category:tpl.category,description:tpl.description,pb_template_tasks:tpl.tasks,pb_template_milestones:tpl.milestones,
      pb_template_task_days:tpl.tasks.map(name=>name+" | "),pb_template_milestone_days:tpl.milestones.map(name=>name+" | ")};
    const help=t(lang,"templateCopyHelp",{name:tpl.name});
    await this.app.vault.create(path,"---\n"+stringifyYaml(fm).trimEnd()+"\n---\n\n"+help);
    return path;
  }
  // The project comes first; if a subtask fails, everything already created stays and the count is reported.
  async createProject(data,tasks,lang="zh"){
    const values=normalize(data);
    const rows=Array.isArray(tasks)?tasks:[tasks];
    const names=templateNames(rows.map(row=>row?.title??row),"subtask");
    const drafts=rows.map(row=>{
      const [title]=templateNames(row?.title??row,"subtask");
      if(!title)return null;
      const norm=normalize({title,category:values.category,status:"planned",progress:0,description:"",
        pb_start_date:row?.pb_start_date,pb_due_date:row?.pb_due_date},true);
      const nt=row&&typeof row==="object"?row.noteTemplate:null;
      return {norm,noteTemplate:nt||null};
    }).filter(Boolean);
    if(names.length&&values.status==="done")throw pbError("errTemplateDoneWithTasks");
    const rawCache=new Map();
    let batchClock=null;
    const failures=[];
    const nowPreview=new Date().toISOString();
    for(const item of drafts){
      const rawNt=item.noteTemplate;
      if(!rawNt)continue;
      let source=null,displayPath="";
      try{
        if(typeof rawNt==="string"){
          displayPath=rawNt;
          const cleaned=parseTemplateNotePath(rawNt);
          if(!cleaned)throw pbError("badTemplate",{path:rawNt,reason:t(lang,"notesPathInvalid")});
          const f=this.app.vault.getAbstractFileByPath(cleaned);
          if(!availableNote(f)||f.path!==cleaned)throw pbError("badTemplate",{path:cleaned,reason:t(lang,"missingSource")});
          source=f;
        }else if(rawNt instanceof TFile){
          displayPath=rawNt.path||"";
          source=resolveSource(this.app,rawNt,lang);
        }else if(typeof rawNt==="object"){
          displayPath=rawNt.file?.path||rawNt.path||"";
          if(rawNt.file){
            source=resolveSource(this.app,rawNt.file,lang);
          }else if(rawNt.path){
            const cleaned=parseTemplateNotePath(rawNt.path);
            if(!cleaned)throw pbError("badTemplate",{path:rawNt.path,reason:t(lang,"notesPathInvalid")});
            const f=this.app.vault.getAbstractFileByPath(cleaned);
            if(!availableNote(f)||f.path!==cleaned)throw pbError("badTemplate",{path:cleaned,reason:t(lang,"missingSource")});
            source=f;
          }
        }
      }catch(e){
        failures.push({title:item.norm.title,path:displayPath,reason:errText(e,lang,"missingSource")});
        continue;
      }
      if(!source)continue;
      displayPath=source.path;
      let cached=rawCache.get(source);
      if(!cached){
        try{
          const parsed=await readRawNoteTemplate(this.app,source,lang);
          cached={ok:true,parsed};
        }catch(e){
          cached={ok:false,error:e};
        }
        rawCache.set(source,cached);
      }
      if(!cached.ok){
        failures.push({title:item.norm.title,path:displayPath,reason:errText(cached.error,lang,"missingSource")});
        continue;
      }
      try{
        batchClock??=moment();
        const rendered=renderNoteTemplate(cached.parsed,source.path,item.norm.title,lang,batchClock);
        const previewFm={pb_managed:MARKER,project_id:"pb-preview-0000",pb_kind:"task",pb_parent_id:"pb-parent-0000",...item.norm,created_at:nowPreview,updated_at:nowPreview,pb_note_template:source.path};
        templateContent(rendered,previewFm,FOLDER+"/Preview/Tasks/Preview.md",lang);
        item.preloaded={source,rendered};
      }catch(e){
        failures.push({title:item.norm.title,path:displayPath,reason:errText(e,lang,"badRoundtrip")});
      }
    }
    if(failures.length){
      const lines=failures.map(f=>"• "+f.title+" — "+f.reason);
      throw pbError("errTemplateTaskNotesFailed",{items:lines.join("\n")});
    }
    const project=await this.projects.create(values,null,lang);
    let count=0;
    try{
      for(const item of drafts){
        const draft=item.preloaded?{...item.norm,_preloadedTemplate:item.preloaded}:item.norm;
        await this.projects.create(draft,project,lang);
        count++;
      }
    }catch(e){return {project,count,total:drafts.length,remaining:drafts.slice(count).map(d=>d.norm.title),error:e};}
    return {project,count,total:drafts.length,remaining:[],error:null};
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
function noteLabel(root,tag,app,path,lang){
  const label=relatedPathLabel(app,path,lang);
  const el=root.createEl(tag,{cls:"pb-note-label",attr:{title:path,"aria-label":path}});
  if(label!==path)el.textContent=label;
  else{
    const index=path.lastIndexOf("/");
    el.createEl("strong",{text:path.slice(index+1,-3)});
    if(index>0)el.createEl("small",{text:path.slice(0,index)});
  }
  return el;
}
function isTouchHost(){
  return typeof document!=="undefined"&&(document.body?.classList?.contains("is-mobile")||document.body?.classList?.contains("is-phone"));
}
function renderPickerOption(container,path,lang,onClick,disabled=false){
  const button=container.createEl("button",{cls:"pb-pick-item",attr:{type:"button",title:path,"aria-label":t(lang,"addNoteAria",{path})}});
  const info=button.createEl("span",{cls:"pb-pick-info"});
  const index=path.lastIndexOf("/");
  const base=path.slice(index+1).replace(/\.md$/i,"");
  info.createEl("strong",{text:base});
  if(index>0)info.createEl("small",{text:path.slice(0,index)});
  button.createEl("span",{cls:"pb-pick-action",text:t(lang,"pickerAddAction"),attr:{"aria-hidden":"true"}});
  if(disabled)button.disabled=true;
  button.addEventListener("click",onClick);
  return button;
}
function relatedNotePicker(root,app,lang,initial=[]){
    const related=field(root,t(lang,"fieldSearchNotes"),"input",{type:"search",placeholder:t(lang,"fieldSearchNotesPlaceholder")});
    const searchBox=root.createDiv({cls:"pb-picker-box"});
    searchBox.hidden=true;
    const searchHead=searchBox.createDiv({cls:"pb-picker-head"});
    searchHead.createEl("span",{cls:"pb-picker-title",text:t(lang,"searchResultsTitle")});
    const searchMeta=searchHead.createEl("span",{cls:"pb-muted pb-picker-meta"});
    const results=searchBox.createDiv({cls:"pb-picker-results"});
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
      links.empty();
      links.createEl("div",{cls:"pb-links-head",text:t(lang,"linkedNotesHeading",{n:selected.length})});
      if(!selected.length){
        links.createEl("p",{cls:"pb-muted pb-links-empty",text:t(lang,"noLinkedNotesYet")});
        return [];
      }
      const rmButtons=[];
      for(const [idx,path] of selected.entries()){
        const row=links.createDiv({cls:"pb-link-row"});
        noteLabel(row,"span",app,path,lang);
        const remove=row.createEl("button",{text:t(lang,"removeBtn"),attr:{type:"button"}});
        rmButtons.push(remove);
        remove.addEventListener("click",()=>{
          selected=selected.filter(x=>x!==path);added.delete(path);
          const nextRm=updateLinks();
          const nextSearch=searchNotes({preserveScroll:true});
          if(nextRm.length){nextRm[Math.min(idx,nextRm.length-1)].focus?.({preventScroll:true});}
          else if(nextSearch.length){nextSearch[0].focus?.({preventScroll:true});}
          else if(!isTouchHost()){related.focus?.({preventScroll:true});}
        });
      }
      return rmButtons;
    };
    const searchNotes=({preserveScroll=false,focusIdx=-1}={})=>{
      const prevScroll=preserveScroll?(results.scrollTop||0):0;
      results.empty();
      const q=related.value.trim().toLocaleLowerCase();
      if(!q){searchBox.hidden=true;searchMeta.textContent="";return [];}
      searchBox.hidden=false;
      const matches=getNotePaths(app).filter(path=>path.toLowerCase().endsWith(".md")&&path.toLocaleLowerCase().includes(q)&&!selected.includes(path));
      searchMeta.textContent=matches.length?t(lang,matches.length===1?"matchingNotesOne":"matchingNotesOther",{n:matches.length}):t(lang,"matchingNotesOther",{n:0});
      if(!matches.length){
        results.createEl("p",{cls:"pb-muted pb-picker-empty",text:t(lang,"noMatchingNotes")});
        results.scrollTop=0;
        if(focusIdx>=0&&!isTouchHost())related.focus?.({preventScroll:true});
        return [];
      }
      const buttons=[];
      for(const [i,path] of matches.slice(0,50).entries()){
        const btn=renderPickerOption(results,path,lang,()=>{
          if(selected.length>=30){new Notice(t(lang,"errRelatedLimit"));return;}
          if(!selected.includes(path)){selected.push(path);const file=app.vault.getAbstractFileByPath(path);if(file instanceof TFile)added.set(path,file);}
          updateLinks();
          searchNotes({preserveScroll:true,focusIdx:i});
        });
        buttons.push(btn);
      }
      results.scrollTop=prevScroll;
      if(focusIdx>=0){
        if(buttons[focusIdx])buttons[focusIdx].focus?.({preventScroll:true});
        else if(!isTouchHost())related.focus?.({preventScroll:true});
        results.scrollTop=prevScroll;
      }
      return buttons;
    };
    related.addEventListener("input",()=>searchNotes());updateLinks();searchNotes();
  return {get:()=>{const before=selected.join("\0"),paths=followAdded();if(before!==paths.join("\0")){updateLinks();searchNotes({preserveScroll:true});}return paths;},set:paths=>{followAdded();selected=paths.slice();for(const key of added.keys())if(!selected.includes(key))added.delete(key);updateLinks();searchNotes({preserveScroll:true});}};
}
// Date inputs cannot represent ISO year zero or expanded years. Keep overflow
// distinct from an intentional blank, including when a task is unchecked.
function templateDate(anchor,sourceDay,day){
  const index=dayIndex(anchor)+day-sourceDay;
  return index<dayIndex("0001-01-01")||index>dayIndex("9999-12-31")?null:dayText(index);
}
function watchDate(el,handler){
  el.addEventListener("input",handler);
  el.addEventListener("change",handler);
}
function incompleteDate(el){
  return el.validity?.badInput||!!el.value&&(!validDate(el.value)||el.value<"0001-01-01");
}
function templateSchedule(root,tpl,tasks,marks,start,due,lang,rememberStart,prevState=null){
  const label=key=>t(lang,key);
  const mode=field(root,label("daysMode"),"select");
  addOption(mode,"forward",label("daysForward"));
  addOption(mode,"backward",label("daysBackward"));
  mode.value="forward";
  const choices=root.createDiv();
  const target=field(choices,label("daysTarget"),"select");
  const anchor=field(root,label("daysStart"),"input",{type:"date"});
  const reset=root.createEl("button",{text:label("daysReset"),attr:{type:"button"}});
  const hint=root.createEl("p",{cls:"pb-muted",attr:{"aria-live":"polite"}});
  const timing=label("modalTabTiming");
  const first={el:start,day:1,name:timing+" · "+label("daysStart")};
  const fields=[first],options=[];
  const byEl=new Map([[start,first]]);
  function bind(el,day,row,kind){
    const item={el,day,row,name:label(row.box?"daysTask":"daysMark")+" · "+row.name+" · "+label(kind)};
    fields.push(item);byEl.set(el,item);
    watchDate(el,()=>edit(item));
    return item;
  }
  // Milestones come first so equal offsets default to the milestone.
  for(const row of marks){
    const days=tpl.milestoneDays.get(row.name);
    if(days)options.push(bind(row.date,days.end,row,"daysDeadline"));
    else watchDate(row.date,refresh);
  }
  for(const row of tasks){
    if(!row.due)continue;
    const days=tpl.taskDays.get(row.name);
    bind(row.start,days.start,row,"daysStart");
    options.push(bind(row.due,days.end,row,"daysDue"));
    row.box.addEventListener("change",refresh);
  }
  let latest=0;
  options.forEach(({row,day},i)=>{
    if(day>options[latest].day)latest=i;
    addOption(target,String(i),t(lang,"daysOption",{kind:label(row.box?"daysTask":"daysMark"),day,name:row.name}));
  });
  target.value=String(latest);
  let source=first;
  const included=item=>!item.row?.box||item.row.box.checked;
  function refresh(){
    const lines=[],today=localToday(),past=new Map(),late=new Map();
    if(!anchor.value)lines.push(t(lang,"daysHint",{date:label(source===first?"daysStart":"daysDeadline")}));
    const record=(map,key,value)=>{if(!map.has(key)||map.get(key)>value)map.set(key,value);};
    for(const item of fields){
      if(!included(item))continue;
      if(item.overflow)lines.push(t(lang,"daysOverflow",{name:item.name}));
      const value=item.el.value;
      if(value&&!item.manual&&value<today)record(past,item.row||first,value);
    }
    for(const row of [...tasks,...marks]){
      if(row.box&&!row.box.checked)continue;
      for(const value of [row.start?.value,row.due?.value,row.date?.value]){
        if(due.value&&value>due.value)record(late,row,value);
      }
    }
    for(const [map,key] of [[past,"daysPast"],[late,"daysLate"]]){
      if(map.size)lines.push(t(lang,key,{n:map.size,date:[...map.values()].sort()[0]}));
    }
    hint.textContent=lines.join("\n");
    reset.disabled=!anchor.value||incompleteDate(anchor);
  }
  function calculate(all=false){
    if(incompleteDate(anchor)){refresh();return;}
    for(const item of fields){
      if(item===source||item.manual&&!all)continue;
      const value=anchor.value&&item.day?templateDate(anchor.value,source.day,item.day):"";
      item.overflow=value===null;
      item.manual=false;
      item.el.value=value||"";
    }
    refresh();
  }
  function edit(item){
    item.overflow=false;
    item.manual=item!==source||!!incompleteDate(item.el);
    if(item!==source||incompleteDate(item.el)){refresh();return;}
    anchor.value=item.el.value;
    calculate();
  }
  function switchSource(){
    // A half-entered native date has no serializable value. Do not replace
    // it with the next reference date and silently turn it into a blank.
    if(incompleteDate(anchor)){
      mode.value=source===first?"forward":"backward";
      if(source!==first)target.value=String(options.indexOf(source));
      hint.textContent=t(lang,"daysInvalid",{name:label(source===first?"daysStart":"daysDeadline")});
      return;
    }
    const forward=mode.value==="forward";
    choices.hidden=forward;
    source=forward?first:options[Number(target.value)];
    setFieldLabel(anchor,label(forward?"daysStart":"daysDeadline"));
    anchor.value=source.el.value;
    if(source.manual&&anchor.value)calculate();
    else refresh();
  }
  mode.addEventListener("change",switchSource);
  target.addEventListener("change",switchSource);
  watchDate(anchor,()=>{
    if(incompleteDate(anchor)){refresh();return;}
    source.el.value=anchor.value;
    if(source===first)rememberStart();
    source.manual=source.overflow=false;
    calculate();
  });
  reset.addEventListener("click",()=>{
    if(reset.disabled)return;
    source.manual=false;
    calculate(true);
  });
  function validate(){
    const check=(el,name)=>{if(incompleteDate(el))throw pbError("daysInvalid",{name});};
    check(anchor,source.name);
    check(due,timing+" · "+label("daysDue"));
    for(const item of fields){
      if(!included(item))continue;
      if(item.overflow)throw pbError("daysOverflow",{name:item.name});
      check(item.el,item.name);
    }
    for(const row of tasks){
      if(row.box.checked&&row.start?.value&&row.due.value&&row.start.value>row.due.value)
        throw Error(label("daysTask")+" · "+row.name+" — "+label("errDateOrder"));
    }
    if(start.value&&due.value&&start.value>due.value)throw Error(timing+" — "+label("errDateOrder"));
  }
  function incompleteField(){
    if(incompleteDate(anchor))return {el:anchor,name:source.name};
    if(incompleteDate(due))return {el:due,name:timing+" · "+label("daysDue")};
    for(const item of fields)if(incompleteDate(item.el))return {el:item.el,name:item.name};
    for(const row of marks)if(incompleteDate(row.date))return {el:row.date,name:label("daysMark")+" · "+row.name};
    return null;
  }
  function snapshot(){
    const taskDates=new Map(),markDates=new Map();
    for(const row of tasks){
      if(!row.due)continue;
      const sItem=byEl.get(row.start),dItem=byEl.get(row.due);
      taskDates.set(row.name,{start:{value:row.start.value,manual:!!sItem?.manual},due:{value:row.due.value,manual:!!dItem?.manual}});
    }
    for(const row of marks){
      const item=byEl.get(row.date);
      const entry=item?{value:row.date.value,manual:!!item.manual}:{value:row.date.value,manual:!!row.date.value};
      if(!markDates.has(row.name))markDates.set(row.name,[]);
      markDates.get(row.name).push(entry);
    }
    const sourceInfo=source===first?{kind:"start"}:{kind:source.row.box?"task":"milestone",name:source.row.name};
    return {mode:source===first?"forward":"backward",anchorValue:anchor.value,sourceInfo,startManual:!!first.manual,startValue:start.value,taskDates,markDates};
  }
  let targetFallback=null;
  if(prevState){
    for(const row of tasks){
      if(!row.due)continue;
      const old=prevState.taskDates.get(row.name);
      if(old?.start.manual){row.start.value=old.start.value;byEl.get(row.start).manual=true;}
      if(old?.due.manual){row.due.value=old.due.value;byEl.get(row.due).manual=true;}
    }
    const markQueues=new Map();
    for(const [k,arr] of prevState.markDates.entries())markQueues.set(k,[...arr]);
    for(const row of marks){
      const q=markQueues.get(row.name),old=q&&q.length?q.shift():null;
      if(old?.manual){
        row.date.value=old.value;
        const item=byEl.get(row.date);
        if(item)item.manual=true;
      }
    }
    if(prevState.mode==="backward"){
      if(prevState.startManual){start.value=prevState.startValue;first.manual=true;}
      else first.manual=false;
      const idx=prevState.sourceInfo.deleted?-1:options.findIndex(o=>(o.row.box?"task":"milestone")===prevState.sourceInfo.kind&&o.row.name===prevState.sourceInfo.name);
      mode.value="backward";choices.hidden=false;setFieldLabel(anchor,label("daysDeadline"));
      if(idx>=0){
        target.value=String(idx);source=options[idx];
        source.manual=source.overflow=false;
        source.el.value=prevState.anchorValue;anchor.value=prevState.anchorValue;
        calculate();
      }else{
        target.value=String(latest);source=options[latest];
        const oldName=prevState.sourceInfo.name,nextName=source.row.name,prevAnchor=prevState.anchorValue,wasDeleted=!!prevState.sourceInfo.deleted;
        const hasManualTarget=!!(source.manual&&source.el.value);
        if(hasManualTarget){
          anchor.value=source.el.value;source.manual=source.overflow=false;
          let keptOld=false;
          if(!wasDeleted&&prevAnchor&&prevState.sourceInfo.kind==="milestone"){
            const oldRow=marks.find(m=>m.name===oldName);
            if(oldRow){oldRow.date.value=prevAnchor;keptOld=true;}
          }
          calculate();
          targetFallback=keptOld
            ?t(lang,"daysTargetFallbackKeptManualNotice",{old:oldName,next:nextName,date:prevAnchor})
            :t(lang,wasDeleted?"tplTargetDeletedUseExistingNotice":"daysTargetFallbackUseExistingNotice",{old:oldName,next:nextName,date:anchor.value});
        }else{
          source.manual=source.overflow=false;
          source.el.value=prevAnchor;anchor.value=prevAnchor;
          calculate();
          targetFallback=prevAnchor
            ?t(lang,wasDeleted?"tplTargetDeletedWithDateNotice":"daysTargetFallbackWithDateNotice",{old:oldName,next:nextName,date:prevAnchor})
            :t(lang,wasDeleted?"tplTargetDeletedNotice":"daysTargetFallbackNotice",{old:oldName,next:nextName});
        }
      }
    }else{
      mode.value="forward";choices.hidden=true;source=first;
      setFieldLabel(anchor,label("daysStart"));
      start.value=prevState.startValue;anchor.value=prevState.anchorValue;
      first.manual=first.overflow=false;
      calculate();
    }
  }else{
    switchSource();
    if(anchor.value)calculate();
  }
  function resume(savedStart,editedElsewhere){
    // A newer project start drives a forward plan but only overrides day 1
    // in a backward plan. Otherwise keep the existing preview intact.
    const useSharedStart=source===first&&start.value&&start.value!==savedStart;
    if(editedElsewhere||useSharedStart)edit(first);
    else{start.value=savedStart;refresh();}
  }
  return {resume,refresh,validate,editStart:()=>edit(first),snapshot,incompleteField,targetFallback};
}

const TEMPLATE_DAYS_CONFLICT_KEYS=new Set(["errTemplateDaysChanged","errTemplateDaysDeleted","errTemplateDaysMoved","errTemplateDaysReplaced","errTemplateDaysNotFound","errTemplateDaysNotTemplate","errTemplateDaysInvalid","errTemplateDaysNotList","errTemplatePropNotList","errTemplateExists"]);

class TemplateDaysModal extends Modal {
  constructor(app,store,templates,tpl,lang,{onSaved,onClosed,getLostManualDates}={}){
    super(app);
    this.displayApp=app;this.store=store;this.templates=templates;this.initialTpl=tpl;this.lang=lang;
    this.onSaved=onSaved;this.onClosed=onClosed;this.getLostManualDates=getLostManualDates;
    this.busy=false;this.closed=false;this.base=null;this.builtin=!tpl.path;this.nonListBlocked=false;
    this.taskRows=[];this.milestoneRows=[];this.unmatchedRows=[];this.confirmMode=null;this._confirmJustOpened=false;this._confirmTimer=null;this.ready=null;
  }
  alive(){return !this.closed&&!this.store?.unloaded;}
  isRowModified(row){
    if(row.disabled)return false;
    const end=normalizeDayInput(row.endEl.value);
    const start=row.startEl?normalizeDayInput(row.startEl.value):"";
    if(start!==row.initial.start||end!==row.initial.end)return true;
    return !!(row.hasProblem&&row.clearProblem);
  }
  hasChanges(){
    for(const r of this.taskRows)if(this.isRowModified(r))return true;
    for(const r of this.milestoneRows)if(this.isRowModified(r))return true;
    for(const u of this.unmatchedRows)if(u.removed)return true;
    return false;
  }
  close(force=false){
    const forced=force===true;
    if(!forced&&!this.closed&&this.busy)return;
    if(!forced&&!this.closed&&this.hasChanges()){
      this.showDiscardConfirm();
      return;
    }
    super.close();
  }
  clearConfirmGuard(){
    this._confirmJustOpened=false;
    if(this._confirmTimer){clearTimeout(this._confirmTimer);this._confirmTimer=null;}
  }
  hideConfirm(){
    this.confirmMode=null;this.clearConfirmGuard();
    if(this.confirmPanel){this.confirmPanel.hidden=true;this.confirmPanel.empty();}
  }
  showDiscardConfirm(){
    if(this.closed||this.confirmMode==="discard")return;
    this.confirmMode="discard";
    this.clearConfirmGuard();
    this._confirmJustOpened=true;
    this._confirmTimer=setTimeout(()=>{this._confirmTimer=null;this._confirmJustOpened=false;},0);
    this.confirmPanel.empty();
    this.confirmPanel.hidden=false;
    this.confirmPanel.createEl("p",{text:t(this.lang,"daysConfirmDiscardMsg")});
    const btns=this.confirmPanel.createDiv({cls:"pb-days-confirm-actions"});
    const keep=btns.createEl("button",{text:t(this.lang,"daysConfirmDiscardKeepBtn"),attr:{type:"button"}});
    const discard=btns.createEl("button",{text:t(this.lang,"daysConfirmDiscardBtn"),cls:"mod-warning",attr:{type:"button"}});
    keep.addEventListener("click",()=>{this.hideConfirm();this.cancelBtn?.focus?.();});
    discard.addEventListener("click",()=>{this.hideConfirm();this.close(true);});
    keep.focus?.();
    this.confirmPanel.scrollIntoView?.({block:"nearest"});
  }
  showLostDatesConfirm(lost){
    if(this.closed)return;
    this.confirmMode="lostDates";
    this.confirmPanel.empty();
    this.confirmPanel.hidden=false;
    this.confirmPanel.createEl("p",{cls:"pb-days-confirm-text",text:t(this.lang,"daysConfirmLostDatesMsg",{items:lost.map(x=>"• "+x).join("\n")})});
    const btns=this.confirmPanel.createDiv({cls:"pb-days-confirm-actions"});
    const back=btns.createEl("button",{text:t(this.lang,"daysConfirmLostDatesBackBtn"),attr:{type:"button"}});
    const go=btns.createEl("button",{text:t(this.lang,"daysConfirmLostDatesSaveBtn"),cls:"mod-cta",attr:{type:"button"}});
    back.addEventListener("click",()=>{this.hideConfirm();this.saveBtn?.focus?.();});
    go.addEventListener("click",()=>{this.hideConfirm();return this.save(true);});
    back.focus?.();
    this.confirmPanel.scrollIntoView?.({block:"nearest"});
  }
  renderItems(tpl,fm){
    const lang=this.lang;
    this.bodyEl.empty();
    this.taskRows=[];this.milestoneRows=[];this.unmatchedRows=[];
    const taskInfo=inspectTemplateDaysList(fm.pb_template_task_days,tpl.tasks,false);
    const markInfo=inspectTemplateDaysList(fm.pb_template_milestone_days,tpl.milestones,true);
    this.taskInfo=taskInfo;this.markInfo=markInfo;
    const renderGroup=(headingKey,items,milestone,bucket)=>{
      if(!items.length)return;
      const section=this.bodyEl.createDiv({cls:"pb-days-section"});
      section.createEl("h3",{text:t(lang,headingKey)});
      for(const item of items){
        const rowEl=section.createDiv({cls:"pb-days-row"+(item.disabled?" pb-days-row-disabled":"")});
        rowEl.createEl("div",{cls:"pb-days-item-title",text:item.name});
        const initial={
          start:item.validDays&&item.validDays.start!==null?String(item.validDays.start):"",
          end:item.validDays?String(item.validDays.end):""
        };
        const row={name:item.name,milestone,disabled:item.disabled,hasProblem:item.hasProblem,clearProblem:false,initial,startEl:null,endEl:null,errEl:null,clearBtn:null,clearedHint:null};
        if(item.disabled){
          rowEl.createEl("p",{cls:"pb-muted pb-days-item-note",text:t(lang,"daysItemDuplicate")});
          for(const line of item.lines){
            rowEl.createEl("p",{cls:"pb-muted pb-days-problem-line",text:t(lang,"daysItemOriginal",{raw:line.raw,reason:t(lang,"daysAmbiguous")})});
          }
        }
        const inputs=rowEl.createDiv({cls:"pb-days-inputs"});
        const onInput=()=>{
          if(row.errEl){row.errEl.textContent="";row.errEl.hidden=true;}
          if(row.clearProblem&&((row.startEl&&normalizeDayInput(row.startEl.value))||normalizeDayInput(row.endEl.value))){
            row.clearProblem=false;
            if(row.clearBtn)row.clearBtn.textContent=t(lang,"daysItemClearBtn");
            if(row.clearedHint)row.clearedHint.hidden=true;
          }
          if(this.confirmMode)this.hideConfirm();
        };
        if(!milestone){
          row.startEl=field(inputs,t(lang,"daysFieldStart"),"input",{type:"text",inputmode:"numeric",autocomplete:"off",spellcheck:"false","aria-label":item.name+" · "+t(lang,"daysFieldStart")});
          row.startEl.value=initial.start;
          row.startEl.disabled=item.disabled;
          row.startEl.addEventListener("input",onInput);
          row.endEl=field(inputs,t(lang,"daysFieldDue"),"input",{type:"text",inputmode:"numeric",autocomplete:"off",spellcheck:"false","aria-label":item.name+" · "+t(lang,"daysFieldDue")});
          row.endEl.value=initial.end;
          row.endEl.disabled=item.disabled;
          row.endEl.addEventListener("input",onInput);
        }else{
          row.endEl=field(inputs,t(lang,"daysFieldDay"),"input",{type:"text",inputmode:"numeric",autocomplete:"off",spellcheck:"false","aria-label":item.name+" · "+t(lang,"daysFieldDay")});
          row.endEl.value=initial.end;
          row.endEl.disabled=item.disabled;
          row.endEl.addEventListener("input",onInput);
        }
        if(item.hasProblem){
          const prob=rowEl.createDiv({cls:"pb-days-problem"});
          for(const pl of item.problemLines){
            prob.createEl("p",{cls:"pb-error pb-days-problem-line",text:t(lang,"daysItemOriginal",{raw:pl.raw,reason:t(lang,pl.reason)})});
          }
          const hintEl=prob.createEl("p",{cls:"pb-muted pb-days-cleared-hint",text:t(lang,"daysItemClearedHint")});
          hintEl.hidden=true;
          const clearBtn=prob.createEl("button",{cls:"pb-days-clear-btn",text:t(lang,"daysItemClearBtn"),attr:{type:"button"}});
          row.clearBtn=clearBtn;row.clearedHint=hintEl;
          clearBtn.addEventListener("click",()=>{
            row.clearProblem=!row.clearProblem;
            clearBtn.textContent=t(lang,row.clearProblem?"daysItemUndoBtn":"daysItemClearBtn");
            hintEl.hidden=!row.clearProblem;
            if(this.confirmMode)this.hideConfirm();
          });
        }
        const errEl=rowEl.createEl("p",{cls:"pb-error pb-days-item-error",attr:{role:"alert"}});
        errEl.hidden=true;
        row.errEl=errEl;
        bucket.push(row);
      }
    };
    renderGroup("daysModalTasksHeading",taskInfo.items,false,this.taskRows);
    renderGroup("daysModalMilestonesHeading",markInfo.items,true,this.milestoneRows);
    const allUnmatched=[
      ...taskInfo.unmatched.map(u=>({...u,prop:"pb_template_task_days"})),
      ...markInfo.unmatched.map(u=>({...u,prop:"pb_template_milestone_days"}))
    ];
    if(allUnmatched.length){
      const sec=this.bodyEl.createDiv({cls:"pb-days-section pb-days-unmatched"});
      sec.createEl("h3",{text:t(lang,"daysUnmatchedHeading")});
      sec.createEl("p",{cls:"pb-muted",text:t(lang,"daysUnmatchedIntro")});
      for(const u of allUnmatched){
        const rowEl=sec.createDiv({cls:"pb-days-unmatched-row"});
        const textEl=rowEl.createEl("span",{cls:"pb-days-unmatched-text",text:u.prop+" · "+u.displayText});
        const btn=rowEl.createEl("button",{cls:"pb-days-remove-btn",text:t(lang,"daysUnmatchedRemoveBtn"),attr:{type:"button"}});
        const rec={...u,removed:false,rowEl,textEl,btn};
        btn.addEventListener("click",()=>{
          rec.removed=!rec.removed;
          btn.textContent=t(lang,rec.removed?"daysUnmatchedUndoBtn":"daysUnmatchedRemoveBtn");
          rowEl.setAttribute("data-removed",String(rec.removed));
          if(this.confirmMode)this.hideConfirm();
        });
        this.unmatchedRows.push(rec);
      }
    }
  }
  async loadFromDisk({initial=false,preserveEdits=false}={}){
    const lang=this.lang;
    const path=this.builtin?TEMPLATE_FOLDER+"/"+safeName(this.initialTpl.name,lang)+".md":(this.base?.path||this.initialTpl.path);
    const editedTasks=new Map(),editedMarks=new Map();
    const removedUnmatched=new Map();
    if(preserveEdits){
      for(const r of this.taskRows){
        if(this.isRowModified(r))editedTasks.set(r.name,{start:r.startEl.value,end:r.endEl.value,clearProblem:r.clearProblem});
      }
      for(const r of this.milestoneRows){
        if(this.isRowModified(r))editedMarks.set(r.name,{end:r.endEl.value,clearProblem:r.clearProblem});
      }
      for(const u of this.unmatchedRows){
        if(!u.removed)continue;
        const k=u.prop+"\0"+JSON.stringify(u.raw);
        removedUnmatched.set(k,(removedUnmatched.get(k)||0)+1);
      }
    }
    this.loading=true;
    if(this.saveBtn)this.saveBtn.disabled=true;
    if(this.reloadBtn)this.reloadBtn.disabled=true;
    try{
      const disk=await this.templates.readRaw(path);
      if(!this.alive())return false;
      this.builtin=false;
      if(this.builtinNote)this.builtinNote.hidden=true;
      this.base=disk;
      this.renderItems(disk.tpl,disk.fm);
      this.missingPanel.empty();this.missingPanel.hidden=true;
      if(preserveEdits){
        const missing=[];
        const blank=t(lang,"revisionBlank");
        const fmtVal=(s,e,isMark)=>isMark?(e||blank):(s?s+"-"+e:(e||blank));
        const applyGroup=(edited,rows,isMark)=>{
          const byName=new Map();
          for(const r of rows){
            if(!byName.has(r.name))byName.set(r.name,[]);
            byName.get(r.name).push(r);
          }
          for(const [name,vals] of edited.entries()){
            const matches=byName.get(name);
            const kind=t(lang,isMark?"daysMark":"daysTask");
            const valText=fmtVal(vals.start,vals.end,isMark);
            if(!matches){
              missing.push(t(lang,"daysMissingAfterReloadNote",{kind,name,value:valText}));
            }else if(matches[0].disabled){
              missing.push(t(lang,"daysMissingDuplicateNote",{kind,name,value:valText}));
            }else{
              const target=matches[0];
              if(!isMark)target.startEl.value=vals.start;
              target.endEl.value=vals.end;
              if(vals.clearProblem&&target.hasProblem){
                target.clearProblem=true;
                if(target.clearBtn)target.clearBtn.textContent=t(lang,"daysItemUndoBtn");
                if(target.clearedHint)target.clearedHint.hidden=false;
              }
            }
          }
        };
        applyGroup(editedTasks,this.taskRows,false);
        applyGroup(editedMarks,this.milestoneRows,true);
        for(const u of this.unmatchedRows){
          const k=u.prop+"\0"+JSON.stringify(u.raw);
          const count=removedUnmatched.get(k)||0;
          if(count>0){
            removedUnmatched.set(k,count-1);
            u.removed=true;
            u.btn.textContent=t(lang,"daysUnmatchedUndoBtn");
            u.rowEl.setAttribute("data-removed","true");
          }
        }
        if(missing.length){
          this.missingPanel.hidden=false;
          this.missingPanel.createEl("p",{cls:"pb-days-missing-title",text:t(lang,"daysMissingAfterReloadHeading")});
          for(const line of missing)this.missingPanel.createEl("p",{cls:"pb-muted",text:line});
        }
        this.statusEl.textContent=t(lang,"daysReloadedNotice");
        this.statusEl.hidden=false;
      }
      if(disk.nonListError){
        this.nonListBlocked=true;
        this.errorEl.textContent=errText(disk.nonListError,lang);
        this.reloadPanel.hidden=false;
        this.saveBtn.disabled=true;
      }else{
        this.nonListBlocked=false;
        this.errorEl.textContent="";
        this.reloadPanel.hidden=true;
        this.saveBtn.disabled=false;
      }
      return true;
    }catch(e){
      if(!this.alive())return false;
      if(initial){this.bodyEl.empty();this.nonListBlocked=true;}
      this.errorEl.textContent=errText(e,lang);
      this.reloadPanel.hidden=false;
      this.saveBtn.disabled=initial||this.nonListBlocked;
      return false;
    }finally{
      this.loading=false;
      if(!this.closed){
        if(this.reloadBtn)this.reloadBtn.disabled=false;
        if(this.saveBtn)this.saveBtn.disabled=this.nonListBlocked||(!this.builtin&&!this.base);
      }
    }
  }
  validateAndBuild(){
    const lang=this.lang;
    let firstBad=null;
    const taskEdits=new Map(),markEdits=new Map();
    const setErr=(row,key,focusEl)=>{
      row.errEl.textContent=t(lang,key);
      row.errEl.hidden=false;
      if(!firstBad)firstBad=focusEl;
    };
    for(const row of this.taskRows){
      row.errEl.textContent="";row.errEl.hidden=true;
      if(row.disabled)continue;
      const s=normalizeDayInput(row.startEl.value),e=normalizeDayInput(row.endEl.value);
      let parsed=null;
      if(s||e){
        const sn=s?parseTemplateDayInt(s):null,en=e?parseTemplateDayInt(e):null;
        if(s&&sn===null){setErr(row,"daysErrInt",row.startEl);continue;}
        if(!e){setErr(row,"daysErrNeedDue",row.endEl);continue;}
        if(en===null){setErr(row,"daysErrInt",row.endEl);continue;}
        if(sn!==null&&sn>en){setErr(row,"daysErrOrder",row.startEl);continue;}
        parsed={start:sn,end:en};
      }
      if(this.isRowModified(row))taskEdits.set(row.name,formatTemplateDayLine(row.name,parsed?parsed.start:null,parsed?parsed.end:null));
    }
    for(const row of this.milestoneRows){
      row.errEl.textContent="";row.errEl.hidden=true;
      if(row.disabled)continue;
      const d=normalizeDayInput(row.endEl.value);
      let parsed=null;
      if(d){
        const dn=parseTemplateDayInt(d);
        if(dn===null){setErr(row,"daysErrInt",row.endEl);continue;}
        parsed={start:null,end:dn};
      }
      if(this.isRowModified(row))markEdits.set(row.name,formatTemplateDayLine(row.name,null,parsed?parsed.end:null));
    }
    if(firstBad){
      firstBad.focus?.();
      firstBad.scrollIntoView?.({block:"nearest"});
      return null;
    }
    const removedTask=new Set(),removedMark=new Set();
    for(const u of this.unmatchedRows){
      if(!u.removed)continue;
      if(u.prop==="pb_template_task_days")removedTask.add(u.index);
      else removedMark.add(u.index);
    }
    const taskChanged=taskEdits.size>0||removedTask.size>0;
    const markChanged=markEdits.size>0||removedMark.size>0;
    const tpl=this.builtin?this.initialTpl:this.base.tpl;
    const nextTaskList=this.builtin
      ?tpl.tasks.map(name=>taskEdits.has(name)?taskEdits.get(name):name+" | ")
      :buildNextTemplateDaysList(this.taskInfo.list,this.taskInfo.items,taskEdits,removedTask);
    const nextMarkList=this.builtin
      ?tpl.milestones.map(name=>markEdits.has(name)?markEdits.get(name):name+" | ")
      :buildNextTemplateDaysList(this.markInfo.list,this.markInfo.items,markEdits,removedMark);
    const nextTaskDays=templateDays(nextTaskList,tpl.tasks,false,[]);
    const nextMarkDays=templateDays(nextMarkList,tpl.milestones,true,[]);
    const patch={};
    if(taskChanged)patch.pb_template_task_days=nextTaskList;
    if(markChanged)patch.pb_template_milestone_days=nextMarkList;
    return {changed:taskChanged||markChanged,patch,nextTaskList,nextMarkList,nextTaskDays,nextMarkDays,nextTpl:{tasks:tpl.tasks,milestones:tpl.milestones,taskDays:nextTaskDays,milestoneDays:nextMarkDays}};
  }
  async save(skipLostConfirm=false){
    if(this.busy||this.loading||this.nonListBlocked||!this.alive())return;
    if(!this.builtin&&!this.base)return;
    this.hideConfirm();
    this.statusEl.hidden=true;this.statusEl.textContent="";
    this.errorEl.textContent="";
    const plan=this.validateAndBuild();
    if(!plan)return;
    if(!plan.changed){
      new Notice(t(this.lang,"daysNoChangesNotice"));
      this.close(true);
      return;
    }
    if(!skipLostConfirm&&typeof this.getLostManualDates==="function"){
      const lost=this.getLostManualDates(plan.nextTpl);
      if(lost.length){
        this.showLostDatesConfirm(lost);
        return;
      }
    }
    this.busy=true;
    this.saveBtn.disabled=this.cancelBtn.disabled=true;
    if(this.reloadBtn)this.reloadBtn.disabled=true;
    try{
      const created=this.builtin;
      const result=created
        ?await this.templates.createWithDays(this.initialTpl,plan.nextTaskList,plan.nextMarkList,this.lang)
        :await this.templates.saveDays(this.base,plan.patch);
      if(!this.alive())return;
      new Notice(t(this.lang,created?"daysCreatedNotice":"daysSavedNotice",{path:result.path}));
      try{await this.onSaved?.(result);}
      finally{if(!this.closed)this.close(true);}
    }catch(e){
      if(!this.alive())return;
      this.errorEl.textContent=errText(e,this.lang,"errTemplateDaysSaveFailed");
      if(TEMPLATE_DAYS_CONFLICT_KEYS.has(e?.pbKey))this.reloadPanel.hidden=false;
      this.errorEl.scrollIntoView?.({block:"nearest"});
    }finally{
      this.busy=false;
      if(!this.closed){
        this.cancelBtn.disabled=false;
        this.saveBtn.disabled=this.nonListBlocked||(!this.builtin&&!this.base);
        if(this.reloadBtn)this.reloadBtn.disabled=false;
      }
    }
  }
  onOpen(){
    this.closed=false;
    this.store.activeDaysModals?.add(this);
    const root=this.contentEl,prefs=readDisplay(this.displayApp),lang=this.lang;
    root.empty();root.addClass("pb-modal");root.addClass("pb-days-modal");applyModalDisplay(this,prefs);
    root.createEl("h2",{text:t(lang,"daysModalTitle",{name:this.initialTpl.name})});
    root.createEl("p",{cls:"pb-muted",text:t(lang,"daysModalIntro")});
    if(this.builtin){
      const targetPath=TEMPLATE_FOLDER+"/"+safeName(this.initialTpl.name,lang)+".md";
      this.builtinNote=root.createEl("p",{cls:"pb-muted pb-days-builtin",text:t(lang,"daysModalBuiltinNote",{path:targetPath})});
    }
    this.bodyEl=root.createDiv({cls:"pb-days-body"});
    this.missingPanel=root.createDiv({cls:"pb-revision pb-days-missing"});this.missingPanel.hidden=true;
    this.statusEl=root.createEl("p",{cls:"pb-muted pb-days-status",attr:{role:"status","aria-live":"polite"}});this.statusEl.hidden=true;
    this.errorEl=root.createEl("p",{cls:"pb-error pb-days-error",attr:{role:"alert","aria-live":"polite"}});
    this.reloadPanel=root.createDiv({cls:"pb-revision pb-days-reload-panel"});this.reloadPanel.hidden=true;
    this.reloadBtn=this.reloadPanel.createEl("button",{text:t(lang,"daysReloadBtn"),attr:{type:"button"}});
    this.reloadBtn.addEventListener("click",()=>{if(!this.busy&&!this.loading&&this.alive())return this.loadFromDisk({preserveEdits:true});});
    this.confirmPanel=root.createDiv({cls:"pb-revision pb-days-confirm-panel"});this.confirmPanel.hidden=true;
    root.addClass("pb-has-footer");
    const actions=root.createDiv({cls:"pb-actions"});
    this.cancelBtn=actions.createEl("button",{text:t(lang,"cancel"),attr:{type:"button"}});
    this.saveBtn=actions.createEl("button",{text:t(lang,"daysSaveBtn"),cls:"mod-cta",attr:{type:"button"}});
    this.cancelBtn.addEventListener("click",()=>this.close());
    this.saveBtn.addEventListener("click",()=>this.save(false));
    this._onKeyDown=e=>{
      if(e.key!=="Escape"||this.closed)return;
      e.preventDefault();e.stopPropagation();
      if(this._confirmJustOpened){this.clearConfirmGuard();return;}
      if(this.confirmMode){this.hideConfirm();return;}
      this.close();
      this.clearConfirmGuard();
    };
    if(typeof document!=="undefined")document.addEventListener("keydown",this._onKeyDown,true);
    if(this.builtin){
      this.renderItems(this.initialTpl,{pb_template_task_days:[],pb_template_milestone_days:[]});
      this.ready=Promise.resolve(true);
    }else{
      this.bodyEl.createEl("p",{cls:"pb-muted",text:t(lang,"daysModalLoading")});
      this.saveBtn.disabled=true;
      this.ready=this.loadFromDisk({initial:true});
    }
  }
  onClose(){
    this.closed=true;
    this.clearConfirmGuard();
    this.store.activeDaysModals?.delete(this);
    if(this._onKeyDown&&typeof document!=="undefined")document.removeEventListener("keydown",this._onKeyDown,true);
    this._onKeyDown=null;
    this.contentEl.empty();
    this.onClosed?.();
  }
}

function syncRowOrder(container,rows){
  if(typeof container.insertBefore==="function"){
    for(let i=0;i<rows.length;i++){
      const el=rows[i].rowEl;
      const ref=container.children[i]||null;
      if(ref!==el)container.insertBefore(el,ref);
    }
  }else{
    container.empty();
    for(const r of rows)container.appendChild(r.rowEl);
  }
}

class TemplateEditorModal extends Modal {
  constructor(app,store,templates,{mode="edit",tpl=null,sourceTpl=null,lang="zh",onSaved,onClosed,getLostManualDates,getLostChecks}={}){
    super(app);
    this.displayApp=app||store?.app;this.store=store;this.templates=templates;
    this.mode=mode;this.initialTpl=tpl;this.sourceTpl=sourceTpl;this.lang=lang;
    this.onSaved=onSaved;this.onClosed=onClosed;this.getLostManualDates=getLostManualDates;this.getLostChecks=getLostChecks;
    this.uidSeq=0;this.busy=false;this.loading=false;this.closed=false;
    this.base=null;this.builtin=mode==="edit"&&!tpl?.path;this.nonListBlocked=false;
    this.startMode=mode==="create"&&sourceTpl?"current":"blank";
    this.initialStartMode=this.startMode;
    this.sourceDiskTpl=sourceTpl&&!sourceTpl.path?sourceTpl:null;
    this.initialMeta={category:"",description:""};
    this.baseTaskRawList=[];this.baseMarkRawList=[];
    this.taskOrigNames=[];this.milestoneOrigNames=[];
    this.taskInfo=null;this.markInfo=null;this.taskNoteInfo=null;
    this.taskRows=[];this.milestoneRows=[];this.unmatchedRows=[];
    this.recentNotes=[];this._renameRef=null;
    this.confirmMode=null;this._confirmJustOpened=false;this._confirmTimer=null;this.ready=null;
  }
  alive(){return !this.closed&&!this.store?.unloaded;}
  clearConfirmGuard(){
    this._confirmJustOpened=false;
    if(this._confirmTimer){clearTimeout(this._confirmTimer);this._confirmTimer=null;}
  }
  hideConfirm(){
    this.confirmMode=null;this.clearConfirmGuard();
    if(this.confirmPanel){this.confirmPanel.hidden=true;this.confirmPanel.empty();}
  }
  isRowDayModified(row){
    if(row.disabled)return false;
    const end=normalizeDayInput(row.endEl.value);
    const start=row.startEl?normalizeDayInput(row.startEl.value):"";
    if(start!==row.initialStart||end!==row.initialEnd)return true;
    return !!(row.hasProblem&&row.clearProblem);
  }
  isRowNoteModified(row){
    if(row.kind!=="task"||row.disabled)return false;
    if((row.notePath||"")!==(row.initialNotePath||""))return true;
    return !!(row.hasNoteProblem&&row.clearNoteProblem);
  }
  isGroupModified(rows,origNames){
    const active=rows.filter(r=>!r.deleted);
    if(active.length!==origNames.length)return true;
    for(let i=0;i<active.length;i++){
      const r=active[i];
      if(r.originName===null||r.originIndex!==i||r.name.trim()!==r.originName)return true;
      if(this.isRowDayModified(r)||this.isRowNoteModified(r))return true;
    }
    return false;
  }
  hasBodyChanges(){
    if(!this.catEl||!this.descEl)return false;
    if(this.catEl.value.trim()!==this.initialMeta.category)return true;
    if(this.descEl.value.trim()!==this.initialMeta.description)return true;
    if(this.isGroupModified(this.taskRows,this.taskOrigNames))return true;
    if(this.isGroupModified(this.milestoneRows,this.milestoneOrigNames))return true;
    for(const u of this.unmatchedRows)if(u.removed)return true;
    return false;
  }
  hasChanges(){
    if(this.mode==="create"){
      if(this.nameEl&&this.nameEl.value!=="")return true;
      if(this.startMode!==this.initialStartMode)return true;
    }
    return this.hasBodyChanges();
  }
  close(force=false){
    const forced=force===true;
    if(!forced&&!this.closed&&this.busy)return;
    if(!forced&&!this.closed&&this.hasChanges()){
      this.showDiscardConfirm();
      return;
    }
    super.close();
  }
  showDiscardConfirm(){
    if(this.closed||this.confirmMode==="discard")return;
    this.confirmMode="discard";
    this.clearConfirmGuard();
    this._confirmJustOpened=true;
    this._confirmTimer=setTimeout(()=>{this._confirmTimer=null;this._confirmJustOpened=false;},0);
    this.confirmPanel.empty();
    this.confirmPanel.hidden=false;
    this.confirmPanel.createEl("p",{text:t(this.lang,"daysConfirmDiscardMsg")});
    const btns=this.confirmPanel.createDiv({cls:"pb-days-confirm-actions"});
    const keep=btns.createEl("button",{text:t(this.lang,"daysConfirmDiscardKeepBtn"),attr:{type:"button"}});
    const discard=btns.createEl("button",{text:t(this.lang,"daysConfirmDiscardBtn"),cls:"mod-warning",attr:{type:"button"}});
    keep.addEventListener("click",()=>{this.hideConfirm();this.cancelBtn?.focus?.();});
    discard.addEventListener("click",()=>{this.hideConfirm();this.close(true);});
    keep.focus?.();
    this.confirmPanel.scrollIntoView?.({block:"nearest"});
  }
  showLostDatesConfirm(lost,lostChecks=[]){
    if(this.closed)return;
    this.confirmMode="lostDates";
    this.confirmPanel.empty();
    this.confirmPanel.hidden=false;
    if(lost.length)this.confirmPanel.createEl("p",{cls:"pb-days-confirm-text",text:t(this.lang,"daysConfirmLostDatesMsg",{items:lost.map(x=>"• "+x).join("\n")})});
    if(lostChecks.length)this.confirmPanel.createEl("p",{cls:"pb-days-confirm-text",text:t(this.lang,"tplConfirmLostChecksMsg",{items:lostChecks.join("\n")})});
    const btns=this.confirmPanel.createDiv({cls:"pb-days-confirm-actions"});
    const back=btns.createEl("button",{text:t(this.lang,"daysConfirmLostDatesBackBtn"),attr:{type:"button"}});
    const go=btns.createEl("button",{text:t(this.lang,"daysConfirmLostDatesSaveBtn"),cls:"mod-cta",attr:{type:"button"}});
    back.addEventListener("click",()=>{this.hideConfirm();this.saveBtn?.focus?.();});
    go.addEventListener("click",()=>{this.hideConfirm();return this.save(true);});
    back.focus?.();
    this.confirmPanel.scrollIntoView?.({block:"nearest"});
  }
  showStartSwitchConfirm(nextMode,prevMode){
    if(this.closed)return;
    this.confirmMode="startSwitch";
    this.confirmPanel.empty();
    this.confirmPanel.hidden=false;
    this.confirmPanel.createEl("p",{text:t(this.lang,"tplStartSwitchConfirm")});
    const btns=this.confirmPanel.createDiv({cls:"pb-days-confirm-actions"});
    const keep=btns.createEl("button",{text:t(this.lang,"tplStartSwitchCancelBtn"),attr:{type:"button"}});
    const go=btns.createEl("button",{text:t(this.lang,"tplStartSwitchConfirmBtn"),cls:"mod-warning",attr:{type:"button"}});
    keep.addEventListener("click",()=>{
      this.hideConfirm();
      if(this.startSelect)this.startSelect.value=prevMode;
      this.startSelect?.focus?.();
    });
    go.addEventListener("click",()=>{
      this.hideConfirm();
      this.applyStartMode(nextMode);
    });
    keep.focus?.();
    this.confirmPanel.scrollIntoView?.({block:"nearest"});
  }
  updateNameHint(){
    if(this.mode!=="create"||!this.nameEl||!this.nameHintEl)return;
    const raw=this.nameEl.value;
    if(!raw||validateTemplateName(raw)){this.nameHintEl.textContent="";this.nameHintEl.hidden=true;return;}
    const existing=this.templates.findExistingPath(raw);
    if(existing){this.nameHintEl.textContent="";this.nameHintEl.hidden=true;return;}
    const builtin=matchingBuiltinTemplate(raw,this.lang);
    if(builtin){
      const path=TEMPLATE_FOLDER+"/"+raw.normalize("NFC")+".md";
      this.nameHintEl.textContent=t(this.lang,"tplNameBuiltinOverride",{builtin,path});
      this.nameHintEl.hidden=false;
    }else{
      this.nameHintEl.textContent="";this.nameHintEl.hidden=true;
    }
  }
  requestApplyNoteToAll(sourceRow){
    if(this.closed||this.busy||this.loading||sourceRow.disabled||sourceRow.deleted)return;
    const lang=this.lang;
    const validSource=()=>{
      const error=templateNoteLineError(sourceRow,lang);
      if(error){sourceRow.noteInfoEl.textContent=error;sourceRow.noteSelect.focus?.();}
      return !error;
    };
    if(!validSource())return;
    const pendingProblem=r=>r.hasNoteProblem&&!r.clearNoteProblem&&!r.notePath;
    const getTargets=()=>this.taskRows.filter(r=>!r.deleted&&!r.disabled&&r!==sourceRow&&
      ((r.notePath||"")!==(sourceRow.notePath||"")||pendingProblem(r)));
    const dupCount=this.taskRows.filter(r=>!r.deleted&&r.disabled&&r!==sourceRow).length;
    const targets=getTargets();
    if(!targets.length){
      this.statusEl.textContent=t(lang,"tplApplyNoteAllSame");
      this.statusEl.hidden=false;
      return;
    }
    const existingCount=targets.filter(r=>!!r.notePath||pendingProblem(r)).length;
    const label=sourceRow.notePath||t(lang,"noNoteTemplate");
    let text=existingCount>0
      ?t(lang,"tplApplyNoteAllConfirmOverwrite",{label,changed:targets.length,existing:existingCount})
      :t(lang,"tplApplyNoteAllConfirmBlank",{label,changed:targets.length});
    if(dupCount>0)text+="\n"+t(lang,"tplApplyNoteAllSkipDup",{n:dupCount});
    this.confirmMode="applyNotes";
    this.clearConfirmGuard();
    this.confirmPanel.empty();
    this.confirmPanel.hidden=false;
    this.confirmPanel.createEl("p",{cls:"pb-days-confirm-text",text});
    const btns=this.confirmPanel.createDiv({cls:"pb-days-confirm-actions"});
    const cancelBtn=btns.createEl("button",{text:t(lang,"cancel"),attr:{type:"button"}});
    const applyBtn=btns.createEl("button",{text:t(lang,"tplApplyNoteAllConfirmBtn"),cls:"mod-cta",attr:{type:"button"}});
    cancelBtn.addEventListener("click",()=>{this.hideConfirm();sourceRow.applyNotesBtn?.focus?.();});
    applyBtn.addEventListener("click",()=>{
      this.hideConfirm();
      if(!validSource())return;
      const liveTargets=getTargets();
      for(const r of liveTargets){
        if(!sourceRow.notePath&&r.hasNoteProblem){
          r.clearNoteProblem=true;
          if(r.noteClearBtn)r.noteClearBtn.textContent=t(lang,"daysItemUndoBtn");
          if(r.noteClearedHint)r.noteClearedHint.hidden=false;
          r.setNoteTemplate("",null,{userAction:false});
        }else{
          r.clearNoteProblem=false;
          if(r.noteClearBtn)r.noteClearBtn.textContent=t(lang,"daysItemClearBtn");
          if(r.noteClearedHint)r.noteClearedHint.hidden=true;
          r.setNoteTemplate(sourceRow.notePath,sourceRow.noteFile,{userAction:false});
        }
      }
      this.statusEl.textContent=t(lang,"tplApplyNoteAllDone",{n:liveTargets.length});
      this.statusEl.hidden=false;
      this.refreshGroupState("task");
      sourceRow.applyNotesBtn?.focus?.();
    });
    cancelBtn.focus?.();
    this.confirmPanel.scrollIntoView?.({block:"nearest"});
  }
  createItemRow(kind,data){
    const lang=this.lang,milestone=kind==="milestone",vault=this.displayApp.vault;
    const listEl=milestone?this.milestoneListEl:this.taskListEl;
    const rowEl=listEl.createDiv({cls:"pb-days-row pb-tpl-item"});
    const headEl=rowEl.createDiv({cls:"pb-tpl-item-head"});
    const upBtn=headEl.createEl("button",{cls:"pb-tpl-move-btn pb-tpl-up-btn",text:t(lang,"tplItemUpBtn"),attr:{type:"button"}});
    const downBtn=headEl.createEl("button",{cls:"pb-tpl-move-btn pb-tpl-down-btn",text:t(lang,"tplItemDownBtn"),attr:{type:"button"}});
    const delBtn=headEl.createEl("button",{cls:"pb-tpl-del-btn",text:t(lang,"tplItemDeleteBtn"),attr:{type:"button"}});
    const activeEl=rowEl.createDiv({cls:"pb-tpl-item-active"});
    const nameEl=field(activeEl,t(lang,"tplItemNameLabel"),"input",{type:"text",placeholder:t(lang,"tplItemNamePlaceholder")});
    nameEl.value=data.name||"";
    const dupNoteEl=activeEl.createDiv({cls:"pb-tpl-dup-box"});
    dupNoteEl.hidden=true;
    const inputs=activeEl.createDiv({cls:"pb-days-inputs"});
    let startEl=null,endEl=null;
    if(!milestone){
      startEl=field(inputs,t(lang,"daysFieldStart"),"input",{type:"text",inputmode:"numeric",autocomplete:"off",spellcheck:"false"});
      startEl.value=data.start||"";
      endEl=field(inputs,t(lang,"daysFieldDue"),"input",{type:"text",inputmode:"numeric",autocomplete:"off",spellcheck:"false"});
      endEl.value=data.end||"";
    }else{
      endEl=field(inputs,t(lang,"daysFieldDay"),"input",{type:"text",inputmode:"numeric",autocomplete:"off",spellcheck:"false"});
      endEl.value=data.end||"";
    }
    let noteBox=null,noteSelect=null,applyNotesBtn=null,noteInfoEl=null,notePanel=null,noteSearch=null,noteResults=null,noteProblemBox=null;
    if(!milestone){
      noteBox=activeEl.createDiv({cls:"pb-tpl-note-box"});
      noteSelect=field(noteBox,t(lang,"noteTemplate"),"select");
      applyNotesBtn=noteBox.createEl("button",{cls:"pb-tpl-apply-notes-btn",text:t(lang,"tplApplyNoteAllBtn"),attr:{type:"button"}});
      noteInfoEl=noteBox.createDiv({cls:"pb-note-source",attr:{"aria-live":"polite"}});
      notePanel=noteBox.createDiv({cls:"pb-tpl-note-search"});
      notePanel.hidden=true;
      noteSearch=field(notePanel,t(lang,"fieldSearchNotes"),"input",{type:"search",placeholder:t(lang,"fieldSearchNotesPlaceholder")});
      const searchBox=notePanel.createDiv({cls:"pb-picker-box"});
      noteResults=searchBox.createDiv({cls:"pb-picker-results"});
      noteProblemBox=activeEl.createDiv({cls:"pb-days-problem pb-tpl-note-problem"});
      noteProblemBox.hidden=true;
    }
    const problemBox=activeEl.createDiv({cls:"pb-days-problem"});
    problemBox.hidden=true;
    const deletedEl=rowEl.createDiv({cls:"pb-tpl-item-deleted"});
    deletedEl.hidden=true;
    const deletedTextEl=deletedEl.createEl("span",{cls:"pb-tpl-deleted-text"});
    const undoBtn=deletedEl.createEl("button",{cls:"pb-tpl-undo-btn",text:t(lang,"tplItemUndoDeleteBtn"),attr:{type:"button"}});
    const errEl=rowEl.createEl("p",{cls:"pb-error pb-days-item-error",attr:{role:"alert"}});
    errEl.hidden=true;
    const initNotePath=milestone?"":(data.notePath??"");
    let initNoteFile=milestone?null:(data.noteFile??null);
    if(!milestone&&!initNoteFile&&initNotePath){
      const f=vault.getAbstractFileByPath(initNotePath);
      if(availableNote(f)&&f.path===initNotePath)initNoteFile=f;
    }
    const row={
      uid:++this.uidSeq,kind,
      originName:data.originName??null,
      originIndex:data.originIndex??null,
      originRawName:data.originRawName,
      wasOriginDuplicate:!!data.wasOriginDuplicate,
      origLines:data.origLines?data.origLines.slice():[],
      origProblemLines:data.problemLines?data.problemLines.slice():[],
      hasProblem:!!data.hasProblem,
      clearProblem:!!data.clearProblem,
      origNoteLines:data.origNoteLines?data.origNoteLines.slice():[],
      origNoteProblemLines:data.noteProblemLines?data.noteProblemLines.slice():[],
      hasNoteProblem:!!data.hasNoteProblem,
      clearNoteProblem:!!data.clearNoteProblem,
      initialNotePath:milestone?"":(data.initialNotePath??""),
      notePath:initNotePath,
      noteFile:initNoteFile,
      disabled:!!data.disabled,
      deleted:!!data.deleted,
      name:data.name||"",
      initialStart:data.initialStart??"",
      initialEnd:data.initialEnd??"",
      rowEl,headEl,activeEl,deletedEl,deletedTextEl,dupNoteEl,problemBox,
      noteBox,noteSelect,applyNotesBtn,noteInfoEl,notePanel,noteSearch,noteResults,noteProblemBox,
      nameEl,startEl,endEl,upBtn,downBtn,delBtn,undoBtn,errEl,
      clearBtn:null,clearedHint:null,noteClearBtn:null,noteClearedHint:null
    };
    const renderProblemBox=(lines)=>{
      problemBox.empty();
      row.clearBtn=null;row.clearedHint=null;
      if(!lines.length){problemBox.hidden=true;return;}
      problemBox.hidden=false;
      for(const pl of lines){
        problemBox.createEl("p",{cls:"pb-error pb-days-problem-line",text:t(lang,"daysItemOriginal",{raw:pl.raw,reason:t(lang,pl.reason)})});
      }
      const hintEl=problemBox.createEl("p",{cls:"pb-muted pb-days-cleared-hint",text:t(lang,"daysItemClearedHint")});
      hintEl.hidden=!row.clearProblem;
      const clearBtn=problemBox.createEl("button",{cls:"pb-days-clear-btn",text:t(lang,row.clearProblem?"daysItemUndoBtn":"daysItemClearBtn"),attr:{type:"button"}});
      row.clearBtn=clearBtn;row.clearedHint=hintEl;
      clearBtn.addEventListener("click",()=>{
        row.clearProblem=!row.clearProblem;
        clearBtn.textContent=t(lang,row.clearProblem?"daysItemUndoBtn":"daysItemClearBtn");
        hintEl.hidden=!row.clearProblem;
        if(this.confirmMode)this.hideConfirm();
      });
    };
    row.renderProblemBox=renderProblemBox;
    if(!milestone){
      let noteRev=0;
      const choices=new Map();
      const refreshNoteOptions=()=>{
        noteSelect.empty();
        choices.clear();
        addOption(noteSelect,"",t(lang,"noNoteTemplate"));
        const seen=new Set();
        for(const f of this.recentNotes){
          if(!availableNote(f)||seen.has(f.path))continue;
          seen.add(f.path);choices.set(f.path,f);addOption(noteSelect,f.path,f.path);
        }
        if(row.noteFile&&availableNote(row.noteFile)&&!seen.has(row.noteFile.path)){
          seen.add(row.noteFile.path);choices.set(row.noteFile.path,row.noteFile);addOption(noteSelect,row.noteFile.path,row.noteFile.path);
        }else if(row.notePath&&!seen.has(row.notePath)){
          seen.add(row.notePath);addOption(noteSelect,row.notePath,row.notePath);
        }
        addOption(noteSelect,"?",t(lang,"otherNote"));
        noteSelect.value=notePanel.hidden?(row.notePath||""):"?";
      };
      const updateNoteInfo=async(checkContent=false)=>{
        const cur=++noteRev;
        const error=templateNoteLineError(row,lang);
        if(error||!row.notePath){noteInfoEl.textContent=error;return;}
        let f=row.noteFile;
        if(!(f&&availableNote(f)&&vault.getAbstractFileByPath(f.path)===f)){
          const lookup=vault.getAbstractFileByPath(row.notePath);
          f=availableNote(lookup)&&lookup.path===row.notePath?lookup:null;
          row.noteFile=f;
        }
        if(!f){
          noteInfoEl.textContent=t(lang,"relatedMissing",{path:row.notePath});
          return;
        }
        noteInfoEl.textContent=f.path;
        if(!checkContent)return;
        try{
          const {skipped}=await readNoteTemplate(this.displayApp,f,"{{title}}",lang);
          if(cur===noteRev&&!this.closed)noteInfoEl.textContent=f.path+(skipped.length?"\n"+t(lang,"skipFields",{keys:skipped.join(", ")}):"");
        }catch(e){
          if(cur===noteRev&&!this.closed)noteInfoEl.textContent=errText(e,lang);
        }
      };
      const setNoteTemplate=(path,file,{checkContent=false,userAction=true}={})=>{
        row.notePath=path||"";
        if(file&&availableNote(file)){row.noteFile=file;row.notePath=file.path;}
        else if(row.notePath){
          const lookup=vault.getAbstractFileByPath(row.notePath);
          row.noteFile=availableNote(lookup)&&lookup.path===row.notePath?lookup:null;
        }else row.noteFile=null;
        notePanel.hidden=true;
        if(userAction&&row.clearNoteProblem&&row.notePath){
          row.clearNoteProblem=false;
          if(row.noteClearBtn)row.noteClearBtn.textContent=t(lang,"daysItemClearBtn");
          if(row.noteClearedHint)row.noteClearedHint.hidden=true;
        }
        refreshNoteOptions();
        updateNoteInfo(checkContent);
        if(userAction&&this.confirmMode)this.hideConfirm();
      };
      const renderSearch=()=>{
        noteResults.empty();
        const q=noteSearch.value.trim().toLocaleLowerCase();
        const matches=vault.getMarkdownFiles().filter(f=>availableNote(f)&&f.path.toLocaleLowerCase().includes(q));
        if(matches.length>50)noteResults.createEl("p",{cls:"pb-muted pb-picker-empty",text:t(lang,"narrowNotes")});
        if(!matches.length)noteResults.createEl("p",{cls:"pb-muted pb-picker-empty",text:t(lang,"noMatchingNotes")});
        for(const f of matches.slice(0,50)){
          const btn=noteResults.createEl("button",{cls:"pb-pick-item",attr:{type:"button",title:f.path},text:f.basename+"\n"+f.path});
          btn.addEventListener("click",()=>{
            setNoteTemplate(f.path,f,{checkContent:true,userAction:true});
            this.refreshGroupState("task");
            noteSelect.focus?.();
          });
        }
      };
      const renderNoteProblemBox=(lines)=>{
        noteProblemBox.empty();
        row.noteClearBtn=null;row.noteClearedHint=null;
        if(!lines.length){noteProblemBox.hidden=true;return;}
        noteProblemBox.hidden=false;
        for(const pl of lines){
          noteProblemBox.createEl("p",{cls:"pb-error pb-days-problem-line",text:t(lang,"daysItemOriginal",{raw:pl.raw,reason:t(lang,pl.reason)})});
        }
        const hintEl=noteProblemBox.createEl("p",{cls:"pb-muted pb-days-cleared-hint",text:t(lang,"daysItemClearedHint")});
        hintEl.hidden=!row.clearNoteProblem;
        const clearBtn=noteProblemBox.createEl("button",{cls:"pb-days-clear-btn",text:t(lang,row.clearNoteProblem?"daysItemUndoBtn":"daysItemClearBtn"),attr:{type:"button"}});
        row.noteClearBtn=clearBtn;row.noteClearedHint=hintEl;
        clearBtn.addEventListener("click",()=>{
          row.clearNoteProblem=!row.clearNoteProblem;
          clearBtn.textContent=t(lang,row.clearNoteProblem?"daysItemUndoBtn":"daysItemClearBtn");
          hintEl.hidden=!row.clearNoteProblem;
          if(this.confirmMode)this.hideConfirm();
        });
      };
      row.refreshNoteOptions=refreshNoteOptions;
      row.updateNoteInfo=updateNoteInfo;
      row.setNoteTemplate=setNoteTemplate;
      row.renderNoteProblemBox=renderNoteProblemBox;
      noteSearch.addEventListener("input",renderSearch);
      noteSelect.addEventListener("change",()=>{
        if(noteSelect.value==="?"){
          noteRev++;notePanel.hidden=false;renderSearch();noteSearch.focus?.();
        }else{
          const val=noteSelect.value;
          const f=choices.get(val)||null;
          setNoteTemplate(val,f,{checkContent:!!f,userAction:true});
          this.refreshGroupState("task");
        }
      });
      applyNotesBtn.addEventListener("click",()=>this.requestApplyNoteToAll(row));
      refreshNoteOptions();
      updateNoteInfo(false);
      if(row.hasNoteProblem)renderNoteProblemBox(row.origNoteProblemLines);
    }
    const renderDupBox=()=>{
      dupNoteEl.empty();
      dupNoteEl.createEl("p",{cls:"pb-muted pb-days-item-note",text:t(lang,"daysItemDuplicate")});
      for(const l of row.origLines){
        dupNoteEl.createEl("p",{cls:"pb-muted pb-days-problem-line",text:t(lang,"daysItemOriginal",{raw:l.raw,reason:t(lang,"daysAmbiguous")})});
      }
      for(const l of row.origNoteLines){
        dupNoteEl.createEl("p",{cls:"pb-muted pb-days-problem-line",text:t(lang,"daysItemOriginal",{raw:l.raw,reason:t(lang,"notesAmbiguous")})});
      }
    };
    renderDupBox();
    if(row.hasProblem)renderProblemBox(row.origProblemLines);
    const onDayInput=()=>{
      row.errEl.textContent="";row.errEl.hidden=true;
      if(row.clearProblem&&((row.startEl&&normalizeDayInput(row.startEl.value))||normalizeDayInput(row.endEl.value))){
        row.clearProblem=false;
        if(row.clearBtn)row.clearBtn.textContent=t(lang,"daysItemClearBtn");
        if(row.clearedHint)row.clearedHint.hidden=true;
      }
      if(this.confirmMode)this.hideConfirm();
    };
    nameEl.addEventListener("input",()=>{
      row.name=nameEl.value;
      row.errEl.textContent="";row.errEl.hidden=true;
      this.refreshGroupState(kind);
      if(this.confirmMode)this.hideConfirm();
    });
    if(startEl)startEl.addEventListener("input",onDayInput);
    endEl.addEventListener("input",onDayInput);
    upBtn.addEventListener("click",()=>this.moveRow(kind,row,-1));
    downBtn.addEventListener("click",()=>this.moveRow(kind,row,1));
    delBtn.addEventListener("click",()=>this.deleteRow(kind,row));
    undoBtn.addEventListener("click",()=>this.undoDeleteRow(kind,row));
    return row;
  }
  refreshGroupState(kind){
    const lang=this.lang,milestone=kind==="milestone";
    const rows=milestone?this.milestoneRows:this.taskRows;
    const headingEl=milestone?this.milestoneHeadingEl:this.taskHeadingEl;
    const addBtn=milestone?this.addMilestoneBtn:this.addTaskBtn;
    const limitEl=milestone?this.milestoneLimitEl:this.taskLimitEl;
    const active=rows.filter(r=>!r.deleted);
    if(headingEl)headingEl.textContent=t(lang,milestone?"tplMilestonesHeading":"tplTasksHeading",{n:active.length});
    if(addBtn)addBtn.disabled=active.length>=30;
    if(limitEl)limitEl.hidden=active.length<30;
    const origDupCounts=new Map();
    for(const r of active){
      const trimmed=r.name.trim();
      if(r.wasOriginDuplicate&&trimmed&&trimmed===r.originName){
        origDupCounts.set(trimmed,(origDupCounts.get(trimmed)||0)+1);
      }
    }
    active.forEach((r,i)=>{
      r.upBtn.disabled=i===0;
      r.downBtn.disabled=i===active.length-1;
      const trimmed=r.name.trim();
      const labelBase=trimmed||r.originName||t(lang,"tplItemBlankLabel");
      r.upBtn.setAttribute("aria-label",t(lang,"tplItemUpBtn")+" · "+labelBase);
      r.downBtn.setAttribute("aria-label",t(lang,"tplItemDownBtn")+" · "+labelBase);
      r.delBtn.setAttribute("aria-label",t(lang,"tplItemDeleteBtn")+" · "+labelBase);
      if(r.startEl)r.startEl.setAttribute("aria-label",labelBase+" · "+t(lang,"daysFieldStart"));
      r.endEl.setAttribute("aria-label",labelBase+" · "+t(lang,milestone?"daysFieldDay":"daysFieldDue"));
      const shouldDisable=!!(r.wasOriginDuplicate&&trimmed&&trimmed===r.originName&&(origDupCounts.get(trimmed)||0)>1);
      r.disabled=shouldDisable;
      if(r.startEl)r.startEl.disabled=shouldDisable;
      r.endEl.disabled=shouldDisable;
      if(r.noteSelect){
        r.noteSelect.disabled=shouldDisable;
        r.noteSelect.setAttribute("aria-label",labelBase+" · "+t(lang,"noteTemplate"));
        if(shouldDisable&&r.notePanel)r.notePanel.hidden=true;
      }
      r.dupNoteEl.hidden=!shouldDisable;
      r.rowEl.setAttribute("data-disabled",String(shouldDisable));
      if(r.wasOriginDuplicate&&r.origLines.length){
        const unique=!shouldDisable&&trimmed===r.originName;
        if(unique!==!!r.previewingDays){
          // A shared line belongs only to the last sibling keeping the name.
          // Reset the automatic preview on rename, but retain explicit edits.
          const edited=normalizeDayInput(r.endEl.value)!==r.initialEnd||
            (r.startEl&&normalizeDayInput(r.startEl.value)!==r.initialStart);
          const item=unique?inspectTemplateDaysList(r.origLines.map(l=>l.raw),[trimmed],milestone).items[0]:null;
          const days=item?.validDays;
          r.initialStart=days?.start!=null?String(days.start):"";
          r.initialEnd=days?String(days.end):"";
          if(!edited){
            if(r.startEl)r.startEl.value=r.initialStart;
            r.endEl.value=r.initialEnd;
          }
          r.previewingDays=unique;
          r.hasProblem=!!item?.hasProblem;
          r.clearProblem=false;
          r.renderProblemBox(item?.problemLines||[]);
        }
      }
      if(!milestone&&r.wasOriginDuplicate&&r.origNoteLines.length){
        const unique=!shouldDisable&&trimmed===r.originName;
        if(unique!==!!r.previewingNotes){
          const edited=(r.notePath||"")!==(r.initialNotePath||"");
          const item=unique?inspectTemplateTaskNotesList(r.origNoteLines.map(l=>l.raw),[trimmed]).items[0]:null;
          const nextPath=item?.validNotePath||"";
          r.initialNotePath=nextPath;
          if(!edited)r.setNoteTemplate(nextPath,null,{userAction:false});
          r.previewingNotes=unique;
          r.hasNoteProblem=!!item?.hasProblem;
          r.clearNoteProblem=false;
          r.renderNoteProblemBox(item?.problemLines||[]);
        }
      }
    });
    if(!milestone){
      const enabledCount=active.filter(r=>!r.disabled).length;
      for(const r of active){
        const labelBase=r.name.trim()||r.originName||t(lang,"tplItemBlankLabel");
        if(r.applyNotesBtn){
          r.applyNotesBtn.disabled=r.disabled||enabledCount<=1;
          r.applyNotesBtn.setAttribute("aria-label",t(lang,"tplApplyNoteAllBtn")+" · "+labelBase);
        }
      }
    }
    const warning=milestone?this.markDropWarning:this.taskDropWarning;
    warning.empty();
    const warned=new Set(),warnedNotes=new Set();
    for(const r of rows){
      if(!r.wasOriginDuplicate||origDupCounts.has(r.originName))continue;
      if(r.origLines.length&&!warned.has(r.originName)){
        warned.add(r.originName);
        warning.createEl("p",{cls:"pb-error pb-days-problem-line",text:t(lang,"tplDropDuplicateDays",{
          name:r.originName,lines:r.origLines.map(l=>l.raw).join(t(lang,"listSep"))
        })});
      }
      if(!milestone&&r.origNoteLines.length&&!warnedNotes.has(r.originName)){
        warnedNotes.add(r.originName);
        warning.createEl("p",{cls:"pb-error pb-days-problem-line",text:t(lang,"tplDropDuplicateNotes",{
          name:r.originName,lines:r.origNoteLines.map(l=>l.raw).join(t(lang,"listSep"))
        })});
      }
    }
    warning.hidden=!(warned.size||warnedNotes.size);
    for(const r of rows){
      r.headEl.hidden=r.deleted;
      r.activeEl.hidden=r.deleted;
      r.deletedEl.hidden=!r.deleted;
      r.rowEl.setAttribute("data-deleted",String(r.deleted));
      if(r.deleted){
        const label=r.name.trim()||r.originName||t(lang,"tplItemBlankLabel");
        r.deletedTextEl.textContent=t(lang,"tplItemDeletedLabel",{name:label});
      }
    }
    if(this.itemsErrEl&&(this.taskRows.some(r=>!r.deleted)||this.milestoneRows.some(r=>!r.deleted))){
      this.itemsErrEl.textContent="";this.itemsErrEl.hidden=true;
    }
  }
  addRow(kind,data={}){
    const rows=kind==="milestone"?this.milestoneRows:this.taskRows;
    if(rows.filter(r=>!r.deleted).length>=30)return null;
    const row=this.createItemRow(kind,data);
    rows.push(row);
    this.refreshGroupState(kind);
    if(this.confirmMode)this.hideConfirm();
    return row;
  }
  moveRow(kind,row,dir){
    const rows=kind==="milestone"?this.milestoneRows:this.taskRows;
    const listEl=kind==="milestone"?this.milestoneListEl:this.taskListEl;
    const active=rows.filter(r=>!r.deleted);
    const ai=active.indexOf(row),targetAi=ai+dir;
    if(ai<0||targetAi<0||targetAi>=active.length)return;
    const swapRow=active[targetAi];
    const i=rows.indexOf(row),j=rows.indexOf(swapRow);
    rows.splice(i,1);
    rows.splice(j,0,row);
    syncRowOrder(listEl,rows);
    this.refreshGroupState(kind);
    const nextFocus=dir<0
      ?(!row.upBtn.disabled?row.upBtn:(!row.downBtn.disabled?row.downBtn:row.nameEl))
      :(!row.downBtn.disabled?row.downBtn:(!row.upBtn.disabled?row.upBtn:row.nameEl));
    nextFocus?.focus?.();
    if(this.confirmMode)this.hideConfirm();
  }
  deleteRow(kind,row){
    row.deleted=true;
    row.errEl.textContent="";row.errEl.hidden=true;
    this.refreshGroupState(kind);
    row.undoBtn?.focus?.();
    if(this.confirmMode)this.hideConfirm();
  }
  undoDeleteRow(kind,row){
    const lang=this.lang;
    const rows=kind==="milestone"?this.milestoneRows:this.taskRows;
    const active=rows.filter(r=>!r.deleted);
    if(active.length>=30){
      row.errEl.textContent=t(lang,"tplErrUndoLimit");row.errEl.hidden=false;
      return;
    }
    const trimmed=row.name.trim();
    if(trimmed){
      const same=active.filter(x=>x.name.trim()===trimmed);
      if(same.length>0){
        const allowedOrig=row.wasOriginDuplicate&&row.originName===trimmed&&same.every(x=>x.wasOriginDuplicate&&x.originName===trimmed);
        if(!allowedOrig){
          row.errEl.textContent=t(lang,"tplErrUndoDuplicate",{name:trimmed});row.errEl.hidden=false;
          return;
        }
      }
    }
    row.deleted=false;
    row.errEl.textContent="";row.errEl.hidden=true;
    this.refreshGroupState(kind);
    row.nameEl?.focus?.();
    if(this.confirmMode)this.hideConfirm();
  }
  renderEditorContent(tpl,fm,{forCreate=false}={}){
    const lang=this.lang;
    this.bodyEl.empty();
    this.taskRows=[];this.milestoneRows=[];this.unmatchedRows=[];
    if(!forCreate&&this.base?.nonListNamesError){
      this.bodyEl.createEl("p",{cls:"pb-error",attr:{role:"alert"},text:errText(this.base.nonListNamesError,lang)});
    }
    if(!forCreate&&this.base?.nonListNotesError){
      this.bodyEl.createEl("p",{cls:"pb-error",attr:{role:"alert"},text:errText(this.base.nonListNotesError,lang)});
    }
    const metaSec=this.bodyEl.createDiv({cls:"pb-days-section pb-tpl-meta"});
    this.catEl=field(metaSec,t(lang,"tplFieldCategory"),"input",{type:"text"});
    this.catEl.value=tpl.category??t(lang,"defaultCategoryNew");
    this.catErrEl=metaSec.createEl("p",{cls:"pb-error pb-days-item-error",attr:{role:"alert"}});this.catErrEl.hidden=true;
    this.catEl.addEventListener("input",()=>{this.catErrEl.textContent="";this.catErrEl.hidden=true;if(this.confirmMode)this.hideConfirm();});
    this.descEl=field(metaSec,t(lang,"tplFieldDesc"),"textarea",{rows:"3"});
    this.descEl.value=tpl.description??"";
    this.descErrEl=metaSec.createEl("p",{cls:"pb-error pb-days-item-error",attr:{role:"alert"}});this.descErrEl.hidden=true;
    this.descEl.addEventListener("input",()=>{this.descErrEl.textContent="";this.descErrEl.hidden=true;if(this.confirmMode)this.hideConfirm();});
    this.initialMeta={category:this.catEl.value.trim(),description:this.descEl.value.trim()};
    this.itemsErrEl=this.bodyEl.createEl("p",{cls:"pb-error pb-days-item-error",attr:{role:"alert"}});this.itemsErrEl.hidden=true;

    const rawTaskEntries=forCreate?tpl.tasks.map(n=>({name:n,raw:n})):templateNameEntries(fm.pb_template_tasks);
    const rawMarkEntries=forCreate?tpl.milestones.map(n=>({name:n,raw:n})):templateNameEntries(fm.pb_template_milestones);
    this.baseTaskRawList=rawTaskEntries.map(e=>e.raw);
    this.baseMarkRawList=rawMarkEntries.map(e=>e.raw);
    this.taskOrigNames=tpl.tasks.slice();
    this.milestoneOrigNames=tpl.milestones.slice();

    const taskInfo=forCreate
      ?{list:[],items:tpl.tasks.map((name,index)=>{const d=tpl.taskDays?.get(name)||null;const dup=tpl.tasks.indexOf(name)!==tpl.tasks.lastIndexOf(name);return {name,index,disabled:dup,lines:[],validDays:dup?null:d,hasProblem:false,problemLines:[]};}),unmatched:[]}
      :inspectTemplateDaysList(fm.pb_template_task_days,tpl.tasks,false);
    const taskNoteInfo=forCreate
      ?{list:[],items:tpl.tasks.map((name,index)=>{const np=tpl.taskNotes?.get(name)||"";const dup=tpl.tasks.indexOf(name)!==tpl.tasks.lastIndexOf(name);return {name,index,disabled:dup,lines:[],validNotePath:dup?"":np,hasProblem:false,problemLines:[]};}),unmatched:[]}
      :inspectTemplateTaskNotesList(fm.pb_template_task_notes,tpl.tasks);
    const markInfo=forCreate
      ?{list:[],items:tpl.milestones.map((name,index)=>{const d=tpl.milestoneDays?.get(name)||null;const dup=tpl.milestones.indexOf(name)!==tpl.milestones.lastIndexOf(name);return {name,index,disabled:dup,lines:[],validDays:dup?null:d,hasProblem:false,problemLines:[]};}),unmatched:[]}
      :inspectTemplateDaysList(fm.pb_template_milestone_days,tpl.milestones,true);
    this.taskInfo=taskInfo;this.taskNoteInfo=taskNoteInfo;this.markInfo=markInfo;

    const buildGroup=(kind,items,rawEntries,noteItems=null)=>{
      const milestone=kind==="milestone";
      const sec=this.bodyEl.createDiv({cls:"pb-days-section pb-tpl-group"});
      const headingEl=sec.createEl("h3",{text:t(lang,milestone?"tplMilestonesHeading":"tplTasksHeading",{n:items.length})});
      const listEl=sec.createDiv({cls:"pb-tpl-list"});
      const warning=sec.createDiv({attr:{role:"alert"}});
      if(milestone)this.markDropWarning=warning;else this.taskDropWarning=warning;
      const limitEl=sec.createEl("p",{cls:"pb-muted",text:t(lang,"tplLimitReached")});limitEl.hidden=items.length<30;
      const addBtn=sec.createEl("button",{cls:"pb-tpl-add-btn",text:t(lang,milestone?"tplAddMilestoneBtn":"tplAddTaskBtn"),attr:{type:"button"}});
      if(milestone){this.milestoneHeadingEl=headingEl;this.milestoneListEl=listEl;this.milestoneLimitEl=limitEl;this.addMilestoneBtn=addBtn;}
      else{this.taskHeadingEl=headingEl;this.taskListEl=listEl;this.taskLimitEl=limitEl;this.addTaskBtn=addBtn;}
      const bucket=milestone?this.milestoneRows:this.taskRows;
      items.forEach((item,idx)=>{
        const initStart=item.validDays&&item.validDays.start!==null?String(item.validDays.start):"";
        const initEnd=item.validDays?String(item.validDays.end):"";
        const nItem=noteItems?noteItems[idx]:null;
        const initNote=nItem?nItem.validNotePath||"":"";
        const row=this.createItemRow(kind,{
          originName:item.name,originIndex:idx,originRawName:rawEntries[idx]?rawEntries[idx].raw:item.name,
          wasOriginDuplicate:item.disabled,disabled:item.disabled,
          name:item.name,start:initStart,end:initEnd,initialStart:initStart,initialEnd:initEnd,
          origLines:item.lines,hasProblem:item.hasProblem,problemLines:item.problemLines,clearProblem:false,
          notePath:initNote,initialNotePath:initNote,
          origNoteLines:nItem?nItem.lines:[],hasNoteProblem:!!nItem?.hasProblem,noteProblemLines:nItem?nItem.problemLines:[],clearNoteProblem:false,
          deleted:false
        });
        bucket.push(row);
      });
      addBtn.addEventListener("click",()=>{
        const added=this.addRow(kind,{originName:null,originIndex:null,wasOriginDuplicate:false,name:"",start:"",end:"",initialStart:"",initialEnd:"",origLines:[],hasProblem:false,problemLines:[],notePath:"",initialNotePath:"",origNoteLines:[],hasNoteProblem:false,noteProblemLines:[]});
        added?.nameEl?.focus?.();
      });
      this.refreshGroupState(kind);
    };
    buildGroup("task",taskInfo.items,rawTaskEntries,taskNoteInfo.items);
    buildGroup("milestone",markInfo.items,rawMarkEntries,null);

    if(!forCreate){
      const allUnmatched=[
        ...taskInfo.unmatched.map(u=>({...u,prop:"pb_template_task_days"})),
        ...markInfo.unmatched.map(u=>({...u,prop:"pb_template_milestone_days"})),
        ...taskNoteInfo.unmatched.map(u=>({...u,prop:"pb_template_task_notes"}))
      ];
      if(allUnmatched.length){
        const sec=this.bodyEl.createDiv({cls:"pb-days-section pb-days-unmatched"});
        sec.createEl("h3",{text:t(lang,"daysUnmatchedHeading")});
        sec.createEl("p",{cls:"pb-muted",text:t(lang,"daysUnmatchedIntro")});
        for(const u of allUnmatched){
          const rowEl=sec.createDiv({cls:"pb-days-unmatched-row"});
          const textEl=rowEl.createEl("span",{cls:"pb-days-unmatched-text",text:u.prop+" · "+u.displayText});
          const btn=rowEl.createEl("button",{cls:"pb-days-remove-btn",text:t(lang,"daysUnmatchedRemoveBtn"),attr:{type:"button"}});
          const rec={...u,removed:false,rowEl,textEl,btn};
          btn.addEventListener("click",()=>{
            rec.removed=!rec.removed;
            btn.textContent=t(lang,rec.removed?"daysUnmatchedUndoBtn":"daysUnmatchedRemoveBtn");
            rowEl.setAttribute("data-removed",String(rec.removed));
            if(this.confirmMode)this.hideConfirm();
          });
          this.unmatchedRows.push(rec);
        }
      }
    }
  }
  applyStartMode(nextMode){
    const lang=this.lang;
    this.startMode=nextMode;
    if(this.startSelect)this.startSelect.value=nextMode;
    const blankTpl={category:t(lang,"defaultCategoryNew"),description:"",tasks:[],milestones:[],taskDays:new Map(),milestoneDays:new Map(),taskNotes:new Map()};
    const src=nextMode==="current"&&this.sourceDiskTpl?this.sourceDiskTpl:blankTpl;
    this.renderEditorContent(src,{},{forCreate:true});
  }
  async loadCreateSource(){
    if(!this.sourceTpl||!this.sourceTpl.path){
      this.sourceDiskTpl=this.sourceTpl||null;
      this.applyStartMode(this.startMode);
      return true;
    }
    this.loading=true;
    if(this.saveBtn)this.saveBtn.disabled=true;
    try{
      this.startSelect.disabled=true;
      const disk=await this.templates.readRaw(this.sourceTpl.path);
      if(!this.alive())return false;
      this.sourceDiskTpl=disk.tpl;
      this.applyStartMode("current");
      return true;
    }catch(_){
      if(!this.alive())return false;
      this.sourceDiskTpl=null;
      this.startMode="blank";
      this.initialStartMode="blank";
      if(this.startSelect){
        const curOpt=this.startSelect.children?.find?.(o=>o.value==="current");
        if(curOpt)curOpt.remove?.();
        this.startSelect.value="blank";
      }
      this.statusEl.textContent=t(this.lang,"tplSourceLoadFailed",{path:this.sourceTpl.path});
      this.statusEl.hidden=false;
      this.applyStartMode("blank");
      return false;
    }finally{
      this.loading=false;
      if(!this.closed){this.startSelect.disabled=false;this.saveBtn.disabled=false;}
    }
  }
  captureEditsForReload(){
    const catEdited=this.catEl&&this.catEl.value.trim()!==this.initialMeta.category;
    const descEdited=this.descEl&&this.descEl.value.trim()!==this.initialMeta.description;
    const snapGroup=(rows,origNames)=>{
      const origEdits=[],added=[];
      const activeOrigOrder=[];
      for(const r of rows){
        if(r.originName===null){
          if(!r.deleted)added.push({position:activeOrigOrder.length+added.length+1,gap:activeOrigOrder.length,name:r.name,start:r.startEl?r.startEl.value:"",end:r.endEl.value,notePath:r.notePath||"",noteFile:r.noteFile||null});
          continue;
        }
        if(!r.deleted)activeOrigOrder.push(r.originName);
        const renamed=r.name.trim()!==r.originName;
        const dayMod=this.isRowDayModified(r);
        const noteMod=this.isRowNoteModified(r);
        if(r.deleted||renamed||dayMod||noteMod){
          origEdits.push({
            originName:r.originName,wasOriginDuplicate:r.wasOriginDuplicate,
            deleted:r.deleted,renamed,name:r.name,
            dayMod,start:r.startEl?r.startEl.value:"",end:r.endEl.value,clearProblem:r.clearProblem,
            noteMod,notePath:r.notePath||"",noteFile:r.noteFile||null,clearNoteProblem:!!r.clearNoteProblem
          });
        }
      }
      const survivingOrig=origNames.filter(n=>activeOrigOrder.includes(n));
      const reordered=activeOrigOrder.length===survivingOrig.length&&activeOrigOrder.some((n,i)=>n!==survivingOrig[i]);
      return {origEdits,added,reordered,activeOrigOrder,prevOrigNames:origNames.slice()};
    };
    const removedUnmatched=new Map();
    for(const u of this.unmatchedRows){
      if(!u.removed)continue;
      const k=u.prop+"\0"+JSON.stringify(u.raw);
      removedUnmatched.set(k,(removedUnmatched.get(k)||0)+1);
    }
    return {
      oldMeta:{...this.initialMeta},
      catEdited,catVal:this.catEl?this.catEl.value:"",
      descEdited,descVal:this.descEl?this.descEl.value:"",
      tasks:snapGroup(this.taskRows,this.taskOrigNames),
      milestones:snapGroup(this.milestoneRows,this.milestoneOrigNames),
      removedUnmatched
    };
  }
  async loadFromDisk({initial=false,preserveEdits=false}={}){
    const lang=this.lang;
    const path=this.builtin?TEMPLATE_FOLDER+"/"+safeName(this.initialTpl.name,lang)+".md":(this.base?.path||this.initialTpl.path);
    this.loading=true;
    if(this.saveBtn)this.saveBtn.disabled=true;
    if(this.reloadBtn)this.reloadBtn.disabled=true;
    try{
      const disk=await this.templates.readRaw(path);
      if(!this.alive())return false;
      this.builtin=false;
      if(this.builtinNote)this.builtinNote.hidden=true;
      // Include input made while the vault read was pending.
      const saved=preserveEdits?this.captureEditsForReload():null;
      this.base=disk;
      this.renderEditorContent(disk.tpl,disk.fm,{forCreate:false});
      this.missingPanel.empty();this.missingPanel.hidden=true;
      if(saved){
        const notes=[];
        const blank=t(lang,"revisionBlank");
        const fmtVal=(s,e,isMark)=>isMark?(e||blank):(s?s+"-"+e:(e||blank));
        if(saved.catEdited){
          const diskCat=disk.tpl.category;
          this.catEl.value=saved.catVal;
          if(diskCat!==saved.oldMeta.category&&diskCat!==saved.catVal.trim()){
            notes.push(t(lang,"tplReloadCategoryConflict",{mine:saved.catVal.trim()||blank,other:diskCat||blank}));
          }
        }
        if(saved.descEdited){
          const diskDesc=disk.tpl.description;
          this.descEl.value=saved.descVal;
          if(diskDesc!==saved.oldMeta.description&&diskDesc!==saved.descVal.trim()){
            notes.push(t(lang,"tplReloadDescConflict"));
          }
        }
        const applyGroup=(snap,kind)=>{
          const isMark=kind==="milestone";
          const rows=isMark?this.milestoneRows:this.taskRows;
          const listEl=isMark?this.milestoneListEl:this.taskListEl;
          const kindLabel=t(lang,isMark?"daysMark":"daysTask");
          const byName=new Map();
          for(const r of rows){
            if(!byName.has(r.originName))byName.set(r.originName,[]);
            byName.get(r.originName).push(r);
          }
          const describeEdit=ed=>{
            const parts=[];
            if(ed.deleted)parts.push(t(lang,"tplReloadDeletedDetail"));
            else{
              if(ed.renamed)parts.push(t(lang,"tplReloadRenamedDetail",{name:ed.name.trim()||blank}));
              if(ed.dayMod)parts.push(t(lang,"tplReloadDaysDetail",{value:fmtVal(ed.start,ed.end,isMark)}));
              if(!isMark&&ed.noteMod)parts.push(t(lang,"tplReloadNotesDetail",{value:ed.notePath||t(lang,"noNoteTemplate")}));
            }
            return parts.join(t(lang,"listSep"));
          };
          for(const ed of snap.origEdits){
            const matches=byName.get(ed.originName);
            const detail=describeEdit(ed);
            if(!matches){
              if(!ed.deleted)notes.push(t(lang,"tplReloadMissingItem",{kind:kindLabel,name:ed.originName,detail}));
              continue;
            }
            if(matches.length>1||ed.wasOriginDuplicate){
              notes.push(t(lang,"tplReloadDupItem",{kind:kindLabel,name:ed.originName,detail}));
              continue;
            }
            const target=matches[0];
            if(ed.deleted){
              target.deleted=true;
            }else{
              if(ed.renamed){target.name=ed.name;target.nameEl.value=ed.name;}
              if(ed.dayMod){
                if(!isMark&&target.startEl)target.startEl.value=ed.start;
                target.endEl.value=ed.end;
                if(ed.clearProblem&&target.hasProblem){
                  target.clearProblem=true;
                  if(target.clearBtn)target.clearBtn.textContent=t(lang,"daysItemUndoBtn");
                  if(target.clearedHint)target.clearedHint.hidden=false;
                }
              }
              if(!isMark&&ed.noteMod){
                target.setNoteTemplate(ed.notePath,ed.noteFile,{userAction:false});
                if(ed.clearNoteProblem&&target.hasNoteProblem){
                  target.clearNoteProblem=true;
                  if(target.noteClearBtn)target.noteClearBtn.textContent=t(lang,"daysItemUndoBtn");
                  if(target.noteClearedHint)target.noteClearedHint.hidden=false;
                }
              }
            }
          }
          if(snap.reordered){
            const uniqueNew=new Map();
            for(const [k,arr] of byName.entries())if(arr.length===1)uniqueNew.set(k,arr[0]);
            const placed=new Set(),ordered=[];
            for(const name of snap.activeOrigOrder){
              const r=uniqueNew.get(name);
              if(r&&!placed.has(r)){ordered.push(r);placed.add(r);}
            }
            for(const r of rows)if(!placed.has(r)){ordered.push(r);placed.add(r);}
            const diskOrderChanged=disk.tpl[isMark?"milestones":"tasks"].join("\0")!==snap.prevOrigNames.join("\0");
            if(diskOrderChanged)notes.push(t(lang,"tplReloadOrderConflict",{kind:kindLabel}));
            rows.splice(0,rows.length,...ordered);
            syncRowOrder(listEl,rows);
          }
          // An insertion belongs between its original neighbours. Keep disk-only
          // rows in disk order and report gaps we can no longer identify.
          const originals=rows.filter(r=>!r.deleted);
          const order=snap.activeOrigOrder;
          const sameOrder=originals.length===order.length&&originals.every((r,i)=>r.originName===order[i]);
          const unique=name=>originals.filter(r=>r.originName===name).length===1&&order.indexOf(name)===order.lastIndexOf(name);
          for(const add of snap.added){
            const activeCount=rows.filter(r=>!r.deleted).length;
            const trimmed=add.name.trim();
            if(activeCount>=30){
              const detailParts=[];
              if(add.start||add.end)detailParts.push(t(lang,"tplReloadDaysDetail",{value:fmtVal(add.start,add.end,isMark)}));
              if(!isMark&&add.notePath)detailParts.push(t(lang,"tplReloadNotesDetail",{value:add.notePath}));
              notes.push(t(lang,"tplReloadAddedLimit",{kind:kindLabel,name:trimmed||t(lang,"tplItemBlankLabel"),detail:detailParts.join(t(lang,"listSep"))||blank}));
              continue;
            }
            if(trimmed&&byName.has(trimmed)){
              notes.push(t(lang,"tplReloadAddedExists",{kind:kindLabel,name:trimmed}));
            }
            const added=this.addRow(kind,{originName:null,originIndex:null,wasOriginDuplicate:false,name:add.name,start:add.start,end:add.end,initialStart:"",initialEnd:"",origLines:[],hasProblem:false,problemLines:[],notePath:add.notePath||"",noteFile:add.noteFile||null,initialNotePath:"",origNoteLines:[],hasNoteProblem:false,noteProblemLines:[]});
            let gap=add.gap;
            if(!sameOrder){
              const left=order[gap-1],right=order[gap];
              const before=left===undefined?-1:originals.findIndex(r=>r.originName===left);
              const after=right===undefined?originals.length:originals.findIndex(r=>r.originName===right);
              if((left!==undefined&&!unique(left))||(right!==undefined&&!unique(right))||after!==before+1){
                notes.push(t(lang,"tplReloadPosition",{kind:kindLabel,name:trimmed||blank,n:add.position}));
              }
              gap=add.gap===0?0:after>=0?after:before>=0?before+1:originals.length;
            }
            // addRow appends. Insert before the next original, after any
            // earlier additions in this same gap.
            if(originals[gap]){
              rows.pop();
              rows.splice(rows.indexOf(originals[gap]),0,added);
            }
          }
          if(snap.added.length)syncRowOrder(listEl,rows);
          this.refreshGroupState(kind);
        };
        applyGroup(saved.tasks,"task");
        applyGroup(saved.milestones,"milestone");
        for(const u of this.unmatchedRows){
          const k=u.prop+"\0"+JSON.stringify(u.raw);
          const count=saved.removedUnmatched.get(k)||0;
          if(count>0){
            saved.removedUnmatched.set(k,count-1);
            u.removed=true;
            u.btn.textContent=t(lang,"daysUnmatchedUndoBtn");
            u.rowEl.setAttribute("data-removed","true");
          }
        }
        if(notes.length){
          this.missingPanel.hidden=false;
          this.missingPanel.createEl("p",{cls:"pb-days-missing-title",text:t(lang,"tplReloadHeading")});
          for(const line of notes)this.missingPanel.createEl("p",{cls:"pb-muted",text:line});
        }
        this.statusEl.textContent=t(lang,notes.length?"tplReloadReview":"tplReloadedNotice");
        this.statusEl.hidden=false;
      }
      if(disk.nonListError){
        this.nonListBlocked=true;
        this.errorEl.textContent=errText(disk.nonListError,lang);
        this.reloadPanel.hidden=false;
        this.saveBtn.disabled=true;
      }else{
        this.nonListBlocked=false;
        this.errorEl.textContent="";
        this.reloadPanel.hidden=true;
        this.saveBtn.disabled=false;
      }
      return true;
    }catch(e){
      if(!this.alive())return false;
      if(initial){this.bodyEl.empty();this.nonListBlocked=true;}
      this.errorEl.textContent=errText(e,lang);
      this.reloadPanel.hidden=false;
      this.saveBtn.disabled=initial||this.nonListBlocked;
      return false;
    }finally{
      this.loading=false;
      if(!this.closed){
        if(this.reloadBtn)this.reloadBtn.disabled=false;
        if(this.saveBtn)this.saveBtn.disabled=this.nonListBlocked||(!this.builtin&&!this.base);
      }
    }
  }
  validateAndBuild(){
    const lang=this.lang;
    let firstBad=null;
    const markErr=(errEl,msg,focusEl)=>{
      errEl.textContent=msg;errEl.hidden=false;
      if(!firstBad)firstBad=focusEl;
    };
    if(this.nameErrEl){this.nameErrEl.textContent="";this.nameErrEl.hidden=true;}
    this.catErrEl.textContent="";this.catErrEl.hidden=true;
    this.descErrEl.textContent="";this.descErrEl.hidden=true;
    this.itemsErrEl.textContent="";this.itemsErrEl.hidden=true;
    let tplName=this.mode==="edit"?this.initialTpl.name:"";
    if(this.mode==="create"){
      const rawName=this.nameEl.value;
      const nameErr=validateTemplateName(rawName);
      if(nameErr)markErr(this.nameErrEl,t(lang,nameErr),this.nameEl);
      else{
        const existing=this.templates.findExistingPath(rawName);
        if(existing)markErr(this.nameErrEl,t(lang,"errTemplateExists",{path:existing}),this.nameEl);
        else tplName=rawName.normalize("NFC");
      }
    }
    const cat=this.catEl.value.trim();
    if(!cat)markErr(this.catErrEl,t(lang,"tplErrCategoryBlank"),this.catEl);
    else if(cat.length>60||/[\r\n]/.test(cat))markErr(this.catErrEl,t(lang,"tplErrCategoryFormat"),this.catEl);
    const desc=this.descEl.value.trim();
    if(desc.length>1000)markErr(this.descErrEl,t(lang,"tplErrDescLength"),this.descEl);

    const validateGroup=(rows,milestone)=>{
      const active=rows.filter(r=>!r.deleted);
      const props=milestone?["pb_template_milestone_days"]:["pb_template_task_days","pb_template_task_notes"];
      const unmatchedByName=new Map();
      for(const u of this.unmatchedRows){
        if(u.removed||!props.includes(u.prop))continue;
        const uname=unmatchedDayLineName(u.raw);
        if(uname&&!unmatchedByName.has(uname))unmatchedByName.set(uname,u.displayText);
      }
      const byName=new Map();
      for(const r of active){
        const tr=r.name.trim();
        if(tr){if(!byName.has(tr))byName.set(tr,[]);byName.get(tr).push(r);}
      }
      const seenNames=new Set();
      if(active.length>30)markErr(this.itemsErrEl,t(lang,"tplErrItemLimit"),active[30].nameEl);
      for(const r of rows){r.errEl.textContent="";r.errEl.hidden=true;r._parsed=null;}
      for(const r of active){
        const trimmed=r.name.trim();
        if(!trimmed){markErr(r.errEl,t(lang,"tplErrItemNameBlank"),r.nameEl);continue;}
        if(trimmed.length>120||/[\r\n]/.test(trimmed)){markErr(r.errEl,t(lang,"tplErrItemNameLength"),r.nameEl);continue;}
        const same=byName.get(trimmed)||[];
        if(same.length>1){
          const isOrigDup=r.wasOriginDuplicate&&r.originName===trimmed;
          const isUntouchedOriginal=r.originName===trimmed&&!isOrigDup;
          const origDupCount=same.filter(x=>x.wasOriginDuplicate&&x.originName===trimmed).length;
          if(!isOrigDup&&!isUntouchedOriginal&&(origDupCount>0||same.some(x=>x!==r&&x.originName===trimmed)||seenNames.has(trimmed))){
            markErr(r.errEl,t(lang,"tplErrItemDuplicate"),r.nameEl);
            seenNames.add(trimmed);
            continue;
          }
        }
        seenNames.add(trimmed);
        if(unmatchedByName.has(trimmed)){
          markErr(r.errEl,t(lang,"tplErrMatchUnmatched",{raw:unmatchedByName.get(trimmed)}),r.nameEl);
          continue;
        }
        if(r.disabled)continue;
        if(!milestone){
          const error=templateNoteLineError(r,lang);
          if(error){markErr(r.errEl,error,r.noteSelect);continue;}
          const s=normalizeDayInput(r.startEl.value),e=normalizeDayInput(r.endEl.value);
          if(s||e){
            const sn=s?parseTemplateDayInt(s):null,en=e?parseTemplateDayInt(e):null;
            if(s&&sn===null){markErr(r.errEl,t(lang,"daysErrInt"),r.startEl);continue;}
            if(!e){markErr(r.errEl,t(lang,"daysErrNeedDue"),r.endEl);continue;}
            if(en===null){markErr(r.errEl,t(lang,"daysErrInt"),r.endEl);continue;}
            if(sn!==null&&sn>en){markErr(r.errEl,t(lang,"daysErrOrder"),r.startEl);continue;}
            r._parsed={start:sn,end:en};
          }
        }else{
          const d=normalizeDayInput(r.endEl.value);
          if(d){
            const dn=parseTemplateDayInt(d);
            if(dn===null){markErr(r.errEl,t(lang,"daysErrInt"),r.endEl);continue;}
            r._parsed={start:null,end:dn};
          }
        }
      }
      return active;
    };
    const activeTasks=validateGroup(this.taskRows,false);
    const activeMarks=validateGroup(this.milestoneRows,true);
    if(activeTasks.length+activeMarks.length===0){
      markErr(this.itemsErrEl,t(lang,"tplErrNeedItem"),this.addTaskBtn);
    }
    if(firstBad){
      firstBad.focus?.();
      firstBad.scrollIntoView?.({block:"nearest"});
      return null;
    }

    const nextTaskNames=activeTasks.map(r=>r.name.trim());
    const nextMarkNames=activeMarks.map(r=>r.name.trim());
    const itemMap={
      originalTasks:this.taskOrigNames,originalMilestones:this.milestoneOrigNames,
      tasks:activeTasks.map(r=>({name:r.name.trim(),originName:r.originName,originIndex:r.originIndex})),
      milestones:activeMarks.map(r=>({name:r.name.trim(),originName:r.originName,originIndex:r.originIndex}))
    };

    if(this.mode==="create"||this.builtin){
      const nextTaskDaysList=activeTasks.map(r=>formatTemplateDayLine(r.name.trim(),r._parsed?r._parsed.start:null,r._parsed?r._parsed.end:null));
      const nextMarkDaysList=activeMarks.map(r=>formatTemplateDayLine(r.name.trim(),null,r._parsed?r._parsed.end:null));
      const nextTaskNotesList=activeTasks.filter(r=>!r.disabled&&r.notePath).map(r=>formatTemplateNoteLine(r.name.trim(),r.notePath));
      const nextTaskDays=templateDays(nextTaskDaysList,nextTaskNames,false,[]);
      const nextMarkDays=templateDays(nextMarkDaysList,nextMarkNames,true,[]);
      const nextTaskNotes=templateTaskNotes(nextTaskNotesList,nextTaskNames,[]);
      const changed=this.mode==="create"?true:this.hasBodyChanges();
      return {
        changed,
        tplData:{name:tplName,category:cat,description:desc,tasks:nextTaskNames,milestones:nextMarkNames},
        nextTaskDaysList,nextMarkDaysList,nextTaskNotesList,patch:null,itemMap,
        nextTpl:{name:tplName,category:cat,description:desc,tasks:nextTaskNames,milestones:nextMarkNames,taskDays:nextTaskDays,milestoneDays:nextMarkDays,taskNotes:nextTaskNotes}
      };
    }

    const buildDaysList=(rawList,rows,prop)=>{
      const removedUnmatched=new Set();
      for(const u of this.unmatchedRows)if(u.removed&&u.prop===prop)removedUnmatched.add(u.index);
      const indexOwner=new Map();
      const dupGroups=new Map();
      for(const r of rows){
        if(r.originName===null)continue;
        if(r.wasOriginDuplicate){
          if(!dupGroups.has(r.originName))dupGroups.set(r.originName,[]);
          dupGroups.get(r.originName).push(r);
        }else{
          for(const l of r.origLines)indexOwner.set(l.index,{type:"row",row:r});
        }
      }
      for(const [origName,grp] of dupGroups.entries()){
        const survivingSame=grp.filter(r=>!r.deleted&&r.name.trim()===origName);
        const lines=grp[0]?.origLines||[];
        for(const l of lines){
          if(survivingSame.length>=2)indexOwner.set(l.index,{type:"keepDup"});
          else if(survivingSame.length===1)indexOwner.set(l.index,{type:"row",row:survivingSame[0]});
          else indexOwner.set(l.index,{type:"drop"});
        }
      }
      const out=[],placedUids=new Set();
      for(let i=0;i<rawList.length;i++){
        if(removedUnmatched.has(i))continue;
        const owner=indexOwner.get(i);
        if(!owner||owner.type==="keepDup"){out.push(rawList[i]);continue;}
        if(owner.type==="drop")continue;
        const r=owner.row;
        if(r.deleted)continue;
        if(this.isRowDayModified(r)){
          if(!placedUids.has(r.uid)){
            out.push(formatTemplateDayLine(r.name.trim(),r._parsed?r._parsed.start:null,r._parsed?r._parsed.end:null));
            placedUids.add(r.uid);
          }
          continue;
        }
        if(r.name.trim()!==r.originName){
          out.push(renameRawDayLine(rawList[i],r.name.trim()));
          continue;
        }
        out.push(rawList[i]);
      }
      for(const r of rows){
        if(r.deleted||r.disabled||placedUids.has(r.uid))continue;
        const needNew=r.originName===null?(r._parsed&&r._parsed.end!==null):this.isRowDayModified(r);
        if(needNew){
          out.push(formatTemplateDayLine(r.name.trim(),r._parsed?r._parsed.start:null,r._parsed?r._parsed.end:null));
          placedUids.add(r.uid);
        }
      }
      const changed=out.length!==rawList.length||out.some((v,idx)=>v!==rawList[idx]);
      return {list:out,changed};
    };

    const buildNotesList=(rawList,rows)=>{
      const removedUnmatched=new Set();
      for(const u of this.unmatchedRows)if(u.removed&&u.prop==="pb_template_task_notes")removedUnmatched.add(u.index);
      const indexOwner=new Map();
      const dupGroups=new Map();
      for(const r of rows){
        if(r.originName===null)continue;
        if(r.wasOriginDuplicate){
          if(!dupGroups.has(r.originName))dupGroups.set(r.originName,[]);
          dupGroups.get(r.originName).push(r);
        }else{
          for(const l of r.origNoteLines)indexOwner.set(l.index,{type:"row",row:r});
        }
      }
      for(const [origName,grp] of dupGroups.entries()){
        const survivingSame=grp.filter(r=>!r.deleted&&r.name.trim()===origName);
        const lines=grp[0]?.origNoteLines||[];
        for(const l of lines){
          if(survivingSame.length>=2)indexOwner.set(l.index,{type:"keepDup"});
          else if(survivingSame.length===1)indexOwner.set(l.index,{type:"row",row:survivingSame[0]});
          else indexOwner.set(l.index,{type:"drop"});
        }
      }
      const out=[],placedUids=new Set();
      for(let i=0;i<rawList.length;i++){
        if(removedUnmatched.has(i))continue;
        const owner=indexOwner.get(i);
        if(!owner||owner.type==="keepDup"){out.push(rawList[i]);continue;}
        if(owner.type==="drop")continue;
        const r=owner.row;
        if(r.deleted)continue;
        if(this.isRowNoteModified(r)){
          if(!placedUids.has(r.uid)){
            if(r.notePath)out.push(formatTemplateNoteLine(r.name.trim(),r.notePath));
            placedUids.add(r.uid);
          }
          continue;
        }
        if(r.name.trim()!==r.originName){
          out.push(renameRawDayLine(rawList[i],r.name.trim()));
          continue;
        }
        out.push(rawList[i]);
      }
      for(const r of rows){
        if(r.deleted||r.disabled||placedUids.has(r.uid))continue;
        const needNew=r.originName===null?!!r.notePath:(this.isRowNoteModified(r)&&!!r.notePath);
        if(needNew){
          out.push(formatTemplateNoteLine(r.name.trim(),r.notePath));
          placedUids.add(r.uid);
        }
      }
      const changed=out.length!==rawList.length||out.some((v,idx)=>v!==rawList[idx]);
      return {list:out,changed};
    };

    const nextTasksRaw=activeTasks.map(r=>(r.originName!==null&&r.name.trim()===r.originName)?r.originRawName:r.name.trim());
    const nextMarksRaw=activeMarks.map(r=>(r.originName!==null&&r.name.trim()===r.originName)?r.originRawName:r.name.trim());
    const tasksListChanged=nextTasksRaw.length!==this.baseTaskRawList.length||nextTasksRaw.some((v,i)=>v!==this.baseTaskRawList[i]);
    const marksListChanged=nextMarksRaw.length!==this.baseMarkRawList.length||nextMarksRaw.some((v,i)=>v!==this.baseMarkRawList[i]);
    const taskDaysRes=buildDaysList(this.taskInfo.list,this.taskRows,"pb_template_task_days");
    const markDaysRes=buildDaysList(this.markInfo.list,this.milestoneRows,"pb_template_milestone_days");
    const taskNotesRes=buildNotesList(this.taskNoteInfo.list,this.taskRows);
    const hadTaskNotesProp=Object.prototype.hasOwnProperty.call(this.base?.fm||{},"pb_template_task_notes");
    const patch={};
    if(cat!==this.initialMeta.category)patch.category=cat;
    if(desc!==this.initialMeta.description)patch.description=desc;
    if(tasksListChanged)patch.pb_template_tasks=nextTasksRaw;
    if(marksListChanged)patch.pb_template_milestones=nextMarksRaw;
    if(taskDaysRes.changed)patch.pb_template_task_days=taskDaysRes.list;
    if(markDaysRes.changed)patch.pb_template_milestone_days=markDaysRes.list;
    if(taskNotesRes.changed&&(hadTaskNotesProp||taskNotesRes.list.length>0))patch.pb_template_task_notes=taskNotesRes.list;

    const nextTaskDays=templateDays(taskDaysRes.list,nextTaskNames,false,[]);
    const nextMarkDays=templateDays(markDaysRes.list,nextMarkNames,true,[]);
    const nextTaskNotes=templateTaskNotes(taskNotesRes.list,nextTaskNames,[]);
    return {
      // Moving identical rows can change the form without changing any bytes.
      changed:Object.keys(patch).length>0||[activeTasks,activeMarks].some(group=>group.some((r,i)=>r.originIndex!==i)),
      patch,itemMap,
      nextTpl:{name:tplName,category:cat,description:desc,tasks:nextTaskNames,milestones:nextMarkNames,taskDays:nextTaskDays,milestoneDays:nextMarkDays,taskNotes:nextTaskNotes}
    };
  }
  async save(skipLostConfirm=false){
    if(this.busy||this.loading||this.nonListBlocked||!this.alive())return;
    if(this.mode==="edit"&&!this.builtin&&!this.base)return;
    this.hideConfirm();
    this.statusEl.hidden=true;this.statusEl.textContent="";
    this.errorEl.textContent="";
    const plan=this.validateAndBuild();
    if(!plan)return;
    if(!plan.changed){
      new Notice(t(this.lang,"tplNoChangesNotice"));
      this.close(true);
      return;
    }
    if(!skipLostConfirm&&typeof this.getLostManualDates==="function"){
      const lost=this.getLostManualDates(plan.nextTpl,plan.itemMap),lostChecks=this.getLostChecks?.(plan.nextTpl)||[];
      if(lost.length||lostChecks.length){
        this.showLostDatesConfirm(lost,lostChecks);
        return;
      }
    }
    this.busy=true;
    this.saveBtn.disabled=this.cancelBtn.disabled=true;
    if(this.reloadBtn)this.reloadBtn.disabled=true;
    try{
      const created=this.mode==="create"||this.builtin;
      const result=created
        ?await this.templates.createTemplate(plan.tplData,plan.nextTaskDaysList,plan.nextMarkDaysList,this.lang,plan.nextTaskNotesList)
        :await this.templates.saveTemplate(this.base,plan.patch);
      if(!this.alive())return;
      new Notice(t(this.lang,created?"tplCreatedNotice":"tplSavedNotice",{path:result.path}));
      try{await this.onSaved?.({...result,mode:this.mode,created,itemMap:plan.itemMap});}
      finally{if(!this.closed)this.close(true);}
    }catch(e){
      if(!this.alive())return;
      this.errorEl.textContent=errText(e,this.lang,"errTemplateEditSaveFailed");
      if(this.mode==="edit"&&TEMPLATE_DAYS_CONFLICT_KEYS.has(e?.pbKey))this.reloadPanel.hidden=false;
      if(this.mode==="create"&&e?.pbKey==="errTemplateExists"&&this.nameErrEl){
        this.nameErrEl.textContent=errText(e,this.lang);this.nameErrEl.hidden=false;
        this.nameEl?.focus?.();
      }
      this.errorEl.scrollIntoView?.({block:"nearest"});
    }finally{
      this.busy=false;
      if(!this.closed){
        this.cancelBtn.disabled=false;
        this.saveBtn.disabled=this.nonListBlocked||(this.mode==="edit"&&!this.builtin&&!this.base);
        if(this.reloadBtn)this.reloadBtn.disabled=false;
      }
    }
  }
  onVaultRename(){
    if(this.closed)return;
    const vault=this.displayApp.vault;
    for(const row of this.taskRows){
      if(!row.refreshNoteOptions)continue;
      if(row.noteFile){
        if(availableNote(row.noteFile)&&vault.getAbstractFileByPath(row.noteFile.path)===row.noteFile){
          if(row.noteFile.path!==row.notePath){
            row.notePath=row.noteFile.path;
            row.refreshNoteOptions();
            row.updateNoteInfo(false);
          }
        }else{
          row.noteFile=null;
          row.refreshNoteOptions();
          row.updateNoteInfo(false);
        }
      }else{
        row.refreshNoteOptions();
      }
    }
  }
  onOpen(){
    this.closed=false;
    this.store.activeDaysModals?.add(this);
    const root=this.contentEl,prefs=readDisplay(this.displayApp),lang=this.lang;
    root.empty();root.addClass("pb-modal");root.addClass("pb-days-modal");root.addClass("pb-tpl-editor-modal");applyModalDisplay(this,prefs);
    root.createEl("h2",{text:this.mode==="create"?t(lang,"tplModalNewTitle"):t(lang,"tplModalEditTitle",{name:this.initialTpl.name})});
    root.createEl("p",{cls:"pb-muted",text:t(lang,this.mode==="create"?"tplModalNewIntro":"tplModalEditIntro")});
    if(this.mode==="create"){
      const topSec=root.createDiv({cls:"pb-days-section pb-tpl-create-head"});
      this.nameEl=field(topSec,t(lang,"tplFieldName"),"input",{type:"text",placeholder:t(lang,"tplFieldNamePlaceholder")});
      this.nameHintEl=topSec.createEl("p",{cls:"pb-muted pb-tpl-name-hint"});this.nameHintEl.hidden=true;
      this.nameErrEl=topSec.createEl("p",{cls:"pb-error pb-days-item-error",attr:{role:"alert"}});this.nameErrEl.hidden=true;
      this.nameEl.addEventListener("input",()=>{
        this.nameErrEl.textContent="";this.nameErrEl.hidden=true;
        this.updateNameHint();
        if(this.confirmMode)this.hideConfirm();
      });
      this.startSelect=field(topSec,t(lang,"tplFieldStartFrom"),"select");
      if(this.sourceTpl)addOption(this.startSelect,"current",t(lang,"tplStartCurrent",{name:this.sourceTpl.name}));
      addOption(this.startSelect,"blank",t(lang,"tplStartBlank"));
      this.startSelect.value=this.startMode;
      this.startSelect.addEventListener("change",()=>{
        if(this.loading){this.startSelect.value=this.startMode;return;}
        const nextMode=this.startSelect.value;
        if(nextMode===this.startMode)return;
        if(this.hasBodyChanges()){
          this.showStartSwitchConfirm(nextMode,this.startMode);
          return;
        }
        this.applyStartMode(nextMode);
      });
    }else if(this.builtin){
      const targetPath=TEMPLATE_FOLDER+"/"+safeName(this.initialTpl.name,lang)+".md";
      this.builtinNote=root.createEl("p",{cls:"pb-muted pb-days-builtin",text:t(lang,"daysModalBuiltinNote",{path:targetPath})});
    }
    this.bodyEl=root.createDiv({cls:"pb-days-body"});
    this.missingPanel=root.createDiv({cls:"pb-revision pb-days-missing"});this.missingPanel.hidden=true;
    this.statusEl=root.createEl("p",{cls:"pb-muted pb-days-status",attr:{role:"status","aria-live":"polite"}});this.statusEl.hidden=true;
    this.errorEl=root.createEl("p",{cls:"pb-error pb-days-error",attr:{role:"alert","aria-live":"polite"}});
    this.reloadPanel=root.createDiv({cls:"pb-revision pb-days-reload-panel"});this.reloadPanel.hidden=true;
    this.reloadBtn=this.reloadPanel.createEl("button",{text:t(lang,"daysReloadBtn"),attr:{type:"button"}});
    this.reloadBtn.addEventListener("click",()=>{if(!this.busy&&!this.loading&&this.alive())return this.loadFromDisk({preserveEdits:true});});
    this.confirmPanel=root.createDiv({cls:"pb-revision pb-days-confirm-panel"});this.confirmPanel.hidden=true;
    root.addClass("pb-has-footer");
    const actions=root.createDiv({cls:"pb-actions"});
    this.cancelBtn=actions.createEl("button",{text:t(lang,"cancel"),attr:{type:"button"}});
    this.saveBtn=actions.createEl("button",{text:t(lang,"tplSaveBtn"),cls:"mod-cta",attr:{type:"button"}});
    this.cancelBtn.addEventListener("click",()=>this.close());
    this.saveBtn.addEventListener("click",()=>this.save(false));
    this._onKeyDown=e=>{
      if(e.key!=="Escape"||this.closed)return;
      e.preventDefault();e.stopPropagation();
      if(this._confirmJustOpened){this.clearConfirmGuard();return;}
      if(this.confirmMode){
        if(this.confirmMode==="startSwitch"&&this.startSelect)this.startSelect.value=this.startMode;
        this.hideConfirm();return;
      }
      this.close();
      this.clearConfirmGuard();
    };
    if(typeof document!=="undefined")document.addEventListener("keydown",this._onKeyDown,true);
    this._vaultRefs=[];
    if(this.displayApp.vault.offref&&typeof this.displayApp.vault.on==="function"){
      this._vaultRefs.push(this.displayApp.vault.on("rename",()=>this.onVaultRename()));
      this._vaultRefs.push(this.displayApp.vault.on("delete",()=>this.onVaultRename()));
    }
    const newest=(a,b)=>a.created_at===b.created_at?(a.id<b.id?1:-1):(a.created_at<b.created_at?1:-1);
    this.store.list().then(({projects})=>{
      if(!this.alive())return;
      const tasks=(projects||[]).flatMap(p=>p.tasks).sort(newest);
      const files=tasks.filter(tk=>tk.pb_note_template)
        .map(tk=>this.displayApp.vault.getAbstractFileByPath(tk.pb_note_template)).filter(availableNote);
      this.recentNotes=[...new Set(files)].slice(0,10);
      for(const row of this.taskRows)row.refreshNoteOptions?.();
    }).catch(()=>{});
    if(this.mode==="create"){
      if(this.sourceTpl&&this.sourceTpl.path){
        this.bodyEl.createEl("p",{cls:"pb-muted",text:t(lang,"daysModalLoading")});
        this.saveBtn.disabled=true;
        this.ready=this.loadCreateSource();
      }else{
        this.applyStartMode(this.startMode);
        this.ready=Promise.resolve(true);
      }
    }else if(this.builtin){
      this.renderEditorContent(this.initialTpl,{pb_template_tasks:this.initialTpl.tasks,pb_template_milestones:this.initialTpl.milestones,pb_template_task_days:[],pb_template_milestone_days:[]},{forCreate:false});
      this.ready=Promise.resolve(true);
    }else{
      this.bodyEl.createEl("p",{cls:"pb-muted",text:t(lang,"daysModalLoading")});
      this.saveBtn.disabled=true;
      this.ready=this.loadFromDisk({initial:true});
    }
  }
  onClose(){
    this.closed=true;
    this.clearConfirmGuard();
    this.store.activeDaysModals?.delete(this);
    if(this._vaultRefs){for(const ref of this._vaultRefs)if(ref)this.displayApp.vault.offref?.(ref);this._vaultRefs=null;}
    if(this._onKeyDown&&typeof document!=="undefined")document.removeEventListener("keydown",this._onKeyDown,true);
    this._onKeyDown=null;
    this.contentEl.empty();
    this.onClosed?.();
  }
}

function availableNote(file){
  return file instanceof TFile&&/\.md$/i.test(file.path)&&
    ![FOLDER,TODO_FOLDER,TEMPLATE_FOLDER,SETTINGS_FOLDER,EXPORT_FOLDER].includes(file.path.split("/")[0]);
}
function checkSource(app,file,lang){
  if(!availableNote(file)||app.vault.getAbstractFileByPath(file.path)!==file)
    throw pbError("badTemplate",{path:file.path,reason:t(lang,"missingSource")});
}
function resolveSource(app,file,lang){
  if(availableNote(file)&&app.vault.getAbstractFileByPath(file.path)===file)return file;
  const current=file?.path?app.vault.getAbstractFileByPath(file.path):null;
  if(availableNote(current)&&current.path===file.path)return current;
  throw pbError("badTemplate",{path:file?.path||"",reason:t(lang,"missingSource")});
}
async function readRawNoteTemplate(app,file,lang){
  checkSource(app,file,lang);
  try{
    const raw=(await app.vault.read(file)).replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n");
    checkSource(app,file,lang);
    const header=/^---[ \t]*\n([\s\S]*?)^---[ \t]*(?:\n|$)/m;
    const match=raw.startsWith("---")?header.exec(raw):null;
    if(/^---[ \t]*(?:\n|$)/.test(raw)&&match?.index!==0)throw pbError("badMapping");
    const yaml=match?.index===0?match[1]:"",body=match?.index===0?raw.slice(match[0].length):raw;
    // Mask even unquoted tokens until after parsing. Never parse user input as YAML.
    let prefix="KHITSHUVAR";
    while(yaml.includes(prefix))prefix+="X";
    const tokens=[];
    const pattern=/<%[\s\S]*?%>|\{\{[^{}\n]*\}\}/g;
    const masked=yaml.replace(pattern,token=>prefix+(tokens.push(token)-1)+"Z");
    const rawParsed=masked.trim()?parseYaml(masked):null;
    if(rawParsed!=null&&(typeof rawParsed!=="object"||Array.isArray(rawParsed)))throw pbError("badMapping");
    return {parsed:rawParsed??{},body,prefix,tokens};
  }catch(e){throw pbError("badTemplate",{path:file.path,reason:errText(e,lang,"missingSource")});}
}
function renderNoteTemplate(rawTpl,path,title,lang,sharedClock=null){
  try{
    let clock=sharedClock;
    const expand=token=>{
      if(token==="{{title}}")return title;
      const parts=/^\{\{(date|time)(?::(.+))?\}\}$/.exec(token);
      if(!parts)return token;
      clock??=moment();
      return clock.format(parts[2]||(parts[1]==="date"?"YYYY-MM-DD":"HH:mm"));
    };
    const pattern=/<%[\s\S]*?%>|\{\{[^{}\n]*\}\}/g;
    const marker=new RegExp(rawTpl.prefix+"(\\d+)Z","g");
    const restore=value=>value.replace(marker,(_,i)=>expand(rawTpl.tokens[i]));
    const convert=value=>{
      if(typeof value==="string")return restore(value);
      if(Array.isArray(value))return value.map(convert);
      if(value&&typeof value==="object"){
        const entries=Object.entries(value).map(([key,v])=>[restore(key),convert(v)]);
        if(new Set(entries.map(([key])=>key)).size!==entries.length)throw pbError("badMapping");
        return Object.fromEntries(entries);
      }
      return value;
    };
    const properties=convert(rawTpl.parsed),skipped=[];
    for(const key of Object.keys(properties)){
      if(/^(?:pb_|(?:project_id|created_at|updated_at|title|category|status|progress|description)$)/i.test(key)){
        skipped.push(key);delete properties[key];
      }
    }
    return {properties,skipped,body:rawTpl.body.replace(pattern,expand)};
  }catch(e){throw pbError("badTemplate",{path,reason:errText(e,lang,"missingSource")});}
}
async function readNoteTemplate(app,file,title,lang,sharedClock=null){
  const rawTpl=await readRawNoteTemplate(app,file,lang);
  return renderNoteTemplate(rawTpl,file.path,title,lang,sharedClock);
}
function templateContent(template,fm,path,lang){
  try{
    const merged={...template.properties,...fm};
    const raw="---\n"+stringifyYaml(merged).trimEnd()+"\n---\n"+template.body;
    const actual=parseFrontmatter(raw);
    if(!readRecord(path,actual)||Object.keys(actual).length!==Object.keys(merged).length||
        Object.keys(merged).some(k=>JSON.stringify(actual[k])!==JSON.stringify(merged[k])))throw pbError("badRoundtrip");
    return raw;
  }catch(e){throw pbError("badTemplate",{path:fm.pb_note_template,reason:errText(e,lang,"badRoundtrip")});}
}
function noteTemplatePicker(root,store,parent,lang){
  const app=store.app,vault=app.vault;
  const newest=(a,b)=>a.created_at===b.created_at?(a.id<b.id?1:-1):(a.created_at<b.created_at?1:-1);
  const sortedParent=[...(parent.tasks||[])].sort(newest);
  const latest=sortedParent[0];
  const latestTemplate=sortedParent.find(task=>!task.pb_from_notes);
  const select=field(root,t(lang,"noteTemplate"),"select");
  const info=root.createDiv({cls:"pb-note-source",attr:{"aria-live":"polite"}});
  const panel=root.createDiv();
  panel.hidden=true;
  const search=field(panel,t(lang,"fieldSearchNotes"),"input",{type:"search"});
  const results=panel.createDiv({cls:"pb-picker-results"});
  let recent=[],selected=null,revision=0;
  const choices=new Map();
  const options=()=>{
    select.empty();
    addOption(select,"",t(lang,"noNoteTemplate"));
    const files=new Set(recent);
    if(selected)files.add(selected);
    choices.clear();
    for(const file of files){choices.set(file.path,file);addOption(select,file.path,file.path);}
    addOption(select,"?",t(lang,"otherNote"));
    select.value=panel.hidden?selected?.path||"":"?";
  };
  const choose=async file=>{
    const current=++revision;
    selected=file;panel.hidden=true;options();
    info.textContent=file?.path||"";
    if(!file)return;
    try{
      const {skipped}=await readNoteTemplate(app,file,"{{title}}",lang);
      if(current===revision)info.textContent=file.path+(skipped.length?"\n"+t(lang,"skipFields",{keys:skipped.join(", ")}):"");
    }catch(e){if(current===revision)info.textContent=errText(e,lang);}
  };
  const render=()=>{
    results.empty();
    const q=search.value.trim().toLocaleLowerCase();
    const matches=vault.getMarkdownFiles().filter(f=>availableNote(f)&&f.path.toLocaleLowerCase().includes(q));
    if(matches.length>50)results.createEl("p",{text:t(lang,"narrowNotes")});
    for(const file of matches.slice(0,50)){
      const button=results.createEl("button",{cls:"pb-pick-item",attr:{type:"button"},text:file.basename+"\n"+file.path});
      button.addEventListener("click",()=>{choose(file);select.focus?.();});
    }
  };
  search.addEventListener("input",render);
  select.addEventListener("change",()=>{
    if(select.value==="?"){revision++;panel.hidden=false;render();search.focus?.();}
    else choose(choices.get(select.value)||null);
  });
  const preset=task=>{
    const path=task?.pb_note_template,file=path&&vault.getAbstractFileByPath(path);
    choose(availableNote(file)&&file.path===path?file:null);
    if(path&&!selected)info.textContent=t(lang,"relatedMissing",{path});
  };
  preset(latestTemplate);
  let checkbox,changed=false;
  store.list().then(({projects})=>{
    const tasks=projects.flatMap(p=>p.tasks).sort(newest);
    const parentTasks=tasks.filter(task=>task.parent_id===parent.id);
    const last=parentTasks[0];
    const lastTemplate=parentTasks.find(task=>!task.pb_from_notes);
    if(lastTemplate&&revision===1&&panel.hidden&&lastTemplate.pb_note_template!==latestTemplate?.pb_note_template)preset(lastTemplate);
    if(last&&checkbox&&!changed)checkbox.checked=!!last.pb_exclude_progress;
    const files=tasks.filter(task=>task.pb_note_template)
      .map(task=>vault.getAbstractFileByPath(task.pb_note_template)).filter(availableNote);
    recent=[...new Set(files)].slice(0,10);
    options();
  }).catch(e=>{info.textContent=errText(e,lang);});
  const rename=vault.offref&&vault.on("rename",()=>{
    if(selected&&select.value!==selected.path&&panel.hidden)choose(selected);
  });
  return {get:()=>selected,dispose:()=>{if(rename)vault.offref(rename);},bind:el=>{
    checkbox=el;el.checked=!!latest?.pb_exclude_progress;
    el.addEventListener("change",()=>{changed=true;});
  }};
}

class ProjectModal extends Modal {
  constructor(app, store, expected, onSaved, categories, parent=null) {
    super(app); this.displayApp=app; this.store=store; this.expected=expected; this.onSaved=onSaved; this.categories=categories; this.busy=false; this.closed=false; this.parent=parent; this.childModal=null; this._setChildLock=null;
  }
  close(force=false){
    const forced=force===true;
    if(!forced&&this.childModal&&!this.childModal.closed)return;
    if(forced&&this.childModal&&!this.childModal.closed)this.childModal.close(true);
    super.close();
  }
  onOpen() {
    this.closed=false;
    const root=this.contentEl,prefs=readDisplay(this.displayApp),lang=resolveLang(prefs.lang);
    const subtask=!!(this.parent||this.expected?.parent_id);
    root.empty(); root.addClass("pb-modal");applyModalDisplay(this,prefs);
    root.createEl("h2", {text:t(lang,subtask ? (this.expected?"editSubtaskBtn":"newSubtask") : (this.expected ? "editProjectBtn" : "newProject"))});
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
    const title=field(basic,t(lang,subtask?"fieldSubtaskTitle":"fieldProjectTitle"),"input",{type:"text",maxlength:"120"});
    title.value=p.title;
    const noteOptions=this.parent&&!this.expected?noteTemplatePicker(basic,this.store,this.parent,lang):null;
    const exclude=this.parent||p.parent_id?field(basic,t(lang,"excludeProgress"),"input",{type:"checkbox"}):null;
    this.noteOptions=noteOptions;
    if(noteOptions)noteOptions.bind(exclude);
    else if(exclude)exclude.checked=!!p.pb_exclude_progress;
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
    if(progressTasks(p).length)timing.createEl("p",{cls:"pb-muted",text:t(lang,activeTasks(p).some(t=>t.pb_exclude_progress)?"countedAverage":"modalSubtaskAvgNote",{progress:displayProgress(p)})});
    // Leaving done in this form: restore the value from before it was ticked here, else restart planned at 0.
    let lastStatus=p.status,beforeDone=null;
    status.addEventListener("change",()=>{
      if(status.value==="done"&&lastStatus!=="done"){beforeDone=progress.value;progress.value="100";}
      else if(lastStatus==="done"&&status.value!=="done"){
        if(beforeDone!==null)progress.value=beforeDone;else if(status.value==="planned")progress.value="0";
      }
      lastStatus=status.value;
    });
    const desc=field(basic,t(lang,subtask?"fieldSubtaskDesc":"fieldProjectDesc"),"textarea",{rows:"4",maxlength:"1000"});
    desc.value=p.description;
    const start=field(timing,t(lang,"fieldStartDate"),"input",{type:"date"});
    start.value=p.pb_start_date;
    const due=field(timing,t(lang,"fieldDueDate"),"input",{type:"date"});
    due.value=p.pb_due_date;
    const template=templateArea?this.templateFields(templateArea,category,desc,start,due,lang):null;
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
    root.createEl("p",{cls:"pb-muted",text:t(lang,subtask?"managedSubtaskNoteNotice":"managedNoteNotice")});
    const panel=root.createDiv({cls:"pb-revision"});panel.hidden=true;
    const msg=root.createEl("p",{cls:"pb-error",attr:{role:"alert","aria-live":"polite"}});
    root.addClass("pb-has-footer");
    const actions=root.createDiv({cls:"pb-actions"});
    const cancel=actions.createEl("button",{text:t(lang,"cancel")});
    const save=actions.createEl("button",{text:t(lang,subtask?"saveSubtaskBtn":"saveProjectBtn"),cls:"mod-cta"});
    const controls={title,category,status,progress,description:desc,pb_start_date:start,pb_due_date:due,pb_priority:priority,pb_related_folder:folder};
    if(scheduleMode)controls.pb_schedule_mode=scheduleMode;
    const snapshot=record=>Object.fromEntries([...Object.keys(controls).map(key=>[key,key==="progress"?String(record[key]):record[key]]),["pb_exclude_progress",!!record.pb_exclude_progress],["pb_archived",record.pb_archived],["pb_related_notes",record.pb_related_notes.slice()]]);
    const readDraft=()=>Object.fromEntries([...Object.entries(controls).map(([key,el])=>[key,el.value]),["pb_exclude_progress",!!exclude?.checked],["pb_archived",!!archived.checked],["pb_related_notes",notePicker.get()]]);
    const recovery=this.expected?revisionControls({panel,lang,base:snapshot(this.expected),readDraft,readLatest:()=>this.store.latest(this.expected),snapshot,
      apply:(values,latest)=>{
        this.expected=latest;
        for(const [key,el] of Object.entries(controls))el.value=values[key];
        lastStatus=status.value;beforeDone=null;syncSchedule();
        if(exclude)exclude.checked=values.pb_exclude_progress;
        archived.checked=values.pb_archived;notePicker.set(values.pb_related_notes);checkFolder();folderResults.empty();
      },
      labels:{pb_exclude_progress:"excludeProgress",title:subtask?"fieldSubtaskTitle":"fieldProjectTitle",category:"fieldCategoryNew",status:"statusLabel",progress:"fieldProgressPct",description:subtask?"fieldSubtaskDesc":"fieldProjectDesc",pb_start_date:"fieldStartDate",pb_due_date:"fieldDueDate",pb_priority:"priorityLabel",pb_related_folder:"fieldRelatedFolder",pb_schedule_mode:"fieldScheduleMode",pb_archived:"fieldArchived",pb_related_notes:"fieldSearchNotes"},
      save,cancel,msg,alive:()=>!this.closed}):null;
    this._setChildLock=locked=>{
      if(this.closed)return;
      save.disabled=locked||this.busy||!!recovery?.blocked;
      cancel.disabled=locked||this.busy;
    };
    cancel.addEventListener("click",()=>this.close());
    save.addEventListener("click",async()=>{
      if(this.busy||this.closed||recovery?.blocked||(this.childModal&&!this.childModal.closed))return;
      msg.textContent="";
      try{
        if(!progress.value.trim())throw pbError("errProgressRequired");
        template?.validate();
        const data=normalize({title:title.value,category:category.value,status:status.value,progress:Number(progress.value),description:desc.value,pb_start_date:start.value,pb_due_date:due.value,pb_schedule_mode:scheduleMode?.value||"manual",pb_milestones:template?template.milestones():(this.expected||p).pb_milestones,pb_priority:priority.value,pb_archived:!!archived.checked,pb_related_notes:notePicker.get(),pb_related_folder:folder.value.trim()},subtask);
        if(exclude)data.pb_exclude_progress=!!exclude.checked;
        if(noteOptions)data.noteTemplate=noteOptions.get();
        this.busy=true; save.disabled=cancel.disabled=true;
        let message=t(lang,subtask?"subtaskSaved":"projectSaved");
        if(this.expected)await this.store.update(this.expected,data);
        else if(template){
          const r=await this.templates.createProject(data,template.tasks(),lang);
          if(r.error){
            message=r.remaining?.length
              ?t(lang,"projectSavedPartialRemaining",{count:r.count,total:r.total,message:errText(r.error,lang),remaining:r.remaining.join(t(lang,"listSep"))})
              :t(lang,"projectSavedPartial",{count:r.count,total:r.total,message:errText(r.error,lang)});
          }
          else if(r.total)message=t(lang,r.total===1?"projectSavedWithTasksOne":"projectSavedWithTasksOther",{n:r.total});
        }
        else await this.store.create(data,this.parent,lang);
        new Notice(message);
        if(!this.closed)this.close();
        this.onSaved();
      } catch(e){
        if(e?.pbKey==="errTemplateTaskNotesFailed")template?.refreshNotes?.();
        const text=errText(e,lang,subtask?"subtaskSaveFailed":"projectSaveFailed");
        if(!this.closed){if(!recovery?.failure(e))msg.textContent=text;}
        else new Notice(text);
      } finally {
        this.busy=false;
        const locked=!!(this.childModal&&!this.childModal.closed);
        if(!this.closed){save.disabled=locked||!!recovery?.blocked;cancel.disabled=locked;}
      }
    });
  }
  // Template picker for new projects. Nothing is written until the form is saved.
  templateFields(root,category,desc,start,due,lang="zh"){
    this.templates=new TemplateStore(this.store.app,this.store);
    const normKey=n=>n.normalize("NFC").toLowerCase();
    const tplKey=tpl=>!tpl?"":(tpl.path?"path:"+tpl.path:"builtin:"+tpl.id);
    let list=builtinTemplates(lang),tasks=[],marks=[],shown=null,applied={category:category.value,description:""};
    let recentNotes=[];
    const vault=this.store.app.vault;
    const newestTask=(a,b)=>a.created_at===b.created_at?(a.id<b.id?1:-1):(a.created_at<b.created_at?1:-1);
    this.store.list().then(({projects})=>{
      if(this.closed)return;
      const allTasks=(projects||[]).flatMap(p=>p.tasks).sort(newestTask);
      const files=allTasks.filter(tk=>tk.pb_note_template)
        .map(tk=>vault.getAbstractFileByPath(tk.pb_note_template)).filter(availableNote);
      recentNotes=[...new Set(files)].slice(0,10);
      for(const tk of tasks)tk.refreshRecentUI?.();
    }).catch(()=>{});
    // Retain scheduled controls themselves: partial native date input cannot
    // be reconstructed from .value, which is empty until the date is complete.
    const kept=new Map();
    // Track explicit edits (including clearing or re-entering the same date)
    // separately from day 1 calculated by the active template.
    let schedule=null,content=null,userStart=start.value,startRevision=0,newTplBtn=null,editTplBtn=null,setDaysBtn=null,infoText="",pendingListSync=false;
    const rememberStart=()=>{
      if(!incompleteDate(start)){userStart=start.value;startRevision++;}
    };
    const incompleteStart=t(lang,"daysInvalid",{name:t(lang,"modalTabTiming")+" · "+t(lang,"daysStart")});
    watchDate(start,()=>{
      rememberStart();
      if(late.textContent===incompleteStart&&!incompleteDate(start))late.textContent="";
      schedule?.editStart();
    });
    watchDate(due,()=>schedule?.refresh());
    const entries=()=>({
      off:tasks.map(x=>!x.box.checked),
      dates:marks.map(m=>m.date.value),
      notes:tasks.map(x=>({path:x.notePath||"",file:x.noteFile||null,overridden:!!x.noteOverridden}))
    });
    const attachTaskNoteRow=(container,task,initialPath="",initialFile=null,initialOverridden=false)=>{
      task.notePath=initialPath||"";
      task.noteFile=initialFile&&availableNote(initialFile)?initialFile:null;
      if(!task.noteFile&&task.notePath){
        const f=vault.getAbstractFileByPath(task.notePath);
        if(availableNote(f)&&f.path===task.notePath)task.noteFile=f;
      }else if(task.noteFile){
        task.notePath=task.noteFile.path;
      }
      task.noteOverridden=!!initialOverridden;
      const box=container.createDiv({cls:"pb-template-task-note"});
      const head=box.createDiv({cls:"pb-template-task-note-head"});
      const info=head.createDiv({cls:"pb-template-task-note-info"});
      const btns=head.createDiv({cls:"pb-template-task-note-actions"});
      const pickBtn=btns.createEl("button",{cls:"pb-template-note-pick-btn",attr:{type:"button"}});
      const clearBtn=btns.createEl("button",{cls:"pb-template-note-clear-btn",text:t(lang,"tplNoteClearBtn"),attr:{type:"button"}});
      const panel=box.createDiv({cls:"pb-template-note-panel"});
      panel.hidden=true;
      const panelBar=panel.createDiv({cls:"pb-template-note-panel-bar"});
      const noneBtn=panelBar.createEl("button",{text:t(lang,"noNoteTemplate"),attr:{type:"button"}});
      const closeBtn=panelBar.createEl("button",{text:t(lang,"tplNoteClosePickerBtn"),attr:{type:"button"}});
      const recentWrap=panel.createDiv({cls:"pb-template-note-recent"});
      const search=field(panel,t(lang,"fieldSearchNotes"),"input",{type:"search",placeholder:t(lang,"fieldSearchNotesPlaceholder")});
      const searchBox=panel.createDiv({cls:"pb-picker-box"});
      const results=searchBox.createDiv({cls:"pb-picker-results"});
      const resolveLiveFile=()=>{
        if(task.noteFile){
          if(availableNote(task.noteFile)&&vault.getAbstractFileByPath(task.noteFile.path)===task.noteFile){
            task.notePath=task.noteFile.path;
            return task.noteFile;
          }
          const byPath=task.notePath?vault.getAbstractFileByPath(task.notePath):null;
          if(availableNote(byPath)&&byPath.path===task.notePath){task.noteFile=byPath;return byPath;}
          task.noteFile=null;
          return null;
        }
        if(task.notePath){
          const byPath=vault.getAbstractFileByPath(task.notePath);
          if(availableNote(byPath)&&byPath.path===task.notePath){task.noteFile=byPath;return byPath;}
        }
        return null;
      };
      const chooseNote=(file,overridden=true)=>{
        task.noteFile=file&&availableNote(file)?file:null;
        task.notePath=task.noteFile?task.noteFile.path:"";
        task.noteOverridden=overridden;
        panel.hidden=true;
        refreshNoteUI();
        pickBtn.focus?.();
      };
      const renderRecent=()=>{
        recentWrap.empty();
        const avail=recentNotes.filter(f=>availableNote(f)&&vault.getAbstractFileByPath(f.path)===f);
        recentWrap.hidden=!avail.length;
        if(!avail.length)return;
        recentWrap.createEl("p",{cls:"pb-muted pb-template-note-recent-title",text:t(lang,"tplNoteRecentHeading")});
        const listDiv=recentWrap.createDiv({cls:"pb-picker-results"});
        for(const f of avail){
          const folder=batchNoteFolder(f.path);
          const b=listDiv.createEl("button",{cls:"pb-pick-item",attr:{type:"button",title:f.path}});
          const bi=b.createEl("span",{cls:"pb-pick-info"});
          bi.createEl("strong",{text:f.basename});
          if(folder)bi.createEl("small",{text:folder});
          b.addEventListener("click",()=>chooseNote(f,true));
        }
      };
      const renderSearch=()=>{
        results.empty();
        const q=search.value.trim().toLocaleLowerCase();
        const matches=vault.getMarkdownFiles().filter(f=>availableNote(f)&&f.path.toLocaleLowerCase().includes(q));
        if(matches.length>50)results.createEl("p",{cls:"pb-muted pb-picker-empty",text:t(lang,"narrowNotes")});
        if(!matches.length)results.createEl("p",{cls:"pb-muted pb-picker-empty",text:t(lang,"noMatchingNotes")});
        for(const f of matches.slice(0,50)){
          const folder=batchNoteFolder(f.path);
          const b=results.createEl("button",{cls:"pb-pick-item",attr:{type:"button",title:f.path}});
          const bi=b.createEl("span",{cls:"pb-pick-info"});
          bi.createEl("strong",{text:f.basename});
          if(folder)bi.createEl("small",{text:folder});
          b.addEventListener("click",()=>chooseNote(f,true));
        }
      };
      const refreshNoteUI=()=>{
        info.empty();
        const live=resolveLiveFile();
        if(!task.notePath){
          info.createEl("span",{cls:"pb-muted",text:t(lang,"tplNoteNoneSummary")});
          pickBtn.textContent=t(lang,"tplNotePickBtn");
          clearBtn.hidden=true;
        }else if(live){
          const wrap=info.createEl("span",{cls:"pb-note-label pb-template-note-chosen",attr:{title:live.path,"aria-label":t(lang,"tplNoteLabelPrefix")+live.path}});
          wrap.createEl("span",{cls:"pb-muted",text:t(lang,"tplNoteLabelPrefix")});
          wrap.createEl("strong",{text:batchNoteBaseName(live.path)});
          const folder=batchNoteFolder(live.path);
          if(folder)wrap.createEl("small",{text:folder});
          pickBtn.textContent=t(lang,"tplNoteChangeBtn");
          clearBtn.hidden=false;
        }else{
          info.createEl("span",{cls:task.box.checked?"pb-error":"pb-muted",text:t(lang,"tplNoteMissingSummary",{path:task.notePath})});
          pickBtn.textContent=t(lang,"tplNoteChangeBtn");
          clearBtn.hidden=false;
        }
        pickBtn.setAttribute("aria-label",task.name+" · "+pickBtn.textContent);
        clearBtn.setAttribute("aria-label",task.name+" · "+t(lang,"tplNoteClearBtn"));
      };
      search.addEventListener("input",renderSearch);
      pickBtn.addEventListener("click",()=>{
        panel.hidden=!panel.hidden;
        if(!panel.hidden){renderRecent();renderSearch();search.focus?.();}
      });
      clearBtn.addEventListener("click",()=>chooseNote(null,true));
      noneBtn.addEventListener("click",()=>chooseNote(null,true));
      closeBtn.addEventListener("click",()=>{panel.hidden=true;pickBtn.focus?.();});
      task.box.addEventListener("change",refreshNoteUI);
      task.refreshNoteUI=refreshNoteUI;
      task.refreshRecentUI=()=>{if(!panel.hidden)renderRecent();};
      task.notePickBtn=pickBtn;
      task.noteClearBtn=clearBtn;
      task.notePanel=panel;
      task.noteSearch=search;
      task.noteResults=results;
      task.chooseNote=chooseNote;
      refreshNoteUI();
    };
    const syncAllTaskNotes=()=>{
      if(this.closed)return;
      const syncList=arr=>{
        for(const tk of arr||[]){
          if(tk.noteFile){
            if(availableNote(tk.noteFile)&&vault.getAbstractFileByPath(tk.noteFile.path)===tk.noteFile){
              tk.notePath=tk.noteFile.path;
            }else if(!availableNote(tk.noteFile)){
              tk.noteFile=null;
            }
          }
          tk.refreshNoteUI?.();
        }
      };
      syncList(tasks);
      for(const val of kept.values()){
        if(val?.tasks)syncList(val.tasks);
        else if(val?.notes){
          for(const n of val.notes){
            if(n.file){
              if(availableNote(n.file)&&vault.getAbstractFileByPath(n.file.path)===n.file)n.path=n.file.path;
              else if(!availableNote(n.file))n.file=null;
            }
          }
        }
      }
    };
    this._tplVaultRefs=[];
    if(vault.offref&&typeof vault.on==="function"){
      this._tplVaultRefs.push(vault.on("rename",syncAllTaskNotes));
      this._tplVaultRefs.push(vault.on("delete",syncAllTaskNotes));
    }
    const select=field(root,t(lang,"fieldTemplate"),"select"),actionBar=root.createDiv({cls:"pb-template-actions"}),detail=root.createDiv({cls:"pb-template-detail"}),late=root.createEl("p",{cls:"pb-muted"}),note=root.createEl("p",{cls:"pb-muted"});
    const setTemplateControlsDisabled=locked=>{
      select.disabled=locked;
      if(newTplBtn)newTplBtn.disabled=locked;
      if(editTplBtn)editTplBtn.disabled=locked;
      if(setDaysBtn)setDaysBtn.disabled=locked;
    };
    const renderActionBar=tpl=>{
      actionBar.empty();
      const locked=!!(this.childModal&&!this.childModal.closed);
      newTplBtn=actionBar.createEl("button",{cls:"pb-template-new-btn",text:t(lang,"newTemplateBtn"),attr:{type:"button"}});
      newTplBtn.disabled=locked;
      newTplBtn.addEventListener("click",()=>openTemplateEditor("create",null,shown));
      if(tpl){
        editTplBtn=actionBar.createEl("button",{cls:"pb-template-edit-btn",text:t(lang,"editTemplateBtn"),attr:{type:"button"}});
        editTplBtn.disabled=locked;
        editTplBtn.addEventListener("click",()=>openTemplateEditor("edit",tpl,null));
        const hasItems=tpl.tasks.length>0||tpl.milestones.length>0;
        if(hasItems){
          setDaysBtn=actionBar.createEl("button",{cls:"pb-template-days-btn",text:t(lang,"setTemplateDaysBtn"),attr:{type:"button"}});
          setDaysBtn.disabled=locked;
          setDaysBtn.addEventListener("click",()=>openDaysEditor(tpl));
        }else setDaysBtn=null;
      }else{editTplBtn=null;setDaysBtn=null;}
    };
    const findIncompleteDate=()=>{
      if(schedule)return schedule.incompleteField();
      const timing=t(lang,"modalTabTiming");
      if(incompleteDate(start))return {el:start,name:timing+" · "+t(lang,"daysStart")};
      if(incompleteDate(due))return {el:due,name:timing+" · "+t(lang,"daysDue")};
      for(const row of marks)if(incompleteDate(row.date))return {el:row.date,name:t(lang,"daysMark")+" · "+row.name};
      return null;
    };
    const renderHeaderBar=(tpl,noticeText="")=>{
      for(const issue of tpl.issues||[]){
        detail.createEl("p",{cls:"pb-error",text:issue.key+" · "+issue.value+" — "+t(lang,issue.reason)});
      }
      const hasItems=tpl.tasks.length>0||tpl.milestones.length>0;
      if(tpl.issues?.length&&hasItems){
        detail.createEl("p",{cls:"pb-muted pb-template-issues-hint",text:t(lang,"templateIssuesFixHint")});
      }
      const infoEl=detail.createEl("p",{cls:"pb-muted pb-template-info",text:noticeText});
      infoEl.hidden=!noticeText;
      return infoEl;
    };
    const buildSaveCopyButton=tpl=>{
      const copy=detail.createEl("button",{text:t(lang,"saveTemplateCopyBtn"),attr:{type:"button"}});
      copy.addEventListener("click",async()=>{
        if(this.closed||(this.childModal&&!this.childModal.closed))return;
        if(copy.hidden){new Notice(t(lang,"errTemplateExists",{path:TEMPLATE_FOLDER+"/"+safeName(tpl.name,lang)+".md"}));return;}
        if(copy.disabled)return;
        copy.disabled=true;
        try{const path=await this.templates.saveCopy(tpl,lang);new Notice(t(lang,"templateSavedNotice",{path}));copy.hidden=true;detail.createEl("p",{cls:"pb-muted",text:t(lang,"templateSavedLocation",{path})});}
        catch(e){copy.disabled=false;new Notice(errText(e,lang,"templateSaveFailed"));}
      });
    };
    const mapOldToNew=(oldRows,nextEntries,originalNames)=>{
      // Match occurrences before applying edits, so deleting or moving a twin
      // never shifts the surviving rows. Changed counts are ambiguous.
      const mapped=oldRows.map(()=>null);
      const indices=new Map();
      oldRows.forEach((row,i)=>{
        if(!indices.has(row.name))indices.set(row.name,[]);
        indices.get(row.name).push(i);
      });
      nextEntries.forEach((entry,j)=>{
        const {originName,originIndex}=entry;
        const matches=indices.get(originName);
        if(!matches)return;
        const origins=originalNames.map((n,i)=>n===originName?i:-1).filter(i=>i>=0);
        if(origins.length!==matches.length)return;
        const occurrence=origins.indexOf(originIndex);
        if(occurrence>=0)mapped[matches[occurrence]]={index:j,name:entry.name};
      });
      return mapped;
    };
    const refreshTemplateList=async savedTpl=>{
      try{
        const r=await this.templates.list(lang);
        if(this.closed)return false;
        note.textContent=r.warnings.length?t(lang,r.warnings.length===1?"templateSkippedOne":"templateSkippedOther",{n:r.warnings.length,names:r.warnings.map(p=>p.split("/").pop()).join(t(lang,"listSep"))}):"";
        list=r.templates.map(x=>x.path===savedTpl.path?savedTpl:x);
        if(!list.some(x=>x.path===savedTpl.path))list.push(savedTpl);
      }catch(_){
        const k=normKey(savedTpl.name);
        list=list.filter(x=>x.path!==savedTpl.path&&!(x.aliases&&x.aliases.some(a=>normKey(a)===k)));
        list.push(savedTpl);
      }
      pendingListSync=false;
      return true;
    };
    const inactiveReplacement=name=>list.find(x=>x!==shown&&!x.path&&x.aliases?.some(a=>normKey(a)===normKey(name))&&kept.has(tplKey(x)));
    const replacementState=(oldTpl,nextTpl)=>{
      const old=kept.get(tplKey(oldTpl));
      const oldTasks=old.schedule?old.tasks:oldTpl.tasks.map((name,i)=>({
        name,box:{checked:!old.off[i]},
        notePath:old.notes?.[i]?.path||"",noteFile:old.notes?.[i]?.file||null,noteOverridden:!!old.notes?.[i]?.overridden
      }));
      const oldMarks=old.schedule?old.marks:oldTpl.milestones.map((name,i)=>({name,date:{value:old.dates[i]||""}}));
      // The editor's source was a different template. Match only exact
      // names with equal occurrence counts, never its unrelated row IDs.
      const matches=(original,next)=>next.map((name,i)=>{
        const indices=original.map((n,j)=>n===name?j:-1).filter(j=>j>=0);
        const peers=next.map((n,j)=>n===name?j:-1).filter(j=>j>=0);
        return {name,originName:name,originIndex:indices.length===peers.length?indices[peers.indexOf(i)]:-1};
      });
      return {tasks:oldTasks,marks:oldMarks,schedule:old.schedule,
        snapshot:old.schedule?{...old.schedule.snapshot(),startValue:old.start}:null,
        itemMap:{tasks:matches(oldTpl.tasks,nextTpl.tasks),milestones:matches(oldTpl.milestones,nextTpl.milestones),
          originalTasks:oldTpl.tasks,originalMilestones:oldTpl.milestones}};
    };
    const lostCheckboxes=(rows,mapping,originalNames)=>rows.filter((row,i)=>!row.box.checked&&!mapping[i]&&originalNames.filter(n=>n===row.name).length!==rows.filter(r=>r.name===row.name).length).map(row=>row.name);
    const applyCreatedTemplate=async savedTpl=>{
      if(!await refreshTemplateList(savedTpl))return;
      kept.delete(tplKey(savedTpl));
      fill();
      select.value=savedTpl.name;
      show();
    };
    const applySavedTemplate=async(oldTpl,savedTpl,itemMap=null,updateMeta=false,retained=null)=>{
      const oldTasks=retained?.tasks||tasks,oldMarks=retained?.marks||marks,oldSchedule=retained?retained.schedule:schedule;
      const checkedByName=new Map(),noteByName=new Map();
      for(const row of oldTasks){
        if(!checkedByName.has(row.name))checkedByName.set(row.name,[]);
        checkedByName.get(row.name).push(!!row.box.checked);
        if(!noteByName.has(row.name))noteByName.set(row.name,[]);
        noteByName.get(row.name).push(row);
      }
      const wasTimed=!!oldSchedule;
      const untimedMarkDates=new Map();
      for(const m of oldMarks){
        if(!untimedMarkDates.has(m.name))untimedMarkDates.set(m.name,[]);
        untimedMarkDates.get(m.name).push({value:m.date.value,manual:!!m.date.value});
      }
      const rawPrevState=retained?.snapshot||(oldSchedule?oldSchedule.snapshot():{
        mode:"forward",anchorValue:retained?userStart:start.value,sourceInfo:{kind:"start"},startManual:false,startValue:retained?userStart:start.value,
        taskDates:new Map(),markDates:untimedMarkDates
      });
      let checkedByIdx=null,oldNoteRowByIdx=null,prevState=rawPrevState,unmatchedChecks=[];
      if(itemMap){
        const taskMap=mapOldToNew(oldTasks,itemMap.tasks,itemMap.originalTasks);
        const markMap=mapOldToNew(oldMarks,itemMap.milestones,itemMap.originalMilestones);
        checkedByIdx=new Array(savedTpl.tasks.length).fill(true);
        oldNoteRowByIdx=new Array(savedTpl.tasks.length).fill(null);
        unmatchedChecks=lostCheckboxes(oldTasks,taskMap,itemMap.originalTasks);
        oldTasks.forEach((row,i)=>{
          const m=taskMap[i];
          if(m){
            checkedByIdx[m.index]=!!row.box.checked;
            oldNoteRowByIdx[m.index]=row;
          }
        });
        const newTaskDates=new Map();
        oldTasks.forEach((row,i)=>{
          const m=taskMap[i];
          if(m&&rawPrevState.taskDates.has(row.name))newTaskDates.set(m.name,rawPrevState.taskDates.get(row.name));
        });
        const newMarkByIdx=new Array(savedTpl.milestones.length).fill(null);
        const occMap=new Map();
        oldMarks.forEach((row,i)=>{
          const occ=occMap.get(row.name)||0;
          occMap.set(row.name,occ+1);
          const m=markMap[i];
          if(m)newMarkByIdx[m.index]=rawPrevState.markDates.get(row.name)?.[occ]||{value:"",manual:false};
        });
        const newMarkDates=new Map();
        savedTpl.milestones.forEach((name,j)=>{
          if(!newMarkDates.has(name))newMarkDates.set(name,[]);
          newMarkDates.get(name).push(newMarkByIdx[j]||{value:"",manual:false});
        });
        let newSourceInfo=rawPrevState.sourceInfo;
        if(rawPrevState.mode==="backward"){
          const src=rawPrevState.sourceInfo;
          let mappedSrc=null;
          if(src.kind==="task"){
            const oi=oldTasks.findIndex(r=>r.name===src.name);
            if(oi>=0)mappedSrc=taskMap[oi];
          }else{
            const oi=oldMarks.findIndex(r=>r.name===src.name);
            if(oi>=0)mappedSrc=markMap[oi];
          }
          newSourceInfo=mappedSrc?{kind:src.kind,name:mappedSrc.name}:{kind:src.kind,name:src.name,deleted:true};
        }
        prevState={...rawPrevState,anchorValue:newSourceInfo.deleted?"":rawPrevState.anchorValue,sourceInfo:newSourceInfo,taskDates:newTaskDates,markDates:newMarkDates};
      }
      if(!await refreshTemplateList(savedTpl))return;
      if(retained&&shown){
        if(schedule)kept.set(tplKey(shown),{schedule,content,tasks,marks,start:start.value,startRevision,infoText});
        else kept.set(tplKey(shown),entries());
        start.value=userStart;
      }
      kept.delete(tplKey(oldTpl));
      kept.delete(tplKey(savedTpl));
      fill();
      select.value=savedTpl.name;
      shown=savedTpl;schedule=null;content=null;tasks=[];marks=[];detail.empty();late.textContent="";infoText="";
      renderActionBar(savedTpl);
      if(updateMeta){
        if(category.value===applied.category){category.value=savedTpl.category;applied.category=category.value;}
        if(desc.value===applied.description){desc.value=savedTpl.description;applied.description=desc.value;}
      }
      const isTimed=!!(savedTpl.taskDays?.size||savedTpl.milestoneDays?.size);
      const nextChecked=(name,idx)=>{
        if(checkedByIdx)return checkedByIdx[idx];
        const q=checkedByName.get(name);return q&&q.length?q.shift():true;
      };
      const nextNoteSpec=(name,idx)=>{
        const row=oldNoteRowByIdx?oldNoteRowByIdx[idx]:noteByName.get(name)?.shift();
        const path=savedTpl.taskNotes?.get(name)||"";
        // Compare saved assignments by row identity. A live TFile can already have a new path.
        if(row&&(row.noteOverridden||(oldTpl.taskNotes?.get(row.name)||"")===path)){
          return {path:row.notePath||"",file:row.noteFile||null,overridden:!!row.noteOverridden};
        }
        return {path,file:null,overridden:false};
      };
      const infoEl=renderHeaderBar(savedTpl,"");
      if(isTimed){
        content=detail.createDiv({cls:"pb-template-schedule"});
        const controls=content.createDiv();
        if(savedTpl.tasks.length)content.createEl("p",{cls:"pb-template-label",text:t(lang,"templateTasksLabel")});
        savedTpl.tasks.forEach((name,idx)=>{
          const row=content.createEl("label",{cls:"pb-template-task"}),box=row.createEl("input",{attr:{type:"checkbox"}});box.checked=nextChecked(name,idx);
          row.createEl("span",{text:name});
          const task={name,box};
          if(savedTpl.taskDays?.has(name)){
            const dates=content.createDiv({cls:"pb-template-dates"});
            task.start=field(dates,t(lang,"daysStart"),"input",{type:"date","aria-label":name+" · "+t(lang,"daysStart")});
            task.due=field(dates,t(lang,"daysDue"),"input",{type:"date","aria-label":name+" · "+t(lang,"daysDue")});
          }
          const ns=nextNoteSpec(name,idx);
          attachTaskNoteRow(content,task,ns.path,ns.file,ns.overridden);
          tasks.push(task);
        });
        if(savedTpl.milestones.length)content.createEl("p",{cls:"pb-template-label",text:t(lang,"templateMilestonesLabel")});
        for(const name of savedTpl.milestones){const date=field(content,name,"input",{type:"date"});marks.push({name,date});}
        schedule=templateSchedule(controls,savedTpl,tasks,marks,start,due,lang,rememberStart,prevState);
        if(schedule.targetFallback){infoText=schedule.targetFallback;infoEl.textContent=infoText;infoEl.hidden=false;}
        if(savedTpl.path)content.createEl("p",{cls:"pb-muted",text:t(lang,"templateLocation",{path:savedTpl.path})});
      }else{
        if(wasTimed)start.value=userStart;
        content=detail;
        if(savedTpl.tasks.length)content.createEl("p",{cls:"pb-template-label",text:t(lang,"templateTasksLabel")});
        savedTpl.tasks.forEach((name,idx)=>{
          const row=content.createEl("label",{cls:"pb-template-task"}),box=row.createEl("input",{attr:{type:"checkbox"}});box.checked=nextChecked(name,idx);
          row.createEl("span",{text:name});
          const task={name,box};
          const ns=nextNoteSpec(name,idx);
          attachTaskNoteRow(content,task,ns.path,ns.file,ns.overridden);
          tasks.push(task);
        });
        if(savedTpl.milestones.length)content.createEl("p",{cls:"pb-template-label",text:t(lang,"templateMilestonesLabel")});
        const markQueues=new Map();
        for(const [k,arr] of prevState.markDates.entries())markQueues.set(k,[...arr]);
        for(const name of savedTpl.milestones){
          const date=field(content,name,"input",{type:"date"});
          const q=markQueues.get(name),prevM=q&&q.length?q.shift():null;
          date.value=prevM?.manual?prevM.value:(prevState.mode==="backward"&&!prevState.sourceInfo.deleted&&prevState.sourceInfo.kind==="milestone"&&prevState.sourceInfo.name===name?prevState.anchorValue:"");
          marks.push({name,date});
        }
        if(savedTpl.path)content.createEl("p",{cls:"pb-muted",text:t(lang,"templateLocation",{path:savedTpl.path})});
      }
      if(unmatchedChecks.length)new Notice(t(lang,"tplLostChecksNotice",{items:[...new Set(unmatchedChecks)].join("\n")}));
    };
    const currentTasks=()=>tasks,currentMarks=()=>marks,currentSchedule=()=>schedule;
    const buildLostManualDatesChecker=(nextTpl,itemMap=null,retained=null)=>{
      const tasks=retained?.tasks||currentTasks(),marks=retained?.marks||currentMarks(),schedule=retained?retained.schedule:currentSchedule();
      const nextTaskDays=nextTpl.taskDays,nextMarkDays=nextTpl.milestoneDays,nextMilestones=nextTpl.milestones||[];
      const lost=[];
      if(!itemMap){
        const nextMarkCounts=new Map();
        for(const name of nextMilestones)nextMarkCounts.set(name,(nextMarkCounts.get(name)||0)+1);
        if(!schedule){
          for(const row of marks){
            const left=nextMarkCounts.get(row.name)||0;
            if(left>0){nextMarkCounts.set(row.name,left-1);continue;}
            if(row.date.value)lost.push(t(lang,"daysMark")+" · "+row.name+" ("+row.date.value+")");
          }
          return lost;
        }
        const snap=retained?.snapshot||schedule.snapshot(),nextTimed=nextTaskDays.size>0||nextMarkDays.size>0;
        for(const row of tasks){
          if(!row.due||nextTaskDays.has(row.name))continue;
          const td=snap.taskDates.get(row.name);
          if(td?.start.manual&&td.start.value)lost.push(t(lang,"daysTask")+" · "+row.name+" · "+t(lang,"daysStart")+" ("+td.start.value+")");
          if(td?.due.manual&&td.due.value)lost.push(t(lang,"daysTask")+" · "+row.name+" · "+t(lang,"daysDue")+" ("+td.due.value+")");
        }
        const markIdx=new Map();
        for(const row of marks){
          const idx=markIdx.get(row.name)||0;
          markIdx.set(row.name,idx+1);
          const left=nextMarkCounts.get(row.name)||0;
          if(left>0){nextMarkCounts.set(row.name,left-1);continue;}
          const entry=snap.markDates.get(row.name)?.[idx];
          if(entry?.manual&&entry.value)lost.push(t(lang,"daysMark")+" · "+row.name+" ("+entry.value+")");
        }
        if(snap.mode==="backward"&&snap.anchorValue){
          const src=snap.sourceInfo;
          const srcHasDays=src.kind==="task"?nextTaskDays.has(src.name):nextMarkDays.has(src.name);
          const srcMarkSurvives=src.kind==="milestone"&&nextMilestones.includes(src.name);
          let anchorLost=false;
          if(!nextTimed){
            anchorLost=!srcMarkSurvives;
          }else if(!srcHasDays){
            const nextOpts=[];
            for(const name of nextMilestones){
              const d=nextMarkDays.get(name);
              if(d)nextOpts.push({kind:"milestone",name,day:d.end});
            }
            for(const name of nextTpl.tasks||[]){
              const d=nextTaskDays.get(name);
              if(d)nextOpts.push({kind:"task",name,day:d.end});
            }
            let latestOpt=nextOpts[0]||null;
            for(const o of nextOpts)if(o.day>latestOpt.day)latestOpt=o;
            let hasManualTarget=false;
            if(latestOpt){
              if(latestOpt.kind==="task"){
                const td=snap.taskDates.get(latestOpt.name);
                hasManualTarget=!!(td?.due.manual&&td.due.value);
              }else{
                const entry=snap.markDates.get(latestOpt.name)?.[0];
                hasManualTarget=!!(entry?.manual&&entry.value);
              }
            }
            anchorLost=hasManualTarget&&!srcMarkSurvives;
          }
          if(anchorLost){
            const kindLabel=t(lang,src.kind==="task"?"daysTask":"daysMark");
            const prefix=src.kind==="task"?kindLabel+" · "+src.name+" · "+t(lang,"daysDue")+" (":kindLabel+" · "+src.name+" (";
            if(!lost.some(x=>x.startsWith(prefix)))lost.push(kindLabel+" · "+src.name+" · "+t(lang,"daysDeadline")+" ("+snap.anchorValue+")");
          }
        }
        return lost;
      }

      const taskMap=mapOldToNew(tasks,itemMap.tasks,itemMap.originalTasks);
      const markMap=mapOldToNew(marks,itemMap.milestones,itemMap.originalMilestones);
      if(!schedule){
        marks.forEach((row,i)=>{
          if(!markMap[i]&&row.date.value)lost.push(t(lang,"daysMark")+" · "+row.name+" ("+row.date.value+")");
        });
        return lost;
      }
      const snap=retained?.snapshot||schedule.snapshot(),nextTimed=nextTaskDays.size>0||nextMarkDays.size>0;
      tasks.forEach((row,i)=>{
        if(!row.due)return;
        const m=taskMap[i];
        if(m&&nextTaskDays.has(m.name))return;
        const td=snap.taskDates.get(row.name);
        if(td?.start.manual&&td.start.value)lost.push(t(lang,"daysTask")+" · "+row.name+" · "+t(lang,"daysStart")+" ("+td.start.value+")");
        if(td?.due.manual&&td.due.value)lost.push(t(lang,"daysTask")+" · "+row.name+" · "+t(lang,"daysDue")+" ("+td.due.value+")");
      });
      const markOcc=new Map();
      const newToOldMark=new Map();
      marks.forEach((row,i)=>{
        const occ=markOcc.get(row.name)||0;
        markOcc.set(row.name,occ+1);
        const m=markMap[i];
        if(m){
          if(!newToOldMark.has(m.name))newToOldMark.set(m.name,{oldName:row.name,occ});
          return;
        }
        const entry=snap.markDates.get(row.name)?.[occ];
        if(entry?.manual&&entry.value)lost.push(t(lang,"daysMark")+" · "+row.name+" ("+entry.value+")");
      });
      const newToOldTask=new Map();
      tasks.forEach((row,i)=>{const m=taskMap[i];if(m&&!newToOldTask.has(m.name))newToOldTask.set(m.name,row.name);});
      if(snap.mode==="backward"&&snap.anchorValue){
        const src=snap.sourceInfo;
        let mappedSrc=null;
        if(src.kind==="task"){
          const oi=tasks.findIndex(r=>r.name===src.name);
          if(oi>=0)mappedSrc=taskMap[oi];
        }else{
          const oi=marks.findIndex(r=>r.name===src.name);
          if(oi>=0)mappedSrc=markMap[oi];
        }
        const srcSurvives=!!mappedSrc;
        const srcHasDays=srcSurvives&&(src.kind==="task"?nextTaskDays.has(mappedSrc.name):nextMarkDays.has(mappedSrc.name));
        const srcMarkSurvives=src.kind==="milestone"&&srcSurvives;
        let anchorLost=false;
        if(!srcSurvives){
          anchorLost=true;
        }else if(!nextTimed){
          anchorLost=!srcMarkSurvives;
        }else if(!srcHasDays){
          const nextOpts=[];
          for(const name of nextMilestones){
            const d=nextMarkDays.get(name);
            if(d)nextOpts.push({kind:"milestone",name,day:d.end});
          }
          for(const name of nextTpl.tasks||[]){
            const d=nextTaskDays.get(name);
            if(d)nextOpts.push({kind:"task",name,day:d.end});
          }
          let latestOpt=nextOpts[0]||null;
          for(const o of nextOpts)if(o.day>latestOpt.day)latestOpt=o;
          let hasManualTarget=false;
          if(latestOpt){
            if(latestOpt.kind==="task"){
              const origName=newToOldTask.get(latestOpt.name);
              const td=origName!==undefined?snap.taskDates.get(origName):null;
              hasManualTarget=!!(td?.due.manual&&td.due.value);
            }else{
              const orig=newToOldMark.get(latestOpt.name);
              const entry=orig?snap.markDates.get(orig.oldName)?.[orig.occ]:null;
              hasManualTarget=!!(entry?.manual&&entry.value);
            }
          }
          anchorLost=hasManualTarget&&!srcMarkSurvives;
        }
        if(anchorLost){
          const kindLabel=t(lang,src.kind==="task"?"daysTask":"daysMark");
          const prefix=src.kind==="task"?kindLabel+" · "+src.name+" · "+t(lang,"daysDue")+" (":kindLabel+" · "+src.name+" (";
          if(!lost.some(x=>x.startsWith(prefix)))lost.push(kindLabel+" · "+src.name+" · "+t(lang,"daysDeadline")+" ("+snap.anchorValue+")");
        }
      }
      return lost;
    };
    const openDaysEditor=tpl=>{
      if(this.closed||this.busy||(this.childModal&&!this.childModal.closed))return;
      const bad=findIncompleteDate();
      if(bad){
        late.textContent=t(lang,"daysIncompleteBeforeEdit",{name:bad.name});
        bad.el.focus?.();
        return;
      }
      late.textContent="";
      const dm=new TemplateDaysModal(this.app,this.store,this.templates,tpl,lang,{
        getLostManualDates:nextTpl=>buildLostManualDatesChecker(nextTpl,null),
        onSaved:async result=>{await applySavedTemplate(tpl,result.tpl,null,false);},
        onClosed:()=>{
          if(this.childModal===dm)this.childModal=null;
          this._setChildLock?.(false);
          setTemplateControlsDisabled(false);
          if(!this.closed&&pendingListSync)applyLoadedTemplates();
          if(!this.closed)(setDaysBtn||select)?.focus?.();
        }
      });
      this.childModal=dm;
      this._setChildLock?.(true);
      setTemplateControlsDisabled(true);
      dm.open();
    };
    const openTemplateEditor=(mode,tpl,sourceTpl)=>{
      if(this.closed||this.busy||(this.childModal&&!this.childModal.closed))return;
      const bad=findIncompleteDate();
      if(bad){
        late.textContent=t(lang,"tplIncompleteBeforeEdit",{name:bad.name});
        bad.el.focus?.();
        return;
      }
      late.textContent="";
      const replacesSource=name=>mode==="create"&&sourceTpl?.aliases?.some(a=>normKey(a)===normKey(name));
      const em=new TemplateEditorModal(this.app,this.store,this.templates,{
        mode,tpl,sourceTpl,lang,
        getLostManualDates:(nextTpl,itemMap)=>{
          if(mode==="edit"||replacesSource(nextTpl.name))return buildLostManualDatesChecker(nextTpl,itemMap);
          const old=inactiveReplacement(nextTpl.name);
          if(!old)return [];
          const state=replacementState(old,nextTpl);
          return buildLostManualDatesChecker(nextTpl,state.itemMap,state);
        },
        getLostChecks:nextTpl=>{
          const old=mode==="create"&&inactiveReplacement(nextTpl.name);
          if(!old)return [];
          const state=replacementState(old,nextTpl),mapping=mapOldToNew(state.tasks,state.itemMap.tasks,state.itemMap.originalTasks);
          return [...new Set(state.tasks.filter((row,i)=>!row.box.checked&&!mapping[i]).map(row=>row.name))];
        },
        onSaved:async result=>{
          if(result.mode==="create"&&!replacesSource(result.tpl.name)){
            const old=inactiveReplacement(result.tpl.name);
            if(old){
              const state=replacementState(old,result.tpl);
              await applySavedTemplate(old,result.tpl,state.itemMap,true,state);
            }else await applyCreatedTemplate(result.tpl);
          }else await applySavedTemplate(tpl||sourceTpl,result.tpl,result.itemMap,true);
        },
        onClosed:()=>{
          if(this.childModal===em)this.childModal=null;
          this._setChildLock?.(false);
          setTemplateControlsDisabled(false);
          if(!this.closed&&pendingListSync)applyLoadedTemplates();
          if(!this.closed)(mode==="edit"?(editTplBtn||newTplBtn||select):(newTplBtn||select))?.focus?.();
        }
      });
      this.childModal=em;
      this._setChildLock?.(true);
      setTemplateControlsDisabled(true);
      em.open();
    };
    const show=()=>{
      const tpl=list.find(x=>x.name===select.value)||null;
      if((schedule||kept.get(tplKey(tpl))?.schedule)&&incompleteDate(start)){
        select.value=shown?.name||"";
        late.textContent=incompleteStart;
        return;
      }
      if(schedule){
        kept.set(tplKey(shown),{schedule,content,tasks,marks,start:start.value,startRevision,infoText});
        start.value=userStart;
      }else{
        if(start.value!==userStart)rememberStart();
        if(shown)kept.set(tplKey(shown),entries());
      }
      schedule=null;infoText="";
      detail.empty();late.textContent="";tasks=[];marks=[];
      shown=tpl;
      renderActionBar(tpl);
      const old=kept.get(tplKey(tpl));
      // Replace only what a template filled in, never what the user typed.
      if(category.value===applied.category){category.value=tpl?tpl.category:this.initialCategory;applied.category=category.value;}
      if(desc.value===applied.description){desc.value=tpl?tpl.description:"";applied.description=desc.value;}
      if(!tpl)return;
      if(old?.schedule){
        infoText=old.infoText||"";
        renderHeaderBar(tpl,infoText);
        ({tasks,marks,content,schedule}=old);
        detail.appendChild(content);
        schedule.resume(old.start,startRevision!==old.startRevision);
        return;
      }
      const timed=tpl.taskDays?.size||tpl.milestoneDays?.size;
      renderHeaderBar(tpl,"");
      content=timed?detail.createDiv({cls:"pb-template-schedule"}):detail;
      const controls=timed?content.createDiv():null;
      if(tpl.tasks.length)content.createEl("p",{cls:"pb-template-label",text:t(lang,"templateTasksLabel")});
      for(const name of tpl.tasks){
        const idx=tasks.length;
        const row=content.createEl("label",{cls:"pb-template-task"}),box=row.createEl("input",{attr:{type:"checkbox"}});box.checked=!old?.off[idx];
        row.createEl("span",{text:name});
        const task={name,box};
        if(tpl.taskDays?.has(name)){
          const dates=content.createDiv({cls:"pb-template-dates"});
          task.start=field(dates,t(lang,"daysStart"),"input",{type:"date","aria-label":name+" · "+t(lang,"daysStart")});
          task.due=field(dates,t(lang,"daysDue"),"input",{type:"date","aria-label":name+" · "+t(lang,"daysDue")});
        }
        const savedNote=old?.notes?.[idx];
        attachTaskNoteRow(content,task,savedNote?savedNote.path:(tpl.taskNotes?.get(name)||""),savedNote?savedNote.file:null,!!savedNote?.overridden);
        tasks.push(task);
      }
      if(tpl.milestones.length)content.createEl("p",{cls:"pb-template-label",text:t(lang,"templateMilestonesLabel")});
      for(const name of tpl.milestones){const date=field(content,name,"input",{type:"date"});date.value=old?.dates[marks.length]||"";marks.push({name,date});}
      if(timed)schedule=templateSchedule(controls,tpl,tasks,marks,start,due,lang,rememberStart);
      if(tpl.path)content.createEl("p",{cls:"pb-muted",text:t(lang,"templateLocation",{path:tpl.path})});
      else buildSaveCopyButton(tpl);
    };
    const fill=()=>{const current=select.value;select.empty();addOption(select,"",t(lang,"optNoTemplate"));for(const tpl of list)addOption(select,tpl.name,tpl.name);select.value=list.some(x=>x.name===current)?current:"";};
    const applyLoadedTemplates=()=>{
      pendingListSync=false;
      fill();
      // The user picked a built-in one before their own note of the same name (in either language) was read.
      if(shown&&!list.includes(shown)){
        const sameBuiltin=!shown.path&&list.find(x=>!x.path&&x.id===shown.id);
        if(sameBuiltin){
          shown=sameBuiltin;
          select.value=sameBuiltin.name;
          renderActionBar(sameBuiltin);
          return;
        }
        const now=entries();
        if(now.off.some(Boolean)||now.dates.some(Boolean)||now.notes?.some(n=>n.overridden)||marks.some(m=>m.date.validity?.badInput))late.textContent=t(lang,"templateLateOwned",{name:shown.name});
        else{
          const ownMatch=list.find(x=>x.path&&shown.aliases?.some(a=>normKey(a)===normKey(x.name)));
          if(ownMatch)select.value=ownMatch.name;
          shown=null;show();
        }
      }
    };
    this.initialCategory=category.value;fill();select.value="";renderActionBar(null);
    select.addEventListener("change",show);
    this.templatesReady=this.templates.list(lang).then(r=>{
      if(this.closed)return;
      if(r.warnings.length)note.textContent=t(lang,r.warnings.length===1?"templateSkippedOne":"templateSkippedOther",{n:r.warnings.length,names:r.warnings.map(p=>p.split("/").pop()).join(t(lang,"listSep"))});
      list=r.templates;
      if(this.childModal&&!this.childModal.closed){pendingListSync=true;return;}
      applyLoadedTemplates();
    }).catch(e=>{if(!this.closed)note.textContent=t(lang,"templateLoadFailed",{message:errText(e,lang)});});
    return {
      validate:()=>schedule?.validate(),
      refreshNotes:syncAllTaskNotes,
      tasks:()=>tasks.filter(x=>x.box.checked).map(x=>({
        title:x.name,
        pb_start_date:x.start?.value,
        pb_due_date:x.due?.value,
        ...(x.notePath||x.noteFile?{noteTemplate:{file:x.noteFile||null,path:x.notePath||""}}:{})
      })),
      milestones:()=>{
        const bad=marks.find(m=>incompleteDate(m.date));
        if(bad)throw pbError("errTemplateMilestoneIncomplete",{name:bad.name});
        return marks.filter(m=>m.date.value).map(m=>({title:m.name,date:m.date.value,done:false}));
      }
    };
  }
  onClose(){
    this.noteOptions?.dispose();
    if(this._tplVaultRefs){for(const ref of this._tplVaultRefs)if(ref)this.store.app.vault.offref?.(ref);this._tplVaultRefs=null;}
    this.closed=true;this.contentEl.empty();
  }
}

function batchNoteBaseName(path){
  const name=String(path||"").split("/").pop()||"";
  return name.replace(/\.md$/i,"");
}
function batchNoteFolder(path){
  const idx=String(path||"").lastIndexOf("/");
  return idx>0?path.slice(0,idx):"";
}
function batchFolderPaths(app){
  const reserved=new Set([FOLDER,TODO_FOLDER,TEMPLATE_FOLDER,SETTINGS_FOLDER,EXPORT_FOLDER]);
  const allowed=p=>p&&p!=="/"&&!reserved.has(p.split("/")[0]);
  const set=new Set();
  for(const f of app.vault.getAllLoadedFiles()){
    if(f instanceof TFolder&&allowed(f.path))set.add(f.path);
  }
  for(const f of app.vault.getMarkdownFiles()){
    if(!availableNote(f))continue;
    let cur=batchNoteFolder(f.path);
    while(cur){
      if(allowed(cur))set.add(cur);
      cur=batchNoteFolder(cur);
    }
  }
  return [...set].sort(cmpNaturalPath);
}
function batchFolderFiles(app,folderPath,includeSub){
  const prefix=folderPath?folderPath+"/":"";
  return app.vault.getMarkdownFiles()
    .filter(f=>{
      if(!availableNote(f))return false;
      if(!folderPath)return includeSub?true:!f.path.includes("/");
      if(!f.path.startsWith(prefix))return false;
      return includeSub?true:!f.path.slice(prefix.length).includes("/");
    })
    .sort((a,b)=>cmpNaturalPath(a.path,b.path));
}

class BatchSubtasksModal extends Modal {
  constructor(app,store,parent,onSaved){
    super(app);
    this.app=app;this.displayApp=app;this.store=store;this.parent=parent;this.latestParent=parent;this.onSaved=onSaved;
    this.busy=false;this.closed=false;this.uidSeq=0;this.rows=[];
    this.existingByNote=new Map();this.knownExistingPaths=new Set();
    this.excludeChanged=false;this.createdHistory=[];
    this.confirmOpen=false;this._confirmJustOpened=false;this._confirmTimer=null;
    this._onKeyDown=null;this._eventRefs=[];
  }
  alive(){return !this.closed&&!this.store?.unloaded;}
  hasUnsaved(){return this.rows.some(r=>!r.created);}
  clearConfirmGuard(){
    if(this._confirmTimer){clearTimeout(this._confirmTimer);this._confirmTimer=null;}
    this._confirmJustOpened=false;
  }
  showConfirm(){
    this.confirmOpen=true;
    if(this.confirmEl)this.confirmEl.hidden=false;
    this._confirmJustOpened=true;
    if(this._confirmTimer)clearTimeout(this._confirmTimer);
    this._confirmTimer=setTimeout(()=>{this._confirmJustOpened=false;this._confirmTimer=null;},150);
    this.confirmStayBtn?.focus?.();
  }
  hideConfirm(){
    this.confirmOpen=false;
    this.clearConfirmGuard();
    if(this.confirmEl)this.confirmEl.hidden=true;
  }
  close(force=false){
    const forced=force===true;
    if(!forced&&this.busy)return;
    if(!forced&&this.hasUnsaved()){
      if(!this.confirmOpen)this.showConfirm();
      return;
    }
    super.close();
  }
  rebuildExistingMap(parentRec){
    this.existingByNote=new Map();
    for(const tk of parentRec?.tasks||[]){
      for(const np of tk.pb_related_notes||[]){
        const list=this.existingByNote.get(np)||[];
        if(!list.includes(tk.title))list.push(tk.title);
        this.existingByNote.set(np,list);
      }
    }
  }
  rowTitleError(row){
    const raw=row.title;
    if(/[\r\n]/.test(raw))return t(this.lang,"errBatchTitleNewline");
    const trimmed=raw.trim();
    if(!trimmed||trimmed.length>120)return t(this.lang,"errSubtaskTitleLength");
    return "";
  }
  rowOwnsFile(r,file){
    if(r.created){
      const live=r.file&&availableNote(r.file)&&this.app.vault.getAbstractFileByPath(r.file.path)===r.file;
      if(live)return r.file===file||r.file.path===file.path;
      const lastPath=r.file?.path||r.path;
      return !!lastPath&&lastPath===file.path;
    }
    return !r.deleted&&(r.file===file||r.file?.path===file.path||r.path===file.path);
  }
  addFiles(files){
    let added=0;
    for(const file of files){
      if(!availableNote(file))continue;
      if(this.rows.some(r=>this.rowOwnsFile(r,file)))continue;
      const deadRow=this.rows.find(r=>r.deleted&&!r.created&&(r.file===file||r.path===file.path));
      if(deadRow){
        deadRow.file=file;
        deadRow.path=file.path;
        deadRow.deleted=false;
        if(!deadRow.titleEdited)deadRow.title=batchNoteBaseName(file.path);
        const existing=this.existingByNote.get(file.path);
        if(existing)this.knownExistingPaths.add(file.path);
        deadRow.checked=!existing;
        added++;
        continue;
      }
      const existing=this.existingByNote.get(file.path);
      if(existing)this.knownExistingPaths.add(file.path);
      this.rows.push({
        uid:++this.uidSeq,file,path:file.path,
        title:batchNoteBaseName(file.path),titleEdited:false,
        checked:!existing,deleted:false,created:false,createdPath:""
      });
      added++;
    }
    if(added){
      this.rows.sort((a,b)=>cmpNaturalPath(a.file?.path||a.path,b.file?.path||b.path));
      this.hideConfirm();
      this.renderList();
      this.renderSearch(this._searchAddOpts||{});
      this.updateFolderPreview();
    }
    return added;
  }
  onVaultCreate(file){
    if(!this.alive()||!file||!availableNote(file))return;
    // Only revive a deleted row matching this exact path (AJ4); never rebuild search or folders on unrelated/self-created files (AJ8).
    const deadRow=this.rows.find(r=>r.deleted&&!r.created&&r.path===file.path);
    if(!deadRow)return;
    if(this.rows.some(r=>this.rowOwnsFile(r,file)))return;
    deadRow.file=file;
    deadRow.deleted=false;
    if(!deadRow.titleEdited)deadRow.title=batchNoteBaseName(file.path);
    if(this.existingByNote.has(deadRow.path)&&!this.knownExistingPaths.has(deadRow.path)){
      deadRow.checked=false;
      this.knownExistingPaths.add(deadRow.path);
    }else if(!this.existingByNote.has(deadRow.path)){
      deadRow.checked=deadRow.checkedBeforeDelete!==undefined?!!deadRow.checkedBeforeDelete:true;
    }
    this.rows.sort((a,b)=>cmpNaturalPath(a.file?.path||a.path,b.file?.path||b.path));
    this.renderList();
    this.updateFolderPreview();
  }
  syncVaultChange(){
    if(!this.alive())return;
    let changed=false;
    const ownedFiles=new Set(),ownedPaths=new Set(),liveRows=new Set(),toRemove=new Set();
    // Pass 1: claim live files of all rows—including already-created rows (AJ9)—and last valid paths of deleted created rows (AL5).
    for(const row of this.rows){
      const live=row.file&&availableNote(row.file)&&this.app.vault.getAbstractFileByPath(row.file.path)===row.file;
      if(row.created){
        if(live){
          row.path=row.file.path;
          ownedFiles.add(row.file);
          ownedPaths.add(row.file.path);
        }else{
          const lastPath=row.file?.path||row.path;
          if(lastPath)ownedPaths.add(lastPath);
        }
        continue;
      }
      if(!live)continue;
      liveRows.add(row);
      ownedFiles.add(row.file);
      ownedPaths.add(row.file.path);
      if(row.deleted){
        row.deleted=false;
        if(!this.existingByNote.has(row.file.path)&&row.checkedBeforeDelete!==undefined)row.checked=!!row.checkedBeforeDelete;
        changed=true;
      }
      if(row.file.path!==row.path){
        row.path=row.file.path;
        if(!row.titleEdited)row.title=batchNoteBaseName(row.file.path);
        if(this.existingByNote.has(row.path)){
          row.checked=false;
          this.knownExistingPaths.add(row.path);
        }
        changed=true;
      }
    }
    // Pass 2: handle rows whose TFile is gone; only revive if the file at row.path is NOT already owned by another row.
    for(const row of this.rows){
      if(row.created||liveRows.has(row))continue;
      const recreated=row.path?this.app.vault.getAbstractFileByPath(row.path):null;
      if(availableNote(recreated)&&recreated.path===row.path){
        if(ownedFiles.has(recreated)||ownedPaths.has(recreated.path)){
          // Another live row (active or already-created) now owns this path: drop the superseded dead row (AJ6/AJ9).
          toRemove.add(row);
          changed=true;
        }else{
          row.file=recreated;
          ownedFiles.add(recreated);
          ownedPaths.add(recreated.path);
          if(row.deleted){
            row.deleted=false;
            if(!row.titleEdited)row.title=batchNoteBaseName(recreated.path);
            if(this.existingByNote.has(row.path)&&!this.knownExistingPaths.has(row.path)){
              row.checked=false;
              this.knownExistingPaths.add(row.path);
            }else if(!this.existingByNote.has(row.path)){
              row.checked=row.checkedBeforeDelete!==undefined?!!row.checkedBeforeDelete:true;
            }
          }
          changed=true;
        }
      }else if(!row.deleted){
        row.checkedBeforeDelete=row.checked;
        row.deleted=true;
        row.checked=false;
        changed=true;
      }
    }
    if(toRemove.size)this.rows=this.rows.filter(r=>!toRemove.has(r));
    if(changed){
      this.rows.sort((a,b)=>cmpNaturalPath(a.file?.path||a.path,b.file?.path||b.path));
      this.renderList();
    }
    this.populateFolders();
    this.renderSearch({preserveScroll:true});
    this.updateFolderPreview();
  }
  populateFolders(){
    if(!this.folderSelect)return;
    const prev=this.folderSelect.value;
    this.folderSelect.empty();
    addOption(this.folderSelect,"",t(this.lang,"batchFolderRoot"));
    const folders=batchFolderPaths(this.app);
    for(const fp of folders)addOption(this.folderSelect,fp,fp);
    this.folderSelect.value=folders.includes(prev)?prev:"";
  }
  updateFolderPreview(){
    if(!this.folderSelect||!this.folderPreviewEl||!this.addFolderBtn)return;
    const all=batchFolderFiles(this.app,this.folderSelect.value,!!this.includeSubBox?.checked);
    const addable=all.filter(f=>!this.rows.some(r=>this.rowOwnsFile(r,f)));
    this.folderPreviewEl.textContent=addable.length
      ?t(this.lang,"batchFolderPreview",{addable:addable.length,total:all.length})
      :t(this.lang,"batchFolderPreviewNone");
    this.addFolderBtn.textContent=t(this.lang,"batchAddFolderBtn",{n:addable.length});
    this.addFolderBtn.disabled=this.busy||!addable.length;
  }
  renderSearch({preserveScroll=false,focusIdx=-1}={}){
    if(!this.searchResultsEl||!this.searchListEl||!this.searchInput)return;
    const prevScroll=preserveScroll?(this.searchListEl.scrollTop||0):0;
    this.searchListEl.empty();
    const q=this.searchInput.value.trim().toLocaleLowerCase();
    if(!q){this.searchResultsEl.hidden=true;if(this.searchMetaEl)this.searchMetaEl.textContent="";return;}
    this.searchResultsEl.hidden=false;
    const matches=this.app.vault.getMarkdownFiles()
      .filter(f=>availableNote(f)&&f.path.toLocaleLowerCase().includes(q)&&!this.rows.some(r=>this.rowOwnsFile(r,f)))
      .sort((a,b)=>cmpNaturalPath(a.path,b.path));
    if(this.searchMetaEl){
      this.searchMetaEl.textContent=matches.length>50
        ?t(this.lang,"batchSearchTooMany",{n:matches.length})
        :t(this.lang,matches.length===1?"matchingNotesOne":"matchingNotesOther",{n:matches.length});
    }
    if(!matches.length){
      this.searchListEl.createEl("p",{cls:"pb-muted pb-picker-empty",text:t(this.lang,"batchSearchNoMatch")});
      this.searchListEl.scrollTop=0;
      if(focusIdx>=0&&!isTouchHost())this.searchInput.focus?.({preventScroll:true});
      return;
    }
    const buttons=[];
    for(const [i,file] of matches.slice(0,50).entries()){
      const btn=renderPickerOption(this.searchListEl,file.path,this.lang,()=>{
        if(this.busy)return;
        this._searchAddOpts={preserveScroll:true,focusIdx:i};
        try{this.addFiles([file]);}finally{this._searchAddOpts=null;}
      },this.busy);
      buttons.push(btn);
    }
    this.searchListEl.scrollTop=prevScroll;
    if(focusIdx>=0){
      if(buttons[focusIdx])buttons[focusIdx].focus?.({preventScroll:true});
      else if(!isTouchHost())this.searchInput.focus?.({preventScroll:true});
      this.searchListEl.scrollTop=prevScroll;
    }
  }
  duplicateKeys(){
    const counts=new Map();
    const existingKeys=new Set((this.latestParent?.tasks||[]).map(tk=>String(tk.title||"").trim().normalize("NFC").toLowerCase()).filter(Boolean));
    for(const r of this.rows){
      if(!r.checked||r.deleted||r.created)continue;
      const k=r.title.trim().normalize("NFC").toLowerCase();
      if(k)counts.set(k,(counts.get(k)||0)+1);
    }
    return {counts,existingKeys};
  }
  updateControls(){
    const activeRows=this.rows.filter(r=>!r.deleted&&!r.created);
    const checkedRows=activeRows.filter(r=>r.checked);
    const n=checkedRows.length;
    if(this.summaryEl){
      this.summaryEl.textContent=t(this.lang,"batchSummary",{total:this.rows.length,selected:n});
    }
    if(this.overLimitEl){
      if(n>50){
        this.overLimitEl.textContent=t(this.lang,"batchOverLimit",{n});
        this.overLimitEl.hidden=false;
      }else{
        this.overLimitEl.textContent="";
        this.overLimitEl.hidden=true;
      }
    }
    if(this.selectAllBtn)this.selectAllBtn.disabled=this.busy||!activeRows.length;
    if(this.deselectAllBtn)this.deselectAllBtn.disabled=this.busy||!checkedRows.length;
    if(this.searchInput)this.searchInput.disabled=this.busy;
    if(this.folderSelect)this.folderSelect.disabled=this.busy;
    if(this.includeSubBox)this.includeSubBox.disabled=this.busy;
    if(this.excludeBox)this.excludeBox.disabled=this.busy;
    if(this.cancelBtn)this.cancelBtn.disabled=this.busy;
    if(this.createBtn){
      if(!this.busy){
        this.createBtn.textContent=n===0?t(this.lang,"batchCreateBtnZero"):t(this.lang,n===1?"batchCreateBtnOne":"batchCreateBtnOther",{n});
      }
      this.createBtn.disabled=this.busy||n===0||n>50;
    }
    this.updateFolderPreview();
  }
  refreshRowMessages(){
    const {counts,existingKeys}=this.duplicateKeys();
    for(const row of this.rows){
      if(!row.errEl||!row.dupEl)continue;
      const err=(row.checked&&!row.deleted&&!row.created)?this.rowTitleError(row):"";
      row.errEl.textContent=err;
      row.errEl.hidden=!err;
      const k=row.title.trim().normalize("NFC").toLowerCase();
      const dup=!err&&row.checked&&!row.deleted&&!row.created&&!!k&&((counts.get(k)||0)>1||existingKeys.has(k));
      row.dupEl.textContent=dup?t(this.lang,"batchDupTitleHint"):"";
      row.dupEl.hidden=!dup;
    }
  }
  renderList(){
    if(!this.listEl)return;
    this.listEl.empty();
    if(!this.rows.length){
      this.listEl.createEl("p",{cls:"pb-muted",text:t(this.lang,"batchListEmpty")});
      this.updateControls();
      return;
    }
    for(const row of this.rows){
      const card=this.listEl.createDiv({cls:"pb-batch-row",attr:{"data-created":String(row.created),"data-deleted":String(row.deleted)}});
      const head=card.createDiv({cls:"pb-batch-row-head"});
      const checkLabel=head.createEl("label",{cls:"pb-batch-check-wrap",attr:{"aria-label":t(this.lang,"batchRowCheckAria",{path:row.path})}});
      const box=checkLabel.createEl("input",{attr:{type:"checkbox","aria-label":t(this.lang,"batchRowCheckAria",{path:row.path})}});
      box.checked=row.checked;
      box.disabled=this.busy||row.deleted||row.created;
      const titleInput=head.createEl("input",{cls:"pb-batch-title-input",attr:{type:"text","aria-label":t(this.lang,"batchRowTitleAria",{path:row.path})}});
      titleInput.value=row.title;
      titleInput.disabled=this.busy||row.deleted||row.created;
      const removeBtn=head.createEl("button",{cls:"pb-batch-remove-btn",text:t(this.lang,"removeBtn"),attr:{type:"button"}});
      removeBtn.disabled=this.busy||row.created;
      removeBtn.hidden=row.created;

      const meta=card.createDiv({cls:"pb-batch-row-meta"});
      const lbl=meta.createEl("span",{cls:"pb-note-label",attr:{title:row.path,"aria-label":row.path}});
      lbl.createEl("strong",{text:batchNoteBaseName(row.path)});
      const dir=batchNoteFolder(row.path);
      if(dir)lbl.createEl("small",{text:dir});

      if(row.created){
        card.createEl("p",{cls:"pb-muted pb-batch-row-note",text:t(this.lang,"batchRowCreated",{path:row.createdPath})});
      }else if(row.deleted){
        card.createEl("p",{cls:"pb-error pb-batch-row-note",text:t(this.lang,"batchNoteDeleted")});
      }else if(this.existingByNote.has(row.path)){
        const names=this.existingByNote.get(row.path).join(t(this.lang,"listSep"));
        card.createEl("p",{cls:"pb-muted pb-batch-row-note",text:t(this.lang,"batchExistingLinked",{names})});
      }
      const dupEl=card.createEl("p",{cls:"pb-muted pb-batch-row-note"});dupEl.hidden=true;
      const errEl=card.createEl("p",{cls:"pb-error pb-batch-row-err",attr:{role:"alert"}});errEl.hidden=true;
      row.boxEl=box;row.titleEl=titleInput;row.removeEl=removeBtn;row.dupEl=dupEl;row.errEl=errEl;

      box.addEventListener("change",()=>{
        if(this.busy||row.deleted||row.created){box.checked=row.checked;return;}
        row.checked=!!box.checked;
        this.refreshRowMessages();
        this.updateControls();
      });
      titleInput.addEventListener("input",()=>{
        row.title=titleInput.value;
        row.titleEdited=true;
        this.refreshRowMessages();
        this.updateControls();
      });
      removeBtn.addEventListener("click",()=>{
        if(this.busy||row.created)return;
        this.rows=this.rows.filter(r=>r!==row);
        this.renderList();
        this.renderSearch({preserveScroll:true});
        this.updateFolderPreview();
      });
    }
    this.refreshRowMessages();
    this.updateControls();
  }
  renderPartial(error,remaining){
    if(!this.partialEl)return;
    this.partialEl.empty();
    this.partialEl.hidden=false;
    this.partialEl.createEl("p",{cls:"pb-error",text:t(this.lang,"batchPartialHeader",{message:errText(error,this.lang,"subtaskSaveFailed")})});
    this.partialEl.createEl("strong",{text:t(this.lang,"batchPartialCreated",{n:this.createdHistory.length})});
    if(this.createdHistory.length){
      const ul=this.partialEl.createEl("ul");
      for(const c of this.createdHistory)ul.createEl("li",{text:c.record.title+" — "+c.path});
    }
    this.partialEl.createEl("strong",{text:t(this.lang,"batchPartialRemaining",{n:remaining.length})});
    if(remaining.length){
      const ul=this.partialEl.createEl("ul");
      for(const item of remaining)ul.createEl("li",{text:(item.title||"").trim()+" — "+(item.file?.path||item.path)});
    }
  }
  async submit(){
    if(this.busy||this.closed)return;
    const selected=this.rows.filter(r=>r.checked&&!r.deleted&&!r.created);
    if(!selected.length)return;
    if(selected.length>50){
      this.updateControls();
      this.overLimitEl?.scrollIntoView?.({block:"nearest"});
      return;
    }
    this.refreshRowMessages();
    const firstBad=selected.find(r=>!!this.rowTitleError(r));
    if(firstBad){
      firstBad.titleEl?.focus?.();
      firstBad.titleEl?.scrollIntoView?.({block:"nearest"});
      return;
    }
    this.hideConfirm();
    if(this.syncNoticeEl)this.syncNoticeEl.hidden=true;
    if(this.partialEl)this.partialEl.hidden=true;
    if(this.errorEl)this.errorEl.textContent="";
    this.busy=true;
    this.renderList();
    const setProgress=(done,total)=>{
      const text=t(this.lang,"batchCreatingProgress",{done,total});
      if(this.statusEl){this.statusEl.textContent=text;this.statusEl.hidden=false;}
      if(this.createBtn)this.createBtn.textContent=text;
    };
    setProgress(0,selected.length);
    let createdInRun=0;
    try{
      const res=await this.store.createSubtasksFromNotes({
        parent:this.parent,
        items:selected.map(r=>({uid:r.uid,file:r.file,path:r.file?.path||r.path,title:r.title,titleEdited:!!r.titleEdited})),
        excludeProgress:!!this.excludeBox?.checked,
        knownExistingPaths:new Set(this.knownExistingPaths),
        lang:this.lang,
        onProgress:setProgress
      });
      if(res.syncConflicts){
        this.latestParent=res.syncConflicts.latestParent;
        this.rebuildExistingMap(this.latestParent);
        for(const np of res.syncConflicts.newlyLinked){
          this.knownExistingPaths.add(np);
          for(const r of this.rows){if(!r.created&&(r.file?.path||r.path)===np)r.checked=false;}
        }
        if(this.syncNoticeEl){this.syncNoticeEl.textContent=t(this.lang,"batchSyncDupNotice");this.syncNoticeEl.hidden=false;}
        return;
      }
      createdInRun=res.created.length;
      if(res.created.length){
        const byUid=new Map(res.created.map(c=>[c.item.uid,c]));
        for(const r of this.rows){
          const hit=byUid.get(r.uid);
          if(hit){r.created=true;r.createdPath=hit.path;r.path=hit.notePath;if(!r.titleEdited)r.title=hit.record.title;r.checked=false;}
        }
        this.createdHistory.push(...res.created);
      }
      if(res.error){
        if(!this.closed)this.renderPartial(res.error,res.remaining);
        else new Notice(t(this.lang,"batchPartialHeader",{message:errText(res.error,this.lang,"subtaskSaveFailed")}));
        if(createdInRun>0)this.onSaved?.();
        return;
      }
      const total=this.createdHistory.length;
      new Notice(t(this.lang,total===1?"batchCreatedNoticeOne":"batchCreatedNoticeOther",{n:total}));
      this.busy=false;
      if(!this.closed)this.close(true);
      this.onSaved?.();
    }catch(e){
      const text=errText(e,this.lang,"subtaskSaveFailed");
      if(!this.closed){
        if(this.createdHistory.length)this.renderPartial(e,selected.map(r=>({uid:r.uid,file:r.file,path:r.file?.path||r.path,title:r.title})));
        else if(this.errorEl)this.errorEl.textContent=text;
      }else new Notice(text);
    }finally{
      this.busy=false;
      if(!this.closed){
        if(this.statusEl)this.statusEl.hidden=true;
        this.renderList();
      }
    }
  }
  onOpen(){
    this.closed=false;
    this.store.activeDaysModals?.add(this);
    const root=this.contentEl,prefs=readDisplay(this.displayApp),lang=this.lang=resolveLang(prefs.lang);
    root.empty();root.addClass("pb-modal");root.addClass("pb-batch-notes-modal");applyModalDisplay(this,prefs);
    this.rebuildExistingMap(this.parent);
    root.createEl("h2",{text:t(lang,"batchModalTitle")});
    root.createEl("p",{cls:"pb-muted",text:t(lang,"batchModalIntro",{project:this.parent.title})});

    // 1. Search notes
    const searchSec=root.createDiv({cls:"pb-batch-section"});
    this.searchInput=field(searchSec,t(lang,"batchSearchNotesLabel"),"input",{type:"search",placeholder:t(lang,"batchSearchPlaceholder")});
    this.searchResultsEl=searchSec.createDiv({cls:"pb-picker-box"});
    this.searchResultsEl.hidden=true;
    const searchHead=this.searchResultsEl.createDiv({cls:"pb-picker-head"});
    searchHead.createEl("span",{cls:"pb-picker-title",text:t(lang,"searchResultsTitle")});
    this.searchMetaEl=searchHead.createEl("span",{cls:"pb-muted pb-picker-meta"});
    this.searchListEl=this.searchResultsEl.createDiv({cls:"pb-picker-results"});
    this.searchInput.addEventListener("input",()=>this.renderSearch());

    // 2. Folder picker
    const folderSec=root.createDiv({cls:"pb-batch-section"});
    this.folderSelect=field(folderSec,t(lang,"batchFolderLabel"),"select");
    this.includeSubBox=field(folderSec,t(lang,"batchFolderIncludeSub"),"input",{type:"checkbox"});
    this.includeSubBox.checked=false;
    this.folderPreviewEl=folderSec.createEl("p",{cls:"pb-muted"});
    this.addFolderBtn=folderSec.createEl("button",{text:t(lang,"batchAddFolderBtn",{n:0}),attr:{type:"button"}});
    this.populateFolders();
    this.folderSelect.addEventListener("change",()=>this.updateFolderPreview());
    this.includeSubBox.addEventListener("change",()=>this.updateFolderPreview());
    this.addFolderBtn.addEventListener("click",()=>{
      if(this.busy)return;
      const files=batchFolderFiles(this.app,this.folderSelect.value,!!this.includeSubBox.checked);
      this.addFiles(files);
    });

    // 3. Common setting: exclude from project progress (remember latest subtask)
    const commonSec=root.createDiv({cls:"pb-batch-section"});
    this.excludeBox=field(commonSec,t(lang,"excludeProgress"),"input",{type:"checkbox"});
    const newest=(a,b)=>a.created_at===b.created_at?(a.id<b.id?1:-1):(a.created_at<b.created_at?1:-1);
    const initialLatest=[...(this.parent.tasks||[])].sort(newest)[0];
    this.excludeBox.checked=!!initialLatest?.pb_exclude_progress;
    this.excludeBox.addEventListener("change",()=>{this.excludeChanged=true;});

    // Async refresh of latest parent tasks (never overrides user's toggle if changed; never marks unseen duplicates known while submit is busy)
    this.ready=this.store.list().then(({projects})=>{
      if(!this.alive()||this.busy)return;
      const latestP=projects.find(p=>p.id===this.parent.id);
      if(!latestP)return;
      this.latestParent=latestP;
      this.rebuildExistingMap(latestP);
      const last=[...(latestP.tasks||[])].sort(newest)[0];
      if(last&&!this.excludeChanged)this.excludeBox.checked=!!last.pb_exclude_progress;
      // Uncheck rows whose existing subtask link was only discovered now (keep rows user knowingly checked after seeing the hint)
      for(const r of this.rows){
        if(r.created)continue;
        const pth=r.file?.path||r.path;
        if(this.existingByNote.has(pth)&&!this.knownExistingPaths.has(pth)){
          r.checked=false;
          this.knownExistingPaths.add(pth);
        }
      }
      this.renderList();
    }).catch(()=>{});

    // 4. Confirmation list
    const listSec=root.createDiv({cls:"pb-batch-section"});
    listSec.createEl("h3",{text:t(lang,"batchListHeading")});
    const toolbar=listSec.createDiv({cls:"pb-batch-toolbar"});
    this.selectAllBtn=toolbar.createEl("button",{text:t(lang,"batchSelectAllBtn"),attr:{type:"button"}});
    this.deselectAllBtn=toolbar.createEl("button",{text:t(lang,"batchDeselectAllBtn"),attr:{type:"button"}});
    this.selectAllBtn.addEventListener("click",()=>{
      if(this.busy)return;
      for(const r of this.rows)if(!r.deleted&&!r.created)r.checked=true;
      this.renderList();
    });
    this.deselectAllBtn.addEventListener("click",()=>{
      if(this.busy)return;
      for(const r of this.rows)if(!r.deleted&&!r.created)r.checked=false;
      this.renderList();
    });
    this.summaryEl=listSec.createEl("p",{cls:"pb-muted"});
    this.overLimitEl=listSec.createEl("p",{cls:"pb-error pb-batch-over-limit",attr:{role:"alert"}});this.overLimitEl.hidden=true;
    this.syncNoticeEl=listSec.createEl("p",{cls:"pb-error pb-batch-sync-notice",attr:{role:"alert"}});this.syncNoticeEl.hidden=true;
    this.listEl=listSec.createDiv({cls:"pb-batch-list"});

    this.partialEl=root.createDiv({cls:"pb-batch-partial",attr:{role:"alert"}});this.partialEl.hidden=true;
    this.statusEl=root.createEl("p",{cls:"pb-muted pb-batch-status",attr:{role:"status","aria-live":"polite"}});this.statusEl.hidden=true;
    this.errorEl=root.createEl("p",{cls:"pb-error",attr:{role:"alert","aria-live":"polite"}});

    this.confirmEl=root.createDiv({cls:"pb-batch-confirm",attr:{role:"alert"}});this.confirmEl.hidden=true;
    this.confirmEl.createEl("p",{text:t(lang,"batchDiscardTitle")});
    const confirmBtns=this.confirmEl.createDiv({cls:"pb-batch-confirm-actions"});
    this.confirmStayBtn=confirmBtns.createEl("button",{text:t(lang,"batchDiscardStay"),attr:{type:"button"}});
    this.confirmLeaveBtn=confirmBtns.createEl("button",{text:t(lang,"batchDiscardConfirm"),cls:"mod-warning",attr:{type:"button"}});
    this.confirmStayBtn.addEventListener("click",()=>this.hideConfirm());
    this.confirmLeaveBtn.addEventListener("click",()=>this.close(true));

    root.addClass("pb-has-footer");
    const actions=root.createDiv({cls:"pb-actions"});
    this.cancelBtn=actions.createEl("button",{text:t(lang,"cancel"),attr:{type:"button"}});
    this.createBtn=actions.createEl("button",{text:t(lang,"batchCreateBtnZero"),cls:"mod-cta",attr:{type:"button"}});
    this.cancelBtn.addEventListener("click",()=>this.close());
    this.createBtn.addEventListener("click",()=>this.submit());

    this._onKeyDown=e=>{
      if(e.key!=="Escape"||this.closed)return;
      e.preventDefault();e.stopPropagation();
      if(this.busy)return;
      if(this._confirmJustOpened){this.clearConfirmGuard();return;}
      if(this.confirmOpen){this.hideConfirm();return;}
      this.close();
      this.clearConfirmGuard();
    };
    if(typeof document!=="undefined")document.addEventListener("keydown",this._onKeyDown,true);
    if(this.app.vault.offref){
      this._eventRefs.push(this.app.vault.on("create",file=>this.onVaultCreate(file)));
      this._eventRefs.push(this.app.vault.on("rename",()=>this.syncVaultChange()));
      this._eventRefs.push(this.app.vault.on("delete",()=>this.syncVaultChange()));
    }
    this.renderList();
  }
  onClose(){
    this.closed=true;
    this.clearConfirmGuard();
    this.store.activeDaysModals?.delete(this);
    if(this._onKeyDown&&typeof document!=="undefined")document.removeEventListener("keydown",this._onKeyDown,true);
    this._onKeyDown=null;
    for(const ref of this._eventRefs)try{this.app.vault.offref(ref);}catch(_){}
    this._eventRefs=[];
    this.contentEl.empty();
  }
}

class ManageSubtasksModal extends Modal{
  constructor(app,store,parent,onSaved){
    super(app);
    this.app=app;
    this.displayApp=app;
    this.store=store;
    this.parent=parent;
    this.tasks=Array.isArray(parent?.tasks)?parent.tasks.slice():[];
    this.onSaved=onSaved;
    this.prefs=readDisplay(app);
    this.lang=resolveLang(this.prefs.lang);
    this.filter={query:"",status:"",progress:"",archive:"active"};
    this.selectedIds=new Set();
    this.actionType="status";
    this.targetStatus="done";
    this.step="select"; // "select" | "confirm" | "partial"
    this.confirmPlan=null;
    this.partialResult=null;
    this.busy=false;
    this.closed=false;
    this.vaultNotice="";
    this._eventRefs=[];
    this._vaultTimer=null;
    this._syncSeq=0;
  }
  alive(){return !this.closed&&!this.store.unloaded;}
  close(force=false){
    if(this.busy&&!force)return;
    super.close();
  }
  orderedTasks(){
    return orderSubtasksWithExcludedLast(this.tasks).ordered;
  }
  filteredTasks(){
    const q=this.filter.query.trim().toLocaleLowerCase();
    return this.orderedTasks().filter(tk=>{
      if(this.filter.archive==="active"&&tk.pb_archived)return false;
      if(this.filter.archive==="archived"&&!tk.pb_archived)return false;
      if(this.filter.status&&tk.status!==this.filter.status)return false;
      if(this.filter.progress==="counted"&&tk.pb_exclude_progress)return false;
      if(this.filter.progress==="excluded"&&!tk.pb_exclude_progress)return false;
      if(q&&!tk.title.toLocaleLowerCase().includes(q))return false;
      return true;
    });
  }
  currentAction(){
    return this.actionType==="status"?{type:"status",status:this.targetStatus}:{type:this.actionType};
  }
  actionSummaryText(action){
    const lang=this.lang;
    if(action.type==="status")return t(lang,"manageActionStatus")+" → "+statusLabel(action.status,lang);
    if(action.type==="archive")return t(lang,"manageActionArchive");
    if(action.type==="unarchive")return t(lang,"manageActionUnarchive");
    if(action.type==="exclude")return t(lang,"manageActionExclude");
    if(action.type==="include")return t(lang,"manageActionInclude");
    return "";
  }
  pruneSelection(){
    const byId=new Map(this.tasks.map(tk=>[tk.id,tk]));
    for(const id of [...this.selectedIds]){
      const tk=byId.get(id);
      if(!tk||conflictError(tk))this.selectedIds.delete(id);
    }
  }
  isConfirmPlanStale(nextParent,nextTasks){
    if(!this.confirmPlan)return false;
    if(!nextParent||conflictError(nextParent)||isLegacy(nextParent)||!sameVersion(nextParent,this.confirmPlan.parent))return true;
    const byId=new Map((nextTasks||[]).map(tk=>[tk.id,tk]));
    const checkedIds=[
      ...this.confirmPlan.changeable.map(x=>x.task),
      ...this.confirmPlan.unchanged.map(x=>x.task),
      ...this.confirmPlan.blocked.map(x=>x.task)
    ];
    for(const oldTask of checkedIds){
      const cur=byId.get(oldTask.id);
      if(!cur||conflictError(cur)||!sameVersion(cur,oldTask)||cur.pb_board_order!==oldTask.pb_board_order)return true;
    }
    return false;
  }
  scheduleVaultSync(file,oldPath){
    if(!this.alive()||this.busy)return;
    const p=file?.path;
    if(!(p&&isScope(p)||oldPath&&isScope(oldPath)))return;
    if(p)this.store.invalidate(p);
    if(oldPath)this.store.invalidate(oldPath);
    clearTimeout(this._vaultTimer);
    this._vaultTimer=setTimeout(()=>{
      this._vaultTimer=null;
      this.refreshFromVault(false);
    },15);
  }
  async refreshFromVault(fresh=false,updatedIdsToUncheck=null){
    if(!this.alive())return;
    const seq=++this._syncSeq;
    try{
      const all=await this.store.list({fresh});
      if(!this.alive()||seq!==this._syncSeq)return;
      const latest=all.projects.find(p=>p.id===this.parent?.id)||null;
      const nextTasks=latest&&Array.isArray(latest.tasks)?latest.tasks.slice():[];
      const wasConfirm=this.step==="confirm";
      const stale=wasConfirm&&this.isConfirmPlanStale(latest,nextTasks);
      if(latest){
        this.parent=latest;
        this.tasks=nextTasks;
      }else{
        this.tasks=[];
      }
      if(updatedIdsToUncheck){
        for(const id of updatedIdsToUncheck)this.selectedIds.delete(id);
      }
      this.pruneSelection();
      if(stale){
        this.step="select";
        this.confirmPlan=null;
        this.vaultNotice=t(this.lang,"manageVaultChangedNotice");
      }else if(updatedIdsToUncheck){
        this.step="select";
        this.confirmPlan=null;
        this.partialResult=null;
        this.vaultNotice="";
      }
      this.renderView();
    }catch(e){
      if(!this.alive()||seq!==this._syncSeq)return;
      if(this.errorEl)this.errorEl.textContent=errText(e,this.lang,"loadFailed");
    }
  }
  selectAllVisible(){
    if(this.busy)return;
    for(const tk of this.filteredTasks()){
      if(!conflictError(tk))this.selectedIds.add(tk.id);
    }
    this.renderSelectionList();
    this.updateFooter();
  }
  deselectAll(){
    if(this.busy)return;
    this.selectedIds.clear();
    this.renderSelectionList();
    this.updateFooter();
  }
  goToConfirm(){
    if(this.busy||!this.selectedIds.size)return;
    const parentErr=!this.parent?pbError("errProjectNotFound"):conflictError(this.parent)||((isLegacy(this.parent))?pbError("errConvertLegacyFirst"):null);
    if(parentErr){
      if(this.errorEl)this.errorEl.textContent=errText(parentErr,this.lang);
      return;
    }
    const action=this.currentAction();
    const changeable=[],unchanged=[],blocked=[];
    for(const tk of this.orderedTasks()){
      if(!this.selectedIds.has(tk.id))continue;
      const ev=evaluateSubtaskBatchAction(tk,this.parent,action);
      if(ev.kind==="change")changeable.push({task:tk,eval:ev});
      else if(ev.kind==="unchanged")unchanged.push({task:tk});
      else blocked.push({task:tk,reason:ev.reason});
    }
    this.confirmPlan={parent:this.parent,action,changeable,unchanged,blocked};
    this.partialResult=null;
    this.vaultNotice="";
    this.step="confirm";
    this.renderView();
  }
  async applyConfirmed(){
    if(this.busy||this.step!=="confirm"||!this.confirmPlan||!this.confirmPlan.changeable.length)return;
    const plan=this.confirmPlan;
    this.busy=true;
    if(this.errorEl)this.errorEl.textContent="";
    const total=plan.changeable.length;
    const setProgress=(done,tot)=>{
      if(this.statusEl){
        this.statusEl.textContent=t(this.lang,"manageProgressStatus",{done,total:tot});
        this.statusEl.hidden=false;
      }
    };
    this.updateFooter();
    setProgress(0,total);
    try{
      const res=await this.store.batchUpdateSubtasks({
        parent:plan.parent,
        items:plan.changeable.map(x=>x.task),
        action:plan.action,
        onProgress:setProgress
      });
      if(res.error){
        this.busy=false;
        this.partialResult=res;
        this.step="partial";
        if(res.updated.length)this.onSaved?.();
        if(!this.closed)this.renderView();
        else new Notice(t(this.lang,"managePartialHeader",{message:errText(res.error,this.lang,"subtaskSaveFailed")}));
        return;
      }
      const n=res.updated.length;
      this.busy=false;
      new Notice(t(this.lang,n===1?"manageUpdatedNoticeOne":"manageUpdatedNoticeOther",{n}));
      if(!this.closed)this.close(true);
      this.onSaved?.();
    }catch(e){
      this.busy=false;
      this.partialResult={updated:[],skipped:[],remaining:plan.changeable.map(x=>x.task),failedItem:null,error:e};
      this.step="partial";
      if(!this.closed)this.renderView();
      else new Notice(errText(e,this.lang,"subtaskSaveFailed"));
    }finally{
      this.busy=false;
      if(!this.closed){
        if(this.statusEl)this.statusEl.hidden=true;
        this.updateFooter();
      }
    }
  }
  renderSelectionList(){
    if(!this.listEl)return;
    const lang=this.lang;
    const prevScroll=this.contentEl?.scrollTop||0;
    const visible=this.filteredTasks();
    const visibleIds=new Set(visible.map(tk=>tk.id));
    const totalSelected=this.selectedIds.size;
    let hiddenSelected=0;
    for(const id of this.selectedIds)if(!visibleIds.has(id))hiddenSelected++;
    if(this.selSummaryEl){
      this.selSummaryEl.textContent=!totalSelected
        ?t(lang,"manageSelNone")
        :hiddenSelected>0
          ?t(lang,"manageSelCountHidden",{n:totalSelected,hidden:hiddenSelected})
          :t(lang,"manageSelCount",{n:totalSelected});
    }
    if(this.selectAllBtn)this.selectAllBtn.disabled=this.busy||!visible.some(tk=>!conflictError(tk));
    if(this.deselectAllBtn)this.deselectAllBtn.disabled=this.busy||!totalSelected;
    this.listEl.empty();
    if(!visible.length){
      this.listEl.createEl("p",{cls:"pb-muted",text:t(lang,"manageEmptyList")});
      return;
    }
    for(const tk of visible){
      const conflict=conflictError(tk);
      const disabled=this.busy||!!conflict;
      const row=this.listEl.createEl("label",{cls:"pb-manage-row",attr:{"data-subtask-id":tk.id,"data-disabled":String(disabled)}});
      const cb=row.createEl("input",{attr:{type:"checkbox","aria-label":tk.title}});
      cb.checked=!conflict&&this.selectedIds.has(tk.id);
      cb.disabled=disabled;
      cb.addEventListener("change",()=>{
        if(this.busy||conflict){cb.checked=false;return;}
        if(cb.checked)this.selectedIds.add(tk.id);
        else this.selectedIds.delete(tk.id);
        this.updateSelectionSummaryOnly();
        this.updateFooter();
      });
      const body=row.createDiv({cls:"pb-manage-row-body"});
      body.createDiv({cls:"pb-manage-row-title",text:tk.title});
      const meta=body.createDiv({cls:"pb-manage-row-meta"});
      meta.createEl("span",{cls:"pb-manage-tag",text:statusLabel(tk.status,lang)});
      if(tk.pb_exclude_progress)meta.createEl("span",{cls:"pb-manage-tag",text:t(lang,"excluded")});
      if(tk.pb_archived)meta.createEl("span",{cls:"pb-manage-tag",text:t(lang,"archived")});
      if(conflict)body.createEl("p",{cls:"pb-error",text:errText(conflict,lang)});
    }
    if(this.contentEl&&prevScroll)this.contentEl.scrollTop=prevScroll;
  }
  updateSelectionSummaryOnly(){
    const lang=this.lang;
    const visibleIds=new Set(this.filteredTasks().map(tk=>tk.id));
    const totalSelected=this.selectedIds.size;
    let hiddenSelected=0;
    for(const id of this.selectedIds)if(!visibleIds.has(id))hiddenSelected++;
    if(this.selSummaryEl){
      this.selSummaryEl.textContent=!totalSelected
        ?t(lang,"manageSelNone")
        :hiddenSelected>0
          ?t(lang,"manageSelCountHidden",{n:totalSelected,hidden:hiddenSelected})
          :t(lang,"manageSelCount",{n:totalSelected});
    }
    if(this.deselectAllBtn)this.deselectAllBtn.disabled=this.busy||!totalSelected;
  }
  renderConfirmBox(){
    if(!this.confirmBox||!this.confirmPlan)return;
    const lang=this.lang,plan=this.confirmPlan;
    this.confirmBox.empty();
    this.confirmBox.createEl("p",{cls:"pb-muted",text:t(lang,"manageConfirmActionSummary",{action:this.actionSummaryText(plan.action)})});
    const secChange=this.confirmBox.createDiv({cls:"pb-manage-confirm-sec"});
    secChange.createEl("h3",{text:t(lang,"manageConfirmChangeTitle",{n:plan.changeable.length})});
    if(plan.changeable.length){
      const ul=secChange.createEl("ul");
      for(const x of plan.changeable)ul.createEl("li",{text:x.task.title});
    }else{
      secChange.createEl("p",{cls:"pb-muted",text:t(lang,"manageConfirmNothing")});
    }
    if(plan.unchanged.length){
      const secSame=this.confirmBox.createDiv({cls:"pb-manage-confirm-sec"});
      secSame.createEl("h3",{text:t(lang,"manageConfirmUnchangedTitle",{n:plan.unchanged.length})});
      const ul=secSame.createEl("ul");
      for(const x of plan.unchanged)ul.createEl("li",{text:x.task.title});
    }
    if(plan.blocked.length){
      const secBlocked=this.confirmBox.createDiv({cls:"pb-manage-confirm-sec"});
      secBlocked.createEl("h3",{text:t(lang,"manageConfirmBlockedTitle",{n:plan.blocked.length})});
      const ul=secBlocked.createEl("ul");
      for(const x of plan.blocked)ul.createEl("li",{text:x.task.title+" — "+errText(x.reason,lang)});
    }
  }
  renderPartialBox(){
    if(!this.partialBox||!this.partialResult)return;
    const lang=this.lang,res=this.partialResult;
    this.partialBox.empty();
    this.partialBox.createEl("p",{cls:"pb-error",text:t(lang,"managePartialHeader",{message:errText(res.error,lang,"subtaskSaveFailed")})});
    if(res.failedItem){
      this.partialBox.createEl("p",{cls:"pb-muted",text:t(lang,"managePartialFailedItem",{title:res.failedItem.title,path:res.failedItem.path})});
    }
    const secUpd=this.partialBox.createDiv({cls:"pb-manage-confirm-sec"});
    secUpd.createEl("h3",{text:t(lang,"managePartialUpdatedTitle",{n:res.updated.length})});
    if(res.updated.length){
      const ul=secUpd.createEl("ul");
      for(const u of res.updated)ul.createEl("li",{text:u.item.title});
    }
    const secRem=this.partialBox.createDiv({cls:"pb-manage-confirm-sec"});
    secRem.createEl("h3",{text:t(lang,"managePartialRemainingTitle",{n:res.remaining.length})});
    if(res.remaining.length){
      const ul=secRem.createEl("ul");
      for(const r of res.remaining)ul.createEl("li",{text:r.title});
    }
    const reloadBtn=this.partialBox.createEl("button",{text:t(lang,"manageReloadBtn"),cls:"mod-cta pb-manage-reload-btn",attr:{type:"button"}});
    reloadBtn.disabled=this.busy;
    reloadBtn.addEventListener("click",()=>{
      const doneIds=new Set((res.updated||[]).map(u=>u.item.id));
      this.refreshFromVault(true,doneIds);
    });
    this.reloadBtn=reloadBtn;
  }
  updateFooter(){
    const lang=this.lang;
    const parentBlocked=!this.parent||!!conflictError(this.parent)||isLegacy(this.parent);
    if(this.cancelBtn){
      this.cancelBtn.textContent=this.step==="confirm"?t(lang,"manageBackBtn"):t(lang,"cancel");
      this.cancelBtn.disabled=this.busy;
    }
    if(this.primaryBtn){
      if(this.step==="select"){
        this.primaryBtn.hidden=false;
        this.primaryBtn.textContent=t(lang,"manageNextBtn");
        this.primaryBtn.disabled=this.busy||parentBlocked||!this.selectedIds.size;
      }else if(this.step==="confirm"){
        const n=this.confirmPlan?.changeable?.length||0;
        this.primaryBtn.hidden=false;
        this.primaryBtn.textContent=t(lang,"manageApplyBtn",{n});
        this.primaryBtn.disabled=this.busy||!n;
      }else{
        this.primaryBtn.hidden=true;
      }
    }
    if(this.searchInput)this.searchInput.disabled=this.busy;
    if(this.statusFilter)this.statusFilter.disabled=this.busy;
    if(this.progressFilter)this.progressFilter.disabled=this.busy;
    if(this.archiveFilter)this.archiveFilter.disabled=this.busy;
    if(this.actionSelect)this.actionSelect.disabled=this.busy;
    if(this.targetStatusSelect)this.targetStatusSelect.disabled=this.busy;
    if(this.targetStatusWrap)this.targetStatusWrap.hidden=this.actionType!=="status";
  }
  renderView(){
    if(this.closed)return;
    const lang=this.lang;
    if(this.noticeEl){
      this.noticeEl.textContent=this.vaultNotice||"";
      this.noticeEl.hidden=!this.vaultNotice;
    }
    const parentErr=!this.parent?pbError("errProjectNotFound"):conflictError(this.parent)||(isLegacy(this.parent)?pbError("errConvertLegacyFirst"):null);
    if(this.errorEl){
      this.errorEl.textContent=parentErr?errText(parentErr,lang):"";
    }
    if(this.selectBox)this.selectBox.hidden=this.step!=="select";
    if(this.confirmBox)this.confirmBox.hidden=this.step!=="confirm";
    if(this.partialBox)this.partialBox.hidden=this.step!=="partial";
    if(this.step==="select")this.renderSelectionList();
    else if(this.step==="confirm")this.renderConfirmBox();
    else if(this.step==="partial")this.renderPartialBox();
    this.updateFooter();
  }
  onOpen(){
    this.closed=false;
    this.store.activeDaysModals?.add(this);
    const root=this.contentEl,lang=this.lang;
    root.empty();root.addClass("pb-modal");root.addClass("pb-manage-subtasks-modal");
    applyModalDisplay(this,this.prefs);
    root.createEl("h2",{text:t(lang,"manageModalTitle",{title:this.parent?.title||""})});
    this.noticeEl=root.createEl("p",{cls:"pb-muted pb-manage-notice",attr:{role:"status","aria-live":"polite"}});
    this.noticeEl.hidden=true;
    this.errorEl=root.createEl("p",{cls:"pb-error pb-manage-error",attr:{role:"alert","aria-live":"polite"}});

    // Step 1: Selection view
    const selectBox=root.createDiv({cls:"pb-manage-select-box"});
    this.selectBox=selectBox;
    const filters=selectBox.createDiv({cls:"pb-manage-filters"});
    const searchInput=field(filters,t(lang,"manageSearchLabel"),"input",{type:"search",placeholder:t(lang,"manageSearchPlaceholder")});
    searchInput.closest?.(".pb-field")?.classList?.add("pb-manage-search");
    if(searchInput.parentElement?.parentElement?.opts)searchInput.parentElement.parentElement.opts.cls="pb-field pb-manage-search";
    this.searchInput=searchInput;
    const statusFilter=field(filters,t(lang,"statusLabel"),"select");
    addOption(statusFilter,"",t(lang,"allStatuses"));
    for(const [v,l] of statusOptions(lang))addOption(statusFilter,v,l);
    statusFilter.value=this.filter.status;
    this.statusFilter=statusFilter;
    const progressFilter=field(filters,t(lang,"progressFilterLabel"),"select");
    addOption(progressFilter,"",t(lang,"progressFilterAll"));
    addOption(progressFilter,"counted",t(lang,"progressFilterCounted"));
    addOption(progressFilter,"excluded",t(lang,"progressFilterExcluded"));
    progressFilter.value=this.filter.progress;
    this.progressFilter=progressFilter;
    const archiveFilter=field(filters,t(lang,"archiveLabel"),"select");
    addOption(archiveFilter,"active",t(lang,"archiveActive"));
    addOption(archiveFilter,"archived",t(lang,"archiveArchived"));
    addOption(archiveFilter,"all",t(lang,"archiveAll"));
    archiveFilter.value=this.filter.archive;
    this.archiveFilter=archiveFilter;

    searchInput.addEventListener("input",()=>{this.filter.query=searchInput.value;this.renderSelectionList();});
    statusFilter.addEventListener("change",()=>{this.filter.status=statusFilter.value;this.renderSelectionList();});
    progressFilter.addEventListener("change",()=>{this.filter.progress=progressFilter.value;this.renderSelectionList();});
    archiveFilter.addEventListener("change",()=>{this.filter.archive=archiveFilter.value;this.renderSelectionList();});

    const actionBox=selectBox.createDiv({cls:"pb-manage-action-box"});
    const actionSelect=field(actionBox,t(lang,"manageActionLabel"),"select");
    addOption(actionSelect,"status",t(lang,"manageActionStatus"));
    addOption(actionSelect,"archive",t(lang,"manageActionArchive"));
    addOption(actionSelect,"unarchive",t(lang,"manageActionUnarchive"));
    addOption(actionSelect,"exclude",t(lang,"manageActionExclude"));
    addOption(actionSelect,"include",t(lang,"manageActionInclude"));
    actionSelect.value=this.actionType;
    this.actionSelect=actionSelect;
    const targetStatusSelect=field(actionBox,t(lang,"manageTargetStatusLabel"),"select");
    for(const [v,l] of statusOptions(lang))addOption(targetStatusSelect,v,l);
    targetStatusSelect.value=this.targetStatus;
    this.targetStatusSelect=targetStatusSelect;
    this.targetStatusWrap=targetStatusSelect.closest?.(".pb-field")||targetStatusSelect._pbFieldWrap||targetStatusSelect.parentElement?.parentElement;
    actionSelect.addEventListener("change",()=>{this.actionType=actionSelect.value;this.updateFooter();});
    targetStatusSelect.addEventListener("change",()=>{this.targetStatus=targetStatusSelect.value;});

    const toolbar=selectBox.createDiv({cls:"pb-manage-toolbar"});
    this.selectAllBtn=toolbar.createEl("button",{text:t(lang,"manageSelectAllVisible"),attr:{type:"button"}});
    this.deselectAllBtn=toolbar.createEl("button",{text:t(lang,"manageDeselectAll"),attr:{type:"button"}});
    this.selectAllBtn.addEventListener("click",()=>this.selectAllVisible());
    this.deselectAllBtn.addEventListener("click",()=>this.deselectAll());

    this.selSummaryEl=selectBox.createEl("p",{cls:"pb-muted pb-manage-sel-summary",attr:{role:"status","aria-live":"polite"}});
    this.listEl=selectBox.createDiv({cls:"pb-manage-list"});

    // Step 2: Confirmation view
    this.confirmBox=root.createDiv({cls:"pb-manage-confirm-box"});
    this.confirmBox.hidden=true;

    // Step 3: Partial failure / reload view
    this.partialBox=root.createDiv({cls:"pb-manage-partial-box",attr:{role:"alert"}});
    this.partialBox.hidden=true;

    root.addClass("pb-has-footer");
    const actions=root.createDiv({cls:"pb-actions"});
    this.statusEl=actions.createEl("p",{cls:"pb-muted pb-manage-status",attr:{role:"status","aria-live":"polite"}});
    this.statusEl.hidden=true;
    this.cancelBtn=actions.createEl("button",{text:t(lang,"cancel"),attr:{type:"button"}});
    this.primaryBtn=actions.createEl("button",{text:t(lang,"manageNextBtn"),cls:"mod-cta",attr:{type:"button"}});
    this.cancelBtn.addEventListener("click",()=>{
      if(this.busy)return;
      if(this.step==="confirm"){
        this.step="select";
        this.confirmPlan=null;
        this.renderView();
        return;
      }
      this.close();
    });
    this.primaryBtn.addEventListener("click",()=>{
      if(this.busy)return;
      if(this.step==="select")this.goToConfirm();
      else if(this.step==="confirm")return this.applyConfirmed();
    });

    this._onKeyDown=e=>{
      if(e.key!=="Escape"||this.closed)return;
      e.preventDefault();e.stopPropagation();
      if(this.busy)return;
      this.close();
    };
    if(typeof document!=="undefined")document.addEventListener("keydown",this._onKeyDown,true);
    if(this.app.vault.offref){
      for(const ev of ["create","modify","delete","rename"]){
        this._eventRefs.push(this.app.vault.on(ev,(file,oldPath)=>this.scheduleVaultSync(file,oldPath)));
      }
    }
    this.renderView();
  }
  onClose(){
    this.closed=true;
    clearTimeout(this._vaultTimer);this._vaultTimer=null;
    this.store.activeDaysModals?.delete(this);
    if(this._onKeyDown&&typeof document!=="undefined")document.removeEventListener("keydown",this._onKeyDown,true);
    this._onKeyDown=null;
    for(const ref of this._eventRefs)try{this.app.vault.offref(ref);}catch(_){}
    this._eventRefs=[];
    this.contentEl.empty();
  }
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
// Surgically update, insert, or remove a single root scalar frontmatter key without touching
// unrelated keys, comments, whitespace, line endings, or note body. Refuses uncertain YAML.
function replaceSingleScalarFrontmatterField(raw,fm,key,nextValue){
  if(!/^[A-Za-z0-9_]+$/.test(key))throw Error("unsafe key");
  const hasKey=Object.prototype.hasOwnProperty.call(fm,key);
  if(nextValue===null&&!hasKey)return raw;
  const match=/^(\uFEFF?---[ \t]*\r?\n)([\s\S]*?)(^---[ \t]*(?:\r?\n|$))/m.exec(raw);
  if(!match||match.index!==0)throw Error("frontmatter boundaries");
  const header=match[2],offset=match[1].length,body=raw.slice(match[0].length);
  const edits=[];
  if(header.trimStart().startsWith("{")){
    const spans=jsonValueSpans(header);
    if(nextValue===null){
      const span=spans.get(key);if(!span)throw Error("missing JSON key");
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
      const span=spans.get(key);if(!span)throw Error("missing JSON key");
      edits.push({from:span.from,to:span.to,text:JSON.stringify(nextValue)});
    }else{
      const close=header.lastIndexOf("}");if(close<0)throw Error("JSON object");
      edits.push({from:close,to:close,text:(spans.size?",":"")+JSON.stringify(key)+":"+JSON.stringify(nextValue)});
    }
  }else{
    const lines=Array.from(header.matchAll(/[^\r\n]*(?:\r?\n|$)/g)).filter(m=>m[0].length).map(m=>({from:m.index,raw:m[0],text:m[0].replace(/\r?\n$/,"")}));
    const significant=lines.filter(l=>l.text.trim()&&!/^\s*#/.test(l.text));
    if(!significant.length||significant.some(l=>l.text.startsWith("\t")))throw Error("ambiguous YAML indent");
    const indent=Math.min(...significant.map(l=>l.text.match(/^ */)[0].length));
    if(nextValue===null){
      const prefix=" ".repeat(indent),pattern=new RegExp("^"+prefix+"(?:"+key+'|"'+key+'"|\''+key+"')[ \\t]*:");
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
      edits.push(...yamlValueEdits(header,key,nextValue));
    }else{
      if(lines.some(l=>/^\s*\.\.\.[ \t]*$/.test(l.text)))throw Error("YAML document end");
      if(header.length&&!header.endsWith("\n"))throw Error("frontmatter newline");
      const eol=match[1].includes("\r\n")?"\r\n":"\n";
      edits.push({from:header.length,to:header.length,text:" ".repeat(indent)+key+": "+JSON.stringify(nextValue)+eol});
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
  return result;
}
function replaceSubtaskBatchFields(raw,fm,changes){
  const match=/^(\uFEFF?---[ \t]*\r?\n)([\s\S]*?)(^---[ \t]*(?:\r?\n|$))/m.exec(raw);
  if(!match||match.index!==0)throw Error("frontmatter boundaries");
  const origBody=raw.slice(match[0].length);
  let curRaw=raw,curFm={...fm};
  for(const [key,val] of Object.entries(changes)){
    curRaw=replaceSingleScalarFrontmatterField(curRaw,curFm,key,val);
    if(val===null)delete curFm[key];
    else curFm[key]=val;
  }
  const afterMatch=/^(\uFEFF?---[ \t]*\r?\n)([\s\S]*?)(^---[ \t]*(?:\r?\n|$))/m.exec(curRaw);
  if(!afterMatch||afterMatch.index!==0||curRaw.slice(afterMatch[0].length)!==origBody)throw Error("unexpected body change");
  const parsed=parseFrontmatter(curRaw);
  const expected={...fm};
  for(const [key,val] of Object.entries(changes)){
    if(val===null)delete expected[key];
    else expected[key]=val;
  }
  if(JSON.stringify(parsed)!==JSON.stringify(expected))throw Error("unexpected YAML change");
  return curRaw;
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
      if(!placed){out.push({...item,category:cat,color:nextColor});placed=true;}
    }else out.push(item);
  }
  if(!placed)out.push({category:cat,color:nextColor});
  return out;
}
// Only skip quotes at the beginning of a scalar. Apostrophes in plain
// names (Bob's) must not hide a trailing comment. Refuse ambiguous lines.
function hasUnquotedYamlComment(s){
  if(!/(?:^|\s)#/.test(s))return false;
  const scalar=/^\s*(?:-\s+)?(?:[\w-]+:\s+)?(?:"(?:[^"\\]|\\.)*"|'(?:[^']|'')*')\s*$/;
  return !scalar.test(s);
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
      if(hasUnquotedYamlComment(comment<0?rest:rest.slice(0,comment)))throw Error("ambiguous inline YAML comment");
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
const TEMPLATE_DAYS_KEYS=["pb_template_task_days","pb_template_milestone_days"];
const TEMPLATE_SCALAR_KEYS=["category","description"];
const TEMPLATE_LIST_KEYS=["pb_template_tasks","pb_template_milestones","pb_template_task_days","pb_template_milestone_days","pb_template_task_notes"];
const TEMPLATE_PATCH_KEYS=[...TEMPLATE_SCALAR_KEYS,...TEMPLATE_LIST_KEYS];
// Partially replace or insert any subset of the 7 template fields
// (category, description, pb_template_tasks, pb_template_milestones,
// pb_template_task_days, pb_template_milestone_days, pb_template_task_notes)
// without disturbing any other YAML/JSON field, comment, whitespace, EOL, BOM, or body.
function replaceTemplateFields(raw,fm,patch){
  const keys=Object.keys(patch).filter(k=>TEMPLATE_PATCH_KEYS.includes(k));
  if(!keys.length)return raw;
  const match=/^(\uFEFF?---[ \t]*\r?\n)([\s\S]*?)(^---[ \t]*(?:\r?\n|$))/m.exec(raw);
  if(!match||match.index!==0)throw Error("frontmatter boundaries");
  const header=match[2],offset=match[1].length,body=raw.slice(match[0].length);
  const eol=match[1].includes("\r\n")?"\r\n":"\n";
  const jsonSafe=v=>JSON.stringify(v).replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029");
  const edits=[];
  if(header.trimStart().startsWith("{")){
    const spans=jsonValueSpans(header),added=[];
    for(const key of keys){
      const nextVal=patch[key];
      if(TEMPLATE_LIST_KEYS.includes(key)){if(!Array.isArray(nextVal))throw Error("non-list patch");}
      else if(typeof nextVal!=="string")throw Error("non-string scalar patch");
      if(Object.prototype.hasOwnProperty.call(fm,key)){
        const span=spans.get(key);if(!span)throw Error("missing JSON key");
        edits.push({from:span.from,to:span.to,text:jsonSafe(nextVal)});
      }else added.push(JSON.stringify(key)+":"+jsonSafe(nextVal));
    }
    if(added.length){
      const close=header.lastIndexOf("}");if(close<0)throw Error("JSON object");
      edits.push({from:close,to:close,text:(spans.size?",":"")+added.join(",")});
    }
  }else{
    const lines=Array.from(header.matchAll(/[^\r\n]*(?:\r?\n|$)/g)).filter(m=>m[0].length).map(m=>({from:m.index,raw:m[0],text:m[0].replace(/\r?\n$/,"")}));
    const significant=lines.filter(l=>l.text.trim()&&!/^\s*#/.test(l.text));
    if(!significant.length||significant.some(l=>l.text.startsWith("\t")))throw Error("ambiguous YAML indent");
    const indent=Math.min(...significant.map(l=>l.text.match(/^ */)[0].length));
    const prefix=" ".repeat(indent);
    const formatBlock=(items,suffix,itemIndent)=>{
      if(!items.length)return " []"+suffix;
      const pad=" ".repeat(itemIndent);
      return suffix+eol+items.map(item=>pad+"- "+jsonSafe(item)).join(eol);
    };
    const assertNoContinuation=fromLine=>{
      for(let j=fromLine+1;j<lines.length;j++){
        const text=lines[j].text;
        if(!text.trim()||/^\s*#/.test(text))continue;
        if(text.startsWith("\t"))throw Error("ambiguous YAML continuation");
        const spaces=text.match(/^ */)[0].length;
        if(spaces<=indent&&!/^-(?:[ \t]|$)/.test(text.slice(indent)))break;
        throw Error("ambiguous YAML continuation");
      }
    };
    const addedBlock=[];
    for(const key of keys){
      const isScalar=TEMPLATE_SCALAR_KEYS.includes(key);
      const nextVal=patch[key];
      if(isScalar){if(typeof nextVal!=="string")throw Error("non-string scalar patch");}
      else{if(!Array.isArray(nextVal))throw Error("non-list patch");}
      if(!Object.prototype.hasOwnProperty.call(fm,key)){
        if(lines.some(l=>/^\s*\.\.\.[ \t]*$/.test(l.text)))throw Error("YAML document end");
        if(header.length&&!header.endsWith("\n"))throw Error("frontmatter newline");
        addedBlock.push(isScalar?(prefix+key+": "+jsonSafe(nextVal)+eol):(prefix+key+":"+formatBlock(nextVal,"",indent+2)+eol));
        continue;
      }
      const pattern=new RegExp("^"+prefix+"(?:"+key+'|"'+key+'"|\''+key+"')[ \\t]*:");
      const indices=lines.map((l,i)=>pattern.test(l.text)?i:-1).filter(i=>i>=0);
      if(indices.length!==1)throw Error("ambiguous YAML key");
      const index=indices[0],line=lines[index],at=pattern.exec(line.text)[0].length,rest=line.text.slice(at);
      const lead=rest.match(/^[ \t]*/)[0].length,afterLead=rest.slice(lead);
      if(isScalar){
        const blockMatch=/^([|>](?:[+-]?[1-9]?|[1-9][+-]?))(?:([ \t]+#.*)|[ \t]*)$/.exec(afterLead);
        if(blockMatch){
          const suffix=blockMatch[2]||"";
          let lastContent=index,contentIndent=null;
          const explicitIndent=/[1-9]/.exec(blockMatch[1]);
          if(explicitIndent)contentIndent=indent+Number(explicitIndent[0]);
          for(let j=index+1;j<lines.length;j++){
            const text=lines[j].text;
            if(!text.trim())continue;
            if(text.startsWith("\t"))throw Error("ambiguous YAML continuation");
            const spaces=text.match(/^ */)[0].length;
            if(spaces<=indent)break;
            if(contentIndent===null){
              // The first indented nonblank line establishes scalar indentation, even for "#".
              contentIndent=spaces;
            }else if(spaces<contentIndent){
              if(/^\s*#/.test(text))break;
              throw Error("ambiguous YAML block scalar");
            }
            lastContent=j;
          }
          const endPos=lines[lastContent].from+lines[lastContent].text.length;
          edits.push({from:line.from+at,to:endPos,text:" "+jsonSafe(nextVal)+suffix});
        }else if(!afterLead||afterLead.startsWith("#")){
          const suffix=afterLead?(rest.slice(0,lead)||" ")+afterLead:"";
          assertNoContinuation(index);
          edits.push({from:line.from+at,to:line.from+line.text.length,text:" "+jsonSafe(nextVal)+suffix});
        }else if(afterLead.startsWith('"')||afterLead.startsWith("'")){
          const q=afterLead[0];
          let closeIdx=-1,escaped=false;
          for(let i=1;i<afterLead.length;i++){
            const c=afterLead[i];
            if(q==='"'){if(escaped)escaped=false;else if(c==="\\")escaped=true;else if(c==='"'){closeIdx=i;break;}}
            else{if(c==="'"&&afterLead[i+1]==="'"){i++;continue;}if(c==="'"){closeIdx=i;break;}}
          }
          if(closeIdx<0)throw Error("multiline quoted scalar");
          const tail=afterLead.slice(closeIdx+1);
          if(!/^[ \t]*(?:#.*)?$/.test(tail))throw Error("ambiguous trailing scalar tokens");
          const cIdx=tail.indexOf("#");
          const suffix=cIdx>=0?(tail.slice(0,cIdx)||" ")+tail.slice(cIdx):"";
          assertNoContinuation(index);
          edits.push({from:line.from+at,to:line.from+line.text.length,text:" "+jsonSafe(nextVal)+suffix});
        }else if(/^[|>&*!\[{]/.test(afterLead)){
          throw Error("ambiguous YAML scalar");
        }else{
          let cIdx=-1;
          for(let i=1;i<afterLead.length;i++){
            if(afterLead[i]==="#"&&/\s/.test(afterLead[i-1])){cIdx=i;break;}
          }
          const suffix=cIdx>=0?(afterLead.slice(0,cIdx).match(/[ \t]*$/)[0]||" ")+afterLead.slice(cIdx):"";
          assertNoContinuation(index);
          edits.push({from:line.from+at,to:line.from+line.text.length,text:" "+jsonSafe(nextVal)+suffix});
        }
        continue;
      }
      const nextList=nextVal;
      if(!afterLead||afterLead.startsWith("#")){
        const suffix=afterLead?(rest.slice(0,lead)||" ")+afterLead:"";
        let lastChild=index,sawInnerComment=false,itemIndent=null;
        for(let j=index+1;j<lines.length;j++){
          const text=lines[j].text;
          if(!text.trim())continue;
          if(/^\s*#/.test(text)){sawInnerComment=true;continue;}
          if(text.startsWith("\t"))throw Error("ambiguous YAML continuation");
          const spaces=text.match(/^ */)[0].length;
          if(spaces<indent)break;
          if(spaces===indent&&!/^-(?:[ \t]|$)/.test(text.slice(indent)))break;
          if(sawInnerComment||hasUnquotedYamlComment(text))throw Error("YAML comment inside template days");
          const trimmed=text.trim();
          if(/^-\s+[&*!|>]/.test(trimmed))throw Error("ambiguous YAML sequence item");
          if(itemIndent===null&&/^-(?:[ \t]|$)/.test(text.slice(spaces)))itemIndent=spaces;
          lastChild=j;
        }
        const endPos=lines[lastChild].from+lines[lastChild].text.length;
        edits.push({from:line.from+at,to:endPos,text:formatBlock(nextList,suffix,itemIndent??(indent+2))});
      }else if(afterLead.startsWith("[")){
        let depth=0,quote="",escaped=false,canQuote=true,endLine=-1,suffix="";
        for(let j=index;j<lines.length;j++){
          const seg=j===index?afterLead:lines[j].text;
          if(j>index&&seg.startsWith("\t"))throw Error("ambiguous YAML flow indent");
          let closedHere=false;
          for(let i=0;i<seg.length;i++){
            const c=seg[i];
            if(quote==='"'){if(escaped)escaped=false;else if(c==="\\")escaped=true;else if(c==='"'){quote="";canQuote=false;}continue;}
            if(quote==="'"){if(c==="'"&&seg[i+1]==="'"){i++;continue;}if(c==="'"){quote="";canQuote=false;}continue;}
            if((c==='"'||c==="'")&&canQuote){quote=c;canQuote=false;continue;}
            if(c==="#"&&(i===0||/\s/.test(seg[i-1]))){
              if(depth>0)throw Error("YAML comment inside template days");
              const ws=seg.slice(0,i).match(/[ \t]*$/)[0]||" ";
              suffix=ws+seg.slice(i);
              break;
            }
            if(depth===0&&closedHere){if(!/\s/.test(c))throw Error("ambiguous trailing flow tokens");continue;}
            if(c==="["||c==="{"){depth++;canQuote=true;continue;}
            if(c==="]"||c==="}"){depth--;canQuote=false;if(depth<0)throw Error("unbalanced flow sequence");if(depth===0){endLine=j;closedHere=true;}continue;}
            if(c===","||c===":"){canQuote=true;continue;}
            if(!/\s/.test(c))canQuote=false;
          }
          if(quote)throw Error("multiline quoted flow scalar");
          if(depth===0)break;
        }
        if(depth!==0||endLine<index)throw Error("unclosed flow sequence");
        assertNoContinuation(endLine);
        const endPos=lines[endLine].from+lines[endLine].text.length;
        edits.push({from:line.from+at,to:endPos,text:formatBlock(nextList,suffix,indent+2)});
      }else{
        const emptyScalar=/^(?:null|Null|NULL|~|""|'')([ \t]*(?:#.*)?)?$/.exec(afterLead);
        if(!emptyScalar)throw Error("ambiguous inline YAML value");
        const tail=emptyScalar[1]||"",commentIdx=tail.indexOf("#");
        const suffix=commentIdx>=0?(tail.slice(0,commentIdx)||" ")+tail.slice(commentIdx):"";
        assertNoContinuation(index);
        edits.push({from:line.from+at,to:line.from+line.text.length,text:formatBlock(nextList,suffix,indent+2)});
      }
    }
    if(addedBlock.length)edits.push({from:header.length,to:header.length,text:addedBlock.join("")});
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
  const expected={...fm};
  for(const key of keys)expected[key]=patch[key];
  if(JSON.stringify(parsed)!==JSON.stringify(expected))throw Error("unexpected YAML change");
  return result;
}
function replaceTemplateDaysFields(raw,fm,patch){
  const filtered={};
  for(const k of Object.keys(patch))if(TEMPLATE_DAYS_KEYS.includes(k))filtered[k]=patch[k];
  return replaceTemplateFields(raw,fm,filtered);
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
              if(!stopped())plugin.apiChanged=true;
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
  constructor(app,view,p){super(app);this.view=view;this.record=p;this.buttonHeld=false;this.deferredRefresh=false;this.buttonFlushTimer=null;this._buttonGuardClean=null;}
  setupButtonGuard(){
    this._buttonGuardClean?.();this._buttonGuardClean=null;
    const root=this.contentEl;
    if(!root||typeof root.addEventListener!=="function")return;
    const doc=root.ownerDocument,win=doc?.defaultView;
    const flushNow=()=>{
      clearTimeout(this.buttonFlushTimer);this.buttonFlushTimer=null;
      this.buttonHeld=false;
      const pending=this.deferredRefresh;
      this.deferredRefresh=false;
      if(pending&&this.view.sheet===this)this.refresh();
    };
    const scheduleFlush=()=>{
      if(!this.buttonHeld)return;
      clearTimeout(this.buttonFlushTimer);
      this.buttonFlushTimer=setTimeout(flushNow,0);
    };
    const onDown=e=>{
      if(e?.button!==undefined&&e.button!==0)return;
      if(e?.target?.closest?.("button")){
        this.buttonHeld=true;
        clearTimeout(this.buttonFlushTimer);this.buttonFlushTimer=null;
      }
    };
    const onClick=()=>{if(this.buttonHeld)scheduleFlush();};
    const onUp=()=>{if(this.buttonHeld)scheduleFlush();};
    const onCancel=()=>{if(this.buttonHeld)flushNow();};
    root.addEventListener("pointerdown",onDown,{capture:true,passive:true});
    root.addEventListener("mousedown",onDown,{capture:true,passive:true});
    root.addEventListener("touchstart",onDown,{capture:true,passive:true});
    root.addEventListener("click",onClick);
    win?.addEventListener?.("pointerup",onUp,{capture:true,passive:true});
    win?.addEventListener?.("mouseup",onUp,{capture:true,passive:true});
    win?.addEventListener?.("touchend",onUp,{capture:true,passive:true});
    win?.addEventListener?.("pointercancel",onCancel,{capture:true,passive:true});
    win?.addEventListener?.("touchcancel",onCancel,{capture:true,passive:true});
    win?.addEventListener?.("blur",onCancel);
    doc?.addEventListener?.("visibilitychange",onCancel);
    doc?.documentElement?.addEventListener?.("mouseleave",onCancel);
    this._buttonGuardClean=()=>{
      clearTimeout(this.buttonFlushTimer);this.buttonFlushTimer=null;
      this.buttonHeld=false;this.deferredRefresh=false;
      root.removeEventListener?.("pointerdown",onDown,{capture:true});
      root.removeEventListener?.("mousedown",onDown,{capture:true});
      root.removeEventListener?.("touchstart",onDown,{capture:true});
      root.removeEventListener?.("click",onClick);
      win?.removeEventListener?.("pointerup",onUp,{capture:true});
      win?.removeEventListener?.("mouseup",onUp,{capture:true});
      win?.removeEventListener?.("touchend",onUp,{capture:true});
      win?.removeEventListener?.("pointercancel",onCancel,{capture:true});
      win?.removeEventListener?.("touchcancel",onCancel,{capture:true});
      win?.removeEventListener?.("blur",onCancel);
      doc?.removeEventListener?.("visibilitychange",onCancel);
      doc?.documentElement?.removeEventListener?.("mouseleave",onCancel);
    };
  }
  key(p){
    const ord=this.view.kanbanOrderState(p);
    return JSON.stringify([this.view.lang(),p,this.view.categoryColor(p.category),ord?[ord.idx,ord.len,ord.busy]:null,filterTodos(this.view.todos,isTask(p)?p.id:todoScopeIds([p],p.id),"all")]);
  }
  // Follow file changes while open, so the sheet never shows older numbers than the board.
  refresh(){
    if(this.buttonHeld){this.deferredRefresh=true;return;}
    const p=this.view.projects.flatMap(x=>[x,...x.tasks]).find(x=>x.id===this.record.id);
    if(!p){this.close();new Notice(t(this.view.lang(),"sheetClosedUnavailable"));return;}
    if(this.key(p)===this.shown)return;
    this.record=p;this.draw();
  }
  onOpen(){this.view.sheet=this;this.setupButtonGuard();this.draw();}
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
  onClose(){this._buttonGuardClean?.();this._buttonGuardClean=null;if(this.view.sheet===this)this.view.sheet=null;this.contentEl.empty();}
}
class BoardView extends ItemView {
  constructor(leaf, plugin){super(leaf);this.plugin=plugin;this.store=plugin.store;this.filter={query:"",status:"",category:"",archive:"active",priority:"",progress:""};this.collapsedExcluded=readCollapsedExcluded(plugin.app);this.pendingCollapsedChanges=new Map();this._fitMiniForce=false;this.projects=[];this.categoryColors=new Map();this.alive=false;this.serial=0;this.mode="cards";this.columns=plugin.display.columns;this.timelineDays=28;this.timelineStart=dayIndex(localToday())-7;this.pending=new Set();this.lanePending=new Set();this.selectedProject="";this.lane="auto";this.expanded=new Set();this.filtersOpen=false;this.narrow=false;this.timelineLayout=plugin.display.timeline;this.todos=[];this.todoScope="all";this.todoFilter="open";this.todoQuery="";this.calendarMode="month";this.calendarAnchor=dayIndex(localToday());this.calendarSelected=this.calendarAnchor;this.toolsOpen=false;this.noticeState=null;this.loadedEventSeq=-1;this.lastDataSig=null;this.buttonHeld=false;this.deferredRender=null;this.buttonFlushTimer=null;this._buttonGuardClean=null;}
  categoryColor(category){const k=normalizeCategoryKey(category);return k?(this.categoryColors?.get(k)||""):"";}
  lang(){return this.plugin.lang();}
  getViewType(){return TYPE;}
  getDisplayText(){return APP_NAME;}
  getIcon(){return "layout-grid";}
  setupButtonGuard(){
    this._buttonGuardClean?.();this._buttonGuardClean=null;
    const grid=this.grid;
    if(!grid||typeof grid.addEventListener!=="function")return;
    const doc=grid.ownerDocument,win=doc?.defaultView;
    const flushNow=()=>{
      clearTimeout(this.buttonFlushTimer);this.buttonFlushTimer=null;
      this.buttonHeld=false;
      const pending=this.deferredRender;
      this.deferredRender=null;
      if(pending&&this.alive&&this.grid)this.renderCards(pending.listPosition);
    };
    const scheduleFlush=()=>{
      if(!this.buttonHeld)return;
      clearTimeout(this.buttonFlushTimer);
      this.buttonFlushTimer=setTimeout(flushNow,0);
    };
    const onDown=e=>{
      if(e?.button!==undefined&&e.button!==0)return;
      if(e?.target?.closest?.("button")){
        this.buttonHeld=true;
        clearTimeout(this.buttonFlushTimer);this.buttonFlushTimer=null;
      }
    };
    const onClick=()=>{if(this.buttonHeld)scheduleFlush();};
    const onUp=()=>{if(this.buttonHeld)scheduleFlush();};
    const onCancel=()=>{if(this.buttonHeld)flushNow();};
    grid.addEventListener("pointerdown",onDown,{capture:true,passive:true});
    grid.addEventListener("mousedown",onDown,{capture:true,passive:true});
    grid.addEventListener("touchstart",onDown,{capture:true,passive:true});
    grid.addEventListener("click",onClick);
    win?.addEventListener?.("pointerup",onUp,{capture:true,passive:true});
    win?.addEventListener?.("mouseup",onUp,{capture:true,passive:true});
    win?.addEventListener?.("touchend",onUp,{capture:true,passive:true});
    win?.addEventListener?.("pointercancel",onCancel,{capture:true,passive:true});
    win?.addEventListener?.("touchcancel",onCancel,{capture:true,passive:true});
    win?.addEventListener?.("blur",onCancel);
    doc?.addEventListener?.("visibilitychange",onCancel);
    doc?.documentElement?.addEventListener?.("mouseleave",onCancel);
    this._buttonGuardClean=()=>{
      clearTimeout(this.buttonFlushTimer);this.buttonFlushTimer=null;
      this.buttonHeld=false;this.deferredRender=null;
      grid.removeEventListener?.("pointerdown",onDown,{capture:true});
      grid.removeEventListener?.("mousedown",onDown,{capture:true});
      grid.removeEventListener?.("touchstart",onDown,{capture:true});
      grid.removeEventListener?.("click",onClick);
      win?.removeEventListener?.("pointerup",onUp,{capture:true});
      win?.removeEventListener?.("mouseup",onUp,{capture:true});
      win?.removeEventListener?.("touchend",onUp,{capture:true});
      win?.removeEventListener?.("pointercancel",onCancel,{capture:true});
      win?.removeEventListener?.("touchcancel",onCancel,{capture:true});
      win?.removeEventListener?.("blur",onCancel);
      doc?.removeEventListener?.("visibilitychange",onCancel);
      doc?.documentElement?.removeEventListener?.("mouseleave",onCancel);
    };
  }
  async onOpen(){
    this.alive=true;this.lastDataSig=null;
    const root=this.contentEl,lang=this.lang();
    root.empty(); root.addClass("pb-board");
    applyDisplay(root,this.plugin.display);root.setAttribute("data-pb-tools",String(this.toolsOpen));this.updateNarrow();
    if(typeof ResizeObserver!=="undefined"){
      this.resizeObserver=new ResizeObserver(()=>{
        const before=this.narrow;this.updateNarrow();
        if(before!==this.narrow&&this.grid)this.renderCards();
        else if(this.grid&&this.plugin.display.look==="blueprint")this.scheduleFitMiniTitles();
      });
      this.resizeObserver.observe(root);
    }
    const doc=root.ownerDocument;
    if(doc?.fonts){
      const onFonts=()=>{if(this.alive&&!this.plugin.unloaded&&this.plugin.display.look==="blueprint")this.scheduleFitMiniTitles(true);};
      this._fontsDoneHandler=onFonts;
      doc.fonts.addEventListener?.("loadingdone",onFonts);
      doc.fonts.ready?.then?.(onFonts)?.catch?.(()=>{});
    }
    if(typeof MutationObserver!=="undefined"&&doc?.head){
      this.styleObserver=new MutationObserver(records=>{
        if(!this.alive||this.plugin.unloaded||this.plugin.display.look!=="blueprint")return;
        for(const rec of records){
          if(rec.type==="characterData"&&rec.target?.parentNode?.nodeName==="STYLE"){this.scheduleFitMiniTitles(true);return;}
          if(rec.type==="attributes"){const nm=rec.target?.nodeName;if(nm==="STYLE"||nm==="LINK"){this.scheduleFitMiniTitles(true);return;}}
          for(const n of rec.addedNodes)if(n.nodeName==="STYLE"||n.nodeName==="LINK"){this.scheduleFitMiniTitles(true);return;}
          for(const n of rec.removedNodes)if(n.nodeName==="STYLE"||n.nodeName==="LINK"){this.scheduleFitMiniTitles(true);return;}
        }
      });
      this.styleObserver.observe(doc.head,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["href","disabled","media"]});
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
    const progressFilter=field(filters,t(lang,"progressFilterLabel"),"select");this.progressFilterSelect=progressFilter;
    this.progressFilterWrap=progressFilter.closest?.(".pb-field")||progressFilter._pbFieldWrap||progressFilter.parentElement?.parentElement;
    if(this.progressFilterWrap)this.progressFilterWrap.hidden=true;
    priority.addEventListener("change",()=>{this.filter.priority=priority.value;this.renderCards();});
    archive.addEventListener("change",()=>{this.filter.archive=archive.value;this.renderCards();});
    progressFilter.addEventListener("change",()=>{this.filter.progress=progressFilter.value;this.renderCards();});
    query.addEventListener("input",()=>{this.filter.query=query.value;this.renderCards();});
    category.addEventListener("change",()=>{this.filter.category=category.value;this.renderCards();});
    status.addEventListener("change",()=>{this.filter.status=status.value;this.renderCards();});
    const scope=field(root,t(lang,"scopeLabel"),"select");this.scope=scope;scope.addEventListener("change",()=>{
      this.selectedProject=scope.value;
      if(!this.selectedProject){this.filter.progress="";if(this.progressFilterSelect)this.progressFilterSelect.value="";}
      this.renderCards();
    });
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
    this.batchNotesButton=exportbar.createEl("button",{cls:"pb-batch-notes-bar-btn"});
    this.batchNotesButton.hidden=true;
    buttonLabel(this.batchNotesButton,t(lang,"createSubtasksFromNotesBtn"),"file-plus-2");
    this.batchNotesButton.addEventListener("click",()=>{
      const parent=this.projects.find(p=>p.id===this.selectedProject);
      if(parent)this.createSubtasksFromNotes(parent);
    });
    this.manageSubtasksButton=exportbar.createEl("button",{cls:"pb-manage-subtasks-bar-btn"});
    this.manageSubtasksButton.hidden=true;
    buttonLabel(this.manageSubtasksButton,t(lang,"manageSubtasksBtn"),"list-checks");
    this.manageSubtasksButton.addEventListener("click",()=>{
      const parent=this.projects.find(p=>p.id===this.selectedProject);
      if(parent)this.manageSubtasks(parent);
    });
    this.notice=root.createEl("p",{cls:"pb-error",attr:{role:"status","aria-live":"polite"}});
    this.issueHost=root.createDiv({cls:"pb-file-issues"});this.issueHost.hidden=true;
    this.grid=root.createDiv({cls:"pb-grid"});
    this.setupButtonGuard();
    this.updateChrome();
    await this.reload();
  }
  populateScope(){
    const lang=this.lang();
    this.scope.empty();addOption(this.scope,"",t(lang,"scopeAllProjects"));
    for(const p of this.projects)addOption(this.scope,p.id,t(lang,"scopeProjectTasks",{title:p.title}));
    if(!this.projects.some(p=>p.id===this.selectedProject)){
      this.selectedProject="";
      this.filter.progress="";
      if(this.progressFilterSelect)this.progressFilterSelect.value="";
    }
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
    if(this.progressFilterSelect){
      setFieldLabel(this.progressFilterSelect,t(lang,"progressFilterLabel"));
      this.progressFilterSelect.empty();
      addOption(this.progressFilterSelect,"",t(lang,"progressFilterAll"));
      addOption(this.progressFilterSelect,"counted",t(lang,"progressFilterCounted"));
      addOption(this.progressFilterSelect,"excluded",t(lang,"progressFilterExcluded"));
      this.progressFilterSelect.value=this.filter.progress;
    }
    setFieldLabel(this.scope,t(lang,"scopeLabel"));
    this.populateScope();
    for(const [mode,b] of this.viewButtons)buttonLabel(b,t(lang,VIEW_LABELS[mode]),VIEW_ICONS[mode]);
    setFieldLabel(this.layoutField,t(lang,"cardColumnsLabel"));
    this.layoutField.empty();
    for(const [v,k] of [["auto","optColumnsAuto"],["1","optColumns1"],["2","optColumns2"],["3","optColumns3"],["list","optColumnsList"]])addOption(this.layoutField,v,t(lang,k));
    this.layoutField.value=this.columns;
    for(const [kind,b] of this.exportButtons)buttonLabel(b,t(lang,kind==="report"?"exportReportPdf":"exportViewPdf"),"file-down");
    if(this.batchNotesButton)buttonLabel(this.batchNotesButton,t(lang,"createSubtasksFromNotesBtn"),"file-plus-2");
    if(this.manageSubtasksButton)buttonLabel(this.manageSubtasksButton,t(lang,"manageSubtasksBtn"),"list-checks");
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
  applyThemeOnly(){
    if(!this.alive)return;
    applyThemeAttrs(this.contentEl,this.plugin.display);
    if(this.drag?.layer)applyThemeAttrs(this.drag.layer,this.plugin.display);
    if(this.sheet){
      applyThemeAttrs(this.sheet.contentEl,this.plugin.display);
      if(this.sheet.modalEl)applyThemeAttrs(this.sheet.modalEl,this.plugin.display);
    }
    if(this.plugin.display.look==="blueprint")this.scheduleFitMiniTitles();
  }
  applyDisplaySettings(previous){
    const next=this.plugin.display;
    const onlyTheme=previous.lang===next.lang&&previous.font===next.font&&previous.density===next.density
      &&previous.columns===next.columns&&previous.timeline===next.timeline&&previous.fontFamily===next.fontFamily
      &&previous.iconSize===next.iconSize&&previous.cardMode===next.cardMode&&previous.look===next.look;
    if(onlyTheme){this.applyThemeOnly();return;}
    const langChanged=resolveLang(previous.lang)!==this.lang();
    const top=this.contentEl.scrollTop,snap=this.alive&&this.grid?this.captureViewState():null;
    applyDisplay(this.contentEl,next);this.updateNarrow();
    if(this.drag?.layer){this.drag.layer.setAttribute("data-pb-look",next.look);applyThemeAttrs(this.drag.layer,next);}
    if(previous.columns!==next.columns){this.columns=next.columns;if(this.layoutField)this.layoutField.value=this.columns;}
    if(previous.timeline!==next.timeline)this.timelineLayout=next.timeline;
    if(previous.look!==next.look||langChanged)this.lastScrolledTab="";
    if(this.alive&&this.grid){
      if(langChanged)this.updateChrome();
      this.renderCards();this.restoreViewState(snap,previous.cardMode===next.cardMode);
      this.sheet?.draw();
      if(top)this.contentEl.scrollTop=top;
    }
  }
  async onClose(){this.alive=false;this.lastDataSig=null;this._fitMiniCache?.clear();this.cancelFitMiniTitles();if(this._fontsDoneHandler){this.contentEl?.ownerDocument?.fonts?.removeEventListener?.("loadingdone",this._fontsDoneHandler);this._fontsDoneHandler=null;}this.styleObserver?.disconnect();this.styleObserver=null;this._buttonGuardClean?.();this._buttonGuardClean=null;this.cancelDrag();this.sheet?.close();this.serial++;this.resizeObserver?.disconnect();this.contentEl.empty();}
  cancelFitMiniTitles(){
    if(this._fitMiniRaf==null)return;
    const win=this.contentEl?.ownerDocument?.defaultView;
    if(this._fitMiniIsRaf&&win?.cancelAnimationFrame)win.cancelAnimationFrame(this._fitMiniRaf);
    else clearTimeout(this._fitMiniRaf);
    this._fitMiniRaf=null;this._fitMiniIsRaf=false;
  }
  scheduleFitMiniTitles(clearCache=false){
    if(clearCache){this._fitMiniCache?.clear();this._fitMiniForce=true;}
    if(!this.alive||this.plugin.unloaded||!this.grid||this.plugin.display.look!=="blueprint")return;
    if(this._fitMiniRaf!=null)return;
    const win=this.contentEl?.ownerDocument?.defaultView;
    if(win?.requestAnimationFrame){
      this._fitMiniIsRaf=true;
      this._fitMiniRaf=win.requestAnimationFrame(()=>{this._fitMiniRaf=null;this._fitMiniIsRaf=false;this.fitMiniTitles();});
    }else{
      this._fitMiniIsRaf=false;
      this._fitMiniRaf=setTimeout(()=>{this._fitMiniRaf=null;this._fitMiniIsRaf=false;this.fitMiniTitles();},0);
    }
  }
  fitMiddleEllipsis(text,maxWidth,measure,forceTruncate=false){
    if(!text||!(maxWidth>0)||typeof measure!=="function")return null;
    if(!forceTruncate&&measure(text)<=maxWidth)return null;
    const g=splitGraphemes(text),n=g.length;
    if(n<=2)return null;
    let lo=1,hi=n;
    while(lo<hi){
      const mid=(lo+hi+1)>>1;
      if(measure(g.slice(0,mid).join(""))<=maxWidth)lo=mid;
      else hi=mid-1;
    }
    let k=lo;
    if(k>=n){
      if(!forceTruncate)return null;
      k=Math.max(1,n-1);
    }
    let line1End=k;
    if(line1End<n&&WORD_CHAR_RE.test(g[line1End-1])&&WORD_CHAR_RE.test(g[line1End])){
      let back=line1End-1;
      while(back>0&&WORD_CHAR_RE.test(g[back-1]))back--;
      if(back>0)line1End=back;
    }
    let l1Trim=line1End;
    while(l1Trim>1&&/^\s+$/.test(g[l1Trim-1]))l1Trim--;
    let restStart=line1End;
    while(restStart<n&&/^\s+$/.test(g[restStart]))restStart++;
    const line1=g.slice(0,l1Trim).join("");
    if(restStart>=n){
      if(!forceTruncate)return null;
      return {line1,line2:"…"};
    }
    const rest=g.slice(restStart).join("");
    if(!forceTruncate&&measure(rest)<=maxWidth)return null;
    const ell="…";
    const targetW=forceTruncate?Math.max(20,maxWidth-1):maxWidth;
    if(measure(ell+g[n-1])>targetW)return {line1,line2:ell};
    const minStart=Math.min(n-1,restStart+1);
    let sLo=minStart,sHi=n-1;
    while(sLo<sHi){
      const mid=(sLo+sHi)>>1;
      if(measure(ell+g.slice(mid).join(""))<=targetW)sHi=mid;
      else sLo=mid+1;
    }
    let start=sLo;
    while(start<n-1&&/^\s+$/.test(g[start]))start++;
    return {line1,line2:ell+g.slice(start).join("")};
  }
  fitMiniTitles(){
    const force=!!this._fitMiniForce;
    this._fitMiniForce=false;
    if(!this.alive||this.plugin.unloaded||!this.grid||this.plugin.display.look!=="blueprint")return;
    if(this.mode!=="cards"&&this.mode!=="kanban"||this.mode==="cards"&&this.columns==="list")return;
    if(typeof this.grid.querySelectorAll!=="function")return;
    const doc=this.grid.ownerDocument,win=doc?.defaultView;
    if(!doc||!win||typeof win.getComputedStyle!=="function")return;
    const nodes=[...this.grid.querySelectorAll(".pb-mini h3")];
    if(!nodes.length)return;
    if(!this._measureCtx){
      const c=doc.createElement?.("canvas");
      this._measureCtx=c?.getContext?.("2d")||null;
    }
    const ctx=this._measureCtx;
    if(!ctx)return;
    // Phase 1: single batched read pass (zero DOM writes)
    const cs=win.getComputedStyle(nodes[0]);
    const fontStr=(cs.fontStyle||"normal")+" "+(cs.fontWeight||"650")+" "+(cs.fontSize||"18px")+" "+(cs.fontFamily||"sans-serif");
    const ls=cs.letterSpacing&&cs.letterSpacing!=="normal"?cs.letterSpacing:"0px";
    const fontKey=fontStr+"|"+ls;
    const items=[];
    for(const el of nodes){
      const full=el._pbFullTitle??el.getAttribute("title")??el.textContent??"";
      el._pbFullTitle=full;
      const w=el.clientWidth;
      if(!(w>0))continue;
      const middle=el.getAttribute("data-pb-middle")==="1";
      if(!force&&el._pbFitW===w&&el._pbFitFont===fontKey)continue;
      const overflow=!middle&&(el.scrollHeight>el.clientHeight+1);
      items.push({el,full,w,middle,overflow});
    }
    if(!items.length)return;
    // Phase 2: pure JS offscreen measurement (zero DOM reads or writes)
    ctx.font=fontStr;
    if("letterSpacing" in ctx)ctx.letterSpacing=ls;
    const measure=s=>ctx.measureText(s).width;
    if(!this._fitMiniCache)this._fitMiniCache=new Map();
    const cache=this._fitMiniCache;
    if(cache.size>1000)cache.clear();
    const writes=[],restored=[];
    for(const it of items){
      if(!it.middle&&!it.overflow){
        it.el._pbFitW=it.w;it.el._pbFitFont=fontKey;
        continue;
      }
      const ck=fontKey+"\0"+it.w+"\0"+(it.overflow?1:0)+"\0"+it.full;
      let res;
      if(cache.has(ck)){
        res=cache.get(ck);
      }else{
        res=this.fitMiddleEllipsis(it.full,Math.max(20,it.w-1),measure,it.overflow);
        cache.set(ck,res);
      }
      writes.push({it,res});
    }
    // Phase 3: single batched write pass
    const applyLines=(el,res)=>{
      if(el.getAttribute("data-pb-middle")==="1"&&el.childNodes?.length===2&&el.childNodes[0]?.textContent===res.line1&&el.childNodes[1]?.textContent===res.line2)return;
      el.setAttribute("data-pb-middle","1");
      el.textContent="";
      const s1=doc.createElement("span");s1.className="pb-mini-line";s1.textContent=res.line1;
      const s2=doc.createElement("span");s2.className="pb-mini-line";s2.textContent=res.line2;
      el.append(s1,s2);
    };
    for(const {it,res} of writes){
      it.el._pbFitW=it.w;it.el._pbFitFont=fontKey;
      if(!res){
        if(it.middle){
          it.el.removeAttribute("data-pb-middle");
          it.el.textContent=it.full;
          restored.push(it);
        }
        continue;
      }
      applyLines(it.el,res);
    }
    // Boundary safeguard when widening restores a title that still overflows by ~1px in DOM
    if(restored.length){
      const stillOver=restored.filter(it=>it.el.scrollHeight>it.el.clientHeight+1);
      for(const it of stillOver){
        const res=this.fitMiddleEllipsis(it.full,Math.max(20,it.w-2),measure,true);
        if(res)applyLines(it.el,res);
      }
    }
  }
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
  createSubtasksFromNotes(p){
    if(!p||isTask(p)||isLegacy(p)||!this.allowChange(p))return;
    if(p.status==="done"){new Notice(t(this.lang(),"doneParentHint"));return;}
    new BatchSubtasksModal(this.app,this.store,p,()=>this.reload()).open();
  }
  manageSubtasksDisabledReason(p,lang=this.lang()){
    if(!p||isTask(p))return "";
    const conflict=conflictError(p);
    if(conflict)return errText(conflict,lang);
    if(isLegacy(p))return t(lang,"legacyParentHint");
    if(!p.tasks?.length)return t(lang,"manageSubtasksNoTasksHint");
    return "";
  }
  manageSubtasks(p){
    if(!p||isTask(p))return;
    const reason=this.manageSubtasksDisabledReason(p);
    if(reason){new Notice(reason);return;}
    new ManageSubtasksModal(this.app,this.store,p,()=>this.reload()).open();
  }
  async reload({clearCache=false,forceRender=false}={}){
    if(!this.alive)return;
    if(clearCache){this.store.clearCache();this.plugin.todoStore.clearCache();this.plugin.categoryColorsStore?.clearCache();this.lastDataSig=null;}
    const serial=++this.serial,seq=this.plugin.vaultEventSeq||0;
    try{
      const {projects,warnings,issues}=await this.store.list();
      if(!this.alive||serial!==this.serial)return;
      // Only prune deleted project IDs from collapsed state when the project list load is complete.
      if(!warnings.length&&!(issues&&issues.length)){
        const liveIds=new Set(projects.map(p=>p.id));
        const stored=readCollapsedExcluded(this.app);
        let pruned=false;
        for(const id of [...stored]){
          if(!liveIds.has(id)){stored.delete(id);pruned=true;}
        }
        for(const id of [...this.pendingCollapsedChanges.keys()]){
          if(!liveIds.has(id))this.pendingCollapsedChanges.delete(id);
        }
        let dirty=pruned;
        if(this.pendingCollapsedChanges.size){
          for(const [id,val] of this.pendingCollapsedChanges){
            if(val)stored.add(id);else stored.delete(id);
          }
          dirty=true;
        }
        if(dirty&&saveCollapsedExcluded(this.app,stored)&&this.pendingCollapsedChanges.size){
          this.pendingCollapsedChanges.clear();
          this.collapsedExcluded=stored;
        }
        for(const id of [...this.collapsedExcluded]){
          if(!liveIds.has(id))this.collapsedExcluded.delete(id);
        }
      }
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
      if(this.buttonHeld)this.deferredRender={listPosition};
      else{this.deferredRender=null;this.renderCards(listPosition);}
    } catch(e){
      if(!this.alive||serial!==this.serial)return;
      this.loadedEventSeq=seq;
      this.projects=[];this.todos=[];this.noticeState={fatal:e};this.lastDataSig=null;
      if(this.buttonHeld)this.deferredRender={listPosition:null};
      else{this.deferredRender=null;this.renderCards();}
      this.renderNotice();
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
    this.deferredRender=null;
    const lang=this.lang();
    if(this.drag)new Notice(t(lang,"dragCancelledUpdated"));
    this.cancelDrag();
    this.contentEl.setAttribute("data-pb-mode",this.mode);
    if(["todo","dashboard","myday","calendar"].includes(this.mode)){
      buttonLabel(this.addButton,t(lang,["dashboard","calendar"].includes(this.mode)?"newProject":"newTodo"),"plus");this.addButton.disabled=false;
      if(this.batchNotesButton)this.batchNotesButton.hidden=true;
      if(this.manageSubtasksButton)this.manageSubtasksButton.hidden=true;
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
    if(!parent){
      if(this.filter.progress){this.filter.progress="";if(this.progressFilterSelect)this.progressFilterSelect.value="";}
    }
    if(this.progressFilterWrap)this.progressFilterWrap.hidden=!parent;
    const source=parent?parent.tasks:this.projects;
    buttonLabel(this.addButton,t(lang,parent?"newSubtask":"newProject"),"plus");
    this.addButton.disabled=!!parent&&(isLegacy(parent)||parent.status==="done"||!!conflictError(parent));
    if(this.batchNotesButton){
      const showBatch=!!parent&&!isLegacy(parent);
      this.batchNotesButton.hidden=!showBatch;
      if(showBatch){
        const disabled=parent.status==="done"||!!conflictError(parent);
        this.batchNotesButton.disabled=disabled;
        if(parent.status==="done")this.batchNotesButton.setAttribute("title",t(lang,"doneParentHint"));
        else this.batchNotesButton.removeAttribute?.("title");
      }
    }
    if(this.manageSubtasksButton){
      const showManage=!!parent;
      this.manageSubtasksButton.hidden=!showManage;
      if(showManage){
        const reason=this.manageSubtasksDisabledReason(parent,lang);
        this.manageSubtasksButton.disabled=!!reason;
        if(reason)this.manageSubtasksButton.setAttribute("title",reason);
        else this.manageSubtasksButton.removeAttribute?.("title");
      }
    }
    const visible=filterProjects(source,this.filter);
    const done=source.filter(p=>p.status==="done").length;
    this.setSummary([
      t(lang,"summaryAll",{n:source.length}),
      t(lang,"summaryShown",{n:visible.length}),
      t(lang,"summaryDone",{n:done}),
      t(lang,"summaryArchived",{n:source.filter(p=>p.pb_archived).length})
    ],t(lang,"summarySepWide"));
    const count=[this.filter.category,this.filter.status,this.filter.priority,this.filter.archive!=="active",!!parent&&!!this.filter.progress].filter(Boolean).length;
    this.contentEl.setAttribute("data-pb-filtered",String(!!count||!!this.filter.query.trim()));this.contentEl.setAttribute("data-pb-scoped",String(!!parent));
    buttonLabel(this.filterButton,count?t(lang,"filterCount",{n:count}):t(lang,"filter"),"sliders-horizontal");
    const restoreToggleFocus=!!this._focusExcludedToggle;
    this._focusExcludedToggle=false;
    this.grid.empty();
    if(parent&&conflictError(parent))this.grid.createEl("p",{cls:"pb-error",text:errText(conflictError(parent),lang)});
    if(parent&&(isLegacy(parent)||parent.status==="done"))this.grid.createEl("p",{cls:"pb-empty",text:t(lang,isLegacy(parent)?"legacyParentHint":"doneParentHint")});
    if(parent){const back=this.grid.createEl("button",{text:t(lang,"backAllProjects"),cls:"pb-back"});back.addEventListener("click",()=>{this.selectedProject="";this.scope.value="";this.filter.progress="";if(this.progressFilterSelect)this.progressFilterSelect.value="";this.renderCards();});}
    this.grid.setAttribute("data-mode",this.mode);
    this.grid.setAttribute("data-columns",this.columns);
    this.layoutField.hidden=this.mode!=="cards";
    if(this.layoutField.parentElement?.parentElement)this.layoutField.parentElement.parentElement.hidden=this.mode!=="cards";
    for(const [mode,b] of this.viewButtons)b.setAttribute("aria-pressed",String(mode===this.mode));
    this.ensureActiveTabVisible(false);
    if(this.mode==="kanban"){
      this.renderKanban(visible,source);
      if(this.plugin.display.look==="blueprint")this.fitMiniTitles();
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
    let excludedToggleBtn=null;
    const grouped=parent?orderSubtasksWithExcludedLast(visible):null;
    if(grouped&&grouped.excluded.length){
      for(const p of grouped.counted){
        if(listMode)this.renderListRow(this.grid,p);else this.renderCard(this.grid,p,false);
      }
      const forcedOpen=!!this.filter.query.trim()||this.filter.progress==="excluded";
      const isExpanded=forcedOpen||!this.collapsedExcluded.has(parent.id);
      const exDone=grouped.excluded.filter(x=>x.status==="done").length;
      const toggleBtn=this.grid.createEl("button",{
        cls:"pb-excluded-group-toggle",
        attr:{type:"button","aria-expanded":String(isExpanded),"data-pb-excluded-toggle":"1"}
      });
      toggleBtn.createEl("span",{cls:"pb-excluded-chevron",text:isExpanded?"▾":"▸",attr:{"aria-hidden":"true"}});
      toggleBtn.createEl("span",{text:t(lang,"excludedGroupHeading",{total:grouped.excluded.length,done:exDone})});
      if(forcedOpen){
        toggleBtn.disabled=true;
        toggleBtn.setAttribute("title",t(lang,"excludedGroupForcedHint"));
      }else{
        toggleBtn.addEventListener("click",()=>{
          const nextCollapsed=!this.collapsedExcluded.has(parent.id);
          const latest=readCollapsedExcluded(this.app);
          for(const [id,val] of this.pendingCollapsedChanges){
            if(val)latest.add(id);else latest.delete(id);
          }
          if(nextCollapsed)latest.add(parent.id);
          else latest.delete(parent.id);
          if(saveCollapsedExcluded(this.app,latest)){
            this.pendingCollapsedChanges.clear();
            this.collapsedExcluded=latest;
          }else{
            if(nextCollapsed)this.collapsedExcluded.add(parent.id);
            else this.collapsedExcluded.delete(parent.id);
            this.pendingCollapsedChanges.set(parent.id,nextCollapsed);
          }
          this._focusExcludedToggle=true;
          this.renderCards();
        });
      }
      excludedToggleBtn=toggleBtn;
      if(isExpanded){
        for(const p of grouped.excluded){
          if(listMode)this.renderListRow(this.grid,p);else this.renderCard(this.grid,p,false);
        }
      }
    }else{
      for(const p of visible){
        if(listMode)this.renderListRow(this.grid,p);else this.renderCard(this.grid,p,false);
      }
    }
    if(!listMode&&this.plugin.display.look==="blueprint")this.fitMiniTitles();
    if(cardsSnap)this.restoreViewState(cardsSnap,true);
    if(cardsTop)this.contentEl.scrollTop=cardsTop;
    if(listTop){
      const rows=listAnchors.length?new Map(Array.from(this.grid.querySelectorAll(".pb-list-row"),e=>[e.getAttribute("data-project-id"),e])):new Map();
      const anchor=listAnchors.find(a=>rows.get(a.id)?.getAttribute("data-pb-order")===a.order);
      if(anchor)this.contentEl.scrollTop+=rows.get(anchor.id).getBoundingClientRect().top-anchor.top;
      else this.contentEl.scrollTop=listTop;
    }
    if(restoreToggleFocus&&excludedToggleBtn&&typeof excludedToggleBtn.focus==="function"){
      excludedToggleBtn.focus({preventScroll:true});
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
    if(p.pb_exclude_progress)statusParts.push(t(lang,"excluded"));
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
    const heading=card.createEl("h3",{text:p.title,attr:{title:p.title}});heading._pbFullTitle=p.title;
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
    if(p.pb_exclude_progress)statusParts.push(t(lang,"excluded"));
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
      if(p.pb_exclude_progress)card.createEl("small",{text:t(lang,"excluded")});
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
      progress.createEl("span",{text:t(lang,progressTasks(p).length?"progressSubtaskAvg":"progressLabel")});progress.createEl("strong",{text:displayProgress(p)+"%"});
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
          const b=noteLabel(related,"button",this.app,path,lang);b.addEventListener("click",()=>openRelated(path));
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
      const todoFailed=this.noticeState?.todoError!==undefined;
      const ownTodos=todoFailed?[]:filterTodos(this.todos,isTask(p)?p.id:todoScopeIds([p],p.id),"all");
      const todo=shortcuts.createEl("button",{text:todoFailed?t(lang,"todosLoadFailedBtn"):t(lang,"todosBtn",{done:ownTodos.filter(x=>x.done).length,total:ownTodos.length})});
      iconButton(todo,"list-checks");todo.addEventListener("click",act(()=>{this.todoScope=p.id;this.todoFilter="open";this.todoQuery="";this.mode="todo";this.renderCards();}));
      const next=ms.find(m=>!m.done);
      if(next)card.createEl("small",{cls:"pb-milestone-caption",text:t(lang,next.date<localToday()?"nextMilestoneOverdue":"nextMilestone",{date:next.date,title:next.title})});
      const tools=card.createEl("details",{cls:"pb-card-tools"});if(mode==="detailed")tools.open=true;
      tools.createEl("summary",{text:t(lang,"moreActions")});
      if(!sheet&&kanban)this.renderOrderButtons(tools,p,false);
      if(!isTask(p)&&!isLegacy(p)){
        const addTask=tools.createEl("button",{text:t(lang,"addSubtaskBtn")});if(conflict)addTask.disabled=true;addTask.addEventListener("click",act(()=>this.edit(null,p)));
        const batchTask=tools.createEl("button",{text:t(lang,"createSubtasksFromNotesBtn"),cls:"pb-batch-notes-btn"});
        if(conflict||p.status==="done"){batchTask.disabled=true;if(p.status==="done")batchTask.setAttribute("title",t(lang,"doneParentHint"));}
        batchTask.addEventListener("click",act(()=>this.createSubtasksFromNotes(p)));
      }
      if(!isTask(p)){
        const manageBtn=tools.createEl("button",{text:t(lang,"manageSubtasksBtn"),cls:"pb-manage-subtasks-btn"});
        const manageReason=this.manageSubtasksDisabledReason(p,lang);
        if(manageReason){manageBtn.disabled=true;manageBtn.setAttribute("title",manageReason);}
        manageBtn.addEventListener("click",act(()=>this.manageSubtasks(p)));
        if(manageReason)tools.createEl("small",{cls:"pb-muted pb-manage-disabled-hint",text:manageReason});
        if(!isLegacy(p)&&p.status==="done")tools.createEl("small",{cls:"pb-muted pb-done-parent-hint",text:t(lang,"doneParentHint")});
      }
      const organize=tools.createEl("button",{text:t(lang,isLegacy(p)?"convertLegacyBtn":"organizePathBtn")});
      if(conflict)organize.disabled=true;
      organize.addEventListener("click",act(()=>{if(this.allowChange(p))new ReorganizeModal(this.app,this.store,p,()=>this.reload()).open();}));
      const buttons=card.createDiv({cls:"pb-actions"});
      const open=buttons.createEl("button",{text:t(lang,isTask(p)?"openNoteBtn":"openProjectNote")});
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
    const progress=nextProgressForStatus(p.status,p.progress,next);
    const check=p.status==="done"&&progress===100&&!progressTasks(p).length;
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
    applyThemeAttrs(layer,this.plugin.display);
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
        const b=noteLabel(related,"button",this.app,path,lang);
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
    const todoFailed=this.noticeState?.todoError!==undefined;
    let openTodos=0;for(const x of d.available)if(!x.done)openTodos++;
    for(const [key,label,value] of [
      ["parents",t(lang,"metricProjects"),d.parents.length],
      ["tasks",t(lang,"metricSubtasks"),d.tasks.length],
      ["average",t(lang,"metricAvgProgress"),d.average===null?"—":d.average+"%"],
      ["openTodos",t(lang,"metricOpenTodos"),todoFailed?"—":openTodos],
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

// Public API v1 exposes only detached data, never internal records or stores.
function apiProject(p){
  const dates=effectiveDates(p);
  return {id:p.id,parentId:p.parent_id||null,path:p.path,title:p.title,category:p.category,description:p.description,
    status:p.status,priority:p.pb_priority,countsTowardProgress:!isTask(p)||!p.pb_exclude_progress,progress:displayProgress(p),startDate:dates.start||null,dueDate:dates.due||null,
    datesFromTasks:dates.derived,archived:p.pb_archived,milestones:milestones(p).map(m=>({title:m.title,date:m.date,done:m.done})),
    relatedNotes:p.pb_related_notes.slice(),relatedFolder:p.pb_related_folder||null,updatedAt:p.updated_at,
    hasConflict:recordConflicts(p).length>0,tasks:(p.tasks||[]).map(apiProject)};
}
function apiTodo(item){
  return {id:item.id,ownerId:item.owner_id||null,path:item.path,title:item.title,notes:item.notes,dueDate:item.due_date||null,
    done:item.done,myDay:item.pb_my_day||null,relatedNotes:item.pb_related_notes.slice(),updatedAt:item.updated_at,
    hasConflict:recordConflicts(item).length>0};
}
function apiError(code,cause){
  const error=new Error(code==="UNLOADED"?"Khitshu is unloaded.":"Khitshu could not read data.");
  error.code=code;
  if(code==="READ_FAILED")error.cause=cause;
  return error;
}
function createReadApi(plugin){
  const store=plugin.store,todos=plugin.todoStore,pending=plugin.apiReads;
  const alive=()=>!plugin.unloaded&&plugin.api===api;
  const read=async(source,key,project)=>{
    if(!alive())throw apiError("UNLOADED");
    let cancel;
    const closed=new Promise((_,reject)=>{cancel=()=>reject(apiError("UNLOADED"));pending.add(cancel);});
    try{
      const result=await Promise.race([source.list(),closed]);
      if(!alive())throw apiError("UNLOADED");
      return {items:result[key].map(project),skipped:result.warnings.slice()};
    }catch(cause){
      if(!alive())throw apiError("UNLOADED");
      throw apiError("READ_FAILED",cause);
    }finally{pending.delete(cancel);}
  };
  const api=Object.freeze({apiVersion:1,pluginVersion:plugin.manifest?.version,
    capabilities:Object.freeze(["read","events"]),
    listProjects:()=>read(store,"projects",apiProject),listTodos:()=>read(todos,"items",apiTodo)});
  return api;
}
// Definite data paths can be marked immediately. Ambiguous project Markdown
// paths use the host's already-indexed metadata after the existing debounce.
function apiDataEvent(file,path,store,event){
  if(!path)return false;
  if(file instanceof TFolder)return event!=="create"&&event!=="modify"&&(isScope(path)||path===TODO_FOLDER||path.startsWith(TODO_FOLDER+"/"));
  if(!(file instanceof TFile)||!path.endsWith(".md"))return path===FOLDER||path===TODO_FOLDER;
  if(path.startsWith(TODO_FOLDER+"/"))return path.split("/").length===2;
  if(!isScope(path))return false;
  const parts=path.split("/"),cached=store.cache.get(path)?.entry;
  if(cached&&cached.kind!=="ignored")return true;
  // Capture ownership before reindexing can erase the previous marker.
  try{if(store.app.metadataCache?.getFileCache?.(file)?.frontmatter?.pb_managed===MARKER)return true;}catch(_){}
  if(parts.length===2&&ID_PATTERN.test(parts[1].slice(0,-3)))return true;
  return null; // project Markdown with unknown ownership
}
function apiIndexedCandidate(file,paths,store){
  let metadata;
  try{metadata=store.app.metadataCache?.getFileCache?.(file);}catch(_){}
  if(metadata?.frontmatter?.pb_managed===MARKER)return true;
  // Ordinary notes can be ignored when indexed. A malformed or not-yet
  // indexed candidate is conservative: its warning/data may have changed.
  if(metadata&&(metadata.frontmatter||metadata.sections?.some(s=>s.type!=="yaml")&&!metadata.sections?.some(s=>s.type==="yaml")))return false;
  return paths.some(path=>{
    const parts=path.split("/");
    return parts.length===3||parts.length===4&&parts[2]==="Tasks";
  });
}
class ProjectBoard extends Plugin {
  lang(){return resolveLang(this.display?.lang);}
  onload(){
    this.unloaded=false;this.api=null;this.apiChanged=false;this.apiReads=new Set();this.apiPendingNotes=new Map();this.apiLateNotes=new WeakSet();this.relatedRenameBatch=null;this.relatedViewDirty=false;this.settingsDirty=false;this.batchDeferredReload=false;this.display=readDisplay(this.app);this.vaultEventSeq=0;this.queueFirstAt=0;
    this.store=new ProjectStore(this.app);this.todoStore=new TodoStore(this.app,this.store);this.categoryColorsStore=new CategoryColorsStore(this.app,this.store);
    this.store.onBatchDone=changedCount=>{
      const deferred=this.batchDeferredReload;
      this.batchDeferredReload=false;
      if(this.unloaded)return;
      if(changedCount>0){this.apiChanged=true;this.invalidateReminderCheck();this.scheduleVaultReload();}
      else if(deferred)this.scheduleVaultReload();
    };
    this.registerView(TYPE,leaf=>new BoardView(leaf,this));
    const show=()=>this.activate().catch(e=>new Notice(errText(e,this.lang(),"openBoardFailed")));
    this.addRibbonIcon("layout-grid",APP_NAME,show);
    this.settingsTab=new BoardSettingTab(this.app,this);this.addSettingTab(this.settingsTab);
    this.addCommand({id:"check-reminder",name:t(this.lang(),"cmdCheckReminder"),callback:()=>this.checkReminder({force:true})});
    this.addCommand({id:"open-board",name:t(this.lang(),"cmdOpenBoard"),callback:show});
    const isTodoScope=p=>!!p&&(p===TODO_FOLDER||p.startsWith(TODO_FOLDER+"/"));
    const queue=(file,oldPath,event)=>{
      if(this.unloaded)return;
      const p=file?.path;
      const inProject=!!p&&isScope(p)||!!oldPath&&isScope(oldPath),inTodo=isTodoScope(p)||isTodoScope(oldPath),inSettings=isSettingsScope(p)||isSettingsScope(oldPath);
      if(inProject||inTodo){
        const current=apiDataEvent(file,p,this.store,event),previous=apiDataEvent(file,oldPath,this.store,event);
        if(current===true||previous===true){this.apiChanged=true;this.apiPendingNotes.delete(file);this.apiLateNotes.delete(file);}
        else if(current===null||previous===null){
          this.apiPendingNotes.set(file,{paths:[...(current===null?[p]:[]),...(previous===null?[oldPath]:[])],indexed:null});
          this.apiLateNotes.delete(file);
        }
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
    if(this.app.metadataCache?.on)this.registerEvent(this.app.metadataCache.on("changed",(file,data)=>{
      if(this.unloaded)return;
      const pending=this.apiPendingNotes.get(file),late=this.apiLateNotes.has(file);
      if(!pending&&!late||typeof data!=="string")return;
      const changed=isScope(file.path)&&this.store.parseEntry(file,data).kind!=="ignored";
      if(pending)pending.indexed=changed;
      if(pending&&changed)this.apiChanged=true;
      if(late){
        this.apiLateNotes.delete(file);
        if(changed){this.apiChanged=true;this.scheduleVaultReload();}
      }
    }));
    // Obsidian must be open for a reminder: check after start and whenever it comes back to the front.
    this.app.workspace.onLayoutReady?.(()=>this.planReminder(5000));
    if(typeof document!=="undefined")this.registerDomEvent?.(document,"visibilitychange",()=>{if(document.visibilityState==="visible")this.planReminder(5000);});
    // A desktop window left open overnight is never hidden, but it does regain focus.
    if(typeof window!=="undefined")this.registerDomEvent?.(window,"focus",()=>this.planReminder(5000));
    this.lastHostTheme=hostTheme();
    if(this.app.workspace?.on)this.registerEvent(this.app.workspace.on("css-change",()=>this.onCssChange()));
    this.themeObserver=null;
    if(typeof MutationObserver!=="undefined"&&typeof document!=="undefined"&&document.body){
      this.themeObserver=new MutationObserver(()=>this.syncHostTheme());
      this.themeObserver.observe(document.body,{attributes:true,attributeFilter:["class"]});
    }
    this.api=createReadApi(this);
    this.triggerApi("khitshu:api-ready",this.api);
  }
  onCssChange(){
    if(this.unloaded)return;
    this.syncHostTheme();
    if(this.display?.look==="blueprint"){
      for(const leaf of this.app.workspace.getLeavesOfType(TYPE)){
        if(leaf.view instanceof BoardView&&leaf.view.alive)leaf.view.scheduleFitMiniTitles(true);
      }
    }
  }
  syncHostTheme(){
    if(this.unloaded)return;
    const next=hostTheme();
    if(next===this.lastHostTheme)return;
    this.lastHostTheme=next;
    for(const leaf of this.app.workspace.getLeavesOfType(TYPE)){
      if(leaf.view instanceof BoardView&&leaf.view.alive)leaf.view.applyThemeOnly();
    }
    syncOpenModals(this.app,this.display);
    this.settingsTab?._syncTheme?.();
  }
  triggerApi(name,...args){
    // Subscribers are independent of Khitshu's load, refresh and shutdown.
    try{this.app.workspace.trigger?.(name,...args);}catch(_){}
  }
  scheduleVaultReload(){
    const now=Date.now();if(!this.queueFirstAt)this.queueFirstAt=now;
    clearTimeout(this.timer);this.timer=null;
    // A folder rename or batch creation can produce many child events. Wait for the batch work, then refresh once.
    if(this.relatedRenameBatch||this.store?.batchActive>0){
      if(this.store?.batchActive>0)this.batchDeferredReload=true;
      return;
    }
    const wait=Math.max(0,Math.min(150,this.queueFirstAt+1000-now));
    this.timer=setTimeout(()=>{
      this.timer=null;this.queueFirstAt=0;if(this.unloaded)return;
      const seq=this.vaultEventSeq,force=this.relatedViewDirty,refreshSettings=this.settingsDirty;this.relatedViewDirty=false;this.settingsDirty=false;
      for(const leaf of this.app.workspace.getLeavesOfType(TYPE)){
        if(leaf.view instanceof BoardView&&(force||leaf.view.loadedEventSeq!==seq))leaf.view.reload({forceRender:!!force});
      }
      if(refreshSettings)this.settingsTab?.refreshCategoryColors?.();
      for(const [file,note] of this.apiPendingNotes){
        if(note.indexed===true||note.indexed===null&&apiIndexedCandidate(file,note.paths,this.store))this.apiChanged=true;
        else if(note.indexed===null)this.apiLateNotes.add(file);
      }
      this.apiPendingNotes.clear();
      if(this.apiChanged&&!this.unloaded&&this.api){
        this.apiChanged=false;
        this.triggerApi("khitshu:changed");
      }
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
    syncOpenModals(this.app,next);
  }
  async activate(){
    const ws=this.app.workspace;
    let leaf=ws.getLeavesOfType(TYPE)[0];
    if(!leaf){leaf=ws.getLeaf(true);await leaf.setViewState({type:TYPE,active:true});}
    await ws.revealLeaf(leaf);
  }
  onunload(){
    const hadApi=!!this.api;
    this.api=null;this.apiChanged=false;
    for(const cancel of this.apiReads||[])cancel();this.apiReads?.clear();this.apiPendingNotes?.clear();this.apiLateNotes=new WeakSet();
    this.themeObserver?.disconnect();this.themeObserver=null;
    // Leave open boards in place; Obsidian restores them when the plugin is reloaded or updated.
    clearTimeout(this.timer);this.timer=null;this.queueFirstAt=0;clearTimeout(this.remindTimer);this.remindTimer=null;this.unloaded=true;if(this.store){this.store.unloaded=true;for(const m of [...this.store.activeDaysModals])try{m.close(true);}catch(_){}this.store.activeDaysModals.clear();this.store.renameActive=false;this.store.savedRelatedSeq.clear();this.store.clearCache();}this.todoStore?.clearCache();this.categoryColorsStore?.clearCache();this.settingsTab?.hide();this.reminder?.hide?.();
    if(hadApi)this.triggerApi("khitshu:api-closed");
  }
}
module.exports=ProjectBoard;
