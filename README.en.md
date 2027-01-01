[繁體中文](README.md)

# 起厝 Khitshu

**Khí-tshù** means "building a house" in Taiwanese. Khitshu is an Obsidian plugin for managing projects. Your projects, subtasks and to-dos are all Markdown notes in your own vault.

> **This is a personal project and still in testing.** I built it for my own use and share it as is, with no guarantee that it is free of problems or that updates will continue. **Back up your whole vault before the first install and before every update.**

## What it does

- Seven views: Cards, Board, Gantt, To-dos, Overview, Today and Calendar
- Projects, one level of subtasks, and milestones
- Project templates you can create and edit on screen, with dates calculated from a start date or a deadline
- Note templates for subtasks, and subtasks that can be left out of project progress
- Create several subtasks at once from existing notes, and change several at once
- Related notes that follow along when you rename them in Obsidian
- Drag cards on the Board to change their status or reorder them within a column
- Category colors, so projects and subtasks in the same category share a color badge
- Two looks, in light or dark. Follow Obsidian or choose for yourself
- A read-only interface that lets other plugins read your projects and to-dos
- Due reminders, checked when Obsidian is open
- PDF reports
- Traditional Chinese and English interface, on desktop, tablet and phone

## Installation

Khitshu is not in the official Obsidian plugin directory. Use one of these two ways to install it.

### With BRAT

BRAT sets the Obsidian version you need: BRAT 2.2.0 requires 1.11.4 or later.

1. Back up your whole vault.
2. In Obsidian, go to **Settings → Community plugins**, then search for, install and enable BRAT.
3. Open BRAT's settings, choose **Add beta plugin**, paste `https://github.com/emmetyu/khitshu`, and select **Latest version**.
4. Choose **Add plugin**, then check that **起厝 Khitshu** is enabled in your community plugins list.

You can check for updates with BRAT from then on. Back up first each time.

### Manually

Requires Obsidian 1.5.0 or later.

1. Back up your whole vault.
2. Download `main.js`, `manifest.json` and `styles.css` of the same version from [Releases](https://github.com/emmetyu/khitshu/releases/latest).
3. Put them in `.obsidian/plugins/project-board/` in your vault. Create the folder if it does not exist.
4. Restart Obsidian and enable **起厝 Khitshu** under **Settings → Community plugins**.

A manual install does not update itself. Replace the three files to update.

See the [changelog](CHANGELOG.md) for what changed in each version.

## First step after installing

The board does not open by itself. To open it:

1. Open the command palette.
   - Desktop: press `Ctrl + P`, or `Cmd + P` on a Mac.
   - Phone and tablet: open any note and pull down from the top.
2. Type **Open project board** and select the 起厝 Khitshu entry.
3. When the board opens, choose **New project** to create your first project.

On desktop you can also click the grid icon in the ribbon on the left. New vaults hide the ribbon by default, so you may not see it.

If the command is missing, check that **起厝 Khitshu** is enabled under **Settings → Community plugins**.

## Creating a project from a template

When you create a project, choose one under **Project template** to fill in the category, description, subtasks and milestones. Two are built in: a conference paper and a journal article.

- **New template**: start from a blank template or from a copy of the selected one.
- **Edit template**: change the category, description, subtasks, milestones and days, and reorder items.
- **Note template**: choose a note as the template for each subtask. Its content is filled in when you create the project, and you can pick a different one each time.
- **Set days**: fill in only the day numbers. Day 1 is the project start date. Days are calendar days, and items left blank get no calculated date.

If a template has days, choose **Forward from start date** or **Back from deadline**. You can change or clear the calculated dates before you save the project. The built-in templates have no days until you add them.

Editing a template does not change projects you have already created. To rename or delete a template, use Obsidian's file explorer on the notes in `Project Board Templates/`.

## Note templates and progress for subtasks

If your subtask notes often share a format, such as reading notes, write one note in your vault to use as a template.

- **Note template**: choose a note below the title when you add a subtask. Its properties and body are copied into the new note, and the original stays unchanged. The next subtask in the same project starts with the template you used last.
- **Variables**: `{{title}}` is the subtask title, `{{date}}` is the date and `{{time}}` is the time. You can set a format, such as `{{date:YYYY-MM}}`.
- **Exclude from project progress**: the subtask no longer affects the project's average progress or stops the project from being marked done. This suits items such as reference material.

Properties that Khitshu manages itself, such as `title`, `status`, `progress` and those starting with `pb_`, are not copied from the template.

## Creating several subtasks from notes

If you already have a set of notes, you can create one subtask for each of them. Each note is linked in its subtask's related materials.

1. On a project card, open **More actions** and choose **Create subtasks from notes**.
2. Add notes by searching or by folder. You can create up to 50 subtasks at a time.
3. Check the list, edit the subtask titles, then create them.

Notes already linked to a subtask in the project are marked and left unchecked. Khitshu never changes the original notes, so no link back to the project appears in them. Note templates are not applied to subtasks created this way.

## Changing several subtasks at once

On a project, open **More actions** and choose **Manage subtasks** to change the status of several subtasks, archive them, or set whether they count toward progress. Khitshu lists what will and will not change before it writes anything.

When you view a single project, subtasks excluded from progress are grouped at the end. You can collapse the group, or filter with **Progress**.

## Light and dark

Go to **Settings → Community plugins → 起厝 Khitshu → Light or dark** and choose **Follow Obsidian**, **Light** or **Dark**. It changes only Khitshu's own screens, on this device only. The settings page, notices and reminders keep Obsidian's colors, and PDFs always have a white background.

## Connecting other plugins

Other Obsidian plugins can read Khitshu projects, subtasks, milestones and to-dos, and get a notification when they change. They cannot change your data through this interface. Plugin developers can read the [API guide](API.en.md).

## Where your data is stored

Everything is a Markdown file in your vault and still opens if you disable or remove the plugin.

| Folder | Contents |
| --- | --- |
| `Project Board Projects/` | Projects and subtasks |
| `Project Board To-do/` | To-dos |
| `Project Board Templates/` | Your own templates, created when you first save one |
| `Project Board Settings/` | Category colors, created when you first choose one |
| `Project Board Exports/` | Exported PDFs |

The folder names are fixed for now. Khitshu needs no account, makes no connection to outside servers and collects no usage data.

## Backup and sync

- Copy the whole vault to a place outside the vault. A copy kept inside it is treated as duplicate files.
- Khitshu does not sync anything itself and relies on the sync method you already use. Avoid editing the same item on two devices at once, and keep Khitshu on the same version across your devices.
- When duplicate files are found, Khitshu stops changing the affected items. It never merges or deletes them for you. Back up, open and compare the listed files, move the copies you don't want out of the vault, then refresh.
- To go back to an older version, back up, then replace the three plugin files with the older ones from Releases. Leave your notes as they are.

## Current limitations

- Subtasks are one level deep.
- Custom order applies to the Board only. Other views and PDFs keep their usual order.
- There are no reminders while Obsidian is closed.
- PDF pages are images, so their text cannot be selected or searched.
- Appearance and reminder settings are stored per device and do not sync. Category colors are stored in a note and sync with your vault.
- If you rename a category, choose its color again.
- Calculated template dates include weekends and holidays.
- Note templates apply only when a subtask is created and do not change existing notes. Commands from other plugins, such as Templater, are not run.
- A note whose file or folder name contains a vertical bar (`|` or `｜`) cannot be saved as a note template in a project template. Rename it first. You can still choose it for a single project.
- If you rename or move a note used in a project template, choose it again in that template.
- Long card titles in the Blueprint look are shortened in the middle. Two titles that differ only in the middle may look the same, so open the card to see the full title.

## License

Author: emmetyu

Licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). You may use, share and adapt it for free, but you must credit the author, you may not use it commercially, and adapted versions you share must note the changes and keep the same license. See [LICENSE](LICENSE) for the full terms.

Khitshu is a third-party plugin and is not affiliated with Obsidian.
