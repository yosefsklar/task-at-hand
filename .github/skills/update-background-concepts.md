# Skill: Update background-concepts.md

## Purpose

Whenever a code change introduces a **new Chrome extension concept** (a new API, pattern, or architectural decision not yet documented) into any of the following files, update `background-concepts.md` accordingly:

- `background.js`
- `popup.js`
- `manifest.json`
- Any new `*.js` or `*.html` files added to the extension root

## When to trigger

Apply this skill when:

1. A **new Chrome API** is used (e.g. `chrome.contextMenus`, `chrome.notifications`, `chrome.webRequest`).
2. A **new architectural pattern** appears (e.g. adding an options page, content scripts, or an offscreen document).
3. An **existing concept is significantly changed** (e.g. switching from `chrome.storage.local` to `chrome.storage.sync`).
4. A **new manifest permission** or capability is declared.

## How to update the document

1. Identify which concept is new or changed.
2. Check whether a section for that concept already exists in `background-concepts.md`.
   - **If the section exists**: update its content to reflect the change.
   - **If the section does not exist**: add a new numbered section at the end of the document, following the existing format:
     ```
     ## N. Concept Name
     
     Brief plain-English explanation of what the concept is.
     
     ### Why it matters / How it is used here
     
     Specific description of how the extension uses this concept.
     
     ```js
     // Minimal illustrative code snippet
     ```
     
     > **Permission required (if any):** `"permission-name"` in `manifest.json`.
     ```
3. Keep the writing style **accessible to developers unfamiliar with Chrome extensions** – avoid jargon without explanation.
4. Update the table in **§9 Extension Permissions Model** if a new permission was added.

## What NOT to change

- Do not rewrite unrelated sections.
- Do not change the document title or the introductory paragraph.
- Do not remove existing sections; only add or update.

## Example trigger

> **Code change**: `background.js` now uses `chrome.contextMenus.create(...)` to add a right-click menu item, and `manifest.json` gains the `"contextMenus"` permission.
>
> **Expected update**: Add a new section "## N. Context Menus (`chrome.contextMenus`)" explaining what context menus are and how the extension uses them, and add a row to the §9 permissions table.
