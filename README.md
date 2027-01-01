# Zen Space

A personal workspace that keeps your plans, notes and clients on one website. It runs in the browser and needs no account.

**[Open Zen Space](https://personal-workspace-psi.vercel.app/)**

**Work in progress.** This is not the final look of the website. Feedback is welcome: https://tellonym.me/chezen/afask

## What's inside

| Page | What it does |
|---|---|
| Dashboard | A quick look at your day, money and deadlines. Click the Zen Space logo to open it. |
| Workspace | Kanban board, notes and task schedule |
| Calendar | Add your own events without signing in, or view your Google Calendar or any public one |
| Client Manager | Client details, requests and due dates |
| Day Planner | Time blocks with a separate plan for each day of the week, saved templates, quick blocks you can drag in, and your Kanban tasks and client requests |
| Workflow | A canvas for mapping out steps and decisions |
| Diaries | A notebook for ideas and stories |
| Typing Test | Typing speed and accuracy |
| Finance | Income, expenses and balance |
| Other Links | Your saved links |
| Connectors | Coming soon |

### Dynamic Island

A small bar at the top of every page with:

- Timer, Pomodoro and Stopwatch, with alarm sounds
- Notifications for finished timers, Day Planner blocks, calendar events and client deadlines
- Today's plan, where you can tick off blocks
- A clipboard for text, links and images
- Settings for sounds, Pomodoro lengths and which notifications you get

There is also a light and dark mode.

## Run it on your computer

You need [Node.js](https://nodejs.org). There is nothing else to install. Keep the folder name `personal-workspace`, then run this inside it:

```
node server.js
```

Open http://localhost:3000 in your browser.

## Your data

What you save stays in your own browser. This project has no database and does not send your entries to its author. The page does contact Google (fonts, sign-in and Calendar) and Boxicons (icons) when it loads.

Connecting Google Calendar is optional. Zen Space can only view your Google Calendar, never change it, and you can disconnect at any time.

Clearing your browser data deletes everything, so use **Settings > Export Backup** to keep a copy, and **Import Backup** to restore it or move to another browser. The Dynamic Island clipboard is not included in backups. Backup files are not encrypted and can include your Google Calendar settings, so keep them private.

Read the [Privacy Policy](https://personal-workspace-psi.vercel.app/privacy.html) and [Terms of Service](https://personal-workspace-psi.vercel.app/terms.html).

## License

Copyright (c) 2026 Chezen Anaydos. **All rights reserved.** This project is not open source: you may look at the code, but you need written permission to use or copy it. See [LICENSE](LICENSE).

Want to use something? [Contact me on GitHub](https://github.com/chezenanaydos).

## Credits

Fonts by the Plus Jakarta Sans and JetBrains Mono authors, and icons by [Boxicons](https://boxicons.com). Full details are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
