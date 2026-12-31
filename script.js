/* Zen Space. Copyright (c) 2026 Chezen Anaydos. All rights reserved. See LICENSE. */
/**
 * Zen Space — script.js
 * 1. Sidebar Toggle (brand/icon swap)
 * 2. Navigation Active Link Switching
 * 3. Dynamic Island (timer modes, notifications, settings)
 * 4. Notepad (auto-save localStorage)
 * 5. Task Manager
 */

document.addEventListener('DOMContentLoaded', () => {

    /* =========================================================
       0. STORAGE HELPERS & UI PREFERENCES
       ========================================================= */
    const STORAGE_KEYS = [
        'zen_notes_data',
        'zen_active_note_id',
        'ws-notepad',
        'ws-schedule-tasks',
        'ws-quick-tasks',
        'ws-clock-12h',
        'zen_day_planner_data',
        'zen_custom_google_cal',
        'zen_cal_api_key',
        'zen_cal_id',
        'zen_cal_mode',
        'zen_cal_oauth_client_id',
        'zen_cal_selected_ids',
        'zen_projects_data',
        'zen_pm_view',
        'zen_active_section',
        'zen_sidebar_collapsed',
        'zen_theme',
        'zen_sound_muted',
        'zen_timer_state',
        'zen_island_settings',
        'zen_island_notifs',
        'zen_typing_config',
        'zen_typing_pbs',
        'zen_typing_history',
        'zen_finance_entries',
        'zen_links_data',
        'zen_clients_data',
        'zen_diary_entries',
        'zen_workflows'
    ];

    function safeGet(key, fallback = null) {
        try {
            const val = localStorage.getItem(key);
            return val !== null ? val : fallback;
        } catch (e) {
            return fallback;
        }
    }

    function safeSet(key, value) {
        try {
            localStorage.setItem(key, value);
            return true;
        } catch (e) {
            if (e && (e.name === 'QuotaExceededError' || e.code === 22)) {
                alert('Browser storage is full. Consider removing large project images or exporting a backup from Settings.');
            }
            return false;
        }
    }

    function safeGetJSON(key, fallback = null) {
        try {
            const raw = localStorage.getItem(key);
            if (raw === null) return fallback;
            return JSON.parse(raw);
        } catch (e) {
            return fallback;
        }
    }

    function safeSetJSON(key, value) {
        return safeSet(key, JSON.stringify(value));
    }

    /* =========================================================
       1. SIDEBAR TOGGLE & THEME / SOUND PREFERENCES
       ========================================================= */
    const sidebar       = document.getElementById('workspace-sidebar');
    const sidebarToggle = document.getElementById('sidebar-toggle');
    const themeToggle   = document.getElementById('theme-toggle');
    const volumeToggle  = document.getElementById('volume-toggle');

    const savedSidebarCollapsed = safeGet('zen_sidebar_collapsed', 'true') !== 'false';
    document.body.classList.toggle('sidebar-collapsed', savedSidebarCollapsed);
    if (sidebar) sidebar.classList.toggle('collapsed', savedSidebarCollapsed);
    if (sidebarToggle) sidebarToggle.setAttribute('aria-expanded', String(!savedSidebarCollapsed));

    if (sidebarToggle) {
        sidebarToggle.addEventListener('click', () => {
            const isCollapsed = document.body.classList.toggle('sidebar-collapsed');
            if (sidebar) sidebar.classList.toggle('collapsed', isCollapsed);
            sidebarToggle.setAttribute('aria-expanded', String(!isCollapsed));
            safeSet('zen_sidebar_collapsed', String(isCollapsed));
        });
    }

    function applyTheme(theme) {
        const isDark = theme === 'dark';
        document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
        document.body.classList.toggle('dark-mode', isDark);
        if (themeToggle) {
            const icon = themeToggle.querySelector('i');
            const label = themeToggle.querySelector('span');
            if (icon) icon.className = isDark ? 'bx bx-sun' : 'bx bx-moon';
            if (label) label.textContent = isDark ? 'light' : 'mode';
        }
    }

    let currentTheme = safeGet('zen_theme', 'light');
    applyTheme(currentTheme);

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
            applyTheme(currentTheme);
            safeSet('zen_theme', currentTheme);
        });
    }

    let isSoundMuted = safeGet('zen_sound_muted', 'false') === 'true';
    function applyVolumeUI() {
        if (!volumeToggle) return;
        const icon = volumeToggle.querySelector('i');
        const label = volumeToggle.querySelector('span');
        if (icon) icon.className = isSoundMuted ? 'bx bx-volume-mute' : 'bx bx-volume-full';
        if (label) label.textContent = isSoundMuted ? 'muted' : 'volume';
    }
    applyVolumeUI();

    if (volumeToggle) {
        volumeToggle.addEventListener('click', () => {
            isSoundMuted = !isSoundMuted;
            applyVolumeUI();
            safeSet('zen_sound_muted', String(isSoundMuted));
        });
    }

    /* =========================================================
       2. NAV ACTIVE LINK SWITCHING & SECTION ROUTING
       ========================================================= */
    const navLinks    = document.querySelectorAll('.navigation-buttons a');
    const sections    = document.querySelectorAll('.ws-section');
    const pageTitleEl = document.getElementById('page-title');

    function activateSection(targetId, savePreference = true) {
        const targetSec = Array.from(sections).find(s => s.id.toLowerCase() === targetId.toLowerCase());
        if (!targetSec) return false;

        const matchingLink = Array.from(navLinks).find(l => {
            const h = l.getAttribute('href') || '';
            return h.startsWith('#') && h.substring(1).toLowerCase() === targetSec.id.toLowerCase();
        });

        navLinks.forEach(l => l.classList.remove('active'));
        if (matchingLink) matchingLink.classList.add('active');

        sections.forEach(s => s.style.display = 'none');
        targetSec.style.display = 'block';

        if (pageTitleEl && matchingLink) {
            const labelSpan = matchingLink.querySelector('span');
            if (labelSpan) pageTitleEl.textContent = labelSpan.textContent.trim();
        } else if (pageTitleEl && targetSec.dataset.title) {
            pageTitleEl.textContent = targetSec.dataset.title;
        }

        if (savePreference) safeSet('zen_active_section', targetSec.id);
        if (targetSec.id === 'typing-test') {
            window.dispatchEvent(new CustomEvent('zen:typing-test-shown'));
        }
        if (targetSec.id === 'dashboard') {
            window.dispatchEvent(new CustomEvent('zen:dashboard-shown'));
        }
        return true;
    }

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            const href = link.getAttribute('href') || '';
            if (href.startsWith('#')) {
                const targetId = href.substring(1);
                if (activateSection(targetId, true)) {
                    e.preventDefault();
                }
            }
        });
    });

    const savedSection = safeGet('zen_active_section');
    if (savedSection) {
        activateSection(savedSection, false);
    }

    /* =========================================================
       3. DYNAMIC ISLAND (timer modes, notifications, today, clipboard, settings)
       ========================================================= */
    const timerDisplay   = document.getElementById('timer-display');
    const timerStartBtn  = document.getElementById('timer-start');
    const timerPauseBtn  = document.getElementById('timer-pause');
    const timerResetBtn  = document.getElementById('timer-reset');
    const timerAlarmBtn  = document.getElementById('timer-alarm-toggle');
    const dynamicIsland  = document.getElementById('dynamic-island');

    if (timerDisplay && dynamicIsland) {
        const islandTitle   = document.getElementById('island-title');
        const islandRail    = document.getElementById('island-rail');
        const islandTabs    = Array.from(islandRail.querySelectorAll('.island-tab[data-panel]'));
        const islandModes   = document.getElementById('island-modes');
        const islandRounds  = document.getElementById('island-rounds');
        const islandConfirm = document.getElementById('island-confirm');
        const PANEL_NAMES   = { timer: 'Timer', notifications: 'Notifications', today: 'Today', clipboard: 'Clipboard', settings: 'Settings' };
        const MODE_NAMES    = { timer: 'Timer', pomodoro: 'Pomodoro', stopwatch: 'Stopwatch' };
        const PHASE_NAMES   = { focus: 'Focus', short: 'Short break', long: 'Long break' };

        const SETTING_LIMITS = { focus: [1, 180], short: [1, 60], long: [1, 120], rounds: [1, 8], volume: [0, 100] };
        const islandSettings = {
            focus: 25, short: 5, long: 15, rounds: 4, autoStart: false,
            sound: 'classic', volume: 50,
            notifyTimer: true, notifyPlanner: true, notifyClients: true, popups: false,
            hideTicked: false,
            closedView: 'last', lastView: 'timer', notifShake: true,
            place: 'center', out: [],
            ...safeGetJSON('zen_island_settings', {})
        };

        let timerMode        = 'timer';
        let timerInterval    = null;
        let timerWorker      = null;
        let timerRemaining   = 0;       // Timer and Pomodoro: seconds left while running or paused
        let timerEndAt       = null;
        let stopwatchMs      = 0;       // Stopwatch: time counted before the last pause
        let stopwatchFrom    = null;    // Stopwatch: when the current run started
        let pomoPhase        = 'focus';
        let pomoRound        = 1;
        let pendingMode      = null;
        let timerAlarmOn     = false;
        let timerAlarmFiring = false;
        let audioCtx         = null;
        let timerDigits      = '000000';
        let caretIndex       = 6;

        let menuOpen         = false;
        let menuStep         = null;    // Pending step of the open/close animation

        let pageReady        = false;   // Day Planner data is set up further down the page
        let viewKey          = '';      // What the closed island shows right now
        let viewStep         = null;
        let alertNotif       = null;    // The notification showing on the closed island
        let alertTimer       = null;
        const alertQueue     = [];

        const isExpanded = () => menuOpen;
        let dockOn           = false;   // Wide enough to pull lines out of the island
        let cardPanel        = null;    // The pulled-out line whose panel is open
        const isShowing = (panel) => cardPanel === panel || (menuOpen && dynamicIsland.dataset.panel === panel);
        const isOut = (panel) => dockOn && islandSettings.out.some(entry => entry.panel === panel);
        // A pulled-out timer only comes back to the island while its alarm rings
        const isTimerHere = () => !isOut('timer') || (timerAlarmFiring && cardPanel !== 'timer');

        /* ---- Island state and menu ---- */

        function timerState() {
            if (timerAlarmFiring) return 'alarm';
            if (timerInterval) return 'running';
            return timerRemaining > 0 || stopwatchMs > 0 ? 'paused' : 'idle';
        }

        function timerTitle() {
            if (timerMode !== 'pomodoro') return MODE_NAMES[timerMode];
            return pomoPhase === 'focus'
                ? 'Focus ' + pomoRound + ' of ' + Math.max(pomoRound, islandSettings.rounds)
                : PHASE_NAMES[pomoPhase];
        }

        // Mirrors the timer state onto the floating dynamic island:
        // idle (compact) | running | paused | alarm (island stays open while active)
        function syncIsland() {
            const state = isTimerHere() ? timerState() : 'idle';
            dynamicIsland.dataset.state = state;
            card.dataset.state = cardPanel === 'timer' ? timerState() : 'idle';
            card.dataset.mode = timerMode;
            cardTitle.textContent = cardPanel === 'timer' ? timerTitle() : PANEL_NAMES[cardPanel] || '';
            dynamicIsland.dataset.mode = timerMode;
            dynamicIsland.classList.toggle('is-active', state !== 'idle' || Boolean(alertNotif));

            const panel = dynamicIsland.dataset.panel;
            islandTitle.textContent = panel === 'timer' ? timerTitle() : PANEL_NAMES[panel];

            islandModes.querySelectorAll('.island-mode').forEach(btn => {
                btn.setAttribute('aria-pressed', String(btn.dataset.mode === timerMode));
            });
            const editable = timerMode === 'timer';
            timerDisplay.tabIndex = editable ? 0 : -1;
            timerDisplay.setAttribute('aria-readonly', String(!editable));
            renderRounds();
            syncView();
        }

        function renderRounds() {
            const done = pomoPhase === 'focus' ? pomoRound - 1 : pomoRound;
            const total = Math.max(pomoRound, islandSettings.rounds);
            islandRounds.innerHTML = '';
            for (let i = 0; i < total; i++) {
                const dot = document.createElement('span');
                if (i < done) dot.className = 'is-done';
                else if (i === done && pomoPhase === 'focus') dot.className = 'is-current';
                islandRounds.appendChild(dot);
            }
            islandRounds.setAttribute('aria-label', `${done} of ${total} rounds done`);
        }

        // The menu slides out to the sides and then drops down. Closing runs the same way back:
        // up, then in. The CSS transitions for each step last about as long as these delays.
        const MENU_SIDES_MS = 230;
        const MENU_UP_MS    = 230;

        function animateMenu(open) {
            const classes = dynamicIsland.classList;
            clearTimeout(menuStep);
            classes.remove('is-closing', 'is-narrowing');
            if (open) {
                classes.add('is-pinned', 'is-wide');
                if (!classes.contains('is-expanded')) {
                    menuStep = setTimeout(() => classes.add('is-expanded'), MENU_SIDES_MS);
                }
                return;
            }
            const slideIn = () => {
                classes.remove('is-expanded', 'is-closing', 'is-wide', 'is-pinned');
                classes.add('is-narrowing');
                dynamicIsland.dataset.panel = 'timer';
                syncIsland();
                menuStep = setTimeout(() => classes.remove('is-narrowing'), 300);
            };
            if (!classes.contains('is-expanded')) { slideIn(); return; }
            classes.add('is-closing');
            menuStep = setTimeout(slideIn, MENU_UP_MS);
        }

        // panel: 'timer' | 'notifications' | 'today' | 'clipboard' | 'settings', or null to close the menu
        function openPanel(panel) {
            if (panel && isOut(panel)) { openCard(panel); return; }
            if (panel) closeCard();
            const wasOpen = menuOpen;
            menuOpen = Boolean(panel);
            if (wasOpen && !panel) {
                // The closed island keeps showing the panel it was left on, except Settings
                const left = dynamicIsland.dataset.panel;
                if (left !== 'settings' && left !== islandSettings.lastView) {
                    islandSettings.lastView = left;
                    safeSetJSON('zen_island_settings', islandSettings);
                }
                queueAlerts();
            }
            if (panel) endAlert();
            if (panel) dynamicIsland.dataset.panel = panel;
            hideModeConfirm();
            if (panel === 'notifications') {
                renderNotifs();
                markNotifsRead();
            }
            if (panel === 'settings') renderSettings();
            if (wasOpen !== menuOpen) animateMenu(menuOpen);
            if (panel === 'today') openToday();
            if (panel === 'clipboard') openShelf();
            syncIsland();
            syncTabs();
        }

        function syncTabs() {
            const expanded = isExpanded();
            const unread = notifStore.items.filter(n => !n.read).length;
            dynamicIsland.classList.toggle('has-unread', unread > 0 && !isOut('notifications'));
            const count = unread > 99 ? '99+' : String(unread);
            document.getElementById('island-count').textContent = count;
            islandRail.title = expanded ? '' : 'Menu';
            const inside = islandTabs.filter(tab => !isOut(tab.dataset.panel));
            islandTabs.forEach((tab, i) => {
                // Spread the lines that are left from the top to the bottom
                tab.classList.toggle('is-out', !inside.includes(tab));
                tab.style.setProperty('--open-at', inside.length > 1 ? inside.indexOf(tab) / (inside.length - 1) : 0);
                const name = PANEL_NAMES[tab.dataset.panel];
                const selected = expanded && tab.dataset.panel === dynamicIsland.dataset.panel;
                tab.classList.toggle('is-selected', selected);
                if (tab.dataset.panel === 'notifications') tab.dataset.count = count;
                tab.tabIndex = expanded || i === 0 ? 0 : -1;
                tab.title = !expanded ? '' : selected ? 'Close menu' : name;
                let label = expanded ? name : 'Open menu';
                if (unread && !isOut('notifications') && (!expanded || tab.dataset.panel === 'notifications')) label += `, ${unread} unread`;
                tab.setAttribute('aria-label', label);
                if (expanded) tab.setAttribute('aria-pressed', String(selected));
                else tab.removeAttribute('aria-pressed');
            });
            syncView();
        }

        /* ---- What the closed island shows ---- */

        const glance      = document.getElementById('island-glance');
        const glanceMain  = document.getElementById('island-glance-main');
        const glanceIcon  = document.getElementById('island-glance-icon');
        const glanceShort = document.getElementById('island-glance-short');
        const glanceTitle = document.getElementById('island-glance-title');
        const glanceNote  = document.getElementById('island-glance-note');
        const glanceTick  = document.getElementById('island-glance-tick');
        let glanceBlock   = null;

        // An alarm comes first, then a new notification, then a timer in use, then whatever
        // the island was left on.
        function currentView() {
            if (timerAlarmFiring && isTimerHere()) return 'timer';
            if (alertNotif) return 'alert';
            if (!isOut('timer') && timerState() !== 'idle') return 'timer';
            const home = islandSettings.closedView === 'last' ? islandSettings.lastView : islandSettings.closedView;
            // Skip lines that were pulled out. With all four out, the island shows the clock
            const panels = ['timer', 'today', 'notifications', 'clipboard'];
            return [home, ...panels].find(panel => panels.includes(panel) && !isOut(panel)) || 'clock';
        }

        // The panel that belongs to what the closed island shows
        function viewPanel() {
            const view = currentView();
            if (view === 'alert') return 'notifications';
            return view === 'clock' || isOut(view) ? 'settings' : view;
        }

        function syncView() {
            pills.forEach((pill, panel) => fillPill(panel));
            const view = currentView();
            const key = view + (view === 'alert' ? alertNotif.key : '');
            const classes = dynamicIsland.classList;
            if (key === viewKey) {
                if (!classes.contains('is-swapping')) fillGlance(view);
                return;
            }
            const isFirst = !viewKey;
            viewKey = key;
            clearTimeout(viewStep);
            const swap = () => {
                dynamicIsland.dataset.view = view;
                fillGlance(view);
                void dynamicIsland.offsetWidth; // start the fade-in from fully hidden
                classes.remove('is-swapping');
            };
            if (isFirst || menuOpen || classes.contains('is-expanded')) { swap(); return; }
            classes.add('is-swapping');
            viewStep = setTimeout(swap, 160);
        }

        function setText(el, text) {
            if (el.textContent !== text) el.textContent = text;
        }

        // icon: a boxicons name, an image, or '' for none
        function setIcon(el, icon) {
            if (typeof icon === 'string') {
                const name = icon && `bx ${icon}`;
                if (el.dataset.icon !== name) {
                    el.innerHTML = '';
                    if (name) {
                        const i = document.createElement('i');
                        i.className = name;
                        el.appendChild(i);
                    }
                    el.dataset.icon = name;
                }
            } else if (el.dataset.icon !== icon.src) {
                el.dataset.icon = icon.src;
                el.replaceChildren(icon);
            }
            el.hidden = !icon;
        }

        // What a closed line has to say, on the island or on a pulled-out pill
        function glanceData(view) {
            if (view === 'alert') {
                return { icon: alertNotif.icon, short: alertNotif.title, title: alertNotif.title, note: alertNotif.note || 'Just now' };
            }
            if (view === 'notifications') {
                const unread = notifStore.items.filter(n => !n.read).length;
                const latest = notifStore.items[0];
                return {
                    icon: 'bx-bell', short: unread ? `${unread} new` : 'No new',
                    title: latest ? latest.title : 'No notifications',
                    note: latest ? [latest.note, notifTime(latest.at)].filter(Boolean).join(' · ') : ''
                };
            }
            if (view === 'today') {
                const block = currentBlock();
                if (!block) return { icon: 'bx-calendar-check', short: 'Free', title: 'Free', note: 'Nothing planned right now' };
                const name = block.task || 'Untitled block';
                return { icon: '', short: name, title: name, note: blockTimeLeft(block), block };
            }
            if (view === 'clipboard') {
                const item = latestShelfItem();
                if (!item) return { icon: 'bx-clipboard', short: 'Empty', title: 'Clipboard is empty', note: '' };
                return {
                    icon: item.type === 'image' ? shelfThumb(item) : shelfIcon(item),
                    short: item.type === 'image' ? 'Image' : shelfName(item), title: shelfName(item),
                    note: shelfCopied ? 'Copied' : isOut('clipboard') ? `${shelfItems.length} saved` : 'Click to copy'
                };
            }
            const now = new Date();
            const time = now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
            return { icon: '', short: time, title: time, note: now.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }) };
        }

        function fillGlance(view) {
            if (view === 'timer') return;
            const data = glanceData(view);
            glanceBlock = data.block || null;
            glanceTick.hidden = !glanceBlock;
            glanceTick.checked = Boolean(glanceBlock && glanceBlock.done);
            if (glanceBlock) glanceTick.setAttribute('aria-label', data.title);
            glance.classList.toggle('is-done', glanceTick.checked);
            glance.setAttribute('aria-live', view === 'alert' ? 'polite' : 'off');
            setIcon(glanceIcon, data.icon);
            setText(glanceShort, data.short);
            setText(glanceTitle, data.title);
            setText(glanceNote, data.note);
            glanceNote.hidden = !data.note;
        }

        glanceMain.addEventListener('click', (event) => {
            if (event.detail > 0) glanceMain.blur(); // let the pill shrink back after a mouse click
            const view = currentView();
            if (view === 'alert') { markNotifRead(alertNotif.key); endAlert(); queueAlerts(); return; }
            // Touch screens have no hover: the first tap opens the pill up
            if (!window.matchMedia('(hover: hover)').matches && !dynamicIsland.matches('.is-pinned, .is-active')) {
                dynamicIsland.classList.add('is-pinned');
                return;
            }
            if (view === 'notifications' && notifStore.items.length) {
                const latest = notifStore.items[0];
                markNotifRead(latest.key);
                openNotif(latest);
            } else if (view === 'clipboard' && latestShelfItem()) copyShelfItem(latestShelfItem());
            else openPanel(viewPanel());
        });

        // Ticks the block happening now. If ticked blocks are hidden, it stays a moment to undo a wrong click
        function tickCurrentBlock(block, done) {
            setBlockDone(block, done);
            if (done && islandSettings.hideTicked) {
                justTicked.set(block, setTimeout(() => {
                    justTicked.delete(block);
                    syncView();
                }, 1000));
            }
            syncView();
        }

        glanceTick.addEventListener('change', () => {
            if (glanceBlock) tickCurrentBlock(glanceBlock, glanceTick.checked);
            glanceTick.blur();
        });

        /* ---- New notifications on the closed island: one shake, gone after 3 seconds ---- */

        const ALERT_MS = 3000;

        // Waits while an alarm rings, the menu is open, someone is typing a time, or the page is hidden
        function showNextAlert() {
            if (alertNotif || menuOpen || timerAlarmFiring || document.hidden) return;
            if (document.activeElement === timerDisplay) return;
            const unread = new Set(notifStore.items.filter(n => !n.read).map(n => n.key));
            let next = alertQueue.shift();
            while (next && !unread.has(next.key)) next = alertQueue.shift();
            if (!next) return;
            if (isOut('notifications')) {
                // The pulled-out line already shows it: shake that instead
                const pill = pills.get('notifications');
                alertQueue.length = 0;
                if (!islandSettings.notifShake || !pill) return;
                pill.classList.remove('is-shaking');
                void pill.offsetWidth;
                pill.classList.add('is-shaking');
                return;
            }
            alertNotif = next;
            alertTimer = setTimeout(() => { endAlert(); queueAlerts(); }, ALERT_MS);
            if (islandSettings.notifShake) {
                dynamicIsland.classList.remove('is-shaking');
                void dynamicIsland.offsetWidth;
                dynamicIsland.classList.add('is-shaking');
            }
            syncIsland();
        }

        function queueAlerts() {
            setTimeout(showNextAlert, 400); // after the pill has settled
        }

        function endAlert() {
            clearTimeout(alertTimer);
            if (!alertNotif) return;
            alertNotif = null;
            dynamicIsland.classList.remove('is-shaking');
            syncIsland();
        }

        document.addEventListener('visibilitychange', queueAlerts);

        // Closed: anywhere on the three lines opens the panel the pill is showing. Open: each line opens its own
        // panel, and clicking the selected line closes the menu.
        islandRail.addEventListener('click', (event) => {
            if (!isExpanded()) { openPanel(viewPanel()); return; }
            const tab = event.target.closest('.island-tab');
            if (!tab) return;
            if (!tab.classList.contains('is-selected')) { openPanel(tab.dataset.panel); return; }
            openPanel(null);
            // After a mouse click, let go of focus so the pill can shrink back
            if (event.detail > 0) tab.blur();
            else islandTabs[0].focus();
        });

        // Tap/click the pill itself to pin it open; click outside to let it collapse again
        dynamicIsland.addEventListener('click', (event) => {
            if (event.target.closest('button, label, .timer-display, .island-panel, .island-rail, .island-tick')) return;
            if (isExpanded()) return;
            dynamicIsland.classList.toggle('is-pinned');
        });

        // Capture phase, so Escape closes the menu before the timer field can treat it as a reset
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && cardPanel) {
                const pill = pills.get(cardPanel);
                const hadFocus = card.contains(document.activeElement);
                event.preventDefault();
                event.stopPropagation();
                closeCard();
                if (hadFocus && pill) pill.querySelector('.island-pill-main').focus();
                return;
            }
            if (event.key !== 'Escape' || !isExpanded()) return;
            const hadFocus = dynamicIsland.contains(document.activeElement);
            event.preventDefault();
            event.stopPropagation();
            if (hadFocus) document.activeElement.blur();
            openPanel(null);
            if (hadFocus) islandTabs[0].focus();
        }, true);

        document.addEventListener('pointerdown', (event) => {
            if (dynamicIsland.contains(event.target)) return;
            if (!menuOpen) dynamicIsland.classList.remove('is-pinned');
            // Tapping/clicking away also ends editing, so the pill can collapse on touch screens
            // where focus would otherwise linger on the timer.
            const active = document.activeElement;
            if (active && dynamicIsland.contains(active) && typeof active.blur === 'function') {
                active.blur();
            }
            if (isExpanded()) openPanel(null);
        });

        /* ---- Alarm sounds ---- */

        // Each sound is a list of [frequency, start time, length]
        const ALARM_SOUNDS = {
            classic: { type: 'sine', gain: 1, notes: [[880, 0, 0.15], [1100, 0.2, 0.15], [880, 0.4, 0.15]] },
            chime: { type: 'triangle', gain: 1, notes: [[1047, 0, 0.5], [784, 0.22, 0.5], [659, 0.44, 0.6]] },
            soft: { type: 'sine', gain: 0.8, notes: [[440, 0, 0.45], [554, 0.35, 0.55]] },
            digital: { type: 'square', gain: 0.35, notes: [[1500, 0, 0.08], [1500, 0.14, 0.08], [1500, 0.28, 0.08], [1500, 0.42, 0.08]] }
        };

        function playAlarmTone() {
            const sound = ALARM_SOUNDS[islandSettings.sound] || ALARM_SOUNDS.classic;
            const peak = sound.gain * islandSettings.volume / 100;
            if (isSoundMuted || peak <= 0) return;
            try {
                if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
                sound.notes.forEach(([freq, delay, length]) => {
                    const at = audioCtx.currentTime + delay;
                    const osc  = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    osc.connect(gain);
                    gain.connect(audioCtx.destination);
                    osc.type = sound.type;
                    osc.frequency.setValueAtTime(freq, at);
                    gain.gain.setValueAtTime(peak, at);
                    gain.gain.exponentialRampToValueAtTime(0.001, at + length);
                    osc.start(at);
                    osc.stop(at + length);
                });
            } catch(e) {}
        }

        /* ---- Time display and typing ---- */

        function fmt(secs) {
            const safeSecs = Math.min(359999, Math.max(0, secs));
            const h = String(Math.floor(safeSecs / 3600)).padStart(2, '0');
            const m = String(Math.floor((safeSecs % 3600) / 60)).padStart(2, '0');
            const s = String(safeSecs % 60).padStart(2, '0');
            return `${h}:${m}:${s}`;
        }

        function getInputSecs() {
            const hours = Number(timerDigits.slice(0, 2));
            const minutes = Number(timerDigits.slice(2, 4));
            const seconds = Number(timerDigits.slice(4, 6));
            return hours * 3600 + minutes * 60 + seconds;
        }

        function setInputFromSecs(secs) {
            timerDigits = fmt(Math.floor(secs)).replace(/:/g, '');
        }

        function showDigits(digits) {
            timerDisplay.querySelectorAll('.timer-digit').forEach((digit, index) => {
                digit.textContent = digits[index];
            });
            positionTimerCaret();
        }

        function showInputTime() {
            showDigits(timerDigits);
        }

        function showTimerTime(secs) {
            showDigits(fmt(secs).replace(/:/g, ''));
        }

        const stopwatchNow = () => stopwatchMs + (stopwatchFrom ? Math.max(0, Date.now() - stopwatchFrom) : 0);
        const phaseSecs = () => islandSettings[pomoPhase] * 60;

        // Shows the right time for the current mode, whatever state it is in
        function showCurrentTime() {
            if (timerMode === 'stopwatch') showTimerTime(Math.floor(stopwatchNow() / 1000));
            else if (timerRemaining > 0) showTimerTime(timerRemaining);
            else if (timerMode === 'pomodoro') showTimerTime(phaseSecs());
            else showInputTime();
            fillPill('timer');
        }

        function positionTimerCaret() {
            const caret = timerDisplay.querySelector('.timer-caret');
            const digits = timerDisplay.querySelectorAll('.timer-digit');
            if (!caret || !timerDisplay.matches(':focus')) return;
            const displayRect = timerDisplay.getBoundingClientRect();
            const digitRect = caretIndex >= 6
                ? digits[5].getBoundingClientRect()
                : digits[caretIndex].getBoundingClientRect();
            const x = caretIndex >= 6 ? digitRect.right : digitRect.left;
            caret.style.left = `${x - displayRect.left}px`;
        }

        function insertTimerDigit(key) {
            if (caretIndex === 0) {
                timerDigits = `${key}${timerDigits.slice(1)}`;
                return;
            }
            const prefix = `${timerDigits.slice(0, caretIndex)}${key}`.slice(-caretIndex);
            timerDigits = `${prefix}${timerDigits.slice(caretIndex)}`;
        }

        /* ---- Running the timer ---- */

        function saveTimerState() {
            safeSetJSON('zen_timer_state', {
                hours: Number(timerDigits.slice(0, 2)),
                minutes: Number(timerDigits.slice(2, 4)),
                seconds: Number(timerDigits.slice(4, 6)),
                alarmOn: timerAlarmOn,
                remaining: timerRemaining,
                isRunning: Boolean(timerInterval),
                endAt: timerEndAt,
                mode: timerMode,
                phase: pomoPhase,
                round: pomoRound,
                stopwatchMs,
                stopwatchFrom
            });
        }

        function updateAlarmUI() {
            timerAlarmBtn.classList.toggle('alarm-active', timerAlarmOn);
            timerAlarmBtn.title = timerAlarmOn ? 'Alarm On — click to disable' : 'Alarm Off';
            timerAlarmBtn.querySelector('i').className = timerAlarmOn ? 'bx bx-bell' : 'bx bx-bell-slash';
        }

        let alarmNotifKey = '';

        function stopAlarm() {
            if (timerAlarmFiring) {
                // Stopping the alarm also counts as seeing its notification
                markNotifRead(alarmNotifKey);
                queueAlerts();
            }
            timerAlarmFiring = false;
            timerDisplay.classList.remove('timer-alarm-fire');
            syncIsland();
        }

        function startAlarm() {
            timerAlarmFiring = true;
            timerDisplay.classList.add('timer-alarm-fire');
            playAlarmTone();
            const loop = setInterval(() => {
                if (!timerAlarmFiring) { clearInterval(loop); return; }
                playAlarmTone();
            }, 1400);
        }

        function tick() {
            if (!timerInterval) return;
            if (timerMode !== 'stopwatch') {
                timerRemaining = Math.max(0, Math.ceil((timerEndAt - Date.now()) / 1000));
                if (timerRemaining <= 0) { finishCountdown(); return; }
            }
            showCurrentTime();
        }

        function startTicking() {
            timerInterval = setInterval(tick, 250);
            // Browsers slow page timers down to once a minute in background tabs, but not
            // worker timers, so this keeps the alarm on time while another tab is open.
            try {
                const url = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 1000)'], { type: 'text/javascript' }));
                timerWorker = new Worker(url);
                timerWorker.onmessage = tick;
                URL.revokeObjectURL(url);
            } catch (e) {
                timerWorker = null;
            }
            timerDisplay.classList.add('timer-running');
            timerStartBtn.style.display = 'none';
            timerPauseBtn.style.display = 'flex';
        }

        function stopTicking() {
            clearInterval(timerInterval);
            timerInterval = null;
            if (timerWorker) timerWorker.terminate();
            timerWorker = null;
            timerEndAt = null;
            timerDisplay.classList.remove('timer-running');
            timerStartBtn.style.display = 'flex';
            timerPauseBtn.style.display = 'none';
        }

        // Moves on after a finished countdown and adds its notification
        function advanceAfterFinish(endedAt) {
            timerRemaining = 0;
            let title = 'Timer finished';
            let note = '';
            if (timerMode === 'pomodoro') {
                if (pomoPhase === 'focus') {
                    title = `Focus round ${pomoRound} finished`;
                    pomoPhase = pomoRound >= islandSettings.rounds ? 'long' : 'short';
                    note = `Next: ${PHASE_NAMES[pomoPhase].toLowerCase()}, ${islandSettings[pomoPhase]} min`;
                } else {
                    title = `${PHASE_NAMES[pomoPhase]} finished`;
                    pomoRound = pomoPhase === 'long' ? 1 : pomoRound + 1;
                    pomoPhase = 'focus';
                    note = `Next: focus, ${islandSettings.focus} min`;
                }
            } else {
                timerDigits = '000000';
            }
            if (islandSettings.notifyTimer) {
                addNotif({ key: `timer-${endedAt}`, icon: 'bx-timer', title, note, target: 'timer', at: endedAt });
            }
        }

        function finishCountdown() {
            const endedAt = timerEndAt;
            stopTicking();
            advanceAfterFinish(endedAt);
            showCurrentTime();
            if (timerMode === 'pomodoro' && islandSettings.autoStart) {
                startTimer();
                if (timerAlarmOn) playAlarmTone();
                return;
            }
            saveTimerState();
            if (timerAlarmOn) {
                // The alarm takes over the pill. Anything else waits until it is stopped.
                alarmNotifKey = `timer-${endedAt}`;
                const own = alertQueue.findIndex(n => n.key === alarmNotifKey);
                if (own >= 0) alertQueue.splice(own, 1);
                if (alertNotif) alertQueue.unshift(alertNotif);
                startAlarm();
                endAlert();
            }
            syncIsland();
        }

        function startTimer() {
            if (timerInterval) return;
            stopAlarm();
            if (timerMode === 'stopwatch') {
                stopwatchFrom = Date.now();
            } else {
                if (timerRemaining === 0) {
                    timerRemaining = timerMode === 'pomodoro' ? phaseSecs() : getInputSecs();
                    if (timerRemaining === 0) return;
                }
                timerEndAt = Date.now() + timerRemaining * 1000;
            }
            startTicking();
            showCurrentTime();
            // Save after the interval exists, so a reload while running knows the timer is still running
            saveTimerState();
            syncIsland();
        }

        function pauseTimer() {
            if (timerMode === 'stopwatch') {
                stopwatchMs = stopwatchNow();
                stopwatchFrom = null;
            } else if (timerEndAt) {
                timerRemaining = Math.max(0, Math.ceil((timerEndAt - Date.now()) / 1000));
            }
            stopTicking();
            showCurrentTime();
            saveTimerState();
            syncIsland();
        }

        // Pomodoro: the first reset restarts the current round, a second one goes back to round 1
        function resetTimer() {
            const hadProgress = Boolean(timerInterval) || timerRemaining > 0;
            stopTicking();
            if (timerMode === 'pomodoro' && !hadProgress) {
                pomoPhase = 'focus';
                pomoRound = 1;
            }
            if (timerMode === 'timer') timerDigits = '000000';
            timerRemaining = 0;
            stopwatchMs = 0;
            stopwatchFrom = null;
            hideModeConfirm();
            stopAlarm();
            showCurrentTime();
            saveTimerState();
        }

        /* ---- Modes ---- */

        function hideModeConfirm() {
            pendingMode = null;
            islandConfirm.hidden = true;
            islandModes.hidden = false;
        }

        function switchMode(mode) {
            stopTicking();
            timerRemaining = 0;
            stopwatchMs = 0;
            stopwatchFrom = null;
            pomoPhase = 'focus';
            pomoRound = 1;
            timerMode = mode;
            hideModeConfirm();
            stopAlarm();
            showCurrentTime();
            saveTimerState();
        }

        islandModes.addEventListener('click', (event) => {
            const btn = event.target.closest('.island-mode');
            if (!btn || btn.dataset.mode === timerMode) return;
            const midCycle = timerMode === 'pomodoro' && (pomoRound > 1 || pomoPhase !== 'focus');
            if (!timerInterval && timerRemaining === 0 && stopwatchMs === 0 && !midCycle) {
                switchMode(btn.dataset.mode);
                return;
            }
            pendingMode = btn.dataset.mode;
            document.getElementById('island-confirm-text').textContent = `Stop ${MODE_NAMES[timerMode]}?`;
            islandModes.hidden = true;
            islandConfirm.hidden = false;
            document.getElementById('island-confirm-keep').focus();
        });

        const focusMode = () => islandModes.querySelector(`[data-mode="${timerMode}"]`).focus();
        document.getElementById('island-confirm-keep').addEventListener('click', () => {
            hideModeConfirm();
            focusMode();
        });
        document.getElementById('island-confirm-switch').addEventListener('click', () => {
            if (pendingMode) switchMode(pendingMode);
            focusMode();
        });

        /* ---- Timer controls ---- */

        timerDisplay.addEventListener('keydown', (event) => {
            if (timerInterval || timerMode !== 'timer') return;
            if (event.key === 'ArrowLeft') {
                event.preventDefault();
                caretIndex = Math.max(0, caretIndex - 1);
                positionTimerCaret();
            } else if (event.key === 'ArrowRight') {
                event.preventDefault();
                caretIndex = Math.min(6, caretIndex + 1);
                positionTimerCaret();
            } else if (/^\d$/.test(event.key)) {
                event.preventDefault();
                stopAlarm();
                timerRemaining = 0;
                timerEndAt = null;
                insertTimerDigit(event.key);
                showInputTime();
                saveTimerState();
                syncIsland();
            } else if (event.key === 'Backspace') {
                event.preventDefault();
                stopAlarm();
                timerRemaining = 0;
                timerEndAt = null;
                if (caretIndex > 0) {
                    timerDigits = `0${timerDigits.slice(0, caretIndex - 1)}${timerDigits.slice(caretIndex)}`;
                }
                showInputTime();
                saveTimerState();
                syncIsland();
            } else if (event.key === 'Delete' || event.key === 'Escape') {
                event.preventDefault();
                resetTimer();
            }
        });

        timerStartBtn.addEventListener('click', startTimer);
        timerPauseBtn.addEventListener('click', pauseTimer);
        timerResetBtn.addEventListener('click', resetTimer);
        timerDisplay.addEventListener('click', (event) => {
            if (timerAlarmFiring) stopAlarm();
            if (timerMode !== 'timer') return;
            const digit = event.target.closest('.timer-digit');
            const colon = event.target.closest('.timer-colon');
            if (digit) {
                const index = Number(digit.dataset.index);
                const rect = digit.getBoundingClientRect();
                caretIndex = index + (event.clientX >= rect.left + rect.width / 2 ? 1 : 0);
            } else if (colon) {
                caretIndex = Number(colon.nextElementSibling.querySelector('.timer-digit').dataset.index);
            } else {
                caretIndex = 6;
            }
            timerDisplay.focus();
            positionTimerCaret();
        });
        timerDisplay.addEventListener('focus', () => {
            if (timerMode !== 'timer') return;
            timerDisplay.classList.add('is-editing');
            positionTimerCaret();
        });
        timerDisplay.addEventListener('blur', () => {
            timerDisplay.classList.remove('is-editing');
            queueAlerts();
        });

        timerAlarmBtn.addEventListener('click', () => {
            if (timerAlarmFiring) { stopAlarm(); return; }
            timerAlarmOn = !timerAlarmOn;
            updateAlarmUI();
            saveTimerState();
        });

        /* ---- Notifications (second line) ---- */

        const NOTIF_KEY = 'zen_island_notifs';
        const NOTIF_MAX = 50;
        const notifList  = document.getElementById('island-notif-list');
        const notifEmpty = document.getElementById('island-notif-empty');
        const notifClear = document.getElementById('island-notif-clear');

        // items: what the list shows, newest first. seen: every key already announced, so
        // a cleared notification doesn't come back.
        let notifStore = loadNotifs();

        function loadNotifs() {
            const saved = safeGetJSON(NOTIF_KEY) || {};
            return {
                items: Array.isArray(saved.items) ? saved.items.filter(Boolean) : [],
                seen: saved.seen && typeof saved.seen === 'object' ? saved.seen : {}
            };
        }

        function saveNotifs() {
            safeSetJSON(NOTIF_KEY, notifStore);
            syncTabs();
        }

        function openNotif(notif) {
            if (notif.target === 'timer') { openPanel('timer'); return; }
            openPanel(null);
            closeCard();
            activateSection(notif.target, true);
            if (dynamicIsland.contains(document.activeElement)) document.activeElement.blur();
        }

        function addNotif(notif) {
            notifStore = loadNotifs(); // another open tab may have announced it already
            if (notifStore.seen[notif.key]) return;
            const isOpen = isShowing('notifications');
            notifStore.seen[notif.key] = Date.now();
            notifStore.items.unshift({ ...notif, read: isOpen });
            notifStore.items.length = Math.min(notifStore.items.length, NOTIF_MAX);
            if (!isOpen) {
                alertQueue.push(notif);
                queueAlerts();
            }
            saveNotifs();
            if (isOpen) renderNotifs();

            if (islandSettings.popups && window.Notification && Notification.permission === 'granted') {
                try {
                    const popup = new Notification(notif.title, { body: notif.note, tag: notif.key });
                    popup.onclick = () => { window.focus(); openNotif(notif); popup.close(); };
                } catch (e) {} // Android browsers don't allow pop-ups from a page
            }
        }

        function markNotifRead(key) {
            const notif = notifStore.items.find(n => n.key === key && !n.read);
            if (!notif) return;
            notif.read = true;
            saveNotifs();
        }

        function markNotifsRead() {
            if (!notifStore.items.some(n => !n.read)) return;
            notifStore.items.forEach(n => { n.read = true; });
            saveNotifs();
        }

        function notifTime(at) {
            const date = new Date(at);
            return date.toDateString() === new Date().toDateString()
                ? date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
                : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        }

        function renderNotifs() {
            notifList.innerHTML = '';
            notifStore.items.forEach(notif => {
                const li = document.createElement('li');
                li.classList.toggle('is-unread', !notif.read);
                li.innerHTML = `
                    <button type="button" class="island-notif">
                        <i class="bx ${esc(notif.icon)}" aria-hidden="true"></i>
                        <span>
                            <span class="island-notif-title">${esc(notif.title)}</span>
                            <span class="island-notif-note">${esc([notif.note, notifTime(notif.at)].filter(Boolean).join(' · '))}</span>
                        </span>
                    </button>
                    <button type="button" class="island-notif-x" title="Clear" aria-label="Clear ${esc(notif.title)}"><i class="bx bx-x"></i></button>`;
                li.querySelector('.island-notif').addEventListener('click', () => openNotif(notif));
                li.querySelector('.island-notif-x').addEventListener('click', () => {
                    notifStore.items = notifStore.items.filter(n => n.key !== notif.key);
                    saveNotifs();
                    renderNotifs();
                });
                notifList.appendChild(li);
            });
            notifEmpty.hidden = notifStore.items.length > 0;
            notifClear.hidden = notifStore.items.length === 0;
        }

        notifClear.addEventListener('click', () => {
            notifStore.items = [];
            saveNotifs();
            renderNotifs();
        });

        // Looks for Day Planner blocks that just started and client deadlines that are close
        function checkNotifs() {
            const now = new Date();
            const day = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;

            if (islandSettings.notifyPlanner) {
                const minutes = now.getHours() * 60 + now.getMinutes();
                const ranges = resolveTimelineRanges(dayPlanner.blocks);
                dayPlanner.blocks.forEach((block, i) => {
                    if (!ranges[i] || block.done) return;
                    const start = ranges[i].startAbs % 1440;
                    if (minutes < start || minutes >= start + 5) return;
                    addNotif({
                        key: `planner-${day}-${block.id || i}-${start}`, icon: 'bx-calendar-check',
                        title: block.task || 'Untitled block', note: 'Starting now',
                        target: 'day-planner', at: Date.now()
                    });
                });
            }

            const clients = safeGetJSON('zen_clients_data', []);
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const current = {};
            (Array.isArray(clients) ? clients : []).filter(Boolean).forEach(client => {
                if (!/^\d{4}-\d{2}-\d{2}$/.test(client.dueDate || '') || client.status === 'Past Client') return;
                const [y, m, d] = client.dueDate.split('-').map(Number);
                const days = Math.round((new Date(y, m - 1, d) - today) / 86400000);
                if (days > 3) return;
                current[`client-${client.id || client.name}-${client.dueDate}-${days < 0 ? 'overdue' : 'soon'}`] = {
                    title: client.name || 'Unnamed client',
                    note: days < 0 ? 'Deadline overdue' : days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `Due in ${days} days`
                };
            });

            // Keep listed deadlines correct: refresh the wording, drop ones that no longer apply
            const before = JSON.stringify(notifStore.items);
            notifStore.items = notifStore.items.filter(n => !n.key.startsWith('client-') || current[n.key]);
            notifStore.items.forEach(n => Object.assign(n, current[n.key]));
            Object.keys(notifStore.seen).forEach(key => {
                if (!key.startsWith('client-') && Date.now() - notifStore.seen[key] > 2 * 86400000) delete notifStore.seen[key];
            });
            if (JSON.stringify(notifStore.items) !== before) {
                saveNotifs();
                if (isShowing('notifications')) renderNotifs();
            }

            if (islandSettings.notifyClients) {
                Object.keys(current).forEach(key => addNotif({
                    key, icon: 'bx-briefcase', ...current[key], target: 'client-manager', at: Date.now()
                }));
            }
        }

        // Another tab changed the notifications
        window.addEventListener('storage', (event) => {
            if (event.key !== NOTIF_KEY) return;
            notifStore = loadNotifs();
            syncTabs();
            if (isShowing('notifications')) renderNotifs();
        });

        /* ---- Today (third line): the blocks from Day Planner ---- */

        const todayList  = document.getElementById('island-today-list');
        const todayEmpty = document.getElementById('island-today-empty');
        const justTicked = new Map(); // block -> timeout, while "Hide ticked blocks" is on

        function openToday() {
            justTicked.forEach(clearTimeout);
            justTicked.clear();
            renderToday();
            const now = todayList.querySelector('.is-now') || todayList.querySelector('li:not(.is-done)');
            todayList.scrollTop = now ? now.offsetTop - todayList.offsetTop : 0;
        }

        function isBlockNow(block) {
            const range = resolveTimelineRanges(dayPlanner.blocks)[dayPlanner.blocks.indexOf(block)];
            if (!range) return false;
            const now = new Date();
            const minutes = now.getHours() * 60 + now.getMinutes();
            // The second check covers blocks that run past midnight
            return [minutes, minutes + 1440].some(m => m >= range.startAbs && m < range.endAbs);
        }

        // The block happening now, unless it was ticked and ticked blocks are hidden
        function currentBlock() {
            if (!pageReady) return null;
            const block = dayPlanner.blocks.find(isBlockNow);
            if (!block || (block.done && islandSettings.hideTicked && !justTicked.has(block))) return null;
            return block;
        }

        function blockTimeLeft(block) {
            const range = resolveTimelineRanges(dayPlanner.blocks)[dayPlanner.blocks.indexOf(block)];
            const now = new Date();
            let minutes = now.getHours() * 60 + now.getMinutes();
            if (minutes < range.startAbs) minutes += 1440;
            const left = range.endAbs - minutes;
            const hours = Math.floor(left / 60);
            return `${[hours && `${hours}h`, left % 60 && `${left % 60}m`].filter(Boolean).join(' ')} left`;
        }

        function setBlockDone(block, done) {
            block.done = done;
            saveDayPlanner();
            renderTimeBlocks();
            if (document.getElementById('dashboard').style.display !== 'none') {
                window.dispatchEvent(new CustomEvent('zen:dashboard-shown'));
            }
            clearTimeout(justTicked.get(block));
            justTicked.delete(block);
        }

        function renderToday() {
            const scroll = todayList.scrollTop;
            const shown = dayPlanner.blocks.filter(b => !b.done || !islandSettings.hideTicked || justTicked.has(b));
            todayList.innerHTML = '';
            shown.forEach(block => {
                const li = document.createElement('li');
                const start = String(block.time || '').split(/\s*(?:-|–|\bto\b)\s*/i)[0];
                li.classList.toggle('is-done', Boolean(block.done));
                li.classList.toggle('is-now', isBlockNow(block));
                li.innerHTML = `
                    <input type="checkbox" class="island-tick" aria-label="${esc(block.task || 'Untitled block')}">
                    <span class="island-today-time">${esc(start)}</span>
                    <span class="island-today-task">${esc(block.task || 'Untitled block')}</span>`;
                const tick = li.querySelector('.island-tick');
                tick.checked = Boolean(block.done);
                tick.addEventListener('change', () => tickBlock(block, li, tick.checked));
                todayList.appendChild(li);
            });
            todayList.scrollTop = scroll;
            todayList.hidden = shown.length === 0;
            todayEmpty.hidden = shown.length > 0;
            todayEmpty.textContent = dayPlanner.blocks.length ? 'All done for today' : 'No blocks yet. Add some in Day Planner.';
        }

        function tickBlock(block, li, done) {
            li.classList.toggle('is-done', done);
            li.classList.remove('is-leaving');
            setBlockDone(block, done);
            if (!done || !islandSettings.hideTicked) return;
            // Leave a moment to undo a wrong click, then fade the block out
            justTicked.set(block, setTimeout(() => {
                li.classList.add('is-leaving');
                justTicked.set(block, setTimeout(() => {
                    justTicked.delete(block);
                    li.remove();
                    if (!todayList.children.length) renderToday();
                }, 250));
            }, 1000));
        }

        // Moves the highlight along as time passes
        function refreshTodayNow() {
            if (!isShowing('today')) return;
            const shown = dayPlanner.blocks.filter(b => !b.done || !islandSettings.hideTicked || justTicked.has(b));
            Array.from(todayList.children).forEach((li, i) => {
                li.classList.toggle('is-now', Boolean(shown[i]) && isBlockNow(shown[i]));
            });
        }

        // Day Planner edits elsewhere on the page show on the closed island right away
        ['click', 'change'].forEach(type => document.addEventListener(type, () => {
            if (currentView() === 'today' || isOut('today')) setTimeout(syncView, 0);
        }));

        /* ---- Clipboard shelf (fourth line) ----
           Kept in IndexedDB: images would quickly fill up localStorage, which the rest of the site uses. */

        const SHELF_MAX       = 10; // pinned items don't count
        const SHELF_MAX_BYTES = 15 * 1024 * 1024;
        const shelfList   = document.getElementById('island-shelf-list');
        const shelfEmpty  = document.getElementById('island-shelf-empty');
        const shelfStatus = document.getElementById('island-shelf-status');
        const shelfUrls   = new Map(); // item id -> object URL of its image
        let shelfItems    = [];        // { id, type: 'text' | 'image', text, blob, width, height, pinned, at }
        let shelfCopied   = false;
        let shelfTimer    = null;
        let shelfDb       = null;

        function openShelfDb() {
            if (!shelfDb) {
                shelfDb = new Promise((resolve, reject) => {
                    const request = indexedDB.open('zen_island_shelf', 1);
                    request.onupgradeneeded = () => request.result.createObjectStore('items', { keyPath: 'id' });
                    request.onsuccess = () => resolve(request.result);
                    request.onerror = () => reject(request.error);
                });
                shelfDb.catch(() => { shelfDb = null; });
            }
            return shelfDb;
        }

        // Runs one change on the saved items and resolves once it is really stored
        async function changeShelf(change) {
            const db = await openShelfDb();
            return new Promise((resolve, reject) => {
                const tx = db.transaction('items', 'readwrite');
                const request = change(tx.objectStore('items'));
                tx.oncomplete = () => resolve(request && request.result);
                tx.onerror = tx.onabort = () => reject(tx.error);
            });
        }

        async function loadShelf() {
            try {
                shelfItems = await changeShelf(store => store.getAll());
            } catch (e) {
                shelfSay('Can\'t open saved items in this browser');
            }
            const ids = new Set(shelfItems.map(item => item.id));
            shelfUrls.forEach((url, id) => {
                if (ids.has(id)) return;
                URL.revokeObjectURL(url);
                shelfUrls.delete(id);
            });
            renderShelf();
            syncView();
        }

        const latestShelfItem = () => shelfItems.reduce((a, b) => (!a || b.at > a.at ? b : a), null);
        const isLink    = (item) => item.type === 'text' && /^(https?:\/\/|www\.)\S+$/i.test(item.text.trim());
        const shelfIcon = (item) => isLink(item) ? 'bx-link' : 'bx-align-left';
        const shelfName = (item) => item.type === 'image'
            ? `Image · ${item.width} × ${item.height}`
            : item.text.trim().slice(0, 200).replace(/\s+/g, ' ');

        function shelfThumb(item) {
            if (!shelfUrls.has(item.id)) shelfUrls.set(item.id, URL.createObjectURL(item.blob));
            const img = document.createElement('img');
            img.src = shelfUrls.get(item.id);
            img.alt = '';
            return img;
        }

        function shelfSay(text) {
            clearTimeout(shelfTimer);
            shelfStatus.textContent = text;
            shelfTimer = setTimeout(() => {
                shelfCopied = false;
                shelfStatus.textContent = 'or press Ctrl+V';
                syncView();
            }, text === 'Copied' ? 1500 : 5000);
        }

        function openShelf() {
            clearTimeout(shelfTimer);
            shelfCopied = false;
            shelfStatus.textContent = 'or press Ctrl+V';
            renderShelf();
            shelfList.scrollTop = 0;
            loadShelf(); // another open tab may have changed it
        }

        function renderShelf() {
            const scroll = shelfList.scrollTop;
            shelfList.innerHTML = '';
            [...shelfItems].sort((a, b) => Boolean(b.pinned) - Boolean(a.pinned) || b.at - a.at).forEach(item => {
                const name = shelfName(item);
                const li = document.createElement('li');
                li.classList.toggle('is-pinned-item', Boolean(item.pinned));
                li.innerHTML = `
                    <button type="button" class="island-shelf-item">
                        <span class="island-shelf-icon" aria-hidden="true"></span>
                        <span class="island-shelf-name">${esc(name)}</span>
                    </button>
                    <button type="button" class="island-notif-x island-shelf-pin" title="${item.pinned ? 'Unpin' : 'Pin to top'}"
                        aria-label="Pin ${esc(name)}" aria-pressed="${Boolean(item.pinned)}"><i class="bx bx-pin"></i></button>
                    <button type="button" class="island-notif-x" title="Remove" aria-label="Remove ${esc(name)}"><i class="bx bx-x"></i></button>`;
                const icon = li.querySelector('.island-shelf-icon');
                if (item.type === 'image') icon.appendChild(shelfThumb(item));
                else icon.innerHTML = `<i class="bx ${shelfIcon(item)}"></i>`;
                const [copyBtn, pinBtn, removeBtn] = li.querySelectorAll('button');
                copyBtn.title = 'Copy';
                copyBtn.addEventListener('click', () => copyShelfItem(item));
                pinBtn.addEventListener('click', () => updateShelf(store => store.put({ ...item, pinned: !item.pinned })));
                removeBtn.addEventListener('click', () => updateShelf(store => store.delete(item.id)));
                shelfList.appendChild(li);
            });
            shelfList.scrollTop = scroll;
            shelfList.hidden = shelfItems.length === 0;
            shelfEmpty.hidden = shelfItems.length > 0;
        }

        async function updateShelf(change) {
            try {
                await changeShelf(change);
                await loadShelf();
                return true;
            } catch (e) {
                shelfSay(e && e.name === 'QuotaExceededError' ? 'Not saved: browser storage is full' : 'Couldn\'t save that');
                return false;
            }
        }

        async function addToShelf(content) {
            const at = Date.now();
            let item = { id: `${at}-${Math.random().toString(36).slice(2, 8)}`, at, pinned: false, ...content };
            if (item.type === 'image') {
                if (item.blob.size > SHELF_MAX_BYTES) { shelfSay('That image is over 15 MB'); return; }
                try {
                    const bitmap = await createImageBitmap(item.blob);
                    item.width = bitmap.width;
                    item.height = bitmap.height;
                    bitmap.close();
                } catch (e) { shelfSay('That image can\'t be read'); return; }
            } else {
                // Windows adds its own line endings, which would make the same text look different
                item.text = item.text.replace(/\r\n/g, '\n');
                // Saving the same text again moves it to the top
                const same = shelfItems.find(other => other.type === 'text' && other.text === item.text);
                if (same) item = { ...same, at };
            }
            const old = shelfItems.filter(other => !other.pinned && other.id !== item.id)
                .sort((a, b) => b.at - a.at).slice(item.pinned ? SHELF_MAX : SHELF_MAX - 1);
            const saved = await updateShelf(store => {
                old.forEach(other => store.delete(other.id));
                return store.put(item);
            });
            if (!saved) return;
            shelfList.scrollTop = 0;
            shelfSay('Saved');
        }

        async function toPng(blob) {
            if (blob.type === 'image/png') return blob;
            const bitmap = await createImageBitmap(blob);
            const canvas = document.createElement('canvas');
            canvas.width = bitmap.width;
            canvas.height = bitmap.height;
            canvas.getContext('2d').drawImage(bitmap, 0, 0);
            return new Promise((resolve, reject) => canvas.toBlob(png => png ? resolve(png) : reject(new Error('No PNG')), 'image/png'));
        }

        async function copyShelfItem(item) {
            try {
                if (item.type === 'image') {
                    await navigator.clipboard.write([new ClipboardItem({ 'image/png': toPng(item.blob) })]);
                } else await navigator.clipboard.writeText(item.text);
                shelfCopied = true;
                shelfSay('Copied');
            } catch (e) {
                shelfSay('Your browser blocked copying');
            }
            syncView();
        }

        document.getElementById('island-shelf-paste').addEventListener('click', async () => {
            try {
                for (const entry of await navigator.clipboard.read()) {
                    const text = entry.types.includes('text/plain') ? await (await entry.getType('text/plain')).text() : '';
                    if (text.trim()) { await addToShelf({ type: 'text', text }); return; }
                    const image = entry.types.find(type => type.startsWith('image/'));
                    if (image) { await addToShelf({ type: 'image', blob: await entry.getType(image) }); return; }
                }
                shelfSay('Nothing to paste');
            } catch (e) {
                shelfSay('Your browser blocked this. Press Ctrl+V instead');
            }
        });

        document.addEventListener('paste', (event) => {
            if (!isShowing('clipboard') || !event.clipboardData) return;
            event.preventDefault();
            const text = event.clipboardData.getData('text/plain');
            const image = Array.from(event.clipboardData.files).find(file => file.type.startsWith('image/'));
            if (text.trim()) addToShelf({ type: 'text', text });
            else if (image) addToShelf({ type: 'image', blob: image });
            else shelfSay('Only text, links and images can be saved');
        });

        /* ---- Island settings (fifth line) ---- */

        const settingsTabs   = document.querySelectorAll('#island-settings-tabs button');
        const settingsGroups = document.querySelectorAll('.island-settings-group');

        function showSettingsGroup(group) {
            settingsTabs.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.group === group)));
            settingsGroups.forEach(el => { el.hidden = el.dataset.group !== group; });
        }
        settingsTabs.forEach(btn => btn.addEventListener('click', () => showSettingsGroup(btn.dataset.group)));
        showSettingsGroup('general');

        const settingInputs = document.querySelectorAll('#island-settings [data-setting]');
        const popupHint     = document.getElementById('island-popup-hint');

        function renderSettings() {
            settingInputs.forEach(input => {
                const value = islandSettings[input.dataset.setting];
                if (input.type === 'checkbox') input.checked = Boolean(value);
                else input.value = value;
            });
            const popupInput = document.querySelector('#island-settings [data-setting="popups"]');
            popupInput.checked = Boolean(islandSettings.popups && window.Notification && Notification.permission === 'granted');
            popupHint.hidden = true;
            document.getElementById('island-muted-hint').hidden = !isSoundMuted;
        }

        async function setPopups(on) {
            let problem = '';
            if (on) {
                if (!window.Notification) problem = 'This browser has no pop-ups.';
                else if (await Notification.requestPermission() !== 'granted') {
                    problem = 'Blocked by your browser. Allow notifications for this site, then try again.';
                }
            }
            islandSettings.popups = on && !problem;
            safeSetJSON('zen_island_settings', islandSettings);
            renderSettings();
            popupHint.textContent = problem;
            popupHint.hidden = !problem;
            if (problem) popupHint.scrollIntoView({ block: 'nearest' });
        }

        settingInputs.forEach(input => {
            input.addEventListener('change', () => {
                const name = input.dataset.setting;
                if (name === 'popups') { setPopups(input.checked); return; }
                if (input.type === 'checkbox') islandSettings[name] = input.checked;
                else if (SETTING_LIMITS[name]) {
                    const [min, max] = SETTING_LIMITS[name];
                    const value = Math.round(Number(input.value));
                    if (input.value !== '' && Number.isFinite(value)) islandSettings[name] = Math.min(max, Math.max(min, value));
                    input.value = islandSettings[name];
                } else islandSettings[name] = input.value;
                safeSetJSON('zen_island_settings', islandSettings);

                if (name === 'sound' || name === 'volume') playAlarmTone();
                if (name.startsWith('notify')) checkNotifs();
                showCurrentTime();
                syncIsland();
            });
        });

        /* ---- Lines pulled out of the island ----
           On computers a menu line can be dragged into the empty part of the top bar, where it becomes a
           small pill. The island itself can be dragged sideways. islandSettings.out holds the pills in order
           with the side of the island they are on, islandSettings.place where the island is. */

        const dock      = document.getElementById('island-dock');
        const card      = document.getElementById('island-card');
        const cardTitle = document.getElementById('island-card-title');
        const pageTitle = document.getElementById('page-title');
        const dockZones = { left: document.getElementById('island-zone-left'), right: document.getElementById('island-zone-right') };
        const dockMedia = window.matchMedia('(min-width: 769px)');
        const dockPanels = {
            timer: document.getElementById('timer-widget'),
            notifications: document.getElementById('island-notifs'),
            today: document.getElementById('island-today'),
            clipboard: document.getElementById('island-shelf')
        };

        const PILL_WIDTHS  = [240, 200, 164, 132]; // with 1, 2, 3 or 4 lines out
        const PILL_MIN     = 44;
        const PILL_GAP     = 8;
        const ISLAND_LEFT  = 76;    // from the island's anchor to its left edge, see the CSS
        const ISLAND_SMALL = 168;   // widest it gets while closed and left alone
        const ISLAND_BIG   = 289;   // while hovered or active
        const SNAP         = 40;

        const pills    = new Map(); // panel -> its pill
        let shownSides = { left: [], right: [] };
        let islandArea = null;      // The part of the top bar the closed island needs
        let islandX    = null;      // Set while the island is being dragged
        let lineDrag   = null;      // { panel, ghost, target } while a line or a pill is being dragged
        let cardHome   = null;      // Marks where the open panel belongs inside the island

        const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
        const saveIslandSettings = () => safeSetJSON('zen_island_settings', islandSettings);

        islandSettings.out = (Array.isArray(islandSettings.out) ? islandSettings.out : [])
            .filter((entry, i, all) => entry && dockPanels[entry.panel] && all.findIndex(e => e && e.panel === entry.panel) === i)
            .map(entry => ({ panel: entry.panel, side: entry.side === 'right' ? 'right' : 'left' }));

        /* Pills */

        function makePill(panel) {
            const pill = document.createElement('div');
            pill.className = 'island-pill';
            pill.dataset.panel = panel;
            pill.innerHTML = `
                <div class="island-pill-body">
                    <input type="checkbox" class="island-tick" hidden>
                    <button type="button" class="island-pill-main">
                        <span class="island-glance-icon" aria-hidden="true"></span>
                        <span class="island-pill-text">
                            <span class="island-glance-title"></span>
                            <span class="island-glance-note"></span>
                        </span>
                        <span class="island-pill-key"></span>
                    </button>
                    <button type="button" class="island-pill-control" hidden><i class="bx"></i></button>
                </div>
                <button type="button" class="island-pill-x" title="Put back in the island"
                    aria-label="Put ${PANEL_NAMES[panel]} back in the island"><i class="bx bx-x"></i></button>`;

            pill.querySelector('.island-pill-main').addEventListener('click', () => {
                if (cardPanel === panel) closeCard();
                else openCard(panel);
            });
            pill.querySelector('.island-pill-x').addEventListener('click', () => putBack(panel));
            pill.querySelector('.island-tick').addEventListener('change', (event) => {
                const block = currentBlock();
                if (block) tickCurrentBlock(block, event.target.checked);
                if (isShowing('today')) renderToday();
            });
            pill.querySelector('.island-pill-control').addEventListener('click', () => {
                if (timerAlarmFiring) stopAlarm();
                else if (timerInterval) pauseTimer();
                else {
                    startTimer();
                    if (!timerInterval) openCard('timer'); // no time set yet
                }
            });
            pill.addEventListener('pointerdown', (event) => {
                if (!event.target.closest('.island-pill-x')) dragLine(event, panel);
            });
            return pill;
        }

        function timerGlance() {
            const time = timerDisplay.textContent.replace(/\s/g, '');
            const [h, m, s] = time.split(':');
            return { icon: '', title: time, note: timerTitle(), key: Number(h) ? `${Number(h)}h${m}` : `${m}:${s}` };
        }

        function fillPill(panel) {
            const pill = pills.get(panel);
            if (!pill) return;
            const data = panel === 'timer' ? timerGlance() : glanceData(panel);
            const unread = panel === 'notifications' ? notifStore.items.filter(n => !n.read).length : 0;
            const key = panel === 'timer' ? data.key : unread ? (unread > 99 ? '99+' : String(unread)) : '';

            setIcon(pill.querySelector('.island-glance-icon'), panel === 'today' ? 'bx-calendar-check' : data.icon);
            setText(pill.querySelector('.island-glance-title'), data.title);
            setText(pill.querySelector('.island-glance-note'), data.note);
            pill.querySelector('.island-glance-note').hidden = !data.note;
            setText(pill.querySelector('.island-pill-key'), key);
            pill.querySelector('.island-pill-key').hidden = !key;
            const main = pill.querySelector('.island-pill-main');
            const label = [`${PANEL_NAMES[panel]}: ${data.title}`, data.note, unread && `${unread} unread`].filter(Boolean).join(', ');
            if (main.getAttribute('aria-label') !== label) {
                main.setAttribute('aria-label', label);
                main.title = panel === 'timer' ? '' : data.title;
            }
            main.setAttribute('aria-expanded', String(cardPanel === panel));

            if (panel === 'today') {
                const tick = pill.querySelector('.island-tick');
                tick.hidden = !data.block;
                tick.checked = Boolean(data.block && data.block.done);
                tick.setAttribute('aria-label', data.title);
                pill.classList.toggle('is-done', tick.checked);
            }
            if (panel === 'timer') {
                pill.dataset.state = timerState();
                const control = pill.querySelector('.island-pill-control');
                const [icon, name] = timerAlarmFiring ? ['bx-bell-slash', 'Stop alarm'] : timerInterval ? ['bx-pause', 'Pause'] : ['bx-play', 'Start'];
                control.hidden = false;
                control.title = name;
                control.setAttribute('aria-label', name);
                control.firstElementChild.className = `bx ${icon}`;
            }
        }

        /* Where everything goes */

        function layoutDock() {
            dockOn = dockMedia.matches;
            dock.hidden = !dockOn;
            if (!dockOn) {
                ['--island-x', '--island-hover-shift', '--island-open-shift'].forEach(name => dynamicIsland.style.removeProperty(name));
                if (cardPanel) closeCard();
                return;
            }

            const width = document.documentElement.clientWidth;
            const start = Math.round(pageTitle.getBoundingClientRect().right) + 20;
            const end = width - 16;
            const min = start + ISLAND_LEFT;
            const max = Math.max(min, end - ISLAND_SMALL + ISLAND_LEFT);
            const { place } = islandSettings;
            const wanted = islandX !== null ? islandX
                : place === 'left' ? min : place === 'right' ? max
                : typeof place === 'number' ? place * width : width / 2;
            const x = clamp(wanted, min, max);

            // Near an edge the island opens toward the free side instead of leaving the screen
            const hoverShift = Math.min(0, end - (x - ISLAND_LEFT + ISLAND_BIG));
            const openHalf = Math.min(460, width - 16) / 2;
            const openShift = clamp(x, openHalf + 8, width - openHalf - 8) - x;
            dynamicIsland.style.setProperty('--island-x', x === width / 2 ? '50%' : `${x}px`);
            dynamicIsland.style.setProperty('--island-hover-shift', `${hoverShift}px`);
            dynamicIsland.style.setProperty('--island-open-shift', `${openShift}px`);

            const left = x - ISLAND_LEFT + hoverShift;
            islandArea = { x, min, max, width, left, right: left + ISLAND_BIG };
            const zones = {
                left: { from: start, size: Math.max(0, left - 12 - start) },
                right: { from: islandArea.right + 12, size: Math.max(0, end - islandArea.right - 12) }
            };

            // The dragged line shows as an empty spot where it would land
            const sides = { left: [], right: [] };
            islandSettings.out.forEach(entry => {
                if (!lineDrag || lineDrag.panel !== entry.panel) sides[entry.side].push(entry.panel);
            });
            const room = side => Math.floor((zones[side].size + PILL_GAP) / (PILL_MIN + PILL_GAP));
            const spread = () => {
                while (sides.right.length > room('right') && sides.left.length < room('left')) sides.left.push(sides.right.pop());
                while (sides.left.length > room('left') && sides.right.length < room('right')) sides.right.unshift(sides.left.pop());
            };
            spread();
            if (lineDrag && lineDrag.target && lineDrag.target.side) {
                sides[lineDrag.target.side].splice(lineDrag.target.index, 0, lineDrag.panel);
                spread();
            }
            shownSides = sides;

            const count = sides.left.length + sides.right.length;
            const shown = new Set();
            Object.keys(sides).forEach(side => {
                const { from, size } = zones[side];
                const list = sides[side];
                const pillWidth = Math.floor(Math.min(PILL_WIDTHS[count - 1] || 0, (size - PILL_GAP * (list.length - 1)) / list.length));
                list.forEach((panel, i) => {
                    shown.add(panel);
                    if (!pills.has(panel)) {
                        pills.set(panel, makePill(panel));
                        fillPill(panel);
                    }
                    const pill = pills.get(panel);
                    pill.style.left = `${from + i * (pillWidth + PILL_GAP)}px`;
                    pill.style.width = `${pillWidth}px`;
                    pill.classList.toggle('is-placeholder', Boolean(lineDrag) && lineDrag.panel === panel);
                    if (!pill.isConnected) dock.appendChild(pill);
                });
                dockZones[side].style.left = `${from}px`;
                dockZones[side].style.width = `${size}px`;
                dockZones[side].classList.toggle('is-open', Boolean(lineDrag) && size >= PILL_MIN);
            });
            pills.forEach((pill, panel) => {
                if (shown.has(panel)) return;
                pill.remove();
                pills.delete(panel);
            });
            placeCard();
        }

        function refreshDock() {
            layoutDock();
            syncIsland();
            syncTabs();
        }

        /* The panel under a pill */

        function placeCard() {
            const pill = cardPanel && pills.get(cardPanel);
            if (!pill) return;
            const half = Math.min(460, islandArea.width - 16) / 2;
            const middle = parseFloat(pill.style.left) + parseFloat(pill.style.width) / 2;
            card.style.left = `${clamp(middle, half + 8, islandArea.width - half - 8)}px`;
        }

        // The panel itself moves into the card, so it is the same one the island shows
        function openCard(panel) {
            if (menuOpen) openPanel(null);
            closeCard();
            hideModeConfirm();
            const node = dockPanels[panel];
            cardHome = document.createComment('');
            node.before(cardHome);
            card.insertBefore(node, document.getElementById('island-card-close'));
            cardPanel = panel;
            card.dataset.panel = panel;
            card.setAttribute('aria-label', PANEL_NAMES[panel]);
            card.hidden = false;
            placeCard();
            if (panel === 'notifications') { renderNotifs(); markNotifsRead(); }
            if (panel === 'today') openToday();
            if (panel === 'clipboard') openShelf();
            syncIsland();
        }

        function closeCard() {
            if (!cardPanel) return;
            if (card.contains(document.activeElement)) document.activeElement.blur();
            cardHome.replaceWith(dockPanels[cardPanel]);
            cardPanel = null;
            card.hidden = true;
            hideModeConfirm();
            syncIsland();
            queueAlerts();
        }

        function putBack(panel) {
            if (cardPanel === panel) closeCard();
            islandSettings.out = islandSettings.out.filter(entry => entry.panel !== panel);
            saveIslandSettings();
            refreshDock();
        }

        document.getElementById('island-card-close').addEventListener('click', closeCard);
        document.addEventListener('pointerdown', (event) => {
            if (cardPanel && !card.contains(event.target) && !event.target.closest('.island-pill')) closeCard();
        });

        /* Dragging */

        // Calls start once the pointer has really moved, so clicks keep working
        function trackDrag(event, { start, move, end }) {
            if (!dockOn || event.button !== 0 || !event.isPrimary) return;
            const from = { x: event.clientX, y: event.clientY };
            let last = from;
            let dragging = false;
            const onMove = (e) => {
                if (e.pointerId !== event.pointerId) return;
                if (e.buttons === 0) { finish(false); return; }
                last = { x: e.clientX, y: e.clientY };
                if (!dragging) {
                    if (Math.hypot(last.x - from.x, last.y - from.y) < 6) return;
                    dragging = true;
                    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
                    window.getSelection().removeAllRanges();
                    document.body.classList.add('is-island-dragging');
                    start();
                }
                move(last.x, last.y, last.x - from.x);
            };
            const finish = (dropped) => {
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                window.removeEventListener('pointercancel', onCancel);
                window.removeEventListener('keydown', onKey, true);
                if (!dragging) return;
                document.body.classList.remove('is-island-dragging');
                // The click that follows a drag shouldn't press anything
                const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
                window.addEventListener('click', stop, true);
                setTimeout(() => window.removeEventListener('click', stop, true), 50);
                end(dropped);
            };
            const onUp = (e) => { if (e.pointerId === event.pointerId) finish(true); };
            const onCancel = (e) => { if (e.pointerId === event.pointerId) finish(false); };
            const onKey = (e) => {
                if (e.key !== 'Escape' || !dragging) return;
                e.preventDefault();
                e.stopPropagation();
                finish(false);
            };
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
            window.addEventListener('pointercancel', onCancel);
            window.addEventListener('keydown', onKey, true);
        }

        // Moving the island sideways, only while it is closed
        dynamicIsland.addEventListener('pointerdown', (event) => {
            if (menuOpen || dynamicIsland.classList.contains('is-expanded')) return;
            let from = 0;
            trackDrag(event, {
                start: () => {
                    from = islandArea.x;
                    closeCard();
                    try { dynamicIsland.setPointerCapture(event.pointerId); } catch {} // stays full size if the pointer drifts off it
                    dynamicIsland.classList.add('is-dragging');
                },
                move: (x, y, moved) => {
                    islandX = clamp(from + moved, islandArea.min, islandArea.max);
                    layoutDock();
                },
                end: (dropped) => {
                    if (dropped) {
                        const { min, max, width } = islandArea;
                        islandSettings.place = Math.abs(islandX - width / 2) <= SNAP ? 'center'
                            : islandX - min <= SNAP ? 'left'
                            : max - islandX <= SNAP ? 'right'
                            : islandX / width;
                        saveIslandSettings();
                    }
                    islandX = null;
                    dynamicIsland.classList.remove('is-dragging');
                    layoutDock();
                }
            });
        });

        // Where a dragged line would land: a spot beside the island, the island itself, or nowhere
        function lineTarget(x, y) {
            if (y > 150) return null;
            const { left, right } = islandArea;
            if (x >= left && x <= right) return { island: true };
            const side = x < left ? 'left' : 'right';
            if (dockZones[side].offsetWidth < PILL_MIN) return null;
            const others = shownSides[side].filter(panel => panel !== lineDrag.panel);
            const index = others.filter(panel => {
                const pill = pills.get(panel);
                return x > parseFloat(pill.style.left) + parseFloat(pill.style.width) / 2;
            }).length;
            return { side, index };
        }

        function dragLine(event, panel) {
            trackDrag(event, {
                start: () => {
                    if (menuOpen) openPanel(null);
                    closeCard();
                    const isNew = !pills.has(panel);
                    if (isNew) {
                        pills.set(panel, makePill(panel));
                        fillPill(panel);
                    }
                    const ghost = pills.get(panel).cloneNode(true);
                    ghost.classList.add('is-ghost');
                    ghost.style.width = `${isNew ? 200 : Math.max(120, pills.get(panel).offsetWidth)}px`;
                    document.body.appendChild(ghost);
                    lineDrag = { panel, ghost, target: null };
                    layoutDock();
                },
                move: (x, y) => {
                    lineDrag.ghost.style.left = `${x - lineDrag.ghost.offsetWidth / 2}px`;
                    lineDrag.ghost.style.top = `${y - 19}px`;
                    const target = lineTarget(x, y);
                    if (JSON.stringify(target) === JSON.stringify(lineDrag.target)) return;
                    lineDrag.target = target;
                    dynamicIsland.classList.toggle('is-drop-target', Boolean(target && target.island));
                    layoutDock();
                },
                end: (dropped) => {
                    const { ghost, target } = lineDrag;
                    if (dropped && target && target.side) {
                        islandSettings.out = ['left', 'right'].flatMap(side => shownSides[side].map(name => ({ panel: name, side })));
                    } else if (dropped && target && target.island) {
                        islandSettings.out = islandSettings.out.filter(entry => entry.panel !== panel);
                    }
                    ghost.remove();
                    lineDrag = null;
                    dynamicIsland.classList.remove('is-drop-target');
                    saveIslandSettings();
                    refreshDock();
                }
            });
        }

        islandRail.addEventListener('pointerdown', (event) => {
            const tab = event.target.closest('.island-tab');
            if (menuOpen && tab && dockPanels[tab.dataset.panel]) dragLine(event, tab.dataset.panel);
        });
        [dynamicIsland, dock].forEach(el => el.addEventListener('dragstart', event => event.preventDefault()));

        dockMedia.addEventListener('change', refreshDock);
        window.addEventListener('resize', layoutDock);
        new ResizeObserver(layoutDock).observe(document.querySelector('.header-left')); // other page title, or sidebar opened
        layoutDock();
        void dynamicIsland.offsetWidth;
        dynamicIsland.classList.add('is-placed'); // from here on it glides to a new place

        /* ---- Restore the saved timer ---- */

        const savedTimer = safeGetJSON('zen_timer_state');
        if (savedTimer) {
            setInputFromSecs((Number(savedTimer.hours) || 0) * 3600
                + (Number(savedTimer.minutes) || 0) * 60
                + (Number(savedTimer.seconds) || 0));
            timerAlarmOn = Boolean(savedTimer.alarmOn);
            if (MODE_NAMES[savedTimer.mode]) timerMode = savedTimer.mode;
            if (PHASE_NAMES[savedTimer.phase]) pomoPhase = savedTimer.phase;
            pomoRound = Math.max(1, Number(savedTimer.round) || 1);
            updateAlarmUI();

            if (timerMode === 'stopwatch') {
                stopwatchMs = Number(savedTimer.stopwatchMs) || 0;
                if (savedTimer.isRunning && savedTimer.stopwatchFrom) {
                    stopwatchFrom = savedTimer.stopwatchFrom;
                    startTicking();
                }
            } else if (savedTimer.isRunning && savedTimer.endAt) {
                if (savedTimer.endAt > Date.now()) {
                    timerEndAt = savedTimer.endAt;
                    timerRemaining = Math.ceil((timerEndAt - Date.now()) / 1000);
                    startTicking();
                } else {
                    // It finished while the site was closed
                    advanceAfterFinish(savedTimer.endAt);
                    saveTimerState();
                }
            } else if (savedTimer.remaining > 0) {
                timerRemaining = savedTimer.remaining;
            }
        }
        showCurrentTime();
        openPanel(null);

        // Wait for the rest of the page to load: the checks read Day Planner data set up below
        setTimeout(() => {
            pageReady = true;
            checkNotifs();
            syncView();
        }, 0);
        loadShelf();
        setInterval(() => { checkNotifs(); refreshTodayNow(); syncView(); }, 15000);
    }

    function esc(str) {
        return (str || '').toString().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    }

    /* =========================================================
       3B. WORKSPACE NOTES (Multi-note, rename, auto-save localStorage)
       ========================================================= */
    const notesSelect       = document.getElementById('notes-select');
    const notesRenameInput  = document.getElementById('notes-rename-input');
    const noteRenameBtn     = document.getElementById('note-rename-btn');
    const noteAddBtn        = document.getElementById('note-add-btn');
    const noteDeleteBtn     = document.getElementById('note-delete-btn');
    const notepadArea       = document.getElementById('notepad-area');
    const notesSaveBadge    = document.getElementById('notes-autosave-badge');

    let notesList = safeGetJSON('zen_notes_data', null);
    if (!Array.isArray(notesList) || notesList.length === 0) {
        const legacyContent = safeGet('ws-notepad', '');
        notesList = [
            {
                id: 'note_' + Date.now(),
                title: 'Quick Notes',
                content: legacyContent || '',
                updatedAt: Date.now()
            }
        ];
        safeSetJSON('zen_notes_data', notesList);
    }

    let activeNoteId = safeGet('zen_active_note_id');
    if (!notesList.some(n => n.id === activeNoteId)) {
        activeNoteId = notesList[0].id;
        safeSet('zen_active_note_id', activeNoteId);
    }

    let notesBadgeTimer = null;
    function flashNotesSaved() {
        if (!notesSaveBadge) return;
        notesSaveBadge.innerHTML = '<i class="bx bx-check"></i> Saved';
        notesSaveBadge.classList.remove('is-saving');
        clearTimeout(notesBadgeTimer);
    }

    function saveNotesData() {
        safeSetJSON('zen_notes_data', notesList);
        safeSet('zen_active_note_id', activeNoteId);
        flashNotesSaved();
    }

    function getActiveNote() {
        return notesList.find(n => n.id === activeNoteId) || notesList[0];
    }

    function renderNotesDropdown() {
        if (!notesSelect) return;
        notesSelect.innerHTML = '';
        notesList.forEach(note => {
            const opt = document.createElement('option');
            opt.value = note.id;
            opt.textContent = note.title || 'Untitled Note';
            if (note.id === activeNoteId) opt.selected = true;
            notesSelect.appendChild(opt);
        });
    }

    function loadActiveNoteContent() {
        const active = getActiveNote();
        if (notepadArea && active) {
            notepadArea.value = active.content || '';
        }
    }

    function startNoteRename() {
        if (!notesSelect || !notesRenameInput) return;
        const active = getActiveNote();
        if (!active) return;

        notesSelect.style.display = 'none';
        notesRenameInput.style.display = 'inline-block';
        notesRenameInput.value = active.title || '';
        notesRenameInput.focus();
        notesRenameInput.select();
    }

    function finishNoteRename(commit) {
        if (!notesSelect || !notesRenameInput) return;
        if (notesRenameInput.style.display === 'none') return;

        if (commit) {
            const newTitle = notesRenameInput.value.trim();
            const active = getActiveNote();
            if (active && newTitle) {
                active.title = newTitle;
                active.updatedAt = Date.now();
                saveNotesData();
            }
        }

        notesRenameInput.style.display = 'none';
        notesSelect.style.display = 'inline-block';
        renderNotesDropdown();
    }

    if (notesSelect) {
        notesSelect.addEventListener('change', () => {
            activeNoteId = notesSelect.value;
            safeSet('zen_active_note_id', activeNoteId);
            loadActiveNoteContent();
        });

        // Support double-click and double-tap rename on the dropdown
        notesSelect.addEventListener('dblclick', (e) => {
            e.preventDefault();
            startNoteRename();
        });

        let lastNoteTap = 0;
        notesSelect.addEventListener('touchend', () => {
            const now = Date.now();
            if (now - lastNoteTap < 350) {
                startNoteRename();
            }
            lastNoteTap = now;
        });
    }

    if (noteRenameBtn) {
        noteRenameBtn.addEventListener('click', startNoteRename);
    }

    if (notesRenameInput) {
        notesRenameInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                finishNoteRename(true);
            } else if (e.key === 'Escape') {
                e.preventDefault();
                finishNoteRename(false);
            }
        });
        notesRenameInput.addEventListener('blur', () => finishNoteRename(true));
    }

    if (notepadArea) {
        notepadArea.addEventListener('input', () => {
            const active = getActiveNote();
            if (active) {
                active.content = notepadArea.value;
                active.updatedAt = Date.now();
                if (notesSaveBadge) {
                    notesSaveBadge.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i> Saving...';
                    notesSaveBadge.classList.add('is-saving');
                }
                saveNotesData();
            }
        });
    }

    if (noteAddBtn) {
        noteAddBtn.addEventListener('click', () => {
            const newNote = {
                id: 'note_' + Date.now(),
                title: `Note ${notesList.length + 1}`,
                content: '',
                updatedAt: Date.now()
            };
            notesList.push(newNote);
            activeNoteId = newNote.id;
            saveNotesData();
            renderNotesDropdown();
            loadActiveNoteContent();
            if (notepadArea) notepadArea.focus();
        });
    }

    if (noteDeleteBtn) {
        noteDeleteBtn.addEventListener('click', () => {
            const active = getActiveNote();
            if (!active) return;

            if (active.content && active.content.trim().length > 0) {
                if (!confirm(`Delete note "${active.title}"?`)) return;
            }

            if (notesList.length <= 1) {
                active.title = 'Quick Notes';
                active.content = '';
                active.updatedAt = Date.now();
            } else {
                const idx = notesList.findIndex(n => n.id === active.id);
                notesList.splice(idx, 1);
                activeNoteId = notesList[Math.max(0, idx - 1)].id;
            }

            saveNotesData();
            renderNotesDropdown();
            loadActiveNoteContent();
        });
    }

    renderNotesDropdown();
    loadActiveNoteContent();

    /* =========================================================
       4. DAY PLANNER — Daily Intentions, Time Blocks, Tasks & Client Requests
       ========================================================= */
    const dpDateDisplay   = document.getElementById('dp-date-display');
    const dpDaysEl        = document.getElementById('dp-days');
    const dpDaysToggle    = document.getElementById('dp-days-toggle');
    const dpTemplateTabs  = document.getElementById('dp-template-tabs');
    const dpNewTplBtn     = document.getElementById('dp-new-template-btn');
    const dpNewTplForm    = document.getElementById('dp-new-tpl-form');
    const dpTplControls   = document.getElementById('dp-template-controls');
    const dpTplPicker     = document.getElementById('dp-tpl-picker');
    const dpTplCurrent    = document.getElementById('dp-tpl-current');
    const dpTplName       = document.getElementById('dp-tpl-current-name');
    const dpTplMenu       = document.getElementById('dp-tpl-menu');
    const dpClearDayBtn   = document.getElementById('dp-clear-day-btn');
    const dpClearModal    = document.getElementById('dp-clear-modal');
    const dpNewTplInput   = document.getElementById('dp-new-tpl-input');
    const dpNewTplCancel  = document.getElementById('dp-new-tpl-cancel');
    const dpTimelineList  = document.getElementById('dp-timeline-list');
    const dpQuickAddForm  = document.getElementById('dp-quick-add-form');
    const dpQuickTimeTrig = document.getElementById('dp-quick-time-trigger');
    const dpInputTime     = document.getElementById('dp-input-time');
    const dpInputTask     = document.getElementById('dp-input-task');
    const dpWheelModal    = document.getElementById('dp-wheel-modal');
    const dpWheelCloseBtn = document.getElementById('dp-wheel-close-btn');
    const dpWheelCancelBtn= document.getElementById('dp-wheel-cancel-btn');
    const dpWheelApplyBtn = document.getElementById('dp-wheel-apply-btn');
    const dpWheelPreview  = document.getElementById('dp-wheel-preview');
    const dpWheelStartHr  = document.getElementById('dp-wheel-start-hr');
    const dpWheelStartMin = document.getElementById('dp-wheel-start-min');
    const dpWheelStartAmPm= document.getElementById('dp-wheel-start-ampm');
    const dpWheelEndHr    = document.getElementById('dp-wheel-end-hr');
    const dpWheelEndMin   = document.getElementById('dp-wheel-end-min');
    const dpWheelEndAmPm  = document.getElementById('dp-wheel-end-ampm');
    const dpDragAddForm   = document.getElementById('dp-draggable-add-form');
    const dpDragInput     = document.getElementById('dp-draggable-input');
    const dpDraggablesEl  = document.getElementById('dp-draggables-list');
    const dpSectionEl     = document.getElementById('day-planner');
    const dpOverlapModal  = document.getElementById('dp-overlap-modal');
    const dpOverlapText   = document.getElementById('dp-overlap-text');
    const dpOverlapMoves  = document.getElementById('dp-overlap-moves');
    const dpOverlapSave   = document.getElementById('dp-overlap-save-btn');
    const dpOverlapAdjust = document.getElementById('dp-overlap-adjust-btn');
    const dpOverlapClose  = document.getElementById('dp-overlap-close-btn');
    const dpUndoPrompt    = document.getElementById('dp-time-undo-prompt');
    const dpUndoText      = document.getElementById('dp-undo-text');
    const dpUndoBtn       = document.getElementById('dp-undo-adjust-btn');
    const dpUndoDismiss   = document.getElementById('dp-undo-dismiss-btn');
    const dpTasksList     = document.getElementById('dp-tasks-list');

    // Default template items for waking up and planning the day
    const DEFAULT_DAY_TEMPLATE = {
        filterPeriod: 'all',
        blocks: [
            { id: 'b1', time: '7:00 AM - 8:30 AM', task: 'Wake up, hydrate, morning stretch & healthy breakfast', period: 'morning', done: false },
            { id: 'b2', time: '8:30 AM - 9:30 AM', task: 'Review priorities, check messages & plan schedule', period: 'morning', done: false },
            { id: 'b3', time: '9:30 AM - 12:00 PM', task: 'Deep Focus Session: Main Project Work', period: 'morning', done: false },
            { id: 'b4', time: '12:00 PM - 1:00 PM', task: 'Lunch break, walk outside & recharge', period: 'afternoon', done: false },
            { id: 'b5', time: '1:00 PM - 3:30 PM', task: 'Secondary tasks, website testing & review', period: 'afternoon', done: false },
            { id: 'b6', time: '3:30 PM - 5:00 PM', task: 'Workout session, wrap up work & save progress', period: 'afternoon', done: false },
            { id: 'b7', time: '6:00 PM - 8:00 PM', task: 'Dinner, personal hobbies & relax', period: 'evening', done: false },
            { id: 'b8', time: '9:00 PM - 10:30 PM', task: 'Wind down, read & prepare for tomorrow', period: 'evening', done: false }
        ],
        draggables: [
            { id: 'd1', text: 'Deep Focus Work' },
            { id: 'd2', text: 'Break & Hydrate' },
            { id: 'd3', text: 'Workout / Walk' },
            { id: 'd4', text: 'Emails & Messages' },
            { id: 'd5', text: 'Learning & Reading' },
            { id: 'd6', text: 'Meal / Recharge' }
        ]
    };

    let dayPlanner = null;
    try {
        dayPlanner = JSON.parse(localStorage.getItem('zen_day_planner_data'));
    } catch(e) {
        dayPlanner = null;
    }

    if (!dayPlanner || !Array.isArray(dayPlanner.blocks)) {
        dayPlanner = JSON.parse(JSON.stringify(DEFAULT_DAY_TEMPLATE));
        localStorage.setItem('zen_day_planner_data', JSON.stringify(dayPlanner));
    }
    // Daily Habits no longer exist: drop what older data or backups still hold
    if ('habits' in dayPlanner) {
        delete dayPlanner.habits;
        safeSetJSON('zen_day_planner_data', dayPlanner);
    }
    if (!Array.isArray(dayPlanner.draggables)) {
        dayPlanner.draggables = JSON.parse(JSON.stringify(DEFAULT_DAY_TEMPLATE.draggables));
        safeSetJSON('zen_day_planner_data', dayPlanner);
    }
    if (!Array.isArray(dayPlanner.templates) || dayPlanner.templates.length === 0) {
        dayPlanner.templates = [
            {
                id: 'tpl_weekday',
                name: 'Weekday',
                blocks: JSON.parse(JSON.stringify(dayPlanner.blocks))
            },
            {
                id: 'tpl_weekend',
                name: 'Weekend',
                blocks: [
                    { id: 'w1', time: '9:00 AM - 10:30 AM', task: 'Slow morning, coffee & breakfast', done: false },
                    { id: 'w2', time: '10:30 AM - 1:00 PM', task: 'Personal project / creative hobby', done: false },
                    { id: 'w3', time: '2:00 PM - 4:30 PM', task: 'Errands, walk & recharge', done: false },
                    { id: 'w4', time: '7:00 PM - 10:00 PM', task: 'Relax, gaming or movie night', done: false }
                ]
            }
        ];
        safeSetJSON('zen_day_planner_data', dayPlanner);
    }

    const copyBlocks = (blocks, keepTicks = false) =>
        (blocks || []).map(b => ({ ...b, done: keepTicks ? Boolean(b.done) : false }));

    /* ---- Days of the week ----
       dayPlanner.week holds one list per day (0 = Sunday). dayPlanner.blocks is always today's list, which
       the island, its notifications and the Dashboard read. With the day buttons off, dayPlanner.single
       is the one schedule used every day. */
    const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    let dpToday   = new Date().getDay();
    let dpViewDay = dpToday;

    function getWeekStart(now = new Date()) {
        return new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
    }

    function getWeekKey() {
        const d = getWeekStart();
        return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    }

    // Point dayPlanner.blocks at today's list, and clear last week's ticks when a new week starts
    function linkTodayBlocks() {
        if (dayPlanner.weekKey !== getWeekKey()) {
            dayPlanner.weekKey = getWeekKey();
            dayPlanner.week.forEach(blocks => blocks.forEach(b => { b.done = false; }));
        }
        dayPlanner.blocks = dayPlanner.weekOn ? dayPlanner.week[dpToday] : dayPlanner.single;
    }

    function setupWeek() {
        if (!Array.isArray(dayPlanner.week) || dayPlanner.week.length !== 7 || !dayPlanner.week.every(Array.isArray)) {
            // First time: today keeps the current blocks, the other days start from Weekday or Weekend
            const findTemplate = (name) => dayPlanner.templates.find(t => String(t.name || '').trim().toLowerCase() === name);
            dayPlanner.week = DAY_NAMES.map((_, day) => {
                if (day === dpToday) return copyBlocks(dayPlanner.blocks, true);
                const tpl = findTemplate(day === 0 || day === 6 ? 'weekend' : 'weekday');
                return copyBlocks(tpl ? tpl.blocks : dayPlanner.blocks);
            });
            dayPlanner.weekKey = getWeekKey();
        }
        if (!Array.isArray(dayPlanner.single)) dayPlanner.single = copyBlocks(dayPlanner.blocks, true);
        if (typeof dayPlanner.weekOn !== 'boolean') dayPlanner.weekOn = true;
        linkTodayBlocks();
    }

    // The list on screen, which can be another day than today
    function getViewBlocks() {
        return dayPlanner.weekOn ? dayPlanner.week[dpViewDay] : dayPlanner.blocks;
    }

    function setViewBlocks(blocks) {
        if (dayPlanner.weekOn) dayPlanner.week[dpViewDay] = blocks;
        else dayPlanner.single = blocks;
        linkTodayBlocks();
    }

    function showDay(day) {
        // A half-typed template name belongs to the day it was started on
        if (day !== dpViewDay) closeNewTplForm();
        dpViewDay = day;
        hideTimeUndoPrompt();
        updateDayPlannerHeader();
        renderDayButtons();
        renderTimeBlocks();
        if (dpTimelineList) dpTimelineList.scrollTop = 0;
    }

    // Past midnight: move "today" along. The view follows unless the user is in the middle of something.
    function checkDayChange() {
        const day = new Date().getDay();
        if (day === dpToday && dayPlanner.weekKey === getWeekKey()) return;
        const wasOnToday = dpViewDay === dpToday;
        dpToday = day;
        linkTodayBlocks();
        saveDayPlanner();
        const busy = dpWheelTarget || dpPendingOverlap || (dpSectionEl && dpSectionEl.contains(document.activeElement) && document.activeElement.matches('input'));
        if (busy) {
            renderDayButtons();
            updateDayPlannerHeader();
        } else {
            showDay(wasOnToday ? day : dpViewDay);
        }
    }

    function sameSchedule(a, b) {
        const key = (blocks) => JSON.stringify((blocks || []).map(x => [x.time, x.task]));
        return key(a) === key(b);
    }

    // Put a template on a day. Asks first if that would lose something.
    function fillDay(tpl, day = dpViewDay) {
        const current = dayPlanner.weekOn ? dayPlanner.week[day] : dayPlanner.blocks;
        if (!sameSchedule(current, tpl.blocks)) {
            const keptElsewhere = dayPlanner.templates.some(t => sameSchedule(t.blocks, current));
            const nothingLost = !current.length || (keptElsewhere && !current.some(b => b.done));
            const where = dayPlanner.weekOn ? DAY_NAMES[day] : 'your schedule';
            if (!nothingLost && !confirm(`Replace the blocks in ${where} with "${tpl.name}"?`)) return;
            dpViewDay = day;
            setViewBlocks(sortBlocksByTime(copyBlocks(tpl.blocks)));
            saveDayPlanner();
        }
        showDay(day);
    }

    let dpDraggedTemplateId = null;

    // Lets a template be dropped on an element
    function acceptTemplateDrop(el, getDay) {
        el.addEventListener('dragover', (e) => {
            if (!dpDraggedTemplateId) return;
            e.preventDefault();
            e.stopPropagation();
            e.dataTransfer.dropEffect = 'copy';
            el.classList.add('dp-template-target');
        }, true);
        el.addEventListener('dragleave', (e) => {
            if (!el.contains(e.relatedTarget)) el.classList.remove('dp-template-target');
        });
        el.addEventListener('drop', (e) => {
            if (!dpDraggedTemplateId) return;
            e.preventDefault();
            e.stopPropagation();
            el.classList.remove('dp-template-target');
            const tpl = dayPlanner.templates.find(t => t.id === dpDraggedTemplateId);
            const day = getDay();
            // After the drag has ended, so the question does not freeze it
            if (tpl) window.setTimeout(() => fillDay(tpl, day), 0);
        }, true);
    }

    function renderDayButtons() {
        if (!dpDaysEl || !dpDaysToggle) return;
        dpDaysEl.style.display = dayPlanner.weekOn ? '' : 'none';
        dpDaysToggle.setAttribute('aria-pressed', String(dayPlanner.weekOn));
        const label = dayPlanner.weekOn ? 'Turn off day buttons (one schedule for every day)' : 'Turn on day buttons (own schedule for each day)';
        dpDaysToggle.title = label;
        dpDaysToggle.setAttribute('aria-label', label);
        dpDaysEl.querySelectorAll('.dp-day-btn').forEach((btn, day) => {
            btn.classList.toggle('is-selected', day === dpViewDay);
            btn.classList.toggle('is-today', day === dpToday);
            btn.setAttribute('aria-pressed', String(day === dpViewDay));
            btn.setAttribute('aria-label', DAY_NAMES[day] + (day === dpToday ? ' (today)' : ''));
        });
    }

    if (dpDaysEl) {
        DAY_NAMES.forEach((name, day) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'dp-day-btn';
            btn.textContent = name.slice(0, day === 2 || day === 4 ? 2 : 1);
            btn.title = name;
            btn.addEventListener('click', () => showDay(day));
            acceptTemplateDrop(btn, () => day);
            dpDaysEl.appendChild(btn);
        });
    }
    if (dpTimelineList) acceptTemplateDrop(dpTimelineList, () => dpViewDay);

    if (dpDaysToggle) {
        dpDaysToggle.addEventListener('click', () => {
            dayPlanner.weekOn = !dayPlanner.weekOn;
            linkTodayBlocks();
            saveDayPlanner();
            showDay(dpToday);
        });
    }

    let dpDraggedActivity = '';
    let dpPendingOverlap = null;
    let dpLastAdjustUndo = null;
    let dpRenamingTemplateId = null;

    function parseTimeToken(tokenStr) {
        const m = String(tokenStr || '').trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
        if (!m) return null;
        const rawHour = parseInt(m[1], 10);
        const minute = parseInt(m[2], 10);
        const ampm = m[3] ? m[3].toUpperCase() : '';
        if (minute < 0 || minute > 59) return null;
        if (ampm) {
            if (rawHour < 1 || rawHour > 12) return null;
            let h24 = rawHour % 12;
            if (ampm === 'PM') h24 += 12;
            return {
                minutesBase: h24 * 60 + minute,
                hasAmPm: true,
                ampmSpace: /\s+(AM|PM)$/i.test(tokenStr.trim()),
                upperAmPm: m[3] === m[3].toUpperCase(),
                padHour: m[1].length === 2,
                is24h: false
            };
        }
        if (rawHour < 0 || rawHour > 23) return null;
        return {
            minutesBase: rawHour * 60 + minute,
            hasAmPm: false,
            ampmSpace: false,
            upperAmPm: true,
            padHour: m[1].length === 2,
            is24h: rawHour === 0 || rawHour >= 13
        };
    }

    function parseTimeRange(rangeStr, prevEndAbs = null) {
        const parts = String(rangeStr || '').trim().match(/^(.+?)\s*(?:-|–|to)\s*(.+)$/i);
        if (!parts) return null;
        const start = parseTimeToken(parts[1]);
        const end = parseTimeToken(parts[2]);
        if (!start || !end) return null;

        const sepMatch = String(rangeStr || '').match(/^.+?(\s*(?:-|–|to)\s*).+$/i);
        const sep = sepMatch ? sepMatch[1] : ' - ';

        let startAbs = start.minutesBase;
        if (!start.hasAmPm && prevEndAbs !== null) {
            while (startAbs < prevEndAbs - 60 && startAbs + 720 <= prevEndAbs + 720) {
                startAbs += 720;
            }
        }

        let endAbs = end.minutesBase;
        if (!end.hasAmPm) {
            while (endAbs < startAbs && endAbs + 720 <= startAbs + 720) {
                endAbs += 720;
            }
        } else if (endAbs < startAbs) {
            endAbs += 1440;
        }

        const is24hStyle = start.is24h || end.is24h;
        return { startAbs, endAbs, start, end, sep, is24hStyle };
    }

    function resolveTimelineRanges(blocks) {
        const resolved = [];
        let prevEndAbs = null;
        for (let i = 0; i < blocks.length; i++) {
            const parsed = parseTimeRange(blocks[i].time, prevEndAbs);
            resolved.push(parsed);
            if (parsed) prevEndAbs = parsed.endAbs;
        }
        return resolved;
    }

    function formatClockTime(absMin) {
        const p = absMinToWheelParts(absMin);
        return `${p.hr}:${p.min} ${p.ampm}`;
    }

    function formatClockRange(range) {
        return `${formatClockTime(range.startAbs)} - ${formatClockTime(range.endAbs)}`;
    }

    // Blocks in time order. Times that cannot be read stay at the end.
    function sortBlocksByTime(blocks) {
        const startOf = new Map(blocks.map(b => {
            const range = parseTimeRange(b.time);
            return [b, range ? range.startAbs % 1440 : 1440];
        }));
        return blocks.slice().sort((a, b) => startOf.get(a) - startOf.get(b));
    }

    // Older blocks have times like "01:00 - 03:30". Their list order tells morning from afternoon,
    // so work that out before sorting and write it down as AM/PM.
    function upgradeBlockTimes(blocks) {
        const ranges = resolveTimelineRanges(blocks);
        blocks.forEach((block, i) => {
            if (ranges[i]) block.time = formatClockRange(ranges[i]);
        });
        return sortBlocksByTime(blocks);
    }

    // Shared minutes of two ranges, also when one of them runs past midnight
    function overlapMinutes(a, b) {
        return [-1440, 0, 1440].reduce((sum, shift) =>
            sum + Math.max(0, Math.min(a.endAbs, b.endAbs + shift) - Math.max(a.startAbs, b.startAbs + shift)), 0);
    }

    // The block that starts first stays. Each later one moves only as far as needed.
    // Returns [{ id, range }], or null when the blocks would be pushed past midnight.
    function planOverlapMoves(items, changed) {
        const minutesAfter = (from, to) => ((to.startAbs - from.startAbs) % 1440 + 1440) % 1440;
        let anchor = changed;
        let anchorEnd = -1;
        items.forEach(item => {
            const gap = minutesAfter(item.range, changed.range);
            const left = item.range.endAbs - item.range.startAbs - gap; // how far it runs into the changed block
            if (item !== changed && gap > 0 && left > 0 && left > anchorEnd) {
                anchor = item;
                anchorEnd = left;
            }
        });

        const base = anchor.range.startAbs % 1440;
        let busyUntil = base + anchor.range.endAbs - anchor.range.startAbs;
        const following = items.filter(item => item !== anchor)
            .map(item => ({ item, start: base + minutesAfter(anchor.range, item.range) }))
            .sort((a, b) => a.start - b.start || (b.item === changed) - (a.item === changed));
        const moves = [];
        for (const { item, start } of following) {
            if (start >= busyUntil) break;
            const end = busyUntil + item.range.endAbs - item.range.startAbs;
            if (Math.floor(busyUntil / 1440) !== Math.floor(start / 1440) || end > base + 1440) return null;
            moves.push({ id: item.id, task: item.task, range: { startAbs: busyUntil, endAbs: end } });
            busyUntil = end;
        }
        return moves;
    }

    function hideTimeUndoPrompt() {
        dpLastAdjustUndo = null;
        if (dpUndoPrompt) dpUndoPrompt.style.display = 'none';
    }

    // Every new or changed time goes through here.
    // change: { id, time } for an existing block, { task, time, onSaved, onUndo } for a new one
    function requestBlockTime(change) {
        const range = parseTimeRange(change.time);
        if (!range) return;
        const existing = getViewBlocks().find(b => b.id === change.id);
        if (existing && existing.time === change.time) return;

        const changed = {
            id: existing ? existing.id : 'b_' + Date.now(),
            task: (existing ? existing.task : change.task) || 'Untitled block',
            range
        };
        const others = getViewBlocks()
            .filter(b => b !== existing)
            .map(b => ({ id: b.id, task: b.task || 'Untitled block', range: parseTimeRange(b.time) }))
            .filter(item => item.range);
        const clashes = others.filter(item => overlapMinutes(range, item.range) > 0);
        const pending = { change, existing, changed, moves: [] };

        if (!clashes.length || !dpOverlapModal) {
            applyBlockTime(pending);
            return;
        }

        pending.moves = planOverlapMoves([changed, ...others], changed);
        dpPendingOverlap = pending;

        const first = clashes[0];
        const minutes = overlapMinutes(range, first.range);
        const length = [Math.floor(minutes / 60) && `${Math.floor(minutes / 60)}h`, minutes % 60 && `${minutes % 60} min`].filter(Boolean).join(' ');
        const more = clashes.length - 1;
        dpOverlapText.textContent = `${formatClockRange(range)} overlaps "${first.task}" (${formatClockRange(first.range)}) by ${length}`
            + (more ? `, and ${more} other block${more > 1 ? 's' : ''}` : '') + '. Are you sure?';

        const rows = (pending.moves || []).slice(0, 3).map(m => `<li><span>${esc(m.task)}</span><b>${formatClockRange(m.range)}</b></li>`);
        const hidden = pending.moves ? pending.moves.length - rows.length : 0;
        dpOverlapMoves.innerHTML = pending.moves
            ? `<p>Adjust following would move:</p><ul>${rows.join('')}</ul>${hidden ? `<p>+ ${hidden} more</p>` : ''}`
            : '<p>There is not enough room before midnight to move the later blocks.</p>';
        dpOverlapAdjust.disabled = !pending.moves;
        dpOverlapModal.style.display = 'flex';
        dpOverlapSave.focus();
    }

    function applyBlockTime({ change, existing, changed }, moves = []) {
        const oldTimes = getViewBlocks().map(b => ({ id: b.id, time: b.time }));
        hideTimeUndoPrompt();

        if (existing) {
            existing.time = formatClockRange(changed.range);
        } else {
            getViewBlocks().push({ id: changed.id, time: formatClockRange(changed.range), task: change.task, done: false });
        }
        moves.forEach(move => {
            const block = getViewBlocks().find(b => b.id === move.id);
            if (block) block.time = formatClockRange(move.range);
        });
        setViewBlocks(sortBlocksByTime(getViewBlocks()));
        saveDayPlanner();
        renderTimeBlocks(changed.id);
        if (change.onSaved) change.onSaved();

        if (moves.length && dpUndoPrompt) {
            dpLastAdjustUndo = { oldTimes, addedId: existing ? null : changed.id, onUndo: change.onUndo };
            dpUndoText.textContent = `Moved ${moves.length} block${moves.length > 1 ? 's' : ''} so nothing overlaps.`;
            dpUndoPrompt.style.display = 'flex';
        }
    }

    // Leaving without choosing saves nothing
    function closeOverlapModal() {
        dpPendingOverlap = null;
        if (dpOverlapModal) dpOverlapModal.style.display = 'none';
    }

    if (dpOverlapModal) {
        const finish = (adjust) => {
            const pending = dpPendingOverlap;
            closeOverlapModal();
            if (pending) applyBlockTime(pending, adjust ? pending.moves : []);
        };
        dpOverlapSave.addEventListener('click', () => finish(false));
        dpOverlapAdjust.addEventListener('click', () => finish(true));
        dpOverlapClose.addEventListener('click', closeOverlapModal);
        dpOverlapModal.addEventListener('click', (e) => {
            if (e.target === dpOverlapModal) closeOverlapModal();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && dpPendingOverlap) closeOverlapModal();
        });
    }

    if (dpUndoBtn) {
        dpUndoBtn.addEventListener('click', () => {
            if (!dpLastAdjustUndo) return;
            const { oldTimes, addedId, onUndo } = dpLastAdjustUndo;
            oldTimes.forEach(old => {
                const block = getViewBlocks().find(b => b.id === old.id);
                if (block) block.time = old.time;
            });
            setViewBlocks(sortBlocksByTime(getViewBlocks().filter(b => b.id !== addedId)));
            hideTimeUndoPrompt();
            saveDayPlanner();
            renderTimeBlocks();
            if (onUndo) onUndo();
        });
    }

    if (dpUndoDismiss) {
        dpUndoDismiss.addEventListener('click', hideTimeUndoPrompt);
    }

    function saveDayPlanner() {
        safeSetJSON('zen_day_planner_data', dayPlanner);
    }

    // Highlight the template that matches the schedule on screen
    function markActiveTemplate() {
        if (!dpTemplateTabs) return;
        const match = dayPlanner.templates.find(t => sameSchedule(t.blocks, getViewBlocks()));
        dpTemplateTabs.querySelectorAll('.dp-template-tab').forEach(tab => {
            const isCurrent = Boolean(match) && tab.dataset.id === match.id;
            tab.classList.toggle('active', isCurrent);
            if (isCurrent) tab.setAttribute('aria-current', 'true');
            else tab.removeAttribute('aria-current');
        });
        // Save template only shows while the blocks are not a template yet
        if (dpTplControls) {
            dpTplControls.hidden = Boolean(match) || !getViewBlocks().length;
            if (dpTplControls.hidden) closeNewTplForm();
        }
        if (!dpTplCurrent) return;
        // The button names the template the viewed day matches, or Custom
        const name = match ? match.name || 'Untitled' : 'Custom';
        dpTplName.textContent = name;
        dpTplCurrent.draggable = Boolean(match);
        dpTplCurrent.dataset.id = match ? match.id : '';
        dpTplCurrent.title = match ? 'Change template, or drag it onto a day' : 'Choose a template';
        dpTplCurrent.setAttribute('aria-label', 'Template: ' + name);
    }

    function makeTemplateDraggable(el, getId) {
        el.addEventListener('dragstart', (e) => {
            dpDraggedTemplateId = getId();
            e.dataTransfer.effectAllowed = 'copy';
            // Custom type: blocks only accept plain text, so a template cannot rename one
            e.dataTransfer.setData('application/x-zen-template', dpDraggedTemplateId);
            // Wait a moment, so the drag picture is taken before the menu fades away
            window.setTimeout(() => {
                if (dpDraggedTemplateId && dpSectionEl) dpSectionEl.classList.add('dp-is-dragging-template');
            }, 0);
        });
        el.addEventListener('dragend', () => {
            dpDraggedTemplateId = null;
            if (dpSectionEl) dpSectionEl.classList.remove('dp-is-dragging-template');
            document.querySelectorAll('.dp-template-target').forEach(t => t.classList.remove('dp-template-target'));
            closeTemplateMenu();
        });
    }

    function closeNewTplForm() {
        if (!dpNewTplForm || !dpNewTplBtn || !dpNewTplInput) return;
        dpNewTplForm.style.display = 'none';
        dpNewTplBtn.style.display = '';
        dpNewTplInput.value = '';
    }

    function closeTemplateMenu(focusButton = false) {
        if (!dpTplMenu || dpTplMenu.hidden) return;
        dpTplMenu.hidden = true;
        dpTplCurrent.setAttribute('aria-expanded', 'false');
        if (focusButton) dpTplCurrent.focus();
    }

    if (dpTplPicker && dpTplCurrent && dpTplMenu) {
        dpTplCurrent.addEventListener('click', () => {
            if (!dpTplMenu.hidden) return closeTemplateMenu();
            dpTplMenu.hidden = false;
            dpTplCurrent.setAttribute('aria-expanded', 'true');
        });
        makeTemplateDraggable(dpTplCurrent, () => dpTplCurrent.dataset.id);
        document.addEventListener('pointerdown', (e) => {
            if (!dpTplPicker.contains(e.target)) closeTemplateMenu();
        });
        dpTplPicker.addEventListener('keydown', (e) => {
            // Escape while renaming only cancels the rename
            if (e.key === 'Escape' && !e.defaultPrevented) closeTemplateMenu(true);
        });
    }

    function renderTemplateTabs() {
        if (!dpTemplateTabs) return;
        dpTemplateTabs.innerHTML = '';

        dayPlanner.templates.forEach(tpl => {
            if (dpRenamingTemplateId === tpl.id) {
                const form = document.createElement('form');
                form.className = 'dp-new-tpl-form';
                const inp = document.createElement('input');
                inp.type = 'text';
                inp.className = 'dp-new-tpl-input';
                inp.maxLength = 32;
                inp.value = tpl.name || '';
                form.appendChild(inp);

                const commitRename = (save) => {
                    if (dpRenamingTemplateId !== tpl.id) return;
                    const nextName = inp.value.trim();
                    if (save && nextName) {
                        tpl.name = nextName;
                        saveDayPlanner();
                    }
                    dpRenamingTemplateId = null;
                    renderTemplateTabs();
                };

                form.addEventListener('submit', (e) => {
                    e.preventDefault();
                    commitRename(true);
                });
                inp.addEventListener('keydown', (e) => {
                    if (e.key === 'Escape') {
                        e.preventDefault();
                        commitRename(false);
                    }
                });
                inp.addEventListener('blur', () => commitRename(true));
                dpTemplateTabs.appendChild(form);
                window.setTimeout(() => { inp.focus(); inp.select(); }, 10);
                return;
            }

            const tab = document.createElement('div');
            tab.className = 'dp-template-tab';
            tab.dataset.id = tpl.id;
            tab.draggable = true;
            tab.tabIndex = 0;
            tab.setAttribute('role', 'button');
            tab.title = 'Click to use it here, or drag it onto a day';
            makeTemplateDraggable(tab, () => tpl.id);
            tab.addEventListener('keydown', (e) => {
                if (e.target !== tab || (e.key !== 'Enter' && e.key !== ' ')) return;
                e.preventDefault();
                closeTemplateMenu(true);
                fillDay(tpl);
            });

            const label = document.createElement('span');
            label.className = 'dp-tpl-tab-label';
            label.textContent = tpl.name || 'Untitled';
            tab.appendChild(label);

            const count = document.createElement('span');
            count.className = 'dp-tpl-count';
            count.textContent = tpl.blocks.length + (tpl.blocks.length === 1 ? ' block' : ' blocks');
            tab.appendChild(count);

            const actions = document.createElement('span');
            actions.className = 'dp-tpl-tab-actions';

            const renBtn = document.createElement('button');
            renBtn.type = 'button';
            renBtn.className = 'dp-tpl-icon-btn';
            renBtn.title = 'Rename template';
            renBtn.setAttribute('aria-label', 'Rename template');
            renBtn.innerHTML = '<i class="bx bx-pencil"></i>';
            renBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                dpRenamingTemplateId = tpl.id;
                renderTemplateTabs();
            });
            actions.appendChild(renBtn);

            if (dayPlanner.templates.length > 1) {
                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'dp-tpl-icon-btn dp-tpl-del-btn';
                delBtn.title = 'Delete template';
                delBtn.setAttribute('aria-label', 'Delete template');
                delBtn.innerHTML = '<i class="bx bx-x"></i>';
                delBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (!confirm(`Delete template "${tpl.name}"?`)) return;
                    dayPlanner.templates = dayPlanner.templates.filter(t => t.id !== tpl.id);
                    saveDayPlanner();
                    renderTemplateTabs();
                });
                actions.appendChild(delBtn);
            }

            tab.appendChild(actions);

            tab.addEventListener('click', () => {
                closeTemplateMenu();
                fillDay(tpl);
            });

            dpTemplateTabs.appendChild(tab);
        });
        markActiveTemplate();
    }

    if (dpNewTplBtn && dpNewTplForm && dpNewTplInput) {
        dpNewTplBtn.addEventListener('click', () => {
            dpNewTplBtn.style.display = 'none';
            dpNewTplForm.style.display = 'flex';
            dpNewTplInput.value = '';
            dpNewTplInput.focus();
        });

        if (dpNewTplCancel) {
            dpNewTplCancel.addEventListener('click', closeNewTplForm);
        }
        dpNewTplForm.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape') return;
            closeNewTplForm();
            dpNewTplBtn.focus();
        });

        dpNewTplForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = dpNewTplInput.value.trim();
            if (!name) {
                dpNewTplInput.focus();
                return;
            }
            // The same name updates that template
            const blocks = copyBlocks(getViewBlocks());
            const existing = dayPlanner.templates.find(t => String(t.name || '').trim().toLowerCase() === name.toLowerCase());
            if (existing) {
                if (!confirm(`Update "${existing.name}" with the blocks on screen?`)) return;
                existing.blocks = blocks;
            } else {
                dayPlanner.templates.push({ id: 'tpl_' + Date.now(), name, blocks });
            }
            saveDayPlanner();
            closeNewTplForm();
            renderTemplateTabs();
            if (dpTplCurrent) dpTplCurrent.focus();
        });
    }

    /* =========================================================
       PHONE-STYLE DRAGGABLE SCROLL WHEEL TIME PICKER
       ========================================================= */
    const WHEEL_ITEM_H = 36;
    const WHEEL_HOURS = ['1','2','3','4','5','6','7','8','9','10','11','12'];
    const WHEEL_MINS = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
    const WHEEL_AMPM = ['AM', 'PM'];
    let dpWheelTarget = null; // { mode: 'block', blockId } | { mode: 'new', task, time } | { mode: 'quick' }

    function createWheelColumn(colEl, items, onChange) {
        if (!colEl) return null;
        colEl.innerHTML = items.map((val, idx) =>
            `<div class="dp-wheel-item" data-idx="${idx}">${esc(val)}</div>`
        ).join('');

        const itemEls = Array.from(colEl.querySelectorAll('.dp-wheel-item'));

        const getSelectedIdx = () => {
            const raw = Math.round(colEl.scrollTop / WHEEL_ITEM_H);
            return Math.max(0, Math.min(items.length - 1, raw));
        };

        const highlightSelected = () => {
            const activeIdx = getSelectedIdx();
            itemEls.forEach((el, i) => el.classList.toggle('is-selected', i === activeIdx));
        };

        colEl.addEventListener('scroll', () => {
            highlightSelected();
            if (onChange) onChange();
        });

        let dragState = null;

        colEl.addEventListener('pointerdown', (e) => {
            dragState = {
                pointerId: e.pointerId,
                startY: e.clientY,
                startScroll: colEl.scrollTop,
                moved: false
            };
            colEl.classList.add('is-dragging');
            try { colEl.setPointerCapture(e.pointerId); } catch (err) {}
        });

        colEl.addEventListener('pointermove', (e) => {
            if (!dragState || e.pointerId !== dragState.pointerId) return;
            const dy = e.clientY - dragState.startY;
            if (Math.abs(dy) > 3) dragState.moved = true;
            colEl.scrollTop = dragState.startScroll - dy;
        });

        const endDrag = (e) => {
            if (!dragState || e.pointerId !== dragState.pointerId) return;
            const wasMoved = dragState.moved;
            dragState = null;
            colEl.classList.remove('is-dragging');
            try { colEl.releasePointerCapture(e.pointerId); } catch (err) {}

            if (!wasMoved) {
                const clickedItem = e.target.closest('.dp-wheel-item');
                if (clickedItem) {
                    const idx = parseInt(clickedItem.getAttribute('data-idx'), 10);
                    if (!isNaN(idx)) {
                        colEl.scrollTo({ top: idx * WHEEL_ITEM_H, behavior: 'smooth' });
                        return;
                    }
                }
            }
            const snapIdx = getSelectedIdx();
            colEl.scrollTo({ top: snapIdx * WHEEL_ITEM_H, behavior: 'smooth' });
        };

        colEl.addEventListener('pointerup', endDrag);
        colEl.addEventListener('pointercancel', endDrag);

        return {
            getValue: () => items[getSelectedIdx()],
            setValue: (val) => {
                const idx = items.indexOf(String(val));
                const targetIdx = idx !== -1 ? idx : 0;
                colEl.scrollTop = targetIdx * WHEEL_ITEM_H;
                highlightSelected();
            }
        };
    }

    function updateWheelPreview() {
        if (!dpWheelPreview || !wheelStartHr) return;
        const formatted = readWheelRangeFormatted();
        dpWheelPreview.textContent = formatted;
    }

    const wheelStartHr   = createWheelColumn(dpWheelStartHr, WHEEL_HOURS, updateWheelPreview);
    const wheelStartMin  = createWheelColumn(dpWheelStartMin, WHEEL_MINS, updateWheelPreview);
    const wheelStartAmPm = createWheelColumn(dpWheelStartAmPm, WHEEL_AMPM, updateWheelPreview);
    const wheelEndHr     = createWheelColumn(dpWheelEndHr, WHEEL_HOURS, updateWheelPreview);
    const wheelEndMin    = createWheelColumn(dpWheelEndMin, WHEEL_MINS, updateWheelPreview);
    const wheelEndAmPm   = createWheelColumn(dpWheelEndAmPm, WHEEL_AMPM, updateWheelPreview);

    function absMinToWheelParts(absMin) {
        const norm = ((Math.round(absMin) % 1440) + 1440) % 1440;
        const h24 = Math.floor(norm / 60);
        const min = norm % 60;
        return {
            hr: String(h24 % 12 || 12),
            min: String(min).padStart(2, '0'),
            ampm: h24 >= 12 ? 'PM' : 'AM'
        };
    }

    function readWheelRangeFormatted() {
        const s = `${wheelStartHr.getValue()}:${wheelStartMin.getValue()} ${wheelStartAmPm.getValue()}`;
        const e = `${wheelEndHr.getValue()}:${wheelEndMin.getValue()} ${wheelEndAmPm.getValue()}`;
        return `${s} - ${e}`;
    }

    function openWheelPicker(target) {
        if (!dpWheelModal || !wheelStartHr) return;
        dpWheelTarget = target;

        let startAbs = 8 * 60;
        let endAbs = 9 * 60;

        if (target.mode === 'block') {
            const idx = getViewBlocks().findIndex(b => b.id === target.blockId);
            if (idx !== -1) {
                const resolved = resolveTimelineRanges(getViewBlocks())[idx];
                if (resolved) {
                    startAbs = resolved.startAbs;
                    endAbs = resolved.endAbs;
                }
            }
        } else {
            const parsed = parseTimeRange(target.mode === 'new' ? target.time : dpInputTime && dpInputTime.value);
            if (parsed) {
                startAbs = parsed.startAbs;
                endAbs = parsed.endAbs;
            }
        }

        const sp = absMinToWheelParts(startAbs);
        const ep = absMinToWheelParts(endAbs);

        dpWheelModal.style.display = 'flex';
        window.requestAnimationFrame(() => {
            wheelStartHr.setValue(sp.hr);
            wheelStartMin.setValue(sp.min);
            wheelStartAmPm.setValue(sp.ampm);
            wheelEndHr.setValue(ep.hr);
            wheelEndMin.setValue(ep.min);
            wheelEndAmPm.setValue(ep.ampm);
            updateWheelPreview();
        });
    }

    function closeWheelPicker() {
        if (dpWheelModal) dpWheelModal.style.display = 'none';
        dpWheelTarget = null;
    }

    if (dpWheelCloseBtn) dpWheelCloseBtn.addEventListener('click', closeWheelPicker);
    if (dpWheelCancelBtn) dpWheelCancelBtn.addEventListener('click', closeWheelPicker);
    if (dpWheelModal) {
        dpWheelModal.addEventListener('click', (e) => {
            if (e.target === dpWheelModal) closeWheelPicker();
        });
    }

    if (dpWheelApplyBtn) {
        dpWheelApplyBtn.addEventListener('click', () => {
            if (!dpWheelTarget) return;
            const formatted = readWheelRangeFormatted();
            const target = dpWheelTarget;

            if (target.mode === 'quick') {
                if (dpInputTime) dpInputTime.value = formatted;
                closeWheelPicker();
                return;
            }

            closeWheelPicker();
            requestBlockTime(target.mode === 'new'
                ? { task: target.task, time: formatted }
                : { id: target.blockId, time: formatted });
        });
    }

    if (dpQuickTimeTrig) {
        dpQuickTimeTrig.addEventListener('click', () => openWheelPicker({ mode: 'quick' }));
    }

    // Current date
    function updateDayPlannerHeader() {
        const now = new Date();
        if (dayPlanner.weekOn) now.setDate(now.getDate() - now.getDay() + dpViewDay);
        if (dpDateDisplay) {
            const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
            dpDateDisplay.textContent = now.toLocaleDateString(undefined, options);
        }
    }

    function addDroppedNewBlock(activityText) {
        const clean = String(activityText || '').trim();
        if (!clean) return;
        // Suggest the hour after the last block. It is added once a time is set.
        const ranges = getViewBlocks().map(b => parseTimeRange(b.time)).filter(Boolean);
        const start = ranges.length ? Math.max(...ranges.map(r => r.endAbs)) : 8 * 60;
        openWheelPicker({ mode: 'new', task: clean, time: formatClockRange({ startAbs: start, endAbs: start + 60 }) });
    }

    // Render Timeline Blocks
    function renderTimeBlocks(flashBlockId = null) {
        if (!dpTimelineList) return;

        const blocks = getViewBlocks();
        if (dpClearDayBtn) dpClearDayBtn.disabled = !blocks.length;

        markActiveTemplate();

        const blocksHtml = blocks.length === 0
            ? `
                <div style="text-align:center; padding: 2.25rem 1rem; color: var(--color-text-dim);">
                    <i class="bx bx-time" style="font-size: 2.5rem; margin-bottom: 0.5rem; display:block;"></i>
                    <p style="font-size: 0.9rem;">No blocks here yet.</p>
                    <p style="font-size: 0.78rem;">Drag a quick block from the right or add a time block below.</p>
                </div>
            `
            : blocks.map(b => {
                const flashCls = flashBlockId === b.id ? ' dp-just-dropped' : '';
                return `
                    <div class="dp-block-item ${b.done ? 'is-done' : ''}${flashCls}" data-id="${b.id}">
                        <button type="button" class="dp-block-time" title="Click to drag &amp; pick time" aria-label="Change time: ${esc(b.time)}">
                            <i class="bx bx-timer"></i>
                            <span>${esc(b.time)}</span>
                        </button>
                        <input type="text" class="dp-block-task" value="${esc(b.task)}" title="Click to edit task (or drop a quick block here)" aria-label="Block task">
                        <button type="button" class="dp-block-del-btn" title="Delete block">
                            <i class="bx bx-trash"></i>
                        </button>
                    </div>
                `;
            }).join('');

        dpTimelineList.innerHTML = blocksHtml + `
            <div class="dp-new-block-dropzone" id="dp-new-block-dropzone">
                <i class="bx bx-plus-circle"></i>
                <span>Drop here to add as a new time block</span>
            </div>
        `;

        const flashEl = dpTimelineList.querySelector('.dp-just-dropped');
        if (flashEl) flashEl.scrollIntoView({ block: 'nearest' });

        // Wire up block listeners + drop onto existing time block
        dpTimelineList.querySelectorAll('.dp-block-item').forEach(itemEl => {
            const id = itemEl.getAttribute('data-id');
            const block = getViewBlocks().find(b => b.id === id);
            if (!block) return;

            const timeBtn = itemEl.querySelector('.dp-block-time');
            const taskIn = itemEl.querySelector('.dp-block-task');
            const delBtn = itemEl.querySelector('.dp-block-del-btn');

            if (timeBtn) {
                timeBtn.addEventListener('click', () => {
                    openWheelPicker({ mode: 'block', blockId: id });
                });
            }

            if (taskIn) {
                taskIn.addEventListener('input', () => {
                    block.task = taskIn.value;
                    saveDayPlanner();
                });
            }

            if (delBtn) {
                delBtn.addEventListener('click', () => {
                    setViewBlocks(getViewBlocks().filter(b => b.id !== id));
                    hideTimeUndoPrompt();
                    saveDayPlanner();
                    renderTimeBlocks();
                });
            }

            itemEl.addEventListener('dragover', (e) => {
                if (!dpDraggedActivity && !(e.dataTransfer && e.dataTransfer.types.includes('text/plain'))) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = 'copy';
                itemEl.classList.add('dp-drop-target');
            });

            itemEl.addEventListener('dragleave', (e) => {
                if (!itemEl.contains(e.relatedTarget)) {
                    itemEl.classList.remove('dp-drop-target');
                }
            });

            itemEl.addEventListener('drop', (e) => {
                e.preventDefault();
                e.stopPropagation();
                itemEl.classList.remove('dp-drop-target');
                const dropped = dpDraggedActivity || (e.dataTransfer ? e.dataTransfer.getData('text/plain') : '');
                const clean = String(dropped || '').trim();
                if (!clean) return;
                block.task = clean;
                block.done = false;
                saveDayPlanner();
                renderTimeBlocks(id);
            });
        });

        const newDropZone = document.getElementById('dp-new-block-dropzone');
        if (newDropZone) {
            newDropZone.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'copy';
                newDropZone.classList.add('dp-drop-target');
            });
            newDropZone.addEventListener('dragleave', (e) => {
                if (!newDropZone.contains(e.relatedTarget)) {
                    newDropZone.classList.remove('dp-drop-target');
                }
            });
            newDropZone.addEventListener('drop', (e) => {
                e.preventDefault();
                e.stopPropagation();
                newDropZone.classList.remove('dp-drop-target');
                const dropped = dpDraggedActivity || (e.dataTransfer ? e.dataTransfer.getData('text/plain') : '');
                addDroppedNewBlock(dropped);
            });
        }
    }

    // Render Quick Blocks (Right Column)
    function renderDraggables() {
        if (!dpDraggablesEl) return;
        if (!Array.isArray(dayPlanner.draggables)) dayPlanner.draggables = [];

        if (dayPlanner.draggables.length === 0) {
            dpDraggablesEl.innerHTML = `<span style="font-size: var(--font-size-xs); color: var(--color-text-dim);">No quick blocks yet. Add one above to drag onto a time slot.</span>`;
            return;
        }

        dpDraggablesEl.innerHTML = dayPlanner.draggables.map(item => `
            <div class="dp-draggable-chip" draggable="true" data-id="${item.id}" title="Drag onto any time block">
                <i class="bx bx-grid-vertical dp-draggable-grip"></i>
                <span class="dp-draggable-label">${esc(item.text)}</span>
                <button type="button" class="dp-draggable-del" title="Remove quick block" aria-label="Remove ${esc(item.text)}">
                    <i class="bx bx-x"></i>
                </button>
            </div>
        `).join('');

        dpDraggablesEl.querySelectorAll('.dp-draggable-chip').forEach(chip => {
            const id = chip.getAttribute('data-id');
            const item = dayPlanner.draggables.find(d => d.id === id);
            if (!item) return;

            chip.addEventListener('dragstart', (e) => {
                dpDraggedActivity = item.text;
                chip.classList.add('is-dragging');
                if (dpSectionEl) dpSectionEl.classList.add('dp-is-dragging-activity');
                if (e.dataTransfer) {
                    e.dataTransfer.effectAllowed = 'copy';
                    e.dataTransfer.setData('text/plain', item.text);
                }
            });

            chip.addEventListener('dragend', () => {
                dpDraggedActivity = '';
                chip.classList.remove('is-dragging');
                if (dpSectionEl) dpSectionEl.classList.remove('dp-is-dragging-activity');
                dpTimelineList && dpTimelineList.querySelectorAll('.dp-drop-target').forEach(el => el.classList.remove('dp-drop-target'));
            });

            const delBtn = chip.querySelector('.dp-draggable-del');
            if (delBtn) {
                delBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    dayPlanner.draggables = dayPlanner.draggables.filter(d => d.id !== id);
                    saveDayPlanner();
                    renderDraggables();
                });
            }
        });
    }

    if (dpDragAddForm && dpDragInput) {
        dpDragAddForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const text = dpDragInput.value.trim();
            if (!text) return;
            if (!Array.isArray(dayPlanner.draggables)) dayPlanner.draggables = [];
            dayPlanner.draggables.push({
                id: 'd_' + Date.now(),
                text
            });
            saveDayPlanner();
            renderDraggables();
            dpDragInput.value = '';
            dpDragInput.focus();
        });
    }

    // Tasks: the In Progress and To Do cards of the Kanban board
    const dpTickedTasks = new Map(); // card id -> timeout, a moment to undo a wrong tick

    function renderPlannerTasks() {
        if (!dpTasksList) return;
        const scroll = dpTasksList.scrollTop;
        dpTasksList.innerHTML = [['doing', 'In Progress', 'Nothing in progress.'], ['todo', 'To Do', 'Nothing to do.']].map(([column, name, empty]) => {
            const cards = dayPlanner.kanban.filter(c => c.column === column);
            return `
            <div class="dp-tasks-group" data-column="${column}">
                <div class="dp-tasks-head"><span>${name}</span><span class="dp-tasks-count">${cards.length}</span></div>
                ${cards.map(card => `
                <label class="dp-task-item ${dpTickedTasks.has(card.id) ? 'is-done' : ''}" data-id="${esc(card.id)}">
                    <input type="checkbox" class="dp-block-checkbox" ${dpTickedTasks.has(card.id) ? 'checked' : ''}>
                    <span>${esc(card.text)}</span>
                </label>`).join('') || `<p class="dp-tasks-empty">${empty}</p>`}
            </div>`;
        }).join('');
        dpTasksList.scrollTop = scroll;
    }

    if (dpTasksList) {
        dpTasksList.addEventListener('change', (e) => {
            const itemEl = e.target.closest('.dp-task-item');
            if (!itemEl) return;
            const id = itemEl.dataset.id;
            itemEl.classList.toggle('is-done', e.target.checked);
            clearTimeout(dpTickedTasks.get(id));
            dpTickedTasks.delete(id);
            if (!e.target.checked) return;
            dpTickedTasks.set(id, setTimeout(() => {
                dpTickedTasks.delete(id);
                moveKanbanCard(id, 'done');
            }, 800));
        });
    }

    // Quick Add Time Block Form
    if (dpQuickAddForm) {
        dpQuickAddForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const time = dpInputTime ? dpInputTime.value.trim() : '';
            const task = dpInputTask ? dpInputTask.value.trim() : '';

            if (!time || !task) return;

            requestBlockTime({
                task,
                time,
                onSaved: () => {
                    dpInputTask.value = '';
                    dpInputTask.focus();
                },
                onUndo: () => {
                    if (!dpInputTask.value) dpInputTask.value = task;
                }
            });
        });
    }

    // "Start Fresh Day" (Resets checks for today so you can build your day)
    // Clear day: removes every block from the viewed day, only after "Yes, clear"
    if (dpClearDayBtn && dpClearModal) {
        const yesBtn = document.getElementById('dp-clear-yes-btn');
        const cancelBtn = document.getElementById('dp-clear-cancel-btn');
        let dayToClear = null;

        const closeClearModal = () => {
            dayToClear = null;
            dpClearModal.style.display = 'none';
            dpClearDayBtn.focus();
        };

        dpClearDayBtn.addEventListener('click', () => {
            const count = getViewBlocks().length;
            if (!count) return;
            dayToClear = dpViewDay;
            document.getElementById('dp-clear-title').textContent = dayPlanner.weekOn ? 'Clear ' + DAY_NAMES[dpViewDay] + '?' : 'Clear your schedule?';
            document.getElementById('dp-clear-text').textContent = 'This removes ' + (count === 1 ? 'its 1 block' : 'all ' + count + ' blocks')
                + (dayPlanner.weekOn ? '. Your templates and other days stay the same.' : '. Your templates stay the same.');
            dpClearModal.style.display = 'flex';
            cancelBtn.focus();
        });

        yesBtn.addEventListener('click', () => {
            if (dayToClear === null) return;
            const day = dayToClear;
            closeClearModal();
            dpViewDay = day;
            setViewBlocks([]);
            saveDayPlanner();
            showDay(day);
        });
        cancelBtn.addEventListener('click', closeClearModal);
        dpClearModal.addEventListener('click', (e) => {
            if (e.target === dpClearModal) closeClearModal();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && dayToClear !== null) closeClearModal();
        });
    }

    window.setInterval(checkDayChange, 15000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkDayChange(); });

    // Initialize Day Planner
    const plannerBefore = JSON.stringify(dayPlanner);
    dayPlanner.blocks = upgradeBlockTimes(dayPlanner.blocks);
    dayPlanner.templates.forEach(tpl => { tpl.blocks = upgradeBlockTimes(tpl.blocks || []); });
    setupWeek();
    if (JSON.stringify(dayPlanner) !== plannerBefore) saveDayPlanner();
    updateDayPlannerHeader();
    renderDayButtons();
    renderTemplateTabs();
    renderTimeBlocks();
    renderDraggables();

    /* =========================================================
       SMOOTH POINTER DRAG & DROP REORDERING ENGINE
       ========================================================= */
    function initSmoothDrag({ container, itemSelector, handleSelector, onReorder }) {
        if (!container) return;

        container.addEventListener('pointerdown', (e) => {
            const handle = e.target.closest(handleSelector);
            if (!handle) return;
            const item = handle.closest(itemSelector);
            if (!item || !container.contains(item)) return;

            e.preventDefault();

            const allItems = Array.from(container.querySelectorAll(itemSelector));
            const initialIndex = allItems.indexOf(item);
            if (initialIndex === -1) return;

            const rect = item.getBoundingClientRect();
            const offsetX = e.clientX - rect.left;
            const offsetY = e.clientY - rect.top;

            // Global dragging cursor
            document.body.classList.add('is-dragging-active');

            // Create detached floating clone
            const cloneWrapper = document.createElement('div');
            cloneWrapper.className = 'ws-drag-floating';
            cloneWrapper.style.width  = `${rect.width}px`;
            cloneWrapper.style.height = `${rect.height}px`;
            cloneWrapper.style.left   = `${rect.left}px`;
            cloneWrapper.style.top    = `${rect.top}px`;

            if (item.tagName.toLowerCase() === 'tr') {
                const table = document.createElement('table');
                table.style.width = '100%';
                table.style.height = '100%';
                table.style.tableLayout = 'fixed';
                const tbody = document.createElement('tbody');
                const rowClone = item.cloneNode(true);

                // Preserve exact cell widths and input states
                const origTds = item.querySelectorAll('td');
                const cloneTds = rowClone.querySelectorAll('td');
                origTds.forEach((td, i) => {
                    if (cloneTds[i]) {
                        cloneTds[i].style.width = `${td.getBoundingClientRect().width}px`;
                    }
                });

                const origInputs = item.querySelectorAll('input');
                const cloneInputs = rowClone.querySelectorAll('input');
                origInputs.forEach((inp, i) => {
                    if (cloneInputs[i]) {
                        cloneInputs[i].value = inp.value;
                        cloneInputs[i].checked = inp.checked;
                    }
                });

                tbody.appendChild(rowClone);
                table.appendChild(tbody);
                cloneWrapper.appendChild(table);
            } else {
                const itemClone = item.cloneNode(true);
                const origInputs = item.querySelectorAll('input');
                const cloneInputs = itemClone.querySelectorAll('input');
                origInputs.forEach((inp, i) => {
                    if (cloneInputs[i]) {
                        cloneInputs[i].value = inp.value;
                        cloneInputs[i].checked = inp.checked;
                    }
                });
                cloneWrapper.appendChild(itemClone);
            }

            document.body.appendChild(cloneWrapper);

            // Turn dragged element into visual placeholder slot
            item.classList.add('ws-drag-placeholder');

            function onPointerMove(moveEvent) {
                cloneWrapper.style.left = `${moveEvent.clientX - offsetX}px`;
                cloneWrapper.style.top  = `${moveEvent.clientY - offsetY}px`;

                // Live reordering in the list
                const siblings = Array.from(container.querySelectorAll(itemSelector)).filter(el => el !== item);
                for (const sibling of siblings) {
                    const sibRect = sibling.getBoundingClientRect();
                    if (moveEvent.clientY >= sibRect.top && moveEvent.clientY <= sibRect.bottom) {
                        const isAfter = moveEvent.clientY > sibRect.top + sibRect.height / 2;
                        if (isAfter) {
                            if (sibling.nextSibling !== item) {
                                container.insertBefore(item, sibling.nextSibling);
                            }
                        } else {
                            if (item.nextSibling !== sibling) {
                                container.insertBefore(item, sibling);
                            }
                        }
                        break;
                    }
                }
            }

            function onPointerUp() {
                window.removeEventListener('pointermove', onPointerMove);
                window.removeEventListener('pointerup', onPointerUp);
                window.removeEventListener('pointercancel', onPointerUp);

                document.body.classList.remove('is-dragging-active');
                item.classList.remove('ws-drag-placeholder');

                if (cloneWrapper && cloneWrapper.parentNode) {
                    cloneWrapper.parentNode.removeChild(cloneWrapper);
                }

                const finalItems = Array.from(container.querySelectorAll(itemSelector));
                const finalIndex = finalItems.indexOf(item);
                if (finalIndex !== -1 && finalIndex !== initialIndex) {
                    onReorder(initialIndex, finalIndex);
                }
            }

            window.addEventListener('pointermove', onPointerMove);
            window.addEventListener('pointerup', onPointerUp);
            window.addEventListener('pointercancel', onPointerUp);
        });
    }

    /* =========================================================
       5. TASK SCHEDULE TABLE
       ========================================================= */
    const scheduleTbody  = document.getElementById('schedule-tbody');
    const scheduleAddBtn = document.getElementById('schedule-add-btn');
    const scheduleStatuses = ['Open', 'Active', 'Closed', 'On Hold'];

    function normalizeScheduleStatus(status) {
        const normalized = String(status || '').trim().toLowerCase();
        if (normalized === 'active' || normalized === 'in progress') return 'Active';
        if (normalized === 'closed' || normalized === 'completed') return 'Closed';
        if (normalized === 'on hold') return 'On Hold';
        return 'Open';
    }

    const savedScheduleRaw = safeGet('ws-schedule-tasks', null);
    let scheduleTasks = [];
    if (savedScheduleRaw === null) {
        scheduleTasks = [
            { id: 1, name: 'Deep Work Session', time: '10:30AM-11:30AM', status: 'Active', done: false },
            { id: 2, name: 'Review emails & plan', time: '01:00PM-02:00PM', status: 'Open', done: false },
            { id: 3, name: 'Wrap-up & notes review', time: '04:30PM-05:00PM', status: 'Closed', done: true }
        ];
        safeSetJSON('ws-schedule-tasks', scheduleTasks);
    } else {
        try {
            const parsed = JSON.parse(savedScheduleRaw);
            scheduleTasks = Array.isArray(parsed) ? parsed : [];
        } catch(e) {
            scheduleTasks = [];
        }
    }

    scheduleTasks.forEach(task => {
        task.status = normalizeScheduleStatus(task.status);
    });

    function saveScheduleTasks() {
        safeSetJSON('ws-schedule-tasks', scheduleTasks);
    }

    if (savedScheduleRaw !== null) saveScheduleTasks();

    const DRAG_HANDLE_SVG = `<svg class="ws-drag-dots" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="8.5" cy="5" r="2"/><circle cx="15.5" cy="5" r="2"/><circle cx="8.5" cy="12" r="2"/><circle cx="15.5" cy="12" r="2"/><circle cx="8.5" cy="19" r="2"/><circle cx="15.5" cy="19" r="2"/></svg>`;

    function renderSchedule() {
        if (!scheduleTbody) return;
        scheduleTbody.innerHTML = '';
        if (scheduleTasks.length === 0) {
            const tr = document.createElement('tr');
            tr.innerHTML = `<td colspan="6" style="text-align: center; color: var(--color-text-dim); padding: 1.5rem;">No tasks scheduled yet. Click + to add one!</td>`;
            scheduleTbody.appendChild(tr);
            return;
        }

        scheduleTasks.forEach((task, idx) => {
            const tr = document.createElement('tr');
            if (task.done) tr.classList.add('row-done');

            tr.innerHTML = `
                <td style="text-align: center;">
                    <span class="ws-drag-handle" title="Hold to drag and reorder">${DRAG_HANDLE_SVG}</span>
                </td>
                <td>
                    <input type="text" class="ws-tbl-input ws-tbl-name" value="${esc(task.name)}" placeholder="Task name..." aria-label="Task name">
                </td>
                <td>
                    <input type="text" class="ws-tbl-input ws-tbl-time" value="${esc(task.time)}" placeholder="e.g. 10:30AM-11:30AM" aria-label="Task time">
                </td>
                <td>
                    <select class="ws-tbl-input ws-tbl-status" aria-label="Task status">
                        ${scheduleStatuses.map(status => `<option value="${status}" ${task.status === status ? 'selected' : ''}>${status}</option>`).join('')}
                    </select>
                </td>
                <td style="text-align: center;">
                    <input type="checkbox" class="ws-tbl-checkbox" ${task.done ? 'checked' : ''} aria-label="Mark done">
                </td>
                <td style="text-align: center;">
                    <button class="ws-tbl-del-btn" title="Delete row" aria-label="Delete schedule row"><i class="bx bx-trash"></i></button>
                </td>
            `;

            const nameIn  = tr.querySelector('.ws-tbl-name');
            const timeIn  = tr.querySelector('.ws-tbl-time');
            const statIn  = tr.querySelector('.ws-tbl-status');
            const checkIn = tr.querySelector('.ws-tbl-checkbox');
            const delBtn  = tr.querySelector('.ws-tbl-del-btn');

            nameIn.addEventListener('input', () => { task.name = nameIn.value; saveScheduleTasks(); });
            timeIn.addEventListener('input', () => { task.time = timeIn.value; saveScheduleTasks(); });
            statIn.addEventListener('change', () => { task.status = statIn.value; saveScheduleTasks(); });
            checkIn.addEventListener('change', () => {
                task.done = checkIn.checked;
                tr.classList.toggle('row-done', task.done);
                saveScheduleTasks();
            });
            delBtn.addEventListener('click', () => {
                scheduleTasks.splice(idx, 1);
                saveScheduleTasks();
                renderSchedule();
            });

            scheduleTbody.appendChild(tr);
        });
    }

    if (scheduleAddBtn) {
        scheduleAddBtn.addEventListener('click', () => {
            const newRow = {
                id: Date.now(),
                name: '',
                time: '',
                status: 'Open',
                done: false
            };
            scheduleTasks.push(newRow);
            saveScheduleTasks();
            renderSchedule();
            const rows = scheduleTbody.querySelectorAll('tr');
            const lastRow = rows[rows.length - 1];
            if (lastRow) {
                const input = lastRow.querySelector('.ws-tbl-name');
                if (input) input.focus();
            }
        });
    }

    initSmoothDrag({
        container: scheduleTbody,
        itemSelector: 'tr',
        handleSelector: '.ws-drag-handle',
        onReorder: (fromIndex, toIndex) => {
            const [moved] = scheduleTasks.splice(fromIndex, 1);
            scheduleTasks.splice(toIndex, 0, moved);
            saveScheduleTasks();
            renderSchedule();
        }
    });

    renderSchedule();

    /* =========================================================
       6. KANBAN BOARD
       ========================================================= */
    const kanbanEl = document.getElementById('ws-kanban');

    // Kanban Board (saved with the rest of the planner data, so backups include it)
    const KANBAN_COLUMNS = [
        { id: 'todo',  name: 'To Do' },
        { id: 'doing', name: 'In Progress' },
        { id: 'done',  name: 'Done' }
    ];
    const KANBAN_DRAG_TYPE = 'application/x-zen-kanban-card';

    if (!Array.isArray(dayPlanner.kanban)) dayPlanner.kanban = [];

    // One-time import: tasks from the old Tasks list become cards. The old list stays in storage.
    if (!dayPlanner.kanbanTasksImported) {
        const oldTasks = safeGetJSON('ws-quick-tasks', []);
        if (Array.isArray(oldTasks)) {
            oldTasks.forEach((task, i) => {
                const text = String((task && task.text) || '').trim();
                if (text) dayPlanner.kanban.push({ id: 'k_task_' + i, text, column: task.done ? 'done' : 'todo' });
            });
        }
        dayPlanner.kanbanTasksImported = true;
        saveDayPlanner();
    }

    // One-time: open items of the old Top 3 Priorities become To Do cards. The old list stays in storage.
    if (!dayPlanner.big3Imported) {
        const samples = ['Finish main website project milestone', 'Complete daily learning & code practice', '30-minute workout or outdoor walk'];
        (Array.isArray(dayPlanner.big3) ? dayPlanner.big3 : []).forEach((item, i) => {
            const text = String((item && item.text) || '').trim();
            if (!text || item.done || samples.includes(text) || dayPlanner.kanban.some(c => c.text === text)) return;
            dayPlanner.kanban.push({ id: 'k_big3_' + i, text, column: 'todo' });
        });
        dayPlanner.big3Imported = true;
        saveDayPlanner();
    }

    let kanbanDraggedId = null;
    let kanbanAddingTo = null;
    let kanbanEditingId = null;
    let commitKanbanInput = null;

    // Move a card into a column, before another card or at the end
    function moveKanbanCard(id, columnId, beforeId = null) {
        if (id === beforeId) return;
        if (commitKanbanInput) commitKanbanInput();
        const card = dayPlanner.kanban.find(c => c.id === id);
        if (!card) return;
        const rest = dayPlanner.kanban.filter(c => c.id !== id);
        const index = beforeId ? rest.findIndex(c => c.id === beforeId) : -1;
        card.column = columnId;
        rest.splice(index === -1 ? rest.length : index, 0, card);
        dayPlanner.kanban = rest;
        saveDayPlanner();
        renderKanban();
    }

    function getKanbanDropTarget(columnEl, y) {
        return Array.from(columnEl.querySelectorAll('.ws-kanban-item:not(.is-dragging)')).find(el => {
            const box = el.getBoundingClientRect();
            return y < box.top + box.height / 2;
        }) || null;
    }

    function clearKanbanDropMarks() {
        kanbanEl.querySelectorAll('.is-drop-target, .is-drop-before').forEach(el => {
            el.classList.remove('is-drop-target', 'is-drop-before');
        });
    }

    function renderKanban() {
        renderPlannerTasks();
        if (!kanbanEl) return;

        kanbanEl.innerHTML = KANBAN_COLUMNS.map((col, colIdx) => {
            const cards = dayPlanner.kanban.filter(c => c.column === col.id);
            const prev = KANBAN_COLUMNS[colIdx - 1];
            const next = KANBAN_COLUMNS[colIdx + 1];
            return `
            <div class="ws-kanban-col" data-column="${col.id}">
                <div class="ws-kanban-col-head">
                    <span class="ws-kanban-dot"></span>
                    <span>${col.name}</span>
                    <span class="ws-kanban-count">${cards.length}</span>
                </div>
                <div class="ws-kanban-items">
                    ${cards.map(card => card.id === kanbanEditingId ? `
                    <input type="text" class="ws-kanban-input" data-edit value="${esc(card.text)}" maxlength="200" aria-label="Edit card">` : `
                    <div class="ws-kanban-item" draggable="true" data-id="${esc(card.id)}">
                        <button type="button" class="ws-kanban-text" data-action="edit" title="Click to edit">${esc(card.text)}</button>
                        <span class="ws-kanban-actions">
                            ${prev ? `<button type="button" data-action="move" data-to="${prev.id}" title="Move to ${prev.name}" aria-label="Move to ${prev.name}"><i class="bx bx-chevron-left"></i></button>` : ''}
                            ${next ? `<button type="button" data-action="move" data-to="${next.id}" title="Move to ${next.name}" aria-label="Move to ${next.name}"><i class="bx bx-chevron-right"></i></button>` : ''}
                            <button type="button" data-action="delete" title="Delete card" aria-label="Delete card"><i class="bx bx-x"></i></button>
                        </span>
                    </div>`).join('')}
                </div>
                ${kanbanAddingTo === col.id
                    ? `<input type="text" class="ws-kanban-input" data-add placeholder="Type and press Enter..." maxlength="200" aria-label="New card in ${col.name}">`
                    : `<button type="button" class="ws-kanban-add" data-action="add"><i class="bx bx-plus"></i> Add card</button>`}
            </div>`;
        }).join('');

        const input = kanbanEl.querySelector('.ws-kanban-input');
        if (!input) return;
        const isEdit = input.hasAttribute('data-edit');
        let finished = false;

        const finish = (save, addAnother = false) => {
            if (finished) return;
            finished = true;
            commitKanbanInput = null;
            const text = input.value.trim();
            if (save && text) {
                if (isEdit) {
                    const card = dayPlanner.kanban.find(c => c.id === kanbanEditingId);
                    if (card) card.text = text;
                } else {
                    dayPlanner.kanban.push({ id: 'k_' + Date.now(), text, column: kanbanAddingTo });
                }
                saveDayPlanner();
            }
            kanbanEditingId = null;
            if (!(addAnother && text)) kanbanAddingTo = null;
            renderKanban();
        };

        commitKanbanInput = () => finish(true);

        input.addEventListener('keydown', (e) => {
            if (e.isComposing) return;
            if (e.key === 'Enter') {
                e.preventDefault();
                finish(true, !isEdit);
            } else if (e.key === 'Escape') {
                e.preventDefault();
                finish(false);
            }
        });
        // Hold the redraw while a card is being pressed or dragged, or that action would be lost
        const finishWhenIdle = () => {
            if (kanbanDraggedId || kanbanEl.matches(':active')) window.setTimeout(finishWhenIdle, 100);
            else finish(true);
        };
        input.addEventListener('blur', () => window.setTimeout(finishWhenIdle, 100));
        input.focus();
        if (isEdit) input.select();
    }

    if (kanbanEl) {
        kanbanEl.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-action]');
            if (!btn) return;
            const action = btn.dataset.action;
            const columnId = btn.closest('.ws-kanban-col').dataset.column;
            const itemEl = btn.closest('.ws-kanban-item');
            const id = itemEl ? itemEl.dataset.id : null;

            // Keep text that is still being typed in another card
            if (commitKanbanInput) commitKanbanInput();

            if (action === 'add') {
                kanbanAddingTo = columnId;
            } else if (action === 'edit') {
                kanbanEditingId = id;
            } else if (action === 'move') {
                moveKanbanCard(id, btn.dataset.to);
                return;
            } else if (action === 'delete') {
                dayPlanner.kanban = dayPlanner.kanban.filter(c => c.id !== id);
                saveDayPlanner();
            }
            renderKanban();
        });

        kanbanEl.addEventListener('dragstart', (e) => {
            const itemEl = e.target.closest && e.target.closest('.ws-kanban-item');
            if (!itemEl) return;
            kanbanDraggedId = itemEl.dataset.id;
            itemEl.classList.add('is-dragging');
            // Custom type: timeline blocks only accept plain text, so cards cannot overwrite them
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData(KANBAN_DRAG_TYPE, kanbanDraggedId);
        });

        kanbanEl.addEventListener('dragover', (e) => {
            const columnEl = e.target.closest('.ws-kanban-col');
            if (!kanbanDraggedId) return;
            clearKanbanDropMarks();
            if (!columnEl) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            columnEl.classList.add('is-drop-target');
            const before = getKanbanDropTarget(columnEl, e.clientY);
            if (before) before.classList.add('is-drop-before');
        });

        kanbanEl.addEventListener('dragleave', (e) => {
            if (!kanbanEl.contains(e.relatedTarget)) clearKanbanDropMarks();
        });

        kanbanEl.addEventListener('drop', (e) => {
            const columnEl = e.target.closest('.ws-kanban-col');
            if (!kanbanDraggedId || !columnEl) return;
            e.preventDefault();
            const before = getKanbanDropTarget(columnEl, e.clientY);
            const id = kanbanDraggedId;
            kanbanDraggedId = null;
            moveKanbanCard(id, columnEl.dataset.column, before ? before.dataset.id : null);
        });

        kanbanEl.addEventListener('dragend', () => {
            kanbanDraggedId = null;
            clearKanbanDropMarks();
            kanbanEl.querySelectorAll('.is-dragging').forEach(el => el.classList.remove('is-dragging'));
        });
    }

    renderKanban();

    /* =========================================================
       7. LIVE PHILIPPINE TIME CLOCK (GMT+8) + 12h/24h TOGGLE
       ========================================================= */
    const clockTimeEl    = document.getElementById('schedule-clock-time');
    const clockToggleEl  = document.getElementById('schedule-clock');

    // Persist format preference; default = 24h
    let clockIs12h = localStorage.getItem('ws-clock-12h') === 'true';

    function updateClockToggleLabel() {
        if (!clockToggleEl) return;
        const nextFormat = clockIs12h ? '24-hour' : '12-hour';
        clockToggleEl.setAttribute('aria-label', `Current time. Click to switch to ${nextFormat} format.`);
        clockToggleEl.title = `Switch to ${nextFormat} format`;
    }

    function updateScheduleClock() {
        if (!clockTimeEl) return;
        const now = new Date();
        const timeStr = now.toLocaleTimeString('en-PH', {
            timeZone: 'Asia/Manila',
            hour:   '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: clockIs12h
        });
        clockTimeEl.textContent = timeStr;
    }

    if (clockToggleEl) {
        clockToggleEl.addEventListener('click', () => {
            clockIs12h = !clockIs12h;
            localStorage.setItem('ws-clock-12h', String(clockIs12h));
            updateClockToggleLabel();
            updateScheduleClock();   // refresh immediately on toggle
        });
    }

    // Init the clickable clock and start ticking
    updateClockToggleLabel();
    updateScheduleClock();
    setInterval(updateScheduleClock, 1000);

    /* =========================================================
       6. GOOGLE CALENDAR COMPONENT (OAuth Client ID + API Key + Embed)
       ========================================================= */
    const calConfigBtn        = document.getElementById('cal-config-btn');
    const calConfigPanel      = document.getElementById('cal-config-panel');
    const calFileWarn         = document.getElementById('cal-file-protocol-warn');
    const calOriginHint       = document.getElementById('cal-origin-hint');
    const calOAuthClientInput = document.getElementById('cal-oauth-client-id-input');
    const calOAuthSignInBtn   = document.getElementById('cal-oauth-signin-btn');
    const calOAuthSignOutBtn  = document.getElementById('cal-oauth-signout-btn');
    const calApiKeyInput      = document.getElementById('cal-api-key-input');
    const calKeyToggleBtn     = document.getElementById('cal-key-toggle-btn');
    const calUrlInput         = document.getElementById('cal-url-input');
    const calSaveBtn          = document.getElementById('cal-save-btn');
    const calResetBtn         = document.getElementById('cal-reset-btn');
    const calIframe           = document.getElementById('google-calendar-iframe');
    const calEmbedWrap        = document.getElementById('cal-embed-wrap');
    const calApiView          = document.getElementById('cal-api-view');
    const calApiLayout        = document.getElementById('cal-api-layout');
    const calNoKeyBanner      = document.getElementById('cal-no-key-banner');
    const calBannerTitle      = document.getElementById('cal-banner-title');
    const calBannerDesc       = document.getElementById('cal-banner-desc');
    const calBannerSignInBtn  = document.getElementById('cal-banner-signin-btn');
    const calOpenSetupBtn     = document.getElementById('cal-open-setup-btn');
    const calApiFeedback      = document.getElementById('cal-api-feedback');
    const calStatusPill       = document.getElementById('cal-status-pill');
    const calModeApiBtn       = document.getElementById('cal-mode-api-btn');
    const calModeEmbedBtn     = document.getElementById('cal-mode-embed-btn');
    const calRefreshBtn       = document.getElementById('cal-refresh-btn');
    const calPrevMonthBtn     = document.getElementById('cal-prev-month');
    const calNextMonthBtn     = document.getElementById('cal-next-month');
    const calTodayBtn         = document.getElementById('cal-today-btn');
    const calMonthLabel       = document.getElementById('cal-month-label');
    const calEventsSummary    = document.getElementById('cal-events-summary');
    const calGridDays         = document.getElementById('cal-grid-days');
    const calPickerSection    = document.getElementById('cal-picker-section');
    const calPickerList       = document.getElementById('cal-picker-list');
    const calSelectedDateLbl  = document.getElementById('cal-selected-date-label');
    const calDayEventsList    = document.getElementById('cal-day-events-list');
    const calUpcomingList     = document.getElementById('cal-upcoming-list');

    const DEFAULT_CAL_ID  = 'en.philippines#holiday@group.v.calendar.google.com';
    const DEFAULT_CAL_URL = 'https://calendar.google.com/calendar/embed?src=en.philippines%23holiday%40group.v.calendar.google.com&ctz=Asia%2FManila&showTitle=0&showNav=1&showDate=1&showPrint=0&showTabs=1&showCalendars=0';
    const OAUTH_SCOPE     = 'https://www.googleapis.com/auth/calendar.readonly';

    let calOAuthClientId = safeGet('zen_cal_oauth_client_id', '');
    let calApiKey        = safeGet('zen_cal_api_key', '');
    let calId            = safeGet('zen_cal_id', '');
    let calMode          = safeGet('zen_cal_mode', (calOAuthClientId || calApiKey) ? 'api' : 'embed');

    let oauthToken       = safeGet('zen_cal_oauth_token', '');
    let oauthExpiresAt   = Number(safeGet('zen_cal_oauth_expires', '0')) || 0;
    let calUserCalendars = [];
    let calSelectedIds   = safeGetJSON('zen_cal_selected_ids', null);

    let calViewDate      = new Date();
    calViewDate.setDate(1);
    let calSelectedYMD   = toYMD(new Date());
    let calFetchedEvents = [];

    if (calFileWarn && window.location.protocol === 'file:') {
        calFileWarn.style.display = 'flex';
    }
    if (calOriginHint && window.location.protocol.startsWith('http')) {
        calOriginHint.textContent = window.location.origin;
    }

    function hasValidOAuthToken() {
        return Boolean(oauthToken && Date.now() < (oauthExpiresAt - 30000));
    }

    function clearOAuthToken() {
        oauthToken = '';
        oauthExpiresAt = 0;
        try {
            localStorage.removeItem('zen_cal_oauth_token');
            localStorage.removeItem('zen_cal_oauth_expires');
        } catch (e) {}
        updateOAuthButtons();
    }

    function updateOAuthButtons() {
        const signedIn = hasValidOAuthToken();
        if (calOAuthSignOutBtn) {
            calOAuthSignOutBtn.style.display = signedIn ? 'inline-flex' : 'none';
        }
    }

    function toYMD(d) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function extractCalendarId(input) {
        if (!input) return '';
        let trimmed = input.trim();
        const iframeSrcMatch = trimmed.match(/src=["']([^"']+)["']/i);
        if (iframeSrcMatch) trimmed = iframeSrcMatch[1];

        if (trimmed.includes('calendar.google.com/calendar/embed')) {
            try {
                const u = new URL(trimmed);
                const src = u.searchParams.get('src');
                if (src) return src;
            } catch (e) {}
        }
        return trimmed;
    }

    function buildEmbedUrl(input) {
        if (!input) return DEFAULT_CAL_URL;
        let trimmed = input.trim();

        const iframeSrcMatch = trimmed.match(/src=["']([^"']+)["']/i);
        if (iframeSrcMatch) {
            trimmed = iframeSrcMatch[1];
        }

        if (trimmed.includes('calendar.google.com/calendar/embed')) {
            return trimmed;
        }

        const encodedId = encodeURIComponent(trimmed);
        return `https://calendar.google.com/calendar/embed?src=${encodedId}&ctz=Asia%2FManila&showTitle=0&showNav=1&showDate=1&showPrint=0&showTabs=1&showCalendars=0`;
    }

    function setCalStatus(text, stateClass) {
        if (!calStatusPill) return;
        calStatusPill.textContent = text;
        calStatusPill.className = 'cal-status-pill' + (stateClass ? ' ' + stateClass : '');
    }

    function showCalFeedback(message, type) {
        if (!calApiFeedback) return;
        if (!message) {
            calApiFeedback.style.display = 'none';
            calApiFeedback.innerHTML = '';
            calApiFeedback.className = 'cal-api-feedback';
            return;
        }
        const icon = type === 'error' ? 'bx-error-circle' : 'bx-loader-alt bx-spin';
        calApiFeedback.className = `cal-api-feedback is-${type}`;
        calApiFeedback.innerHTML = `<i class="bx ${icon}"></i> <span>${esc(message)}</span>`;
        calApiFeedback.style.display = 'flex';
    }

    function getEventDateRangeYMD(ev) {
        if (ev.start && ev.start.date) {
            const startYMD = ev.start.date;
            let endYMD = startYMD;
            if (ev.end && ev.end.date) {
                const [ey, em, ed] = ev.end.date.split('-').map(Number);
                const excl = new Date(ey, em - 1, ed);
                excl.setDate(excl.getDate() - 1);
                endYMD = toYMD(excl);
                if (endYMD < startYMD) endYMD = startYMD;
            }
            return { startYMD, endYMD, allDay: true };
        }
        if (ev.start && ev.start.dateTime) {
            const s = new Date(ev.start.dateTime);
            const e = (ev.end && ev.end.dateTime) ? new Date(ev.end.dateTime) : s;
            return { startYMD: toYMD(s), endYMD: toYMD(e), allDay: false, startObj: s, endObj: e };
        }
        return null;
    }

    function formatEventTime(ev) {
        const range = getEventDateRangeYMD(ev);
        if (!range) return '';
        if (range.allDay) return 'All Day';
        const fmtOpts = { hour: 'numeric', minute: '2-digit' };
        const startStr = range.startObj.toLocaleTimeString([], fmtOpts);
        const endStr = range.endObj.toLocaleTimeString([], fmtOpts);
        return startStr === endStr ? startStr : `${startStr} - ${endStr}`;
    }

    function getEventsForYMD(ymd) {
        return calFetchedEvents.filter(ev => {
            const r = getEventDateRangeYMD(ev);
            if (!r) return false;
            return ymd >= r.startYMD && ymd <= r.endYMD;
        });
    }

    function renderEventCardHtml(ev, includeDate = false) {
        const timeText = formatEventTime(ev);
        const r = getEventDateRangeYMD(ev);
        const datePrefix = includeDate && r ? `${r.startYMD} · ` : '';
        const title = ev.summary || '(Untitled Event)';
        const borderStyle = ev._calColor ? `style="border-left-color: ${esc(ev._calColor)};"` : '';
        const calTag = ev._calName ? `<span class="cal-event-cal-tag">${esc(ev._calName)}</span>` : '';
        const linkHtml = ev.htmlLink
            ? `<a href="${esc(ev.htmlLink)}" target="_blank" rel="noopener noreferrer" title="Open in Google Calendar"><i class="bx bx-link-external"></i></a>`
            : '';
        const locHtml = ev.location
            ? `<div class="cal-event-meta"><i class="bx bx-map"></i> <span>${esc(ev.location)}</span></div>`
            : '';
        const descText = (ev.description || '').replace(/<[^>]*>/g, '').trim();
        const descHtml = descText
            ? `<div class="cal-event-meta"><i class="bx bx-align-left"></i> <span>${esc(descText.slice(0, 140))}${descText.length > 140 ? '...' : ''}</span></div>`
            : '';

        return `
            <div class="cal-event-card" ${borderStyle}>
                <div class="cal-event-time">${esc(datePrefix + timeText)} ${calTag}</div>
                <div class="cal-event-title">
                    <span>${esc(title)}</span>
                    ${linkHtml}
                </div>
                ${locHtml}
                ${descHtml}
            </div>
        `;
    }

    function renderCalendarPicker() {
        if (!calPickerSection || !calPickerList) return;

        if (!calUserCalendars.length) {
            calPickerSection.style.display = 'none';
            calPickerList.innerHTML = '';
            return;
        }

        calPickerSection.style.display = 'block';
        calPickerList.innerHTML = calUserCalendars.map(cal => {
            const checked = Array.isArray(calSelectedIds) && calSelectedIds.includes(cal.id);
            const color = cal.backgroundColor || '#4f46e5';
            const label = cal.summaryOverride || cal.summary || cal.id;
            return `
                <label class="cal-picker-item ${checked ? 'is-checked' : ''}" title="${esc(label)}">
                    <input type="checkbox" value="${esc(cal.id)}" ${checked ? 'checked' : ''}>
                    <span class="cal-picker-dot" style="background: ${esc(color)};"></span>
                    <span class="cal-picker-name">${esc(label)}</span>
                </label>
            `;
        }).join('');

        calPickerList.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.addEventListener('change', () => {
                const selected = Array.from(calPickerList.querySelectorAll('input[type="checkbox"]:checked')).map(i => i.value);
                calSelectedIds = selected;
                safeSetJSON('zen_cal_selected_ids', calSelectedIds);
                cb.closest('.cal-picker-item').classList.toggle('is-checked', cb.checked);
                fetchGoogleCalendarEvents(false);
            });
        });
    }

    function renderApiCalendarGrid() {
        if (!calGridDays || !calMonthLabel) return;

        const year = calViewDate.getFullYear();
        const month = calViewDate.getMonth();
        calMonthLabel.textContent = calViewDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

        if (calEventsSummary) {
            calEventsSummary.textContent = `${calFetchedEvents.length} event${calFetchedEvents.length === 1 ? '' : 's'}`;
        }

        const firstDayOfMonth = new Date(year, month, 1);
        const startWeekday = firstDayOfMonth.getDay();
        const gridStart = new Date(year, month, 1 - startWeekday);
        const todayYMD = toYMD(new Date());

        let cellsHtml = '';
        for (let i = 0; i < 42; i++) {
            const cellDate = new Date(gridStart);
            cellDate.setDate(gridStart.getDate() + i);
            const ymd = toYMD(cellDate);
            const isOther = cellDate.getMonth() !== month;
            const isToday = ymd === todayYMD;
            const isSelected = ymd === calSelectedYMD;
            const dayEvents = getEventsForYMD(ymd);

            const chips = dayEvents.slice(0, 2).map(ev => {
                const chipStyle = ev._calColor
                    ? `style="border-left: 3px solid ${esc(ev._calColor)};"`
                    : '';
                return `<div class="cal-day-chip" ${chipStyle} title="${esc(ev.summary || 'Event')}">${esc(ev.summary || 'Untitled')}</div>`;
            }).join('');
            const more = dayEvents.length > 2
                ? `<div class="cal-day-more">+${dayEvents.length - 2} more</div>`
                : '';

            cellsHtml += `
                <div class="cal-day-cell ${isOther ? 'is-other-month' : ''} ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''}" data-ymd="${ymd}">
                    <span class="cal-day-num">${cellDate.getDate()}</span>
                    ${chips}
                    ${more}
                </div>
            `;
        }

        calGridDays.innerHTML = cellsHtml;
        calGridDays.querySelectorAll('.cal-day-cell').forEach(cell => {
            cell.addEventListener('click', () => {
                calSelectedYMD = cell.getAttribute('data-ymd');
                renderApiCalendarGrid();
                renderApiAgenda();
            });
        });

        renderApiAgenda();
    }

    function renderApiAgenda() {
        if (calSelectedDateLbl && calSelectedYMD) {
            const [y, m, d] = calSelectedYMD.split('-').map(Number);
            const dt = new Date(y, m - 1, d);
            calSelectedDateLbl.textContent = dt.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
        }

        if (calDayEventsList) {
            const selectedEvents = getEventsForYMD(calSelectedYMD);
            if (selectedEvents.length === 0) {
                calDayEventsList.innerHTML = `<div class="cal-empty-msg">No events scheduled for this day.</div>`;
            } else {
                calDayEventsList.innerHTML = selectedEvents.map(ev => renderEventCardHtml(ev, false)).join('');
            }
        }

        if (calUpcomingList) {
            const todayYMD = toYMD(new Date());
            const upcoming = calFetchedEvents.filter(ev => {
                const r = getEventDateRangeYMD(ev);
                return r && r.endYMD >= todayYMD;
            });

            if (upcoming.length === 0) {
                calUpcomingList.innerHTML = `<div class="cal-empty-msg">No upcoming events in this month.</div>`;
            } else {
                calUpcomingList.innerHTML = upcoming.slice(0, 15).map(ev => renderEventCardHtml(ev, true)).join('');
            }
        }
    }

    function showAuthBanner(mode) {
        if (calNoKeyBanner) calNoKeyBanner.style.display = 'flex';
        if (calApiLayout) calApiLayout.style.display = 'none';

        if (mode === 'signin') {
            if (calBannerTitle) calBannerTitle.textContent = 'Sign in to View Your Google Calendars';
            if (calBannerDesc) {
                calBannerDesc.textContent = window.location.protocol === 'file:'
                    ? 'Open Zen Space via http://localhost:3000 (node personal-workspace/server.js), then click Sign in with Google.'
                    : 'Your OAuth Client ID is saved. Click below to authorize read-only access to your private & shared calendars.';
            }
            if (calBannerSignInBtn) calBannerSignInBtn.style.display = 'inline-flex';
            setCalStatus('Sign-In Needed', '');
        } else {
            if (calBannerTitle) calBannerTitle.textContent = 'Connect Your Google Calendar';
            if (calBannerDesc) calBannerDesc.textContent = 'Add your Google OAuth Client ID to sign in and view all of your personal and shared calendars.';
            if (calBannerSignInBtn) calBannerSignInBtn.style.display = 'none';
            setCalStatus('Setup Needed', '');
        }
    }

    function startGoogleOAuthSignIn() {
        const clientIdInputVal = calOAuthClientInput ? calOAuthClientInput.value.trim() : '';
        const targetClientId = clientIdInputVal || calOAuthClientId;

        if (!targetClientId) {
            alert('Please paste your Google OAuth Client ID first.');
            if (calConfigPanel) calConfigPanel.style.display = 'block';
            if (calOAuthClientInput) calOAuthClientInput.focus();
            return;
        }

        if (window.location.protocol === 'file:') {
            alert('Google OAuth cannot run from a file:// URL.\n\nPlease run "node personal-workspace/server.js" in your terminal and open http://localhost:3000 in your browser.');
            return;
        }

        if (!window.google || !google.accounts || !google.accounts.oauth2) {
            alert('Google Sign-In library is still loading or blocked. Check your internet connection and try again.');
            return;
        }

        calOAuthClientId = targetClientId;
        safeSet('zen_cal_oauth_client_id', calOAuthClientId);

        try {
            const client = google.accounts.oauth2.initTokenClient({
                client_id: calOAuthClientId,
                scope: OAUTH_SCOPE,
                callback: (tokenResponse) => {
                    if (tokenResponse && tokenResponse.error) {
                        showCalFeedback(`Google Sign-In error: ${tokenResponse.error_description || tokenResponse.error}`, 'error');
                        setCalStatus('Auth Error', 'is-error');
                        return;
                    }
                    if (tokenResponse && tokenResponse.access_token) {
                        oauthToken = tokenResponse.access_token;
                        const ttlSec = Number(tokenResponse.expires_in) || 3500;
                        oauthExpiresAt = Date.now() + ttlSec * 1000;
                        safeSet('zen_cal_oauth_token', oauthToken);
                        safeSet('zen_cal_oauth_expires', String(oauthExpiresAt));
                        updateOAuthButtons();
                        if (calConfigPanel) calConfigPanel.style.display = 'none';
                        calUserCalendars = [];
                        applyCalendarMode('api', true);
                    }
                }
            });

            client.requestAccessToken({ prompt: hasValidOAuthToken() ? '' : 'select_account' });
        } catch (err) {
            showCalFeedback(`Could not start Google OAuth: ${err.message || err}`, 'error');
        }
    }

    async function fetchOAuthCalendarsAndEvents(forceListRefresh = false) {
        if (!hasValidOAuthToken()) {
            showCalFeedback('', '');
            showAuthBanner('signin');
            return;
        }

        if (calNoKeyBanner) calNoKeyBanner.style.display = 'none';
        if (calApiLayout) calApiLayout.style.display = 'grid';

        showCalFeedback('Loading your Google Calendars...', 'loading');

        try {
            if (forceListRefresh || calUserCalendars.length === 0) {
                const listRes = await fetch('https://www.googleapis.com/calendar/v3/users/me/calendarList', {
                    headers: { Authorization: `Bearer ${oauthToken}` }
                });
                const listData = await listRes.json();

                if (listRes.status === 401) {
                    clearOAuthToken();
                    showCalFeedback('Your Google session expired. Click Sign in with Google to reconnect.', 'error');
                    showAuthBanner('signin');
                    return;
                }

                if (!listRes.ok) {
                    const msg = (listData && listData.error && listData.error.message) || `HTTP ${listRes.status}`;
                    showCalFeedback(`Could not load calendars: ${msg}`, 'error');
                    setCalStatus('OAuth Error', 'is-error');
                    return;
                }

                calUserCalendars = Array.isArray(listData.items) ? listData.items : [];

                if (!Array.isArray(calSelectedIds)) {
                    calSelectedIds = calUserCalendars
                        .filter(c => c.primary || c.selected)
                        .map(c => c.id);
                    if (calSelectedIds.length === 0 && calUserCalendars.length > 0) {
                        calSelectedIds = [calUserCalendars[0].id];
                    }
                    safeSetJSON('zen_cal_selected_ids', calSelectedIds);
                }
            }

            renderCalendarPicker();

            const activeCalendars = calUserCalendars.filter(c => calSelectedIds.includes(c.id));
            if (activeCalendars.length === 0) {
                calFetchedEvents = [];
                showCalFeedback('', '');
                setCalStatus('OAuth: 0 Selected', 'is-connected');
                renderApiCalendarGrid();
                return;
            }

            const year = calViewDate.getFullYear();
            const month = calViewDate.getMonth();
            const timeMin = new Date(year, month, -6, 0, 0, 0).toISOString();
            const timeMax = new Date(year, month + 1, 7, 23, 59, 59).toISOString();

            const results = await Promise.all(activeCalendars.map(async (cal) => {
                const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(cal.id)}/events`
                    + `?timeMin=${encodeURIComponent(timeMin)}`
                    + `&timeMax=${encodeURIComponent(timeMax)}`
                    + `&singleEvents=true&orderBy=startTime&maxResults=250`;

                const res = await fetch(url, { headers: { Authorization: `Bearer ${oauthToken}` } });
                if (res.status === 401) throw new Error('AUTH_EXPIRED');
                if (!res.ok) return [];
                const data = await res.json();
                const items = Array.isArray(data.items) ? data.items : [];
                const calName = cal.summaryOverride || cal.summary || '';
                const calColor = cal.backgroundColor || '#4f46e5';
                return items.map(ev => ({ ...ev, _calColor: calColor, _calName: calName }));
            }));

            const merged = results.flat();
            merged.sort((a, b) => {
                const aKey = (a.start && (a.start.dateTime || a.start.date)) || '';
                const bKey = (b.start && (b.start.dateTime || b.start.date)) || '';
                return aKey.localeCompare(bKey);
            });

            calFetchedEvents = merged;
            showCalFeedback('', '');
            setCalStatus(`Google Connected (${activeCalendars.length})`, 'is-connected');
            renderApiCalendarGrid();
        } catch (err) {
            if (err && err.message === 'AUTH_EXPIRED') {
                clearOAuthToken();
                showCalFeedback('Your Google session expired. Click Sign in with Google to reconnect.', 'error');
                showAuthBanner('signin');
                return;
            }
            calFetchedEvents = [];
            renderApiCalendarGrid();
            showCalFeedback('Network error loading Google Calendar events.', 'error');
            setCalStatus('Offline / Error', 'is-error');
        }
    }

    async function fetchGoogleCalendarEvents(forceListRefresh = false) {
        updateOAuthButtons();

        if (calOAuthClientId) {
            await fetchOAuthCalendarsAndEvents(forceListRefresh);
            return;
        }

        if (calPickerSection) calPickerSection.style.display = 'none';

        if (!calApiKey) {
            showCalFeedback('', '');
            showAuthBanner('setup');
            return;
        }

        if (calNoKeyBanner) calNoKeyBanner.style.display = 'none';
        if (calApiLayout) calApiLayout.style.display = 'grid';

        const activeCalId = calId || DEFAULT_CAL_ID;
        const year = calViewDate.getFullYear();
        const month = calViewDate.getMonth();
        const timeMin = new Date(year, month, -6, 0, 0, 0).toISOString();
        const timeMax = new Date(year, month + 1, 7, 23, 59, 59).toISOString();

        const endpoint = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(activeCalId)}/events`
            + `?key=${encodeURIComponent(calApiKey)}`
            + `&timeMin=${encodeURIComponent(timeMin)}`
            + `&timeMax=${encodeURIComponent(timeMax)}`
            + `&singleEvents=true&orderBy=startTime&maxResults=250`;

        showCalFeedback('Loading events from Google Calendar API...', 'loading');
        renderApiCalendarGrid();

        try {
            const res = await fetch(endpoint);
            const data = await res.json();

            if (!res.ok) {
                const apiMsg = (data && data.error && data.error.message) ? data.error.message : `HTTP ${res.status}`;
                let friendly = `Google API Error (${res.status}): ${apiMsg}`;
                if (res.status === 404) {
                    friendly = `Calendar not found or private (404). For private calendars, add an OAuth Client ID above and Sign in with Google.`;
                } else if (res.status === 400 || res.status === 403) {
                    friendly = `API Key rejected (${res.status}): ${apiMsg}. Check Google Calendar API & key restrictions in Google Cloud Console.`;
                }
                calFetchedEvents = [];
                renderApiCalendarGrid();
                showCalFeedback(friendly, 'error');
                setCalStatus('API Error', 'is-error');
                return;
            }

            calFetchedEvents = Array.isArray(data.items) ? data.items : [];
            showCalFeedback('', '');
            setCalStatus(data.summary ? `API: ${data.summary}` : 'API Connected', 'is-connected');
            renderApiCalendarGrid();
        } catch (err) {
            calFetchedEvents = [];
            renderApiCalendarGrid();
            showCalFeedback('Network error connecting to Google Calendar API. Check your internet connection.', 'error');
            setCalStatus('Offline / Error', 'is-error');
        }
    }

    function applyCalendarMode(mode, shouldSave = true) {
        calMode = mode === 'api' ? 'api' : 'embed';
        if (shouldSave) safeSet('zen_cal_mode', calMode);

        if (calModeApiBtn) calModeApiBtn.classList.toggle('active', calMode === 'api');
        if (calModeEmbedBtn) calModeEmbedBtn.classList.toggle('active', calMode === 'embed');

        if (calMode === 'api') {
            if (calEmbedWrap) calEmbedWrap.style.display = 'none';
            if (calApiView) calApiView.style.display = 'flex';
            if (calRefreshBtn) calRefreshBtn.style.display = (calOAuthClientId || calApiKey) ? 'inline-flex' : 'none';
            fetchGoogleCalendarEvents(false);
        } else {
            if (calApiView) calApiView.style.display = 'none';
            if (calEmbedWrap) calEmbedWrap.style.display = 'block';
            if (calRefreshBtn) calRefreshBtn.style.display = 'none';
            setCalStatus(calId ? 'Embed: Custom' : 'Embed Mode', '');
        }
    }

    function loadSavedCalendar() {
        const savedUrl = safeGet('zen_custom_google_cal', '');
        if (calIframe) {
            calIframe.src = savedUrl || DEFAULT_CAL_URL;
        }
        if (calOAuthClientInput) calOAuthClientInput.value = calOAuthClientId || '';
        if (calApiKeyInput) calApiKeyInput.value = calApiKey || '';
        if (calUrlInput) calUrlInput.value = calId || savedUrl || '';

        updateOAuthButtons();
        applyCalendarMode(calMode, false);
    }

    if (calConfigBtn && calConfigPanel) {
        calConfigBtn.addEventListener('click', () => {
            const isHidden = calConfigPanel.style.display === 'none';
            calConfigPanel.style.display = isHidden ? 'block' : 'none';
            if (isHidden && calOAuthClientInput) calOAuthClientInput.focus();
        });
    }

    if (calOpenSetupBtn && calConfigPanel) {
        calOpenSetupBtn.addEventListener('click', () => {
            calConfigPanel.style.display = 'block';
            if (calOAuthClientInput) calOAuthClientInput.focus();
        });
    }

    if (calOAuthSignInBtn) calOAuthSignInBtn.addEventListener('click', startGoogleOAuthSignIn);
    if (calBannerSignInBtn) calBannerSignInBtn.addEventListener('click', startGoogleOAuthSignIn);

    if (calOAuthSignOutBtn) {
        calOAuthSignOutBtn.addEventListener('click', () => {
            const tokenToRevoke = oauthToken;
            clearOAuthToken();
            calUserCalendars = [];
            calFetchedEvents = [];
            if (tokenToRevoke && window.google && google.accounts && google.accounts.oauth2) {
                try { google.accounts.oauth2.revoke(tokenToRevoke, () => {}); } catch (e) {}
            }
            fetchGoogleCalendarEvents(false);
        });
    }

    if (calKeyToggleBtn && calApiKeyInput) {
        calKeyToggleBtn.addEventListener('click', () => {
            const isHidden = calApiKeyInput.type === 'password';
            calApiKeyInput.type = isHidden ? 'text' : 'password';
            const icon = calKeyToggleBtn.querySelector('i');
            if (icon) icon.className = isHidden ? 'bx bx-hide' : 'bx bx-show';
        });
    }

    if (calModeApiBtn) calModeApiBtn.addEventListener('click', () => applyCalendarMode('api', true));
    if (calModeEmbedBtn) calModeEmbedBtn.addEventListener('click', () => applyCalendarMode('embed', true));
    if (calRefreshBtn) calRefreshBtn.addEventListener('click', () => fetchGoogleCalendarEvents(true));

    if (calPrevMonthBtn) {
        calPrevMonthBtn.addEventListener('click', () => {
            calViewDate = new Date(calViewDate.getFullYear(), calViewDate.getMonth() - 1, 1);
            fetchGoogleCalendarEvents(false);
        });
    }

    if (calNextMonthBtn) {
        calNextMonthBtn.addEventListener('click', () => {
            calViewDate = new Date(calViewDate.getFullYear(), calViewDate.getMonth() + 1, 1);
            fetchGoogleCalendarEvents(false);
        });
    }

    if (calTodayBtn) {
        calTodayBtn.addEventListener('click', () => {
            const now = new Date();
            calViewDate = new Date(now.getFullYear(), now.getMonth(), 1);
            calSelectedYMD = toYMD(now);
            fetchGoogleCalendarEvents(false);
        });
    }

    if (calSaveBtn) {
        calSaveBtn.addEventListener('click', () => {
            const oauthVal = calOAuthClientInput ? calOAuthClientInput.value.trim() : '';
            const keyVal = calApiKeyInput ? calApiKeyInput.value.trim() : '';
            const rawCalVal = calUrlInput ? calUrlInput.value.trim() : '';

            if (!oauthVal && !keyVal && !rawCalVal) {
                alert('Please enter an OAuth Client ID, API Key, or Calendar ID / embed URL.');
                return;
            }

            if (oauthVal !== calOAuthClientId) {
                clearOAuthToken();
                calUserCalendars = [];
            }

            calOAuthClientId = oauthVal;
            if (calOAuthClientId) {
                safeSet('zen_cal_oauth_client_id', calOAuthClientId);
            } else {
                try { localStorage.removeItem('zen_cal_oauth_client_id'); } catch (e) {}
            }

            calApiKey = keyVal;
            if (calApiKey) {
                safeSet('zen_cal_api_key', calApiKey);
            } else {
                try { localStorage.removeItem('zen_cal_api_key'); } catch (e) {}
            }

            const parsedCalId = extractCalendarId(rawCalVal);
            calId = parsedCalId;
            if (calId) {
                safeSet('zen_cal_id', calId);
            } else {
                try { localStorage.removeItem('zen_cal_id'); } catch (e) {}
            }

            if (rawCalVal && calIframe) {
                const finalUrl = buildEmbedUrl(rawCalVal);
                calIframe.src = finalUrl;
                safeSet('zen_custom_google_cal', finalUrl);
            }

            if (calConfigPanel) calConfigPanel.style.display = 'none';

            if (calOAuthClientId || calApiKey) {
                applyCalendarMode('api', true);
            } else {
                applyCalendarMode('embed', true);
            }
        });
    }

    if (calResetBtn) {
        calResetBtn.addEventListener('click', () => {
            calOAuthClientId = '';
            calApiKey = '';
            calId = '';
            calUserCalendars = [];
            calSelectedIds = null;
            calFetchedEvents = [];
            clearOAuthToken();
            if (calOAuthClientInput) calOAuthClientInput.value = '';
            if (calApiKeyInput) calApiKeyInput.value = '';
            if (calUrlInput) calUrlInput.value = '';
            if (calIframe) calIframe.src = DEFAULT_CAL_URL;
            try {
                localStorage.removeItem('zen_cal_oauth_client_id');
                localStorage.removeItem('zen_cal_selected_ids');
                localStorage.removeItem('zen_cal_api_key');
                localStorage.removeItem('zen_cal_id');
                localStorage.removeItem('zen_custom_google_cal');
            } catch (e) {}
            if (calConfigPanel) calConfigPanel.style.display = 'none';
            applyCalendarMode('embed', true);
        });
    }

    loadSavedCalendar();

    /* =========================================================
       7. PROJECT MANAGER COMPONENT
       ========================================================= */
    const pmContainer         = document.getElementById('pm-projects-container');
    const pmSearchInput       = document.getElementById('pm-search-input');
    const pmSearchClear       = document.getElementById('pm-search-clear');
    const pmViewButtons       = document.querySelectorAll('.pm-view-btn');
    const pmCountIndicator    = document.getElementById('pm-count-indicator');
    const pmActiveFiltersEl   = document.getElementById('pm-active-filters');
    const pmEmptyState        = document.getElementById('pm-empty-state');
    const pmStatusFilterList  = document.getElementById('pm-status-filter-list');
    const pmTagsFilterList    = document.getElementById('pm-tags-filter-list');
    const pmResetFiltersBtn   = document.getElementById('pm-reset-filters-btn');
    const pmAddBtn            = document.getElementById('pm-add-btn');
    const pmEmptyAddBtn       = document.getElementById('pm-empty-add-btn');

    // Modal elements
    const pmModal             = document.getElementById('pm-modal');
    const pmModalCloseBtn     = document.getElementById('pm-modal-close-btn');
    const pmModalCancelBtn    = document.getElementById('pm-modal-cancel-btn');
    const pmModalTitle        = document.getElementById('pm-modal-title');
    const pmForm              = document.getElementById('pm-project-form');
    const pmFormId            = document.getElementById('pm-form-id');
    const pmFormTitle         = document.getElementById('pm-form-title');
    const pmFormLink          = document.getElementById('pm-form-link');
    const pmFormImage         = document.getElementById('pm-form-image');
    const pmFormStatus        = document.getElementById('pm-form-status');
    const pmFormTags          = document.getElementById('pm-form-tags');
    const pmFormDesc          = document.getElementById('pm-form-desc');

    // Drag & Drop Image Uploader elements
    const pmImageDropzone     = document.getElementById('pm-image-dropzone');
    const pmFileInput         = document.getElementById('pm-file-input');
    const pmDropzonePrompt    = document.getElementById('pm-dropzone-prompt');
    const pmDropzonePreview   = document.getElementById('pm-dropzone-preview');
    const pmPreviewImg        = document.getElementById('pm-preview-img');
    const pmPreviewRemoveBtn  = document.getElementById('pm-preview-remove-btn');

    // Enlarged Project Details Modal elements
    const pmDetailsModal        = document.getElementById('pm-details-modal');
    const pmDetailsCloseBtn     = document.getElementById('pm-details-close-btn');
    const pmDetailsBanner       = document.getElementById('pm-details-banner');
    const pmDetailsStatus       = document.getElementById('pm-details-status');
    const pmDetailsTitle        = document.getElementById('pm-details-title');
    const pmDetailsTags         = document.getElementById('pm-details-tags');
    const pmDetailsDesc         = document.getElementById('pm-details-desc');
    const pmDetailsLinkSection  = document.getElementById('pm-details-link-section');
    const pmDetailsLinkUrl      = document.getElementById('pm-details-link-url');
    const pmDetailsDeleteBtn    = document.getElementById('pm-details-delete-btn');
    const pmDetailsEditBtn      = document.getElementById('pm-details-edit-btn');
    const pmDetailsLaunchBtn    = document.getElementById('pm-details-launch-btn');
    let currentDetailProjectId  = null;

    // Default Seed Projects (loaded if localStorage is empty)
    const SEED_PROJECTS = [
        {
            id: 'proj_1',
            title: 'Japanese Language Learning',
            link: '../japanese-language-website/index.html',
            image: '',
            gradient: 'linear-gradient(135deg, #c43c22, #ea580c)',
            status: 'In Progress',
            tags: ['Website', 'Japanese', 'Education', 'Front-end'],
            desc: 'Interactive platform for learning Hiragana, Katakana, JLPT N5 Kanji, and essential everyday Japanese phrases.'
        },
        {
            id: 'proj_2',
            title: 'Personal Developer Portfolio',
            link: '../personal-portfolio/index.html',
            image: '',
            gradient: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
            status: 'Completed',
            tags: ['Portfolio', 'Website', 'Showcase'],
            desc: 'Clean personal website showcasing web design work, interactive components, projects, and contact information.'
        },
        {
            id: 'proj_3',
            title: 'Experimental Testing Sandbox',
            link: '../experimental-website/index.html',
            image: '',
            gradient: 'linear-gradient(135deg, #0d9488, #0284c7)',
            status: 'In Progress',
            tags: ['Experiments', 'Login', 'UI Components', 'HTML/CSS'],
            desc: 'Experimental testing sandbox featuring modern authentication login card with validation and password toggles.'
        },
        {
            id: 'proj_4',
            title: 'Online Dictionary Website',
            link: '../dictionary-website/index.html',
            image: '',
            gradient: 'linear-gradient(135deg, #d97706, #b45309)',
            status: 'In Progress',
            tags: ['Website', 'Tools', 'Dictionary'],
            desc: 'Searchable dictionary and vocabulary tool with instant definitions and lexical examples.'
        },
        {
            id: 'proj_5',
            title: 'National News Page',
            link: '../national-news-page/index.html',
            image: '',
            gradient: 'linear-gradient(135deg, #e11d48, #be123c)',
            status: 'Completed',
            tags: ['Website', 'News', 'Layout'],
            desc: 'Editorial news page layout with breaking news ticker, featured articles, and responsive story grid.'
        },
        {
            id: 'proj_6',
            title: 'School Academic Portal',
            link: '../school-portal/index.html',
            image: '',
            gradient: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
            status: 'In Progress',
            tags: ['Portal', 'Education', 'Web App'],
            desc: 'Academic portal for students and faculty with schedules, course modules, and announcements.'
        },
        {
            id: 'proj_7',
            title: 'Custom Video Player',
            link: '../video-player/index.html',
            image: '',
            gradient: 'linear-gradient(135deg, #7c3aed, #db2777)',
            status: 'Completed',
            tags: ['Media', 'Player', 'JavaScript'],
            desc: 'Custom web video playback interface featuring playback rate, scrubber, fullscreen, and playlist support.'
        }
    ];

    // State
    let projects     = loadProjects();
    let currentView  = localStorage.getItem('zen_pm_view') || 'cards';
    let searchQuery  = '';
    let filterStatus = 'All';
    let filterTag    = 'All';

    // Gradients for projects without custom image
    const GRADIENT_PALETTE = [
        'linear-gradient(135deg, #4f46e5, #7c3aed)',
        'linear-gradient(135deg, #0d9488, #0284c7)',
        'linear-gradient(135deg, #c43c22, #ea580c)',
        'linear-gradient(135deg, #d97706, #b45309)',
        'linear-gradient(135deg, #e11d48, #be123c)',
        'linear-gradient(135deg, #059669, #0d9488)',
        'linear-gradient(135deg, #7c3aed, #db2777)',
        'linear-gradient(135deg, #3b82f6, #1d4ed8)'
    ];

    function loadProjects() {
        try {
            const raw = localStorage.getItem('zen_projects_data');
            if (raw) return JSON.parse(raw);
        } catch(e) {}
        // Save initial seed projects
        saveProjectsToStorage(SEED_PROJECTS);
        return SEED_PROJECTS;
    }

    function saveProjectsToStorage(data) {
        safeSetJSON('zen_projects_data', data);
    }

    function getRandomGradient() {
        return GRADIENT_PALETTE[Math.floor(Math.random() * GRADIENT_PALETTE.length)];
    }

    function getStatusClass(status) {
        const s = (status || '').toLowerCase();
        if (s.includes('completed')) return 'completed';
        if (s.includes('progress')) return 'in-progress';
        if (s.includes('plan') || s.includes('idea')) return 'planned';
        if (s.includes('hold')) return 'on-hold';
        return 'in-progress';
    }

    // --- Filter & Search Logic ---
    function getFilteredProjects() {
        return projects.filter(p => {
            // Search query
            const q = searchQuery.toLowerCase().trim();
            const matchesSearch = !q || 
                p.title.toLowerCase().includes(q) ||
                (p.desc && p.desc.toLowerCase().includes(q)) ||
                (p.tags && p.tags.some(t => t.toLowerCase().includes(q)));

            // Status filter
            const matchesStatus = (filterStatus === 'All') || (p.status === filterStatus);

            // Tag filter
            const matchesTag = (filterTag === 'All') || (p.tags && p.tags.includes(filterTag));

            return matchesSearch && matchesStatus && matchesTag;
        });
    }

    // --- Render Projects ---
    function renderProjectManager() {
        if (!pmContainer) return;

        const filtered = getFilteredProjects();

        // Update container view class
        pmContainer.className = `pm-projects-view view-${currentView}`;

        // View Switcher active button
        pmViewButtons.forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-view') === currentView);
        });

        // Update count indicator
        if (pmCountIndicator) {
            pmCountIndicator.textContent = `Showing ${filtered.length} of ${projects.length} project${projects.length === 1 ? '' : 's'}`;
        }

        // Active filters pills
        if (pmActiveFiltersEl) {
            let pillsHtml = '';
            if (filterStatus !== 'All') {
                pillsHtml += `<span class="pm-filter-pill-active">Status: ${escapeHtml(filterStatus)} <i class="bx bx-x" onclick="window.pmClearStatusFilter()"></i></span>`;
            }
            if (filterTag !== 'All') {
                pillsHtml += `<span class="pm-filter-pill-active">Tag: ${escapeHtml(filterTag)} <i class="bx bx-x" onclick="window.pmClearTagFilter()"></i></span>`;
            }
            if (searchQuery) {
                pillsHtml += `<span class="pm-filter-pill-active">Search: "${escapeHtml(searchQuery)}" <i class="bx bx-x" onclick="window.pmClearSearch()"></i></span>`;
            }
            pmActiveFiltersEl.innerHTML = pillsHtml;
        }

        // Reset filters button visibility
        const hasFilters = (filterStatus !== 'All' || filterTag !== 'All' || searchQuery !== '');
        if (pmResetFiltersBtn) {
            pmResetFiltersBtn.style.display = hasFilters ? 'inline-flex' : 'none';
        }

        // Empty state
        if (filtered.length === 0) {
            pmContainer.style.display = 'none';
            if (pmEmptyState) pmEmptyState.style.display = 'flex';

            // Hide the "Add Project" button inside the empty state whenever a
            // filter/search is active (e.g. a status filter with 0 matches);
            // show it only when there are truly no projects at all.
            const hidingAdd = hasFilters || projects.length > 0;
            if (pmEmptyAddBtn) {
                pmEmptyAddBtn.style.display = hidingAdd ? 'none' : 'inline-flex';
            }
            const emptyText = pmEmptyState ? pmEmptyState.querySelector('p') : null;
            if (emptyText) {
                emptyText.textContent = hidingAdd
                    ? 'Try resetting the search or category filters.'
                    : 'Create your first project to get started.';
            }
        } else {
            pmContainer.style.display = (currentView === 'list') ? 'flex' : 'grid';
            if (pmEmptyState) pmEmptyState.style.display = 'none';

            // Generate HTML based on view
            pmContainer.innerHTML = filtered.map(p => renderProjectItem(p, currentView)).join('');
        }

        // Render sidebars
        renderFilterSidebars();
    }

    function renderProjectItem(p, view) {
        const statusClass = getStatusClass(p.status);
        const bannerStyle = p.image 
            ? `background-image: url('${escapeHtml(p.image)}');` 
            : `background: ${p.gradient || 'var(--color-primary)'};`;

        const placeholderIcon = p.image ? '' : `<i class="bx bx-code-alt pm-card-placeholder-icon"></i>`;
        const tagsHtml = (p.tags && p.tags.length)
            ? p.tags.map(t => `<span class="pm-tag-pill" onclick="event.stopPropagation(); window.pmSelectTag('${escapeHtml(t)}')">${escapeHtml(t)}</span>`).join('')
            : '';

        if (view === 'list') {
            return `
                <div class="pm-card-item" data-id="${p.id}" onclick="window.pmOpenDetails('${p.id}')" title="Click to view details &amp; edit">
                    <div class="pm-card-banner" style="${bannerStyle}">
                        ${placeholderIcon}
                    </div>
                    <div class="pm-card-body">
                        <div class="pm-card-title">${escapeHtml(p.title)}</div>
                        <p class="pm-card-desc">${escapeHtml(p.desc || 'No description provided.')}</p>
                    </div>
                    <div class="pm-card-tags">
                        ${tagsHtml}
                    </div>
                    <div class="pm-list-status">
                        <span class="pm-status-badge ${statusClass}">${escapeHtml(p.status || 'Active')}</span>
                    </div>
                </div>
            `;
        }

        if (view === 'tiles') {
            return `
                <div class="pm-card-item" data-id="${p.id}" onclick="window.pmOpenDetails('${p.id}')" title="Click to view details &amp; edit">
                    <div class="pm-card-banner" style="${bannerStyle}">
                        ${placeholderIcon}
                    </div>
                    <div class="pm-card-body">
                        <div class="pm-card-title" title="${escapeHtml(p.title)}">${escapeHtml(p.title)}</div>
                        <p class="pm-card-desc">${escapeHtml(p.desc || 'No description provided.')}</p>
                        <div class="pm-card-tags">
                            ${tagsHtml}
                        </div>
                    </div>
                </div>
            `;
        }

        // Default: Cards View
        return `
            <div class="pm-card-item" data-id="${p.id}" onclick="window.pmOpenDetails('${p.id}')" title="Click to view details &amp; edit">
                <div class="pm-card-banner" style="${bannerStyle}">
                    ${placeholderIcon}
                    <span class="pm-status-badge ${statusClass}">${escapeHtml(p.status || 'Active')}</span>
                </div>
                <div class="pm-card-body">
                    <h4 class="pm-card-title">${escapeHtml(p.title)}</h4>
                    <p class="pm-card-desc">${escapeHtml(p.desc || 'No description provided.')}</p>
                    <div class="pm-card-tags">
                        ${tagsHtml}
                    </div>
                </div>
            </div>
        `;
    }

    // --- Render Filter Sidebar (Status & Tags with counts) ---
    function renderFilterSidebars() {
        // Status Counts
        const statusMap = { 'All': projects.length };
        ['In Progress', 'Completed', 'Planned', 'On Hold'].forEach(st => {
            statusMap[st] = projects.filter(p => p.status === st).length;
        });

        if (pmStatusFilterList) {
            pmStatusFilterList.innerHTML = Object.keys(statusMap).map(statusKey => {
                const count = statusMap[statusKey] || 0;
                const isActive = (filterStatus === statusKey);
                return `
                    <li class="pm-filter-item ${isActive ? 'active' : ''}" onclick="window.pmSelectStatus('${escapeHtml(statusKey)}')">
                        <span>${escapeHtml(statusKey)}</span>
                        <span class="pm-filter-badge">${count}</span>
                    </li>
                `;
            }).join('');
        }

        // Tag Counts
        const tagMap = {};
        projects.forEach(p => {
            if (p.tags && Array.isArray(p.tags)) {
                p.tags.forEach(t => {
                    const tagClean = t.trim();
                    if (tagClean) {
                        tagMap[tagClean] = (tagMap[tagClean] || 0) + 1;
                    }
                });
            }
        });

        if (pmTagsFilterList) {
            const sortedTags = Object.keys(tagMap).sort((a, b) => tagMap[b] - tagMap[a]);
            let tagsListHtml = `
                <li class="pm-filter-item ${filterTag === 'All' ? 'active' : ''}" onclick="window.pmSelectTag('All')">
                    <span>All Tags</span>
                    <span class="pm-filter-badge">${projects.length}</span>
                </li>
            `;

            tagsListHtml += sortedTags.map(tagKey => {
                const count = tagMap[tagKey];
                const isActive = (filterTag === tagKey);
                return `
                    <li class="pm-filter-item ${isActive ? 'active' : ''}" onclick="window.pmSelectTag('${escapeHtml(tagKey)}')">
                        <span>${escapeHtml(tagKey)}</span>
                        <span class="pm-filter-badge">${count}</span>
                    </li>
                `;
            }).join('');

            pmTagsFilterList.innerHTML = tagsListHtml;
        }
    }

    // --- Global Click Handlers for Project Manager ---
    window.pmSelectStatus = function(status) {
        filterStatus = status;
        renderProjectManager();
    };

    window.pmSelectTag = function(tag) {
        filterTag = tag;
        renderProjectManager();
    };

    window.pmClearStatusFilter = function() {
        filterStatus = 'All';
        renderProjectManager();
    };

    window.pmClearTagFilter = function() {
        filterTag = 'All';
        renderProjectManager();
    };

    window.pmClearSearch = function() {
        searchQuery = '';
        if (pmSearchInput) pmSearchInput.value = '';
        if (pmSearchClear) pmSearchClear.style.display = 'none';
        renderProjectManager();
    };

    // --- Image Preview & Dropzone Helper Functions ---
    function setProjectImagePreview(urlOrData) {
        const val = (urlOrData || '').trim();
        if (pmFormImage) pmFormImage.value = val;

        if (val) {
            if (pmPreviewImg) pmPreviewImg.src = val;
            if (pmDropzonePreview) pmDropzonePreview.style.display = 'flex';
            if (pmDropzonePrompt) pmDropzonePrompt.style.display = 'none';
        } else {
            if (pmPreviewImg) pmPreviewImg.src = '';
            if (pmDropzonePreview) pmDropzonePreview.style.display = 'none';
            if (pmDropzonePrompt) pmDropzonePrompt.style.display = 'flex';
            if (pmFileInput) pmFileInput.value = '';
        }
    }

    function processImageFile(file) {
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            alert('Please select an image file (PNG, JPG, WebP, GIF, SVG).');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const rawData = e.target.result;
            // Downscale oversized images so localStorage doesn't exceed storage quotas
            const img = new Image();
            img.onload = () => {
                const maxDim = 720;
                let w = img.width;
                let h = img.height;
                if (w > maxDim || h > maxDim) {
                    if (w > h) {
                        h = Math.round((h * maxDim) / w);
                        w = maxDim;
                    } else {
                        w = Math.round((w * maxDim) / h);
                        h = maxDim;
                    }
                }
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, w, h);
                const optimizedData = canvas.toDataURL('image/jpeg', 0.82);
                setProjectImagePreview(optimizedData);
            };
            img.onerror = () => {
                setProjectImagePreview(rawData);
            };
            img.src = rawData;
        };
        reader.readAsDataURL(file);
    }

    // Dropzone Drag and Drop Listeners
    if (pmImageDropzone) {
        ['dragenter', 'dragover'].forEach(eventName => {
            pmImageDropzone.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                pmImageDropzone.classList.add('drag-over');
            });
        });

        ['dragleave', 'drop'].forEach(eventName => {
            pmImageDropzone.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                pmImageDropzone.classList.remove('drag-over');
            });
        });

        pmImageDropzone.addEventListener('drop', (e) => {
            const dt = e.dataTransfer;
            if (dt && dt.files && dt.files.length > 0) {
                processImageFile(dt.files[0]);
            }
        });

        pmImageDropzone.addEventListener('click', (e) => {
            if (e.target.closest('#pm-preview-remove-btn')) return;
            // Allow opening file browser if prompt is visible or browse link is clicked
            if (pmDropzonePreview.style.display === 'none' || e.target.closest('.pm-browse-link')) {
                if (pmFileInput) pmFileInput.click();
            }
        });
    }

    if (pmFileInput) {
        pmFileInput.addEventListener('change', () => {
            if (pmFileInput.files && pmFileInput.files.length > 0) {
                processImageFile(pmFileInput.files[0]);
            }
        });
    }

    if (pmPreviewRemoveBtn) {
        pmPreviewRemoveBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            setProjectImagePreview('');
        });
    }

    if (pmFormImage) {
        pmFormImage.addEventListener('input', () => {
            const val = pmFormImage.value.trim();
            if (val) {
                if (pmPreviewImg) pmPreviewImg.src = val;
                if (pmDropzonePreview) pmDropzonePreview.style.display = 'flex';
                if (pmDropzonePrompt) pmDropzonePrompt.style.display = 'none';
            } else {
                setProjectImagePreview('');
            }
        });
    }

    // --- Enlarged Project Details Modal ---
    window.pmOpenDetails = function(id) {
        const project = projects.find(p => p.id === id);
        if (!project) return;
        currentDetailProjectId = id;

        if (pmDetailsTitle) pmDetailsTitle.textContent = project.title || 'Untitled Project';

        // Banner
        if (pmDetailsBanner) {
            const statusClass = getStatusClass(project.status);
            if (project.image) {
                pmDetailsBanner.style.backgroundImage = `url('${escapeHtml(project.image)}')`;
                pmDetailsBanner.style.background = '';
                pmDetailsBanner.innerHTML = `
                    <span class="pm-status-badge ${statusClass}" id="pm-details-status">${escapeHtml(project.status || 'Active')}</span>
                    <button type="button" class="pm-details-close-btn" id="pm-details-close-btn" title="Close" aria-label="Close">
                        <i class="bx bx-x"></i>
                    </button>
                `;
            } else {
                pmDetailsBanner.style.backgroundImage = 'none';
                pmDetailsBanner.style.background = project.gradient || 'var(--color-primary)';
                pmDetailsBanner.innerHTML = `
                    <i class="bx bx-code-alt pm-card-placeholder-icon"></i>
                    <span class="pm-status-badge ${statusClass}" id="pm-details-status">${escapeHtml(project.status || 'Active')}</span>
                    <button type="button" class="pm-details-close-btn" id="pm-details-close-btn" title="Close" aria-label="Close">
                        <i class="bx bx-x"></i>
                    </button>
                `;
            }
            const bannerClose = pmDetailsBanner.querySelector('#pm-details-close-btn');
            if (bannerClose) bannerClose.addEventListener('click', closeDetailsModal);
        }

        // Tags
        if (pmDetailsTags) {
            if (project.tags && project.tags.length > 0) {
                pmDetailsTags.innerHTML = project.tags.map(t => `
                    <span class="pm-tag-pill" onclick="closeDetailsModal(); window.pmSelectTag('${escapeHtml(t)}')">
                        ${escapeHtml(t)}
                    </span>
                `).join('');
                pmDetailsTags.style.display = 'flex';
            } else {
                pmDetailsTags.innerHTML = '';
                pmDetailsTags.style.display = 'none';
            }
        }

        // Expanded Description
        if (pmDetailsDesc) {
            pmDetailsDesc.textContent = project.desc || 'No description provided for this project.';
        }

        // Project Location Link Section
        const linkHref = (project.link || '').trim();
        if (pmDetailsLinkSection && pmDetailsLinkUrl) {
            if (linkHref) {
                pmDetailsLinkSection.style.display = 'flex';
                pmDetailsLinkUrl.href = linkHref;
                pmDetailsLinkUrl.textContent = linkHref;
            } else {
                pmDetailsLinkSection.style.display = 'none';
            }
        }

        // Launch Button
        if (pmDetailsLaunchBtn) {
            if (linkHref) {
                pmDetailsLaunchBtn.href = linkHref;
                pmDetailsLaunchBtn.style.display = 'inline-flex';
            } else {
                pmDetailsLaunchBtn.style.display = 'none';
            }
        }

        if (pmDetailsModal) {
            pmDetailsModal.style.display = 'flex';
        }
    };

    function closeDetailsModal() {
        if (pmDetailsModal) pmDetailsModal.style.display = 'none';
        currentDetailProjectId = null;
    }

    if (pmDetailsCloseBtn) pmDetailsCloseBtn.addEventListener('click', closeDetailsModal);
    if (pmDetailsModal) {
        pmDetailsModal.addEventListener('click', (e) => {
            if (e.target === pmDetailsModal) closeDetailsModal();
        });
    }

    if (pmDetailsEditBtn) {
        pmDetailsEditBtn.addEventListener('click', () => {
            if (currentDetailProjectId) {
                const idToEdit = currentDetailProjectId;
                closeDetailsModal();
                window.pmEditProject(idToEdit);
            }
        });
    }

    if (pmDetailsDeleteBtn) {
        pmDetailsDeleteBtn.addEventListener('click', () => {
            if (currentDetailProjectId) {
                const idToDelete = currentDetailProjectId;
                closeDetailsModal();
                window.pmDeleteProject(idToDelete);
            }
        });
    }

    // --- Edit Project Flow ---
    window.pmEditProject = function(id) {
        const project = projects.find(p => p.id === id);
        if (!project) return;

        pmFormId.value = project.id;
        pmFormTitle.value = project.title || '';
        pmFormLink.value = project.link || '';
        pmFormStatus.value = project.status || 'In Progress';
        pmFormTags.value = (project.tags || []).join(', ');
        pmFormDesc.value = project.desc || '';

        setProjectImagePreview(project.image || '');

        if (pmModalTitle) {
            pmModalTitle.innerHTML = `<i class="bx bx-edit"></i> Edit Project`;
        }

        openModal();
    };

    window.pmDeleteProject = function(id) {
        const project = projects.find(p => p.id === id);
        if (!project) return;

        if (confirm(`Are you sure you want to delete "${project.title}"?`)) {
            projects = projects.filter(p => p.id !== id);
            saveProjectsToStorage(projects);
            renderProjectManager();
        }
    };

    // --- Search Input Events ---
    if (pmSearchInput) {
        pmSearchInput.addEventListener('input', (e) => {
            searchQuery = e.target.value;
            if (pmSearchClear) {
                pmSearchClear.style.display = searchQuery ? 'flex' : 'none';
            }
            renderProjectManager();
        });
    }

    if (pmSearchClear) {
        pmSearchClear.addEventListener('click', window.pmClearSearch);
    }

    // --- View Mode Buttons ---
    pmViewButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const view = btn.getAttribute('data-view');
            if (view) {
                currentView = view;
                localStorage.setItem('zen_pm_view', view);
                renderProjectManager();
            }
        });
    });

    // --- Reset Filters Button ---
    if (pmResetFiltersBtn) {
        pmResetFiltersBtn.addEventListener('click', () => {
            searchQuery = '';
            filterStatus = 'All';
            filterTag = 'All';
            if (pmSearchInput) pmSearchInput.value = '';
            if (pmSearchClear) pmSearchClear.style.display = 'none';
            renderProjectManager();
        });
    }

    // --- Modal Management ---
    function openModal() {
        if (pmModal) {
            pmModal.style.display = 'flex';
            setTimeout(() => pmFormTitle.focus(), 60);
        }
    }

    function closeModal() {
        if (pmModal) pmModal.style.display = 'none';
        if (pmForm) pmForm.reset();
        pmFormId.value = '';
        setProjectImagePreview('');
    }

    if (pmAddBtn) {
        pmAddBtn.addEventListener('click', () => {
            if (pmForm) pmForm.reset();
            pmFormId.value = '';
            setProjectImagePreview('');
            if (pmModalTitle) {
                pmModalTitle.innerHTML = `<i class="bx bx-folder-plus"></i> New Project`;
            }
            openModal();
        });
    }

    if (pmEmptyAddBtn) {
        pmEmptyAddBtn.addEventListener('click', () => {
            if (pmForm) pmForm.reset();
            pmFormId.value = '';
            setProjectImagePreview('');
            openModal();
        });
    }

    if (pmModalCloseBtn) pmModalCloseBtn.addEventListener('click', closeModal);
    if (pmModalCancelBtn) pmModalCancelBtn.addEventListener('click', closeModal);

    if (pmModal) {
        pmModal.addEventListener('click', (e) => {
            if (e.target === pmModal) closeModal();
        });
    }

    // Form Submission (Add or Update)
    if (pmForm) {
        pmForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const title = pmFormTitle.value.trim();
            if (!title) {
                alert('Please enter a project title.');
                pmFormTitle.focus();
                return;
            }

            const id = pmFormId.value.trim();
            const link = pmFormLink.value.trim();
            const image = pmFormImage.value.trim();
            const status = pmFormStatus.value;
            const desc = pmFormDesc.value.trim();

            // Parse tags
            const tags = pmFormTags.value
                .split(',')
                .map(t => t.trim())
                .filter(t => t.length > 0);

            if (id) {
                // Editing existing project
                const index = projects.findIndex(p => p.id === id);
                if (index !== -1) {
                    projects[index] = {
                        ...projects[index],
                        title,
                        link,
                        image,
                        status,
                        tags,
                        desc
                    };
                }
            } else {
                // Creating new project
                const newProject = {
                    id: 'proj_' + Date.now(),
                    title,
                    link,
                    image,
                    gradient: getRandomGradient(),
                    status,
                    tags,
                    desc
                };
                projects.unshift(newProject);
            }

            saveProjectsToStorage(projects);
            closeModal();
            renderProjectManager();
        });
    }

    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    // Initialize Project Manager
    renderProjectManager();

    /* =========================================================
       7B. TYPING TEST (Monkeytype-inspired)
       ========================================================= */
    const ttStage          = document.getElementById('tt-stage');
    const ttResults        = document.getElementById('tt-results');
    const ttTogglePunct    = document.getElementById('tt-toggle-punct');
    const ttToggleNums     = document.getElementById('tt-toggle-nums');
    const ttModeBtns       = document.querySelectorAll('[data-tt-mode]');
    const ttSuboptsGroup   = document.getElementById('tt-subopts-group');
    const ttPbLabel        = document.getElementById('tt-pb-label');
    const ttLiveCounter    = document.getElementById('tt-live-counter');
    const ttLiveWpm        = document.getElementById('tt-live-wpm');
    const ttLiveAcc        = document.getElementById('tt-live-acc');
    const ttWordsBox       = document.getElementById('tt-words-box');
    const ttWordsViewport  = document.getElementById('tt-words-viewport');
    const ttWordsEl        = document.getElementById('tt-words');
    const ttCaret          = document.getElementById('tt-caret');
    const ttInput          = document.getElementById('tt-input');
    const ttRestartBtn     = document.getElementById('tt-restart-btn');
    const ttResWpm         = document.getElementById('tt-res-wpm');
    const ttResAcc         = document.getElementById('tt-res-acc');
    const ttNewPbBadge     = document.getElementById('tt-new-pb-badge');
    const ttChartSvg       = document.getElementById('tt-chart-svg');
    const ttResType        = document.getElementById('tt-res-type');
    const ttResRaw         = document.getElementById('tt-res-raw');
    const ttResChars       = document.getElementById('tt-res-chars');
    const ttResConsistency = document.getElementById('tt-res-consistency');
    const ttResTime        = document.getElementById('tt-res-time');
    const ttNextBtn        = document.getElementById('tt-next-btn');
    const ttRepeatBtn      = document.getElementById('tt-repeat-btn');
    const ttHistoryChips   = document.getElementById('tt-history-chips');
    const ttClearHistBtn   = document.getElementById('tt-clear-hist-btn');

    if (ttWordsEl && ttInput) {
        const TT_WORDS_BANK = [
            'the','be','to','of','and','a','in','that','have','it','for','not','on','with','he','as','you','do','at',
            'this','but','his','by','from','they','we','say','her','she','or','an','will','my','one','all','would',
            'there','their','what','so','up','out','if','about','who','get','which','go','me','when','make','can',
            'like','time','no','just','him','know','take','people','into','year','your','good','some','could','them',
            'see','other','than','then','now','look','only','come','its','over','think','also','back','after','use',
            'two','how','our','work','first','well','way','even','new','want','because','any','these','give','day',
            'most','us','great','between','need','large','often','hand','high','place','hold','turn','where','much',
            'before','move','right','boy','old','too','same','tell','does','set','three','air','play','small','end',
            'put','home','read','land','here','must','big','such','follow','act','why','ask','men','change','went',
            'light','kind','off','house','picture','try','again','animal','point','mother','world','near','build',
            'self','earth','father','head','stand','own','page','should','country','found','answer','school','grow',
            'study','still','learn','plant','cover','food','sun','four','thought','let','keep','eye','never','last',
            'door','city','tree','cross','since','hard','start','might','story','saw','far','sea','draw','left',
            'late','run','while','press','close','night','real','life','few','stop','open','seem','together','next',
            'white','children','begin','walk','example','ease','paper','often','always','music','those','both','mark',
            'book','letter','until','mile','river','car','feet','care','second','group','carry','took','rain','eat',
            'room','friend','began','idea','fish','mountain','north','once','base','hear','horse','cut','sure','watch',
            'color','face','wood','main','enough','plain','girl','usual','young','ready','above','ever','red','list',
            'though','feel','talk','bird','soon','body','dog','family','direct','pose','leave','song','measure','state',
            'product','black','short','numeral','class','wind','question','happen','complete','ship','area','half','rock',
            'order','fire','south','problem','piece','told','knew','pass','top','whole','king','space','heard','best',
            'hour','better','true','during','hundred','five','remember','step','early','west','ground','interest','reach',
            'fast','verb','sing','listen','six','table','travel','less','morning','ten','simple','several','vowel','toward'
        ];

        // Written for this project, so no outside quotes need permission or credit
        const TT_QUOTES = {
            short: [
                'Put the kettle on, open a blank page, and give the first ten minutes to the task you keep avoiding.',
                'A tidy desk will not finish the project, but it does make the next step much easier to find.',
                'Write the messy version today. Tomorrow you will have something real to fix instead of an empty screen.',
                'Close the extra tabs, pick one small job, and stay with it until the kitchen timer rings.'
            ],
            medium: [
                'The best time to name a file properly is the moment you create it. Three weeks from now, nobody will remember what the second final version was meant to be.',
                'Every evening she wrote down one thing that went well and one thing to try again. By the end of the month, the notebook had quietly become a map of her progress.',
                'When a bug makes no sense, go for a short walk. The code will be exactly the same when you return, but you will be reading it with a different pair of eyes.'
            ],
            long: [
                'The rain started just as the last jeepney pulled away, so he stayed under the bakery roof and planned his week on the back of a receipt. Monday was for rest, Tuesday was for repairs, and the remaining days could sort themselves out over fresh bread.',
                'Learning to type quickly is mostly learning to stay calm. Keep your shoulders loose, let your eyes move one word ahead of your fingers, and slow down when the mistakes begin to pile up. Speed arrives later, usually on a day when you forget to look for it.'
            ]
        };

        const SUBOPTS_MAP = {
            time: [15, 30, 60, 120],
            words: [10, 25, 50, 100],
            quote: ['short', 'medium', 'long']
        };

        let ttConfig = safeGetJSON('zen_typing_config', null) || {
            mode: 'time',
            subopt: 30,
            punctuation: false,
            numbers: false
        };
        if (!SUBOPTS_MAP[ttConfig.mode]) ttConfig.mode = 'time';
        if (!SUBOPTS_MAP[ttConfig.mode].includes(ttConfig.subopt)) ttConfig.subopt = SUBOPTS_MAP[ttConfig.mode][0];

        let ttPbs = safeGetJSON('zen_typing_pbs', {}) || {};
        let ttHistory = safeGetJSON('zen_typing_history', []) || [];

        let ttWordsState = [];
        let ttWordEls = [];
        let ttCurrentIdx = 0;
        let ttStarted = false;
        let ttFinished = false;
        let ttStartTime = 0;
        let ttTimerId = null;
        let ttLastSampleSec = 0;
        let ttSamples = []; // { sec, wpm, raw }
        let ttKeystrokes = 0;
        let ttCorrectKeys = 0;
        let ttLineOffset = 0;
        let ttCaretIdleTimer = null;
        let ttSeedWordsCopy = [];

        function getModeKey() {
            return `${ttConfig.mode}_${ttConfig.subopt}`;
        }

        function saveTypingConfig() {
            safeSetJSON('zen_typing_config', ttConfig);
        }

        function updatePbBadge() {
            if (!ttPbLabel) return;
            const pb = ttPbs[getModeKey()];
            ttPbLabel.textContent = pb ? `PB: ${pb} WPM` : 'PB: -- WPM';
        }

        function renderHistoryBar() {
            if (!ttHistoryChips) return;
            if (!Array.isArray(ttHistory) || ttHistory.length === 0) {
                ttHistoryChips.innerHTML = `<span style="font-size: var(--font-size-xs); color: var(--color-text-dim);">Complete a test to record your WPM history.</span>`;
                return;
            }
            ttHistoryChips.innerHTML = ttHistory.slice(0, 10).map(item => `
                <div class="tt-hist-chip" title="${esc(item.date || '')}">
                    <strong>${item.wpm} wpm</strong>
                    <span>${item.acc}%</span>
                    <span>${esc(item.label)}</span>
                </div>
            `).join('');
        }

        function generateWords(count) {
            const out = [];
            let prev = '';
            let capNext = true;
            const punctMarks = [',', '.', ',', '.', ';', '!', '?'];

            for (let i = 0; i < count; i++) {
                let token = '';
                if (ttConfig.numbers && Math.random() < 0.14) {
                    const len = 1 + Math.floor(Math.random() * 4);
                    token = String(Math.floor(Math.pow(10, len - 1) + Math.random() * 9 * Math.pow(10, len - 1)));
                } else {
                    let pick = '';
                    do {
                        pick = TT_WORDS_BANK[Math.floor(Math.random() * TT_WORDS_BANK.length)];
                    } while (pick === prev);
                    prev = pick;
                    token = pick;

                    if (ttConfig.punctuation) {
                        if (capNext) {
                            token = token.charAt(0).toUpperCase() + token.slice(1);
                            capNext = false;
                        }
                        if (Math.random() < 0.18 && i < count - 1) {
                            const p = punctMarks[Math.floor(Math.random() * punctMarks.length)];
                            token += p;
                            if (p === '.' || p === '!' || p === '?') capNext = true;
                        }
                    }
                }
                out.push(token);
            }
            return out;
        }

        function buildPromptWords() {
            if (ttConfig.mode === 'quote') {
                const pool = TT_QUOTES[ttConfig.subopt] || TT_QUOTES.medium;
                const quote = pool[Math.floor(Math.random() * pool.length)];
                return quote.split(/\s+/).filter(Boolean);
            }
            if (ttConfig.mode === 'words') {
                return generateWords(Number(ttConfig.subopt) || 25);
            }
            return generateWords(70);
        }

        function createWordElement(wordObj) {
            const wordDiv = document.createElement('div');
            wordDiv.className = 'tt-word';
            updateWordElement(wordDiv, wordObj, false);
            return wordDiv;
        }

        function updateWordElement(wordDiv, wordObj, isCompletedError) {
            const target = wordObj.target;
            const typed = wordObj.typed;
            let html = '';

            for (let i = 0; i < target.length; i++) {
                let cls = 'tt-letter';
                if (i < typed.length) {
                    cls += typed[i] === target[i] ? ' is-correct' : ' is-incorrect';
                }
                html += `<span class="${cls}">${esc(target[i])}</span>`;
            }

            if (typed.length > target.length) {
                const extras = typed.slice(target.length, target.length + 12);
                for (let j = 0; j < extras.length; j++) {
                    html += `<span class="tt-letter is-extra">${esc(extras[j])}</span>`;
                }
            }

            wordDiv.innerHTML = html;
            wordDiv.classList.toggle('has-error', Boolean(isCompletedError));
        }

        function updateCaretPosition(isTypingNow = false) {
            if (!ttCaret || !ttWordsEl || !ttWordsBox) return;
            const activeWordEl = ttWordEls[ttCurrentIdx];
            if (!activeWordEl) return;

            const typedLen = ttWordsState[ttCurrentIdx].typed.length;
            const letterEls = activeWordEl.querySelectorAll('.tt-letter');

            let caretLeft = activeWordEl.offsetLeft;
            let caretTop = activeWordEl.offsetTop;

            if (typedLen > 0 && letterEls.length > 0) {
                const refIdx = Math.min(typedLen - 1, letterEls.length - 1);
                const refLetter = letterEls[refIdx];
                caretLeft = activeWordEl.offsetLeft + refLetter.offsetLeft + refLetter.offsetWidth;
            } else if (letterEls.length > 0) {
                caretLeft = activeWordEl.offsetLeft + letterEls[0].offsetLeft;
            }

            const wordHeight = activeWordEl.offsetHeight || 48;
            const maxLineShift = Math.max(0, activeWordEl.offsetTop - wordHeight);
            if (activeWordEl.offsetTop - ttLineOffset > wordHeight * 1.5) {
                ttLineOffset = maxLineShift;
            } else if (activeWordEl.offsetTop < ttLineOffset) {
                ttLineOffset = Math.max(0, activeWordEl.offsetTop);
            }

            ttWordsEl.style.transform = `translateY(-${ttLineOffset}px)`;

            const caretHeight = ttCaret.offsetHeight || 30;
            const verticalCenterOffset = Math.max(0, (wordHeight - caretHeight) / 2);
            ttCaret.style.left = `${caretLeft}px`;
            ttCaret.style.top = `${caretTop - ttLineOffset + verticalCenterOffset}px`;

            if (isTypingNow) {
                ttCaret.classList.add('is-typing');
                clearTimeout(ttCaretIdleTimer);
                ttCaretIdleTimer = setTimeout(() => ttCaret.classList.remove('is-typing'), 500);
            }
        }

        function computeCurrentStats(elapsedSec) {
            const safeSec = Math.max(elapsedSec, 0.5);
            const mins = safeSec / 60;

            let correctChars = 0;
            let incorrectChars = 0;
            let extraChars = 0;
            let missedChars = 0;
            let totalTyped = 0;

            const limit = ttFinished ? Math.min(ttCurrentIdx + 1, ttWordsState.length) : ttCurrentIdx + 1;
            for (let i = 0; i < limit; i++) {
                const w = ttWordsState[i];
                if (!w) continue;
                const isPastWord = i < ttCurrentIdx || (ttFinished && i === ttCurrentIdx && w.typed.length > 0);
                if (!isPastWord && w.typed.length === 0) continue;

                totalTyped += w.typed.length;
                if (i < ttCurrentIdx) totalTyped += 1; // space pressed

                let wordAllCorrect = w.typed === w.target;
                const minLen = Math.min(w.typed.length, w.target.length);
                for (let j = 0; j < minLen; j++) {
                    if (w.typed[j] === w.target[j]) correctChars++;
                    else incorrectChars++;
                }
                if (w.typed.length > w.target.length) {
                    extraChars += w.typed.length - w.target.length;
                } else if (isPastWord && w.typed.length < w.target.length) {
                    missedChars += w.target.length - w.typed.length;
                }
                if (i < ttCurrentIdx && wordAllCorrect) {
                    correctChars += 1; // count valid space
                }
            }

            const wpm = Math.max(0, Math.round((correctChars / 5) / mins));
            const raw = Math.max(0, Math.round((totalTyped / 5) / mins));
            const acc = ttKeystrokes > 0 ? Math.min(100, Math.round((ttCorrectKeys / ttKeystrokes) * 100)) : 100;

            return { wpm, raw, acc, correctChars, incorrectChars, extraChars, missedChars };
        }

        function updateLiveUI() {
            const elapsedSec = ttStarted ? (Date.now() - ttStartTime) / 1000 : 0;

            if (ttLiveCounter) {
                if (ttConfig.mode === 'time') {
                    const left = Math.max(0, Math.ceil(Number(ttConfig.subopt) - elapsedSec));
                    ttLiveCounter.textContent = String(left);
                } else {
                    ttLiveCounter.textContent = `${ttCurrentIdx}/${ttWordsState.length}`;
                }
            }

            if (ttStarted) {
                const stats = computeCurrentStats(elapsedSec);
                if (ttLiveWpm) ttLiveWpm.textContent = String(stats.wpm);
                if (ttLiveAcc) ttLiveAcc.textContent = `${stats.acc}%`;
            } else {
                if (ttLiveWpm) ttLiveWpm.textContent = '0';
                if (ttLiveAcc) ttLiveAcc.textContent = '100%';
            }
        }

        function renderSuboptions() {
            if (!ttSuboptsGroup) return;
            const opts = SUBOPTS_MAP[ttConfig.mode] || [];
            ttSuboptsGroup.innerHTML = opts.map(val => `
                <button type="button" class="tt-cfg-btn ${ttConfig.subopt === val ? 'active' : ''}" data-tt-subopt="${val}">
                    ${val}
                </button>
            `).join('');

            ttSuboptsGroup.querySelectorAll('[data-tt-subopt]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const raw = btn.getAttribute('data-tt-subopt');
                    ttConfig.subopt = ttConfig.mode === 'quote' ? raw : Number(raw);
                    saveTypingConfig();
                    syncConfigButtonsUI();
                    initTypingTest();
                });
            });
        }

        function syncConfigButtonsUI() {
            if (ttTogglePunct) ttTogglePunct.classList.toggle('active', Boolean(ttConfig.punctuation));
            if (ttToggleNums) ttToggleNums.classList.toggle('active', Boolean(ttConfig.numbers));

            const isQuote = ttConfig.mode === 'quote';
            if (ttTogglePunct) ttTogglePunct.style.display = isQuote ? 'none' : 'inline-flex';
            if (ttToggleNums) ttToggleNums.style.display = isQuote ? 'none' : 'inline-flex';

            ttModeBtns.forEach(btn => {
                btn.classList.toggle('active', btn.getAttribute('data-tt-mode') === ttConfig.mode);
            });
            renderSuboptions();
            updatePbBadge();
        }

        function renderResultChart(samples) {
            if (!ttChartSvg) return;
            const w = 600;
            const h = 170;
            const pad = { top: 14, right: 12, bottom: 22, left: 34 };
            const innerW = w - pad.left - pad.right;
            const innerH = h - pad.top - pad.bottom;

            if (!samples || samples.length < 2) {
                const singleWpm = samples && samples[0] ? samples[0].wpm : 0;
                samples = [
                    { sec: 0, wpm: singleWpm, raw: singleWpm },
                    { sec: 1, wpm: singleWpm, raw: singleWpm }
                ];
            }

            const maxVal = Math.max(40, ...samples.map(s => Math.max(s.wpm, s.raw)));
            const yMax = Math.ceil(maxVal / 20) * 20;

            const toX = (idx) => pad.left + (idx / Math.max(1, samples.length - 1)) * innerW;
            const toY = (val) => pad.top + innerH - (val / yMax) * innerH;

            const wpmPts = samples.map((s, i) => `${toX(i).toFixed(1)},${toY(s.wpm).toFixed(1)}`).join(' ');
            const rawPts = samples.map((s, i) => `${toX(i).toFixed(1)},${toY(s.raw).toFixed(1)}`).join(' ');
            const areaPts = `${pad.left},${pad.top + innerH} ${wpmPts} ${toX(samples.length - 1).toFixed(1)},${pad.top + innerH}`;

            let gridHtml = '';
            const steps = 4;
            for (let g = 0; g <= steps; g++) {
                const val = Math.round((yMax / steps) * g);
                const y = toY(val).toFixed(1);
                gridHtml += `<line x1="${pad.left}" y1="${y}" x2="${w - pad.right}" y2="${y}" stroke="currentColor" stroke-opacity="0.1" stroke-dasharray="3,3" />`;
                gridHtml += `<text x="${pad.left - 6}" y="${Number(y) + 3}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.55">${val}</text>`;
            }

            const dotsHtml = samples.map((s, i) =>
                `<circle cx="${toX(i).toFixed(1)}" cy="${toY(s.wpm).toFixed(1)}" r="2.8" fill="var(--color-primary)" />`
            ).join('');

            ttChartSvg.innerHTML = `
                ${gridHtml}
                <polygon points="${areaPts}" fill="var(--color-primary)" fill-opacity="0.12" />
                <polyline points="${rawPts}" fill="none" stroke="var(--color-text-dim)" stroke-width="1.8" stroke-dasharray="4,4" />
                <polyline points="${wpmPts}" fill="none" stroke="var(--color-primary)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
                ${dotsHtml}
            `;
        }

        function finishTypingTest() {
            if (ttFinished) return;
            ttFinished = true;
            clearInterval(ttTimerId);
            ttTimerId = null;

            const elapsedSec = ttConfig.mode === 'time'
                ? Number(ttConfig.subopt)
                : Math.max(0.5, (Date.now() - ttStartTime) / 1000);

            const stats = computeCurrentStats(elapsedSec);
            if (ttSamples.length === 0 || ttSamples[ttSamples.length - 1].sec !== Math.round(elapsedSec)) {
                ttSamples.push({ sec: Math.round(elapsedSec), wpm: stats.wpm, raw: stats.raw });
            }

            // Consistency calculation from per-second WPM variance
            let consistency = 100;
            const nonZero = ttSamples.map(s => s.wpm).filter(v => v > 0);
            if (nonZero.length > 1) {
                const mean = nonZero.reduce((a, b) => a + b, 0) / nonZero.length;
                const variance = nonZero.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / nonZero.length;
                const cv = mean > 0 ? (Math.sqrt(variance) / mean) * 100 : 0;
                consistency = Math.max(0, Math.min(100, Math.round(100 - cv)));
            }

            const modeKey = getModeKey();
            const prevPb = ttPbs[modeKey] || 0;
            const isNewPb = stats.wpm > 0 && stats.wpm > prevPb;
            if (isNewPb) {
                ttPbs[modeKey] = stats.wpm;
                safeSetJSON('zen_typing_pbs', ttPbs);
                updatePbBadge();
            }

            const modeLabel = `${ttConfig.mode} ${ttConfig.subopt}` + (ttConfig.punctuation ? ' · punct' : '') + (ttConfig.numbers ? ' · num' : '');
            ttHistory.unshift({
                wpm: stats.wpm,
                raw: stats.raw,
                acc: stats.acc,
                label: modeLabel,
                date: new Date().toLocaleString()
            });
            ttHistory = ttHistory.slice(0, 15);
            safeSetJSON('zen_typing_history', ttHistory);
            renderHistoryBar();

            if (ttResWpm) ttResWpm.textContent = String(stats.wpm);
            if (ttResAcc) ttResAcc.textContent = `${stats.acc}%`;
            if (ttNewPbBadge) ttNewPbBadge.style.display = isNewPb ? 'inline-flex' : 'none';
            if (ttResType) ttResType.textContent = modeLabel;
            if (ttResRaw) ttResRaw.textContent = String(stats.raw);
            if (ttResChars) ttResChars.textContent = `${stats.correctChars}/${stats.incorrectChars}/${stats.extraChars}/${stats.missedChars}`;
            if (ttResConsistency) ttResConsistency.textContent = `${consistency}%`;
            if (ttResTime) ttResTime.textContent = `${Math.round(elapsedSec)}s`;

            renderResultChart(ttSamples);

            if (ttStage) ttStage.style.display = 'none';
            if (ttResults) ttResults.style.display = 'flex';
        }

        function startTypingTimer() {
            if (ttStarted) return;
            ttStarted = true;
            ttStartTime = Date.now();
            ttLastSampleSec = 0;
            ttSamples = [];

            ttTimerId = setInterval(() => {
                const elapsedSec = (Date.now() - ttStartTime) / 1000;
                const wholeSec = Math.floor(elapsedSec);
                if (wholeSec > ttLastSampleSec) {
                    ttLastSampleSec = wholeSec;
                    const snap = computeCurrentStats(elapsedSec);
                    ttSamples.push({ sec: wholeSec, wpm: snap.wpm, raw: snap.raw });
                }

                updateLiveUI();

                if (ttConfig.mode === 'time' && elapsedSec >= Number(ttConfig.subopt)) {
                    finishTypingTest();
                }
            }, 200);
        }

        function initTypingTest(reuseSameWords = false) {
            clearInterval(ttTimerId);
            ttTimerId = null;
            ttStarted = false;
            ttFinished = false;
            ttCurrentIdx = 0;
            ttKeystrokes = 0;
            ttCorrectKeys = 0;
            ttLineOffset = 0;
            ttSamples = [];

            if (ttStage) ttStage.style.display = 'flex';
            if (ttResults) ttResults.style.display = 'none';

            const rawWords = (reuseSameWords && ttSeedWordsCopy.length > 0)
                ? [...ttSeedWordsCopy]
                : buildPromptWords();
            ttSeedWordsCopy = [...rawWords];

            ttWordsState = rawWords.map(w => ({ target: w, typed: '' }));
            ttWordsEl.innerHTML = '';
            ttWordsEl.style.transform = 'translateY(0px)';

            ttWordEls = ttWordsState.map(wObj => {
                const el = createWordElement(wObj);
                ttWordsEl.appendChild(el);
                return el;
            });

            ttInput.value = '';
            updateLiveUI();
            requestAnimationFrame(() => {
                updateCaretPosition(false);
                focusTypingInput();
            });
        }

        function appendMoreWords(extraCount = 35) {
            const more = generateWords(extraCount);
            more.forEach(w => {
                const obj = { target: w, typed: '' };
                ttWordsState.push(obj);
                const el = createWordElement(obj);
                ttWordsEl.appendChild(el);
                ttWordEls.push(el);
            });
        }

        function focusTypingInput() {
            if (!ttFinished && ttWordsBox && ttInput) {
                ttWordsBox.classList.remove('is-blurred');
                ttInput.focus();
            }
        }

        if (ttWordsBox) {
            ttWordsBox.addEventListener('click', focusTypingInput);
        }

        ttInput.addEventListener('focus', () => {
            if (ttWordsBox) ttWordsBox.classList.remove('is-blurred');
        });

        ttInput.addEventListener('blur', () => {
            if (!ttFinished && ttWordsBox) ttWordsBox.classList.add('is-blurred');
        });

        ttInput.addEventListener('keydown', (e) => {
            if (ttFinished) return;

            if (e.key === 'Tab') {
                e.preventDefault();
                initTypingTest(false);
                return;
            }

            if (e.key === ' ') {
                e.preventDefault();
                const currentWord = ttWordsState[ttCurrentIdx];
                if (!currentWord || currentWord.typed.length === 0) return;

                if (!ttStarted) startTypingTimer();
                ttKeystrokes++;
                if (currentWord.typed === currentWord.target) ttCorrectKeys++;

                const hasErr = currentWord.typed !== currentWord.target;
                updateWordElement(ttWordEls[ttCurrentIdx], currentWord, hasErr);

                if (ttCurrentIdx >= ttWordsState.length - 1) {
                    finishTypingTest();
                    return;
                }

                ttCurrentIdx++;
                if (ttConfig.mode === 'time' && ttWordsState.length - ttCurrentIdx < 20) {
                    appendMoreWords(35);
                }

                ttInput.value = '';
                updateLiveUI();
                updateCaretPosition(true);
                return;
            }

            if (e.key === 'Backspace') {
                e.preventDefault();
                const currentWord = ttWordsState[ttCurrentIdx];
                if (!currentWord) return;

                if (e.ctrlKey || e.altKey) {
                    currentWord.typed = '';
                } else if (currentWord.typed.length > 0) {
                    currentWord.typed = currentWord.typed.slice(0, -1);
                } else if (ttCurrentIdx > 0) {
                    const prevWord = ttWordsState[ttCurrentIdx - 1];
                    if (prevWord && prevWord.typed !== prevWord.target) {
                        updateWordElement(ttWordEls[ttCurrentIdx], currentWord, false);
                        ttCurrentIdx--;
                        updateWordElement(ttWordEls[ttCurrentIdx], ttWordsState[ttCurrentIdx], false);
                        updateLiveUI();
                        updateCaretPosition(true);
                        return;
                    }
                }

                updateWordElement(ttWordEls[ttCurrentIdx], currentWord, false);
                updateLiveUI();
                updateCaretPosition(true);
                return;
            }

            if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
                e.preventDefault();
                if (!ttStarted) startTypingTimer();

                const currentWord = ttWordsState[ttCurrentIdx];
                if (!currentWord) return;
                if (currentWord.typed.length >= currentWord.target.length + 12) return;

                const pos = currentWord.typed.length;
                currentWord.typed += e.key;
                ttKeystrokes++;
                if (pos < currentWord.target.length && e.key === currentWord.target[pos]) {
                    ttCorrectKeys++;
                }

                updateWordElement(ttWordEls[ttCurrentIdx], currentWord, false);
                updateLiveUI();
                updateCaretPosition(true);

                // Auto-finish on the last word in words/quote mode once typed correctly
                if (ttConfig.mode !== 'time' && ttCurrentIdx === ttWordsState.length - 1 && currentWord.typed === currentWord.target) {
                    finishTypingTest();
                }
            }
        });

        // Handle mobile/IME input fallback if keydown gave 'Unidentified'
        ttInput.addEventListener('input', () => {
            if (ttFinished) { ttInput.value = ''; return; }
            const val = ttInput.value;
            if (!val) return;
            ttInput.value = '';

            for (const ch of val) {
                if (ch === ' ') {
                    ttInput.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
                } else {
                    ttInput.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true }));
                }
            }
        });

        if (ttTogglePunct) {
            ttTogglePunct.addEventListener('click', () => {
                ttConfig.punctuation = !ttConfig.punctuation;
                saveTypingConfig();
                syncConfigButtonsUI();
                initTypingTest();
            });
        }

        if (ttToggleNums) {
            ttToggleNums.addEventListener('click', () => {
                ttConfig.numbers = !ttConfig.numbers;
                saveTypingConfig();
                syncConfigButtonsUI();
                initTypingTest();
            });
        }

        ttModeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const newMode = btn.getAttribute('data-tt-mode');
                if (!SUBOPTS_MAP[newMode]) return;
                ttConfig.mode = newMode;
                if (!SUBOPTS_MAP[newMode].includes(ttConfig.subopt)) {
                    ttConfig.subopt = newMode === 'time' ? 30 : (newMode === 'words' ? 25 : 'medium');
                }
                saveTypingConfig();
                syncConfigButtonsUI();
                initTypingTest();
            });
        });

        if (ttRestartBtn) ttRestartBtn.addEventListener('click', () => initTypingTest(false));
        if (ttNextBtn) ttNextBtn.addEventListener('click', () => initTypingTest(false));
        if (ttRepeatBtn) ttRepeatBtn.addEventListener('click', () => initTypingTest(true));

        if (ttClearHistBtn) {
            ttClearHistBtn.addEventListener('click', () => {
                ttHistory = [];
                safeSetJSON('zen_typing_history', ttHistory);
                renderHistoryBar();
            });
        }

        // Global Tab-to-restart when Viewing Typing Test (and not typing inside another modal)
        document.addEventListener('keydown', (e) => {
            const ttSec = document.getElementById('typing-test');
            if (!ttSec || ttSec.style.display === 'none') return;
            const activeTag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
            if (activeTag === 'textarea' || (activeTag === 'input' && document.activeElement !== ttInput)) return;
            // Never steal keystrokes from the dynamic island timer (setting a time uses the digit keys)
            if (document.activeElement && document.activeElement.closest && document.activeElement.closest('.dynamic-island, .island-dock')) return;

            if (e.key === 'Tab') {
                e.preventDefault();
                initTypingTest(false);
            } else if (!ttFinished && document.activeElement !== ttInput && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
                focusTypingInput();
            }
        });

        window.addEventListener('resize', () => {
            const ttSec = document.getElementById('typing-test');
            if (ttSec && ttSec.style.display !== 'none' && !ttFinished) {
                updateCaretPosition(false);
            }
        });

        window.addEventListener('zen:typing-test-shown', () => {
            requestAnimationFrame(() => {
                updateCaretPosition(false);
                if (!ttFinished) focusTypingInput();
            });
        });

        syncConfigButtonsUI();
        renderHistoryBar();
        initTypingTest(false);
    }

    /* =========================================================
       8. SETTINGS, BACKUP EXPORT/IMPORT & UNLOAD FLUSH
       ========================================================= */
    const settingsBtn           = document.getElementById('settings-btn');
    const settingsModal         = document.getElementById('settings-modal');
    const settingsCloseBtn      = document.getElementById('settings-modal-close-btn');
    const settingsDoneBtn       = document.getElementById('settings-modal-done-btn');
    const wsExportBtn           = document.getElementById('ws-export-btn');
    const wsImportBtn           = document.getElementById('ws-import-btn');
    const wsImportFile          = document.getElementById('ws-import-file');

    function closeSettingsModal() {
        if (settingsModal) settingsModal.style.display = 'none';
    }

    if (settingsBtn && settingsModal) {
        settingsBtn.addEventListener('click', () => {
            settingsModal.style.display = 'flex';
        });
    }
    if (settingsCloseBtn) settingsCloseBtn.addEventListener('click', closeSettingsModal);
    if (settingsDoneBtn) settingsDoneBtn.addEventListener('click', closeSettingsModal);
    if (settingsModal) {
        settingsModal.addEventListener('click', (e) => {
            if (e.target === settingsModal) closeSettingsModal();
        });
    }

    if (wsExportBtn) {
        wsExportBtn.addEventListener('click', () => {
            const payload = {};
            STORAGE_KEYS.forEach(k => {
                const v = safeGet(k, null);
                if (v !== null) payload[k] = v;
            });
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            const dateStamp = new Date().toISOString().slice(0, 10);
            a.href = url;
            a.download = `zen-space-backup-${dateStamp}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        });
    }

    if (wsImportBtn && wsImportFile) {
        wsImportBtn.addEventListener('click', () => wsImportFile.click());
        wsImportFile.addEventListener('change', () => {
            const file = wsImportFile.files && wsImportFile.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const parsed = JSON.parse(e.target.result);
                    if (!parsed || typeof parsed !== 'object') throw new Error('Invalid backup format');
                    let restored = 0;
                    Object.keys(parsed).forEach(k => {
                        if (STORAGE_KEYS.includes(k) && typeof parsed[k] === 'string') {
                            safeSet(k, parsed[k]);
                            restored++;
                        }
                    });
                    if (restored === 0) {
                        alert('No valid workspace data found in that file.');
                        return;
                    }
                    alert('Backup restored! Reloading workspace...');
                    window.location.reload();
                } catch (err) {
                    alert('Could not read backup file. Make sure it is a valid Zen Space JSON backup.');
                }
            };
            reader.readAsText(file);
            wsImportFile.value = '';
        });
    }

    /* =========================================================
       FINANCE PAGE
       ========================================================= */
    const finForm        = document.getElementById('fin-entry-form');
    const finLabelInput  = document.getElementById('fin-entry-label');
    const finAmountInput = document.getElementById('fin-entry-amount');
    const finTypeInput   = document.getElementById('fin-entry-type');
    const finDateInput   = document.getElementById('fin-entry-date');
    const finListEl      = document.getElementById('fin-entry-list');
    const finEmptyEl     = document.getElementById('fin-empty');
    const finCountEl     = document.getElementById('fin-entry-count');
    const finIncomeEl    = document.getElementById('fin-total-income');
    const finExpenseEl   = document.getElementById('fin-total-expense');
    const finBalanceEl   = document.getElementById('fin-balance');
    const finClearBtn    = document.getElementById('fin-clear-btn');

    if (finForm) {
        let finEntries = safeGetJSON('zen_finance_entries', []);
        if (!Array.isArray(finEntries)) finEntries = [];

        const moneyFormat = new Intl.NumberFormat(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

        const saveFinance = () => safeSetJSON('zen_finance_entries', finEntries);

        const renderFinance = () => {
            let income = 0;
            let expense = 0;
            finListEl.innerHTML = '';

            finEntries.forEach(entry => {
                const amount = Number(entry.amount) || 0;
                if (entry.type === 'income') income += amount;
                else expense += amount;

                const li = document.createElement('li');
                li.className = 'fin-entry';
                li.innerHTML = `
                    <span class="fin-entry-main">
                        <span class="fin-entry-label"></span>
                        <span class="fin-entry-date"></span>
                    </span>
                    <span class="fin-entry-amount"></span>
                    <button type="button" class="btn-icon ws-btn-sm" data-fin-remove
                        title="Remove entry" aria-label="Remove entry">
                        <i class="bx bx-x"></i>
                    </button>`;
                li.querySelector('.fin-entry-label').textContent = entry.label;
                li.querySelector('.fin-entry-date').textContent = entry.date || '';
                const amountEl = li.querySelector('.fin-entry-amount');
                amountEl.textContent = (entry.type === 'income' ? '+' : '-') + moneyFormat.format(amount);
                amountEl.classList.add(entry.type === 'income' ? 'fin-income' : 'fin-expense');
                li.querySelector('[data-fin-remove]').addEventListener('click', () => {
                    finEntries = finEntries.filter(item => item.id !== entry.id);
                    saveFinance();
                    renderFinance();
                });
                finListEl.appendChild(li);
            });

            finIncomeEl.textContent = moneyFormat.format(income);
            finExpenseEl.textContent = moneyFormat.format(expense);

            const balance = income - expense;
            finBalanceEl.textContent = (balance < 0 ? '-' : '') + moneyFormat.format(Math.abs(balance));
            finBalanceEl.classList.toggle('fin-income', balance > 0);
            finBalanceEl.classList.toggle('fin-expense', balance < 0);

            finCountEl.textContent = String(finEntries.length);
            finEmptyEl.style.display = finEntries.length ? 'none' : 'block';
            if (finClearBtn) finClearBtn.style.display = finEntries.length ? '' : 'none';
        };

        finForm.addEventListener('submit', (event) => {
            event.preventDefault();
            const label = (finLabelInput.value || '').trim();
            const amount = Number(finAmountInput.value);

            if (!label) {
                finLabelInput.focus();
                return;
            }
            if (!isFinite(amount) || amount <= 0) {
                finAmountInput.focus();
                return;
            }

            finEntries.unshift({
                id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
                label: label,
                amount: amount,
                type: finTypeInput.value === 'income' ? 'income' : 'expense',
                date: finDateInput.value || ''
            });

            saveFinance();
            renderFinance();
            finForm.reset();
            finDateInput.value = new Date().toISOString().slice(0, 10);
            finTypeInput.value = 'expense';
            finLabelInput.focus();
        });

        if (finClearBtn) {
            finClearBtn.addEventListener('click', () => {
                if (!finEntries.length) return;
                if (!window.confirm('Delete all finance entries? This cannot be undone.')) return;
                finEntries = [];
                saveFinance();
                renderFinance();
            });
        }

        finDateInput.value = new Date().toISOString().slice(0, 10);
        renderFinance();
    }

    /* =========================================================
       OTHER LINKS PAGE
       ========================================================= */
    const lnkForm    = document.getElementById('lnk-form');
    const lnkNameIn  = document.getElementById('lnk-name');
    const lnkUrlIn   = document.getElementById('lnk-url');
    const lnkHintEl  = document.getElementById('lnk-hint');
    const lnkListEl  = document.getElementById('lnk-list');
    const lnkEmptyEl = document.getElementById('lnk-empty');
    const lnkCountEl = document.getElementById('lnk-count');

    if (lnkForm) {
        let savedLinks = safeGetJSON('zen_links_data', []);
        if (!Array.isArray(savedLinks)) savedLinks = [];

        const saveLinks = () => safeSetJSON('zen_links_data', savedLinks);

        const showHint = (message) => {
            lnkHintEl.textContent = message || '';
            lnkHintEl.classList.toggle('show', Boolean(message));
        };

        const normalizeLink = (raw) => {
            const value = (raw || '').trim();
            if (!value) return '';
            if (/^(https?:|mailto:|tel:|\/|\.{0,2}\/|#)/i.test(value)) return value;
            if (/\s/.test(value)) return '';
            return 'https://' + value;
        };

        const displayLink = (url) => {
            try {
                const parsed = new URL(url, window.location.href);
                if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
                    return parsed.hostname + (parsed.pathname !== '/' ? parsed.pathname : '');
                }
                return url;
            } catch (err) {
                return url;
            }
        };

        const renderLinks = () => {
            lnkListEl.innerHTML = '';

            savedLinks.forEach(link => {
                const item = document.createElement('div');
                item.className = 'lnk-item';
                item.innerHTML = `
                    <a class="lnk-open" target="_blank" rel="noopener noreferrer">
                        <span class="lnk-icon"><i class="bx bx-link-alt"></i></span>
                        <span class="lnk-text">
                            <span class="lnk-name"></span>
                            <span class="lnk-url"></span>
                        </span>
                    </a>
                    <button type="button" class="btn-icon ws-btn-sm" data-lnk-remove
                        title="Remove link" aria-label="Remove link">
                        <i class="bx bx-trash"></i>
                    </button>`;

                const anchor = item.querySelector('.lnk-open');
                anchor.href = link.url;
                item.querySelector('.lnk-name').textContent = link.name;
                item.querySelector('.lnk-url').textContent = displayLink(link.url);
                item.querySelector('[data-lnk-remove]').addEventListener('click', () => {
                    savedLinks = savedLinks.filter(saved => saved.id !== link.id);
                    saveLinks();
                    renderLinks();
                });
                lnkListEl.appendChild(item);
            });

            lnkCountEl.textContent = String(savedLinks.length);
            lnkEmptyEl.style.display = savedLinks.length ? 'none' : 'block';
        };

        lnkForm.addEventListener('submit', (event) => {
            event.preventDefault();
            const url = normalizeLink(lnkUrlIn.value);
            if (!url) {
                showHint('Please enter a valid link, like github.com or ./page/index.html');
                lnkUrlIn.focus();
                return;
            }
            showHint('');

            const name = (lnkNameIn.value || '').trim() || displayLink(url);
            savedLinks.unshift({
                id: 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
                name: name,
                url: url
            });

            saveLinks();
            renderLinks();
            lnkForm.reset();
            lnkUrlIn.focus();
        });

        renderLinks();
    }

    /* =========================================================
       CLIENT MANAGER PAGE
       ========================================================= */
    const clmAddToggleBtn   = document.getElementById('clm-add-toggle-btn');
    const clmAddDropdown    = document.getElementById('clm-add-dropdown');
    const clmAddCancelBtn   = document.getElementById('clm-add-cancel-btn');
    const clmEmptyAddBtn    = document.getElementById('clm-empty-add-btn');
    const clmAddForm        = document.getElementById('clm-add-form');
    const clmAddName        = document.getElementById('clm-add-name');
    const clmAddCompany     = document.getElementById('clm-add-company');
    const clmAddEmail       = document.getElementById('clm-add-email');
    const clmAddPhone       = document.getElementById('clm-add-phone');
    const clmAddStatus      = document.getElementById('clm-add-status');
    const clmAddDue         = document.getElementById('clm-add-due');
    const clmAddRequest     = document.getElementById('clm-add-request');
    const clmAddDeliv       = document.getElementById('clm-add-deliverables');
    const clmAddNotes       = document.getElementById('clm-add-notes');
    const clmListEl         = document.getElementById('clm-list');
    const clmEmptyEl        = document.getElementById('clm-empty');
    const clmEmptyTitleEl   = document.getElementById('clm-empty-title');
    const clmEmptyTextEl    = document.getElementById('clm-empty-text');
    const clmEmptyBtn       = document.getElementById('clm-empty-reset-btn');
    const clmCountEl        = document.getElementById('clm-count-indicator');
    const clmSearchInput    = document.getElementById('clm-search-input');
    const clmSearchClear    = document.getElementById('clm-search-clear');
    const clmStatusSel      = document.getElementById('clm-status-filter');
    const clmResetBtn       = document.getElementById('clm-reset-filters-btn');
    const clmTotalEl        = document.getElementById('clm-total');
    const clmActiveEl       = document.getElementById('clm-active');
    const clmLeadsEl        = document.getElementById('clm-leads');
    const clmPastEl         = document.getElementById('clm-past');
    const clmModal          = document.getElementById('clm-modal');
    const clmEditForm       = document.getElementById('clm-edit-form');
    const clmEditId         = document.getElementById('clm-edit-id');
    const clmEditName       = document.getElementById('clm-edit-name');
    const clmEditCompany    = document.getElementById('clm-edit-company');
    const clmEditEmail      = document.getElementById('clm-edit-email');
    const clmEditPhone      = document.getElementById('clm-edit-phone');
    const clmEditStatus     = document.getElementById('clm-edit-status');
    const clmEditDue        = document.getElementById('clm-edit-due');
    const clmEditRequest    = document.getElementById('clm-edit-request');
    const clmEditDeliv      = document.getElementById('clm-edit-deliverables');
    const clmEditNotes      = document.getElementById('clm-edit-notes');
    const clmModalCloseBtn  = document.getElementById('clm-modal-close-btn');
    const clmModalCancelBtn = document.getElementById('clm-modal-cancel-btn');

    if (clmAddForm) {
        const CLM_STATUSES = ['Lead', 'Active', 'On Hold', 'Past Client'];
        const CLM_STATUS_CLASS = {
            'Lead': 'status-lead',
            'Active': 'status-active',
            'On Hold': 'status-on-hold',
            'Past Client': 'status-past'
        };

        let clients = safeGetJSON('zen_clients_data', []);
        if (!Array.isArray(clients)) clients = [];
        clients = clients.filter(c => c && typeof c === 'object' && typeof c.name === 'string');
        let clmSearch = '';
        let clmStatusFilter = 'All';

        const saveClients = () => safeSetJSON('zen_clients_data', clients);

        const makeClientId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

        const normalizeStatus = (status) => CLM_STATUSES.includes(status) ? status : 'Lead';

        const getInitials = (name) => {
            const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
            if (!parts.length) return '?';
            if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
            return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
        };

        const setAddDropdownOpen = (isOpen) => {
            if (!clmAddDropdown) return;
            clmAddDropdown.style.display = isOpen ? 'block' : 'none';
            if (clmAddToggleBtn) {
                clmAddToggleBtn.classList.toggle('is-open', isOpen);
                clmAddToggleBtn.setAttribute('aria-expanded', String(isOpen));
            }
            if (isOpen && clmAddName) {
                window.setTimeout(() => clmAddName.focus(), 40);
            }
        };

        if (clmAddToggleBtn) {
            clmAddToggleBtn.addEventListener('click', () => {
                const currentlyOpen = clmAddDropdown && clmAddDropdown.style.display !== 'none';
                setAddDropdownOpen(!currentlyOpen);
            });
        }
        if (clmAddCancelBtn) {
            clmAddCancelBtn.addEventListener('click', () => setAddDropdownOpen(false));
        }
        if (clmEmptyAddBtn) {
            clmEmptyAddBtn.addEventListener('click', () => setAddDropdownOpen(true));
        }

        const formatDueDate = (ymd) => {
            if (!ymd) return null;
            const parts = String(ymd).split('-').map(Number);
            if (parts.length !== 3 || parts.some(isNaN)) return { text: ymd, state: '' };
            const due = new Date(parts[0], parts[1] - 1, parts[2]);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const diffDays = Math.round((due - today) / 86400000);
            const text = due.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
            let state = '';
            if (diffDays < 0) state = 'is-overdue';
            else if (diffDays <= 3) state = 'is-soon';
            return { text, state };
        };

        const openClientModal = (id) => {
            const client = clients.find(c => c.id === id);
            if (!client || !clmModal) return;
            clmEditId.value = client.id;
            clmEditName.value = client.name || '';
            clmEditCompany.value = client.company || '';
            clmEditEmail.value = client.email || '';
            clmEditPhone.value = client.phone || '';
            clmEditStatus.value = normalizeStatus(client.status);
            if (clmEditDue) clmEditDue.value = client.dueDate || '';
            if (clmEditRequest) clmEditRequest.value = client.request || '';
            if (clmEditDeliv) clmEditDeliv.value = client.deliverables || '';
            clmEditNotes.value = client.notes || '';
            clmModal.style.display = 'flex';
            window.setTimeout(() => clmEditName.focus(), 0);
        };

        const closeClientModal = () => {
            if (clmModal) clmModal.style.display = 'none';
            if (clmEditId) clmEditId.value = '';
        };

        const deleteClient = (client) => {
            const label = client.name || 'this client';
            if (!window.confirm(`Delete "${label}"? This cannot be undone.`)) return;
            clients = clients.filter(c => c.id !== client.id);
            saveClients();
            renderClients();
        };

        const buildContactLine = (client) => {
            const wrap = document.createElement('span');
            wrap.className = 'clm-contact';
            const addContact = (icon, field) => {
                const value = String(client[field] || '').trim();
                if (!value) return;
                const item = document.createElement('span');
                item.className = 'clm-contact-item';
                const iconEl = document.createElement('i');
                iconEl.className = 'bx ' + icon;
                item.appendChild(iconEl);
                item.appendChild(document.createTextNode(value));
                wrap.appendChild(item);
            };
            addContact('bx-envelope', 'email');
            addContact('bx-phone', 'phone');
            return wrap.childElementCount ? wrap : null;
        };

        // Day Planner card: open requests, soonest due first
        const requestsListEl = document.getElementById('dp-requests-list');
        const tickedRequests = new Map(); // client id -> timeout, a moment to undo a wrong tick

        const tickRequest = (id, row, checked) => {
            row.classList.toggle('is-done', checked);
            clearTimeout(tickedRequests.get(id));
            tickedRequests.delete(id);
            if (!checked) return;
            tickedRequests.set(id, setTimeout(() => {
                tickedRequests.delete(id);
                const client = clients.find(c => c.id === id);
                if (!client) return;
                client.requestDone = true;
                saveClients();
                renderClients();
            }, 800));
        };

        const renderClientRequests = () => {
            if (!requestsListEl) return;
            const scroll = requestsListEl.scrollTop;
            const open = clients
                .filter(c => String(c.request || '').trim() && !c.requestDone && normalizeStatus(c.status) !== 'Past Client')
                .sort((a, b) => String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999')));

            requestsListEl.innerHTML = '';
            open.forEach(client => {
                const ticked = tickedRequests.has(client.id);
                const row = document.createElement('div');
                row.className = 'dp-task-item dp-request-item' + (ticked ? ' is-done' : '');

                const check = document.createElement('input');
                check.type = 'checkbox';
                check.className = 'dp-block-checkbox';
                check.checked = ticked;
                check.setAttribute('aria-label', 'Mark the request from ' + client.name + ' as done');
                check.addEventListener('change', () => tickRequest(client.id, row, check.checked));

                const body = document.createElement('button');
                body.type = 'button';
                body.className = 'dp-request-open';
                body.title = 'Open this client';
                const text = document.createElement('span');
                text.className = 'dp-request-text';
                const name = document.createElement('strong');
                name.textContent = client.name + ': ';
                text.append(name, String(client.request).trim());
                body.appendChild(text);

                const due = formatDueDate(client.dueDate);
                if (due) {
                    const badge = document.createElement('span');
                    badge.className = 'clm-due-badge' + (due.state ? ' ' + due.state : '');
                    badge.innerHTML = '<i class="bx bx-calendar"></i>';
                    badge.append('Due ' + due.text);
                    body.appendChild(badge);
                }

                row.addEventListener('click', (event) => {
                    if (event.target !== check) openClientModal(client.id);
                });
                row.append(check, body);
                requestsListEl.appendChild(row);
            });
            if (!open.length) {
                const empty = document.createElement('p');
                empty.className = 'dp-tasks-empty';
                empty.textContent = 'No open requests.';
                requestsListEl.appendChild(empty);
            }
            requestsListEl.scrollTop = scroll;
        };

        const renderClients = () => {
            renderClientRequests();

            // Overview stats (always based on all clients, not the filtered view)
            const countStatus = (status) => clients.filter(c => c.status === status).length;
            if (clmTotalEl) clmTotalEl.textContent = String(clients.length);
            if (clmActiveEl) clmActiveEl.textContent = String(countStatus('Active'));
            if (clmLeadsEl) clmLeadsEl.textContent = String(countStatus('Lead'));
            if (clmPastEl) clmPastEl.textContent = String(countStatus('Past Client'));

            const hasFilters = clmSearch !== '' || clmStatusFilter !== 'All';
            if (clmSearchClear) clmSearchClear.style.display = clmSearch ? 'flex' : 'none';
            if (clmResetBtn) clmResetBtn.style.display = hasFilters ? 'inline-flex' : 'none';

            const query = clmSearch.trim().toLowerCase();
            const filtered = clients.filter(client => {
                if (clmStatusFilter !== 'All' && client.status !== clmStatusFilter) return false;
                if (!query) return true;
                const haystack = [
                    client.name, client.company, client.email, client.phone,
                    client.request, client.dueDate, client.deliverables, client.notes
                ].filter(Boolean).join(' ').toLowerCase();
                return haystack.includes(query);
            });

            if (clmCountEl) {
                clmCountEl.textContent = filtered.length === clients.length
                    ? `Showing ${clients.length} client${clients.length === 1 ? '' : 's'}`
                    : `Showing ${filtered.length} of ${clients.length} clients`;
            }

            clmListEl.innerHTML = '';

            filtered.forEach(client => {
                const status = normalizeStatus(client.status);
                const li = document.createElement('li');
                li.className = 'clm-item';
                li.tabIndex = 0;
                li.setAttribute('role', 'button');
                li.title = 'Click to view or edit';

                const avatar = document.createElement('span');
                avatar.className = 'clm-avatar';
                avatar.textContent = getInitials(client.name);
                avatar.setAttribute('aria-hidden', 'true');

                const main = document.createElement('span');
                main.className = 'clm-main';

                const top = document.createElement('span');
                top.className = 'clm-top';
                const nameEl = document.createElement('span');
                nameEl.className = 'clm-name';
                nameEl.textContent = client.name;
                const badge = document.createElement('span');
                badge.className = 'clm-badge ' + (CLM_STATUS_CLASS[status] || 'status-lead');
                badge.textContent = status;
                top.appendChild(nameEl);
                top.appendChild(badge);

                const dueInfo = formatDueDate(client.dueDate);
                if (dueInfo) {
                    const dueBadge = document.createElement('span');
                    const urgency = status === 'Past Client' ? '' : dueInfo.state;
                    dueBadge.className = 'clm-due-badge' + (urgency ? ' ' + urgency : '');
                    const calIcon = document.createElement('i');
                    calIcon.className = 'bx bx-calendar';
                    dueBadge.appendChild(calIcon);
                    dueBadge.appendChild(document.createTextNode('Due ' + dueInfo.text));
                    top.appendChild(dueBadge);
                }

                const companyEl = document.createElement('span');
                companyEl.className = 'clm-company' + (client.company ? '' : ' is-empty');
                companyEl.textContent = (client.company || '').trim() || 'No company';

                main.appendChild(top);
                main.appendChild(companyEl);
                const contactEl = buildContactLine(client);
                if (contactEl) main.appendChild(contactEl);

                const reqText = String(client.request || '').trim();
                const delivText = String(client.deliverables || '').trim();
                if (reqText || delivText) {
                    const detailsWrap = document.createElement('span');
                    detailsWrap.className = 'clm-details-line';
                    const appendDetail = (label, val, isDone = false) => {
                        if (!val) return;
                        const row = document.createElement('span');
                        row.className = 'clm-detail-row';
                        const lbl = document.createElement('span');
                        lbl.className = 'clm-detail-label';
                        lbl.textContent = label + ':';
                        const txt = document.createElement('span');
                        txt.textContent = val;
                        row.appendChild(lbl);
                        row.appendChild(txt);
                        if (isDone) {
                            const done = document.createElement('span');
                            done.className = 'clm-request-done';
                            done.textContent = 'Done';
                            row.appendChild(done);
                        }
                        detailsWrap.appendChild(row);
                    };
                    appendDetail('Request', reqText, client.requestDone);
                    appendDetail('Deliverables', delivText);
                    main.appendChild(detailsWrap);
                }

                const actions = document.createElement('span');
                actions.className = 'clm-actions';
                const editBtn = document.createElement('button');
                editBtn.type = 'button';
                editBtn.className = 'btn-icon ws-btn-sm';
                editBtn.title = 'Edit client';
                editBtn.setAttribute('aria-label', 'Edit ' + client.name);
                editBtn.innerHTML = '<i class="bx bx-pencil"></i>';
                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'btn-icon ws-btn-sm clm-delete-btn';
                delBtn.title = 'Delete client';
                delBtn.setAttribute('aria-label', 'Delete ' + client.name);
                delBtn.innerHTML = '<i class="bx bx-trash"></i>';
                actions.appendChild(editBtn);
                actions.appendChild(delBtn);

                editBtn.addEventListener('click', (event) => {
                    event.stopPropagation();
                    openClientModal(client.id);
                });
                delBtn.addEventListener('click', (event) => {
                    event.stopPropagation();
                    deleteClient(client);
                });
                li.addEventListener('click', () => openClientModal(client.id));
                li.addEventListener('keydown', (event) => {
                    if (event.target !== li) return;
                    if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        openClientModal(client.id);
                    }
                });

                li.appendChild(avatar);
                li.appendChild(main);
                li.appendChild(actions);
                clmListEl.appendChild(li);
            });

            const isEmpty = filtered.length === 0;
            clmListEl.style.display = isEmpty ? 'none' : 'flex';
            if (clmEmptyEl) clmEmptyEl.style.display = isEmpty ? 'flex' : 'none';
            if (isEmpty) {
                if (clmEmptyTitleEl) {
                    clmEmptyTitleEl.textContent = hasFilters ? 'No clients match' : 'No clients yet';
                }
                if (clmEmptyTextEl) {
                    clmEmptyTextEl.textContent = hasFilters
                        ? 'No clients match your current search or status filter. Try adjusting them.'
                        : 'Click Add Client above to add your first client.';
                }
                if (clmEmptyAddBtn) clmEmptyAddBtn.style.display = hasFilters ? 'none' : 'inline-flex';
                if (clmEmptyBtn) clmEmptyBtn.style.display = hasFilters ? 'inline-flex' : 'none';
            }
        };

        clmAddForm.addEventListener('submit', (event) => {
            event.preventDefault();
            const name = (clmAddName.value || '').trim();
            if (!name) {
                clmAddName.focus();
                return;
            }

            const now = new Date().toISOString();
            clients.unshift({
                id: makeClientId(),
                name: name,
                company: (clmAddCompany.value || '').trim(),
                email: (clmAddEmail.value || '').trim(),
                phone: (clmAddPhone.value || '').trim(),
                status: normalizeStatus(clmAddStatus.value),
                dueDate: clmAddDue ? (clmAddDue.value || '').trim() : '',
                request: clmAddRequest ? (clmAddRequest.value || '').trim() : '',
                deliverables: clmAddDeliv ? (clmAddDeliv.value || '').trim() : '',
                notes: (clmAddNotes.value || '').trim(),
                createdAt: now,
                updatedAt: now
            });

            saveClients();
            renderClients();
            clmAddForm.reset();
            clmAddStatus.value = 'Lead';
            setAddDropdownOpen(false);
        });

        if (clmSearchInput) {
            clmSearchInput.addEventListener('input', () => {
                clmSearch = clmSearchInput.value || '';
                renderClients();
            });
        }

        if (clmSearchClear) {
            clmSearchClear.addEventListener('click', () => {
                clmSearch = '';
                if (clmSearchInput) {
                    clmSearchInput.value = '';
                    clmSearchInput.focus();
                }
                renderClients();
            });
        }

        if (clmStatusSel) {
            clmStatusSel.addEventListener('change', () => {
                clmStatusFilter = clmStatusSel.value || 'All';
                renderClients();
            });
        }

        const resetClientFilters = () => {
            clmSearch = '';
            clmStatusFilter = 'All';
            if (clmSearchInput) clmSearchInput.value = '';
            if (clmStatusSel) clmStatusSel.value = 'All';
            renderClients();
        };
        if (clmResetBtn) clmResetBtn.addEventListener('click', resetClientFilters);
        if (clmEmptyBtn) clmEmptyBtn.addEventListener('click', resetClientFilters);

        if (clmEditForm) {
            clmEditForm.addEventListener('submit', (event) => {
                event.preventDefault();
                const id = clmEditId ? clmEditId.value : '';
                const client = clients.find(c => c.id === id);
                if (!client) {
                    closeClientModal();
                    return;
                }
                const name = (clmEditName.value || '').trim();
                if (!name) {
                    clmEditName.focus();
                    return;
                }
                client.name = name;
                client.company = (clmEditCompany.value || '').trim();
                client.email = (clmEditEmail.value || '').trim();
                client.phone = (clmEditPhone.value || '').trim();
                client.status = normalizeStatus(clmEditStatus.value);
                client.dueDate = clmEditDue ? (clmEditDue.value || '').trim() : '';
                const request = clmEditRequest ? (clmEditRequest.value || '').trim() : '';
                if (request !== String(client.request || '').trim()) {
                    // A new request is open again
                    delete client.requestDone;
                    clearTimeout(tickedRequests.get(client.id));
                    tickedRequests.delete(client.id);
                }
                client.request = request;
                client.deliverables = clmEditDeliv ? (clmEditDeliv.value || '').trim() : '';
                client.notes = (clmEditNotes.value || '').trim();
                client.updatedAt = new Date().toISOString();

                saveClients();
                renderClients();
                closeClientModal();
            });
        }

        if (clmModalCloseBtn) clmModalCloseBtn.addEventListener('click', closeClientModal);
        if (clmModalCancelBtn) clmModalCancelBtn.addEventListener('click', closeClientModal);
        if (clmModal) {
            clmModal.addEventListener('click', (event) => {
                if (event.target === clmModal) closeClientModal();
            });
        }
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && clmModal && clmModal.style.display !== 'none') {
                closeClientModal();
            }
        });

        renderClients();
    }

    /* =========================================================
       DASHBOARD (read-only summary of the other pages)
       ========================================================= */
    const dashboardEl = document.getElementById('dashboard');

    if (dashboardEl) {
        const DB_MAX_ROWS = 5;
        const dbSet = (id, html) => { document.getElementById(id).innerHTML = html; };
        const dbEmpty = (text) => `<p class="db-empty">${text}</p>`;
        const dbArray = (key) => {
            const value = safeGetJSON(key, []);
            return Array.isArray(value) ? value.filter(Boolean) : [];
        };
        // Rows are { text, note, cls }; long lists end with a "+ N more" line
        const dbList = (rows, emptyText, max = DB_MAX_ROWS) => {
            if (!rows.length) return dbEmpty(emptyText);
            const more = rows.length - max;
            return '<ul class="db-list">' + rows.slice(0, max).map(row => `
                <li class="${row.cls || ''}">
                    <span class="db-text">${esc(row.text)}</span>
                    ${row.note ? `<span class="db-note">${esc(row.note)}</span>` : ''}
                </li>`).join('') + '</ul>' + (more > 0 ? `<p class="db-empty">+ ${more} more</p>` : '');
        };

        const renderDashboard = () => {
            const now = new Date();
            document.getElementById('db-date').textContent =
                now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

            // Today's plan, with the current time block marked
            const minutes = now.getHours() * 60 + now.getMinutes();
            const ranges = resolveTimelineRanges(dayPlanner.blocks);
            dbSet('db-today', dbList(dayPlanner.blocks.map((block, i) => {
                const range = ranges[i];
                const isNow = range && minutes >= range.startAbs && minutes < range.endAbs;
                return {
                    text: block.task || 'Untitled block',
                    note: block.time,
                    cls: (block.done ? 'is-done' : '') + (isNow ? ' is-now' : '')
                };
            }), 'No time blocks yet. Add some in Day Planner.', 12));

            dbSet('db-kanban', dbList(
                dayPlanner.kanban.filter(c => c.column === 'doing').map(c => ({ text: c.text })),
                `Nothing in progress. ${dayPlanner.kanban.filter(c => c.column === 'todo').length} waiting in To Do.`));

            // Client deadlines, soonest first
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            dbSet('db-clients', dbList(
                dbArray('zen_clients_data')
                    .filter(c => /^\d{4}-\d{2}-\d{2}$/.test(c.dueDate || '') && c.status !== 'Past Client')
                    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
                    .map(c => {
                        const [y, m, d] = c.dueDate.split('-').map(Number);
                        const due = new Date(y, m - 1, d);
                        const days = Math.round((due - today) / 86400000);
                        const date = due.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
                        return {
                            text: c.name,
                            note: days < 0 ? `${date}, overdue` : days === 0 ? 'Today' : date,
                            cls: days < 0 ? 'is-overdue' : ''
                        };
                    }),
                'No client deadlines.'));

            // Money for the current month
            const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
            const sum = { income: 0, expense: 0 };
            dbArray('zen_finance_entries').filter(e => String(e.date || '').startsWith(month)).forEach(e => {
                sum[e.type === 'income' ? 'income' : 'expense'] += Number(e.amount) || 0;
            });
            const money = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            dbSet('db-finance', `
                <dl class="db-money">
                    <div><dt>Income</dt><dd>${money(sum.income)}</dd></div>
                    <div><dt>Expenses</dt><dd>${money(sum.expense)}</dd></div>
                    <div><dt>Balance</dt><dd>${money(sum.income - sum.expense)}</dd></div>
                </dl>`);
        };

        [document.getElementById('nav-logo'), ...dashboardEl.querySelectorAll('.db-link')].forEach(link => {
            if (!link) return;
            link.addEventListener('click', (e) => {
                if (activateSection(link.getAttribute('href').substring(1), true)) e.preventDefault();
            });
        });
        window.addEventListener('zen:dashboard-shown', renderDashboard);
        renderDashboard();
    }

    /* =========================================================
       DIARIES (ideas and stories notebook)
       ========================================================= */
    const dryBody = document.getElementById('dry-body');

    if (dryBody) {
        const DRY_KEY = 'zen_diary_entries';
        const dryTitle     = document.getElementById('dry-title');
        const dryType      = document.getElementById('dry-type');
        const dryDate      = document.getElementById('dry-date');
        const dryWords     = document.getElementById('dry-words');
        const dryStatus    = document.getElementById('dry-status');
        const dryList      = document.getElementById('dry-list');
        const drySearch    = document.getElementById('dry-search');
        const dryFilters   = document.getElementById('dry-filters');
        const dryDeleteBtn = document.getElementById('dry-delete-btn');

        // Entries are { id, title, body, type: 'idea' | 'story', created }, newest first
        const savedEntries = safeGetJSON(DRY_KEY, []);
        let entries = Array.isArray(savedEntries) ? savedEntries.filter(Boolean) : [];
        // null means a blank page: it becomes an entry on the first keystroke
        let current = entries[0] || null;
        let filter = 'all';
        let saveTimer = null;

        const formatDate = (value, options) => new Date(value).toLocaleDateString(undefined, options);
        const entryName = (entry) =>
            (entry.title || '').trim() || (entry.body || '').trim().split('\n')[0].slice(0, 80) || 'Untitled';

        const saveNow = () => {
            if (saveTimer === null) return;
            clearTimeout(saveTimer);
            saveTimer = null;
            dryStatus.textContent = safeSet(DRY_KEY, JSON.stringify(entries)) ? 'Saved' : 'Could not save';
        };
        const saveSoon = () => {
            clearTimeout(saveTimer);
            dryStatus.textContent = 'Saving...';
            saveTimer = setTimeout(saveNow, 400);
        };

        const updateWords = () => {
            const count = (dryBody.value.match(/\S+/g) || []).length;
            dryWords.textContent = `${count.toLocaleString()} ${count === 1 ? 'word' : 'words'}`;
        };

        const renderList = () => {
            const query = drySearch.value.trim().toLowerCase();
            const shown = entries.filter(entry =>
                (filter === 'all' || entry.type === filter) &&
                `${entry.title || ''}\n${entry.body || ''}`.toLowerCase().includes(query));

            dryFilters.querySelectorAll('button').forEach(btn => {
                btn.setAttribute('aria-pressed', String(btn.dataset.filter === filter));
            });
            dryList.innerHTML = shown.map(entry => `
                <li>
                    <button type="button" class="dry-entry" data-id="${esc(entry.id)}"${entry === current ? ' aria-current="true"' : ''}>
                        <span class="dry-entry-name">${esc(entryName(entry))}</span>
                        <span class="dry-entry-meta">${entry.type === 'story' ? 'Story' : 'Idea'}, ${esc(formatDate(entry.created, { month: 'short', day: 'numeric', year: 'numeric' }))}</span>
                    </button>
                </li>`).join('') ||
                `<li class="dry-empty">${entries.length ? 'No pages match.' : 'Your pages will be listed here.'}</li>`;
        };

        const showPage = (entry) => {
            current = entry;
            dryTitle.value = entry ? entry.title || '' : '';
            dryBody.value = entry ? entry.body || '' : '';
            dryType.value = entry ? (entry.type === 'story' ? 'story' : 'idea') : (filter === 'story' ? 'story' : 'idea');
            dryDate.textContent = formatDate(entry ? entry.created : Date.now(),
                { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
            dryDeleteBtn.disabled = !entry;
            dryStatus.textContent = '';
            dryBody.scrollTop = 0;
            updateWords();
            renderList();
        };

        const onWrite = () => {
            if (!current) {
                if (!dryTitle.value.trim() && !dryBody.value.trim()) return;
                current = {
                    id: 'diary-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
                    type: dryType.value,
                    created: Date.now()
                };
                entries.unshift(current);
                dryDeleteBtn.disabled = false;
            }
            current.title = dryTitle.value;
            current.body = dryBody.value;
            updateWords();
            renderList();
            saveSoon();
        };

        dryTitle.addEventListener('input', onWrite);
        dryBody.addEventListener('input', onWrite);
        dryTitle.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' || e.isComposing) return;
            e.preventDefault();
            dryBody.focus();
        });

        dryType.addEventListener('change', () => {
            if (!current) return;
            current.type = dryType.value;
            // Keep the open page visible in the list
            if (filter !== 'all') filter = current.type;
            renderList();
            saveSoon();
        });

        document.getElementById('dry-new-btn').addEventListener('click', () => {
            saveNow();
            drySearch.value = '';
            showPage(null);
            dryBody.focus();
        });

        dryList.addEventListener('click', (e) => {
            const btn = e.target.closest('.dry-entry');
            if (!btn) return;
            const entry = entries.find(item => item.id === btn.dataset.id);
            if (!entry || entry === current) return;
            saveNow();
            showPage(entry);
        });

        dryDeleteBtn.addEventListener('click', () => {
            if (!current || !window.confirm(`Delete "${entryName(current)}"? This cannot be undone.`)) return;
            entries = entries.filter(entry => entry !== current);
            saveSoon();
            saveNow();
            showPage(entries[0] || null);
        });

        drySearch.addEventListener('input', renderList);
        dryFilters.addEventListener('click', (e) => {
            const btn = e.target.closest('button');
            if (!btn) return;
            filter = btn.dataset.filter;
            // A blank page follows the chosen filter
            if (!current && filter !== 'all') dryType.value = filter;
            renderList();
        });

        window.addEventListener('pagehide', saveNow);
        window.addEventListener('beforeunload', saveNow);
        showPage(current);
    }

    /* =========================================================
       WORKFLOW (canvas of connected steps)
       ========================================================= */
    const wfCanvas = document.getElementById('wf-canvas');

    if (wfCanvas) {
        const WF_KEY = 'zen_workflows';
        const NODE_W = 210;
        const NODE_H = 96;
        const WF_KINDS = {
            start:    { label: 'Start',    icon: 'bx-play',         title: 'Start' },
            step:     { label: 'Step',     icon: 'bx-check-square', title: 'New step' },
            decision: { label: 'Decision', icon: 'bx-git-branch',   title: 'Yes or no?' },
            note:     { label: 'Note',     icon: 'bx-note',         title: 'New note' },
            end:      { label: 'End',      icon: 'bx-flag',         title: 'Done' }
        };
        const el = (id) => document.getElementById(id);
        const wfWorld = el('wf-world');
        const wfLines = el('wf-lines');
        const wfNodes = el('wf-nodes');
        const wfPanel = el('wf-panel');
        const wfSelect = el('wf-select');
        const wfName = el('wf-name');

        const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        const makeFlow = (title) => ({
            id: newId(), title, edges: [],
            nodes: [{ id: newId(), kind: 'start', x: 0, y: 0, title: 'Start', detail: '', done: false }]
        });

        // Saved as { activeId, list: [{ id, title, nodes, edges }] }
        const loadFlows = () => {
            const saved = safeGetJSON(WF_KEY, null);
            const list = (saved && Array.isArray(saved.list) ? saved.list : [])
                .filter(f => f && f.id && Array.isArray(f.nodes) && Array.isArray(f.edges));
            list.forEach(f => {
                f.nodes = f.nodes.filter(n => n && n.id && WF_KINDS[n.kind] && Number.isFinite(n.x) && Number.isFinite(n.y));
                f.edges = f.edges.filter(e => e && f.nodes.some(n => n.id === e.from) && f.nodes.some(n => n.id === e.to));
            });
            if (!list.length) list.push(makeFlow('My workflow'));
            return { activeId: saved ? saved.activeId : null, list };
        };

        const wfData = loadFlows();
        let flow = wfData.list.find(f => f.id === wfData.activeId) || wfData.list[0];
        let selected = null;          // { type: 'node' | 'edge', id }
        let view = { x: 60, y: 90, scale: 1 };
        let needsFit = true;
        let undoStack = [];
        let gesture = null;

        const saveFlows = () => {
            wfData.activeId = flow.id;
            safeSet(WF_KEY, JSON.stringify(wfData));
        };
        const nodeById = (id) => flow.nodes.find(n => n.id === id);
        const selectedNode = () => (selected && selected.type === 'node' ? nodeById(selected.id) : null);
        const snapshot = () => JSON.stringify({ nodes: flow.nodes, edges: flow.edges });
        const remember = (before = snapshot()) => {
            undoStack.push(before);
            if (undoStack.length > 50) undoStack.shift();
            el('wf-undo').disabled = false;
        };

        /* ----- Drawing ----- */
        const outPoint = (node, branch) => ({
            x: node.x + NODE_W,
            y: node.y + (branch === 'yes' ? NODE_H * 0.3 : branch === 'no' ? NODE_H * 0.7 : NODE_H / 2)
        });
        const inPoint = (node) => ({ x: node.x, y: node.y + NODE_H / 2 });
        // Lines that go back to an earlier card run underneath the cards
        const loopY = (a, b) => (b.x < a.x ? Math.max(a.y, b.y) + NODE_H / 2 + 36 : null);
        const curve = (a, b) => {
            const low = loopY(a, b);
            if (low !== null) {
                return `M${a.x},${a.y} C${a.x + 60},${a.y} ${a.x + 60},${low} ${a.x},${low} L${b.x},${low} C${b.x - 60},${low} ${b.x - 60},${b.y} ${b.x},${b.y}`;
            }
            const bend = Math.max(45, Math.abs(b.x - a.x) / 2);
            return `M${a.x},${a.y} C${a.x + bend},${a.y} ${b.x - bend},${b.y} ${b.x},${b.y}`;
        };

        const renderLines = (draft = '') => {
            wfLines.innerHTML = `<defs><marker id="wf-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z"/></marker></defs>` +
                flow.edges.map(edge => {
                    const a = outPoint(nodeById(edge.from), edge.branch);
                    const b = inPoint(nodeById(edge.to));
                    const d = curve(a, b);
                    const isSelected = selected && selected.type === 'edge' && selected.id === edge.id;
                    return `<g class="wf-edge${isSelected ? ' is-selected' : ''}" data-edge="${esc(edge.id)}">
                        <path class="wf-edge-hit" d="${d}"/><path class="wf-edge-line" d="${d}" marker-end="url(#wf-arrow)"/>
                        ${isSelected ? `<g class="wf-edge-remove" data-remove-edge="${esc(edge.id)}" transform="translate(${(a.x + b.x) / 2},${loopY(a, b) ?? (a.y + b.y) / 2})"><circle r="11"/><path d="M-4,-4 L4,4 M4,-4 L-4,4"/></g>` : ''}
                    </g>`;
                }).join('') + (draft ? `<path class="wf-edge-line wf-draft" d="${draft}"/>` : '');
        };

        const portHtml = (node) => {
            if (node.kind === 'note' || node.kind === 'end') return '';
            const branches = node.kind === 'decision' ? ['yes', 'no'] : [''];
            return branches.map(b => `<span class="wf-port${b ? ' wf-port-' + b : ''}" data-port="${b}" title="Click to add the next step, or drag to connect">${b ? `<em>${b === 'yes' ? 'Yes' : 'No'}</em>` : ''}</span>`).join('');
        };

        const renderNodes = () => {
            const active = document.activeElement;
            const focusedNode = active && wfNodes.contains(active) ? active.closest('.wf-node') : null;
            const focusId = focusedNode ? focusedNode.dataset.id : null;
            const focusWasCheck = !!(focusId && active.classList.contains('wf-check'));

            wfNodes.innerHTML = flow.nodes.map(node => {
                const kind = WF_KINDS[node.kind];
                const isSelected = selected && selected.type === 'node' && selected.id === node.id;
                return `<div class="wf-node wf-${node.kind}${node.done ? ' is-done' : ''}${isSelected ? ' is-selected' : ''}" data-id="${esc(node.id)}" tabindex="0" role="group" aria-label="${esc(kind.label + ': ' + node.title)}" style="left:${node.x}px;top:${node.y}px">
                    <div class="wf-node-kind"><i class="bx ${kind.icon}"></i> ${kind.label}
                        ${node.kind === 'step' ? `<input type="checkbox" class="wf-check" aria-label="Done"${node.done ? ' checked' : ''}>` : ''}</div>
                    <div class="wf-node-title">${esc(node.title || 'Untitled')}</div>
                    ${node.detail ? `<div class="wf-node-detail">${esc(node.detail)}</div>` : ''}
                    ${portHtml(node)}
                </div>`;
            }).join('');

            if (focusId) {
                const again = Array.from(wfNodes.children).find(n => n.dataset.id === focusId);
                const target = again && focusWasCheck ? again.querySelector('.wf-check') : again;
                if (target) target.focus({ preventScroll: true });
            }
            const steps = flow.nodes.filter(n => n.kind === 'step');
            const done = steps.filter(n => n.done).length;
            el('wf-progress').textContent = steps.length ? `${done} of ${steps.length} steps done` : '';
            el('wf-restart').disabled = !done;
            el('wf-hint').hidden = flow.edges.length > 0;
        };

        const renderPanel = () => {
            const node = selectedNode();
            wfPanel.hidden = !node;
            if (!node) { wfPanel.innerHTML = ''; return; }
            const canLeave = node.kind !== 'note' && node.kind !== 'end';
            const links = flow.edges.filter(e => e.from === node.id);
            const branches = node.kind === 'decision' ? ['yes', 'no'] : [''];
            const targets = flow.nodes.filter(n => n.id !== node.id && n.kind !== 'start' && n.kind !== 'note');
            wfPanel.innerHTML = `
                <div class="wf-panel-top"><strong>${WF_KINDS[node.kind].label}</strong>
                    <button type="button" class="btn-icon" data-panel="close" aria-label="Close"><i class="bx bx-x"></i></button></div>
                <label>${node.kind === 'note' ? 'Text' : node.kind === 'decision' ? 'Question' : 'Name'}
                    ${node.kind === 'note'
                        ? `<textarea class="fin-input" data-field="title" rows="5">${esc(node.title)}</textarea>`
                        : `<input type="text" class="fin-input" data-field="title" value="${esc(node.title)}" autocomplete="off">`}</label>
                ${node.kind === 'note' ? '' : `<label>Details<textarea class="fin-input" data-field="detail" rows="4">${esc(node.detail || '')}</textarea></label>`}
                ${canLeave ? branches.map(b => `<div class="wf-links">
                    <span>${b === 'yes' ? 'If yes, go to' : b === 'no' ? 'If no, go to' : 'Next'}</span>
                    ${links.filter(e => (e.branch || '') === b).map(e => `<div class="wf-link"><span>${esc(nodeById(e.to).title || 'Untitled')}</span>
                        <button type="button" data-unlink="${esc(e.id)}" aria-label="Remove connection"><i class="bx bx-x"></i></button></div>`).join('')}
                    <select class="fin-input" data-link="${b}" aria-label="Connect to a card"><option value="">Connect to...</option>
                        ${targets.filter(t => !links.some(e => e.to === t.id && (e.branch || '') === b)).map(t => `<option value="${esc(t.id)}">${esc(t.title || 'Untitled')}</option>`).join('')}</select>
                </div>`).join('') : ''}
                <button type="button" class="btn btn-secondary" data-panel="delete"><i class="bx bx-trash"></i> Delete card</button>`;
        };

        const renderBar = () => {
            wfSelect.innerHTML = wfData.list.map(f =>
                `<option value="${esc(f.id)}"${f === flow ? ' selected' : ''}>${esc(f.title.trim() || 'Untitled')}</option>`).join('');
        };
        const renderFlow = () => { renderNodes(); renderLines(); renderPanel(); };
        const commit = () => { saveFlows(); renderFlow(); };
        const select = (next) => { selected = next; renderFlow(); };

        /* ----- View ----- */
        const applyView = () => {
            wfWorld.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale})`;
            wfCanvas.style.backgroundPosition = `${view.x}px ${view.y}px`;
            wfCanvas.style.backgroundSize = `${24 * view.scale}px ${24 * view.scale}px`;
            el('wf-zoom').textContent = Math.round(view.scale * 100) + '%';
        };
        const zoomAt = (scale, cx = wfCanvas.clientWidth / 2, cy = wfCanvas.clientHeight / 2) => {
            const next = Math.min(2, Math.max(0.25, scale));
            view.x = cx - (cx - view.x) * next / view.scale;
            view.y = cy - (cy - view.y) * next / view.scale;
            view.scale = next;
            applyView();
        };
        const fitView = () => {
            const w = wfCanvas.clientWidth;
            const hgt = wfCanvas.clientHeight;
            if (!w || !hgt) { needsFit = true; return; }
            needsFit = false;
            if (!flow.nodes.length) { view = { x: 60, y: 90, scale: 1 }; applyView(); return; }
            const xs = flow.nodes.map(n => n.x);
            const ys = flow.nodes.map(n => n.y);
            const left = Math.min(...xs), top = Math.min(...ys);
            const boxW = Math.max(...xs) + NODE_W - left;
            const boxH = Math.max(...ys) + NODE_H - top;
            // Leave room for the add bar (top) and the view bar (bottom)
            const scale = Math.max(0.25, Math.min(1, (w - 90) / boxW, (hgt - 150) / boxH));
            view = { scale, x: (w - boxW * scale) / 2 - left * scale, y: (hgt - boxH * scale) / 2 - top * scale };
            applyView();
        };
        const toWorld = (clientX, clientY) => {
            const box = wfCanvas.getBoundingClientRect();
            return { x: (clientX - box.left - view.x) / view.scale, y: (clientY - box.top - view.y) / view.scale };
        };
        // The canvas has no size while its page is hidden, so fit on first show
        new ResizeObserver(() => { if (needsFit) fitView(); }).observe(wfCanvas);

        /* ----- Changes ----- */
        const freeSpot = (x, y) => {
            const spot = { x: Math.round(x), y: Math.round(y) };
            while (flow.nodes.some(n => Math.abs(n.x - spot.x) < NODE_W + 10 && Math.abs(n.y - spot.y) < NODE_H + 10)) {
                spot.y += NODE_H + 24;
            }
            return spot;
        };
        const addNode = (kind, x, y) => {
            const node = { id: newId(), kind, ...freeSpot(x, y), title: WF_KINDS[kind].title, detail: '', done: false };
            flow.nodes.push(node);
            selected = { type: 'node', id: node.id };
            return node;
        };
        const canConnect = (from, to, branch) =>
            !!to && from.id !== to.id && to.kind !== 'start' && to.kind !== 'note' &&
            !flow.edges.some(e => e.from === from.id && e.to === to.id && (e.branch || '') === branch);
        const connect = (from, to, branch) => flow.edges.push({ id: newId(), from: from.id, to: to.id, branch });
        const editTitle = () => {
            const field = wfPanel.querySelector('[data-field="title"]');
            if (field) { field.focus({ preventScroll: true }); field.select(); }
        };
        const revealNode = (node) => {
            const panelW = wfCanvas.clientWidth > 700 ? 290 : 0;
            const right = view.x + (node.x + NODE_W) * view.scale;
            const limit = wfCanvas.clientWidth - panelW - 30;
            if (right > limit) view.x -= right - limit;
            const bottom = view.y + (node.y + NODE_H) * view.scale;
            if (bottom > wfCanvas.clientHeight - 70) view.y -= bottom - wfCanvas.clientHeight + 70;
            applyView();
        };
        const removeSelected = () => {
            if (!selected) return;
            remember();
            if (selected.type === 'edge') {
                flow.edges = flow.edges.filter(e => e.id !== selected.id);
            } else {
                flow.nodes = flow.nodes.filter(n => n.id !== selected.id);
                flow.edges = flow.edges.filter(e => e.from !== selected.id && e.to !== selected.id);
            }
            selected = null;
            commit();
            wfCanvas.focus({ preventScroll: true });
        };
        const undo = () => {
            const last = undoStack.pop();
            el('wf-undo').disabled = !undoStack.length;
            if (!last) return;
            Object.assign(flow, JSON.parse(last));
            selected = null;
            commit();
        };

        // Columns follow the distance from the start; notes stay where they are
        const tidy = () => {
            const cards = flow.nodes.filter(n => n.kind !== 'note');
            if (!cards.length) return;
            remember();
            const depth = new Map();
            const walk = (roots) => {
                const queue = roots.filter(n => !depth.has(n.id));
                queue.forEach(n => depth.set(n.id, 0));
                while (queue.length) {
                    const node = queue.shift();
                    flow.edges.filter(e => e.from === node.id)
                        .sort((a, b) => (b.branch || '').localeCompare(a.branch || ''))
                        .forEach(e => {
                            if (depth.has(e.to)) return;
                            depth.set(e.to, depth.get(node.id) + 1);
                            queue.push(nodeById(e.to));
                        });
                }
            };
            walk(cards.filter(n => n.kind === 'start'));
            walk(cards.filter(n => !flow.edges.some(e => e.to === n.id)));
            cards.forEach(n => walk([n]));
            const columns = [];
            depth.forEach((d, id) => (columns[d] = columns[d] || []).push(nodeById(id)));
            const originX = Math.min(...cards.map(n => n.x));
            const originY = Math.min(...cards.map(n => n.y));
            const tallest = Math.max(...columns.map(c => c.length));
            columns.forEach((column, d) => column.forEach((node, row) => {
                node.x = originX + d * (NODE_W + 80);
                node.y = originY + (row + (tallest - column.length) / 2) * (NODE_H + 34);
            }));
            commit();
            fitView();
        };

        /* ----- Pointer: pan, move cards, draw connections ----- */
        wfCanvas.tabIndex = -1;
        wfCanvas.addEventListener('pointerdown', (e) => {
            if (gesture || e.button > 1 || e.target.closest('.wf-tools, .wf-panel, .wf-check')) return;
            const removeBtn = e.target.closest('[data-remove-edge]');
            if (removeBtn) { e.preventDefault(); removeSelected(); return; }
            const nodeEl = e.target.closest('.wf-node');
            const port = e.target.closest('.wf-port');
            const edgeEl = e.target.closest('.wf-edge');
            const start = { id: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false };

            if (edgeEl) { select({ type: 'edge', id: edgeEl.dataset.edge }); wfCanvas.focus({ preventScroll: true }); return; }
            if (nodeEl && port) {
                gesture = { ...start, type: 'connect', node: nodeById(nodeEl.dataset.id), branch: port.dataset.port };
            } else if (nodeEl) {
                const node = nodeById(nodeEl.dataset.id);
                gesture = { ...start, type: 'move', node, ox: node.x, oy: node.y, before: snapshot() };
            } else {
                gesture = { ...start, type: 'pan', ox: view.x, oy: view.y };
            }
            e.preventDefault();
            wfCanvas.setPointerCapture(e.pointerId);
        });

        wfCanvas.addEventListener('pointermove', (e) => {
            if (!gesture || e.pointerId !== gesture.id) return;
            const dx = e.clientX - gesture.sx;
            const dy = e.clientY - gesture.sy;
            if (!gesture.moved && Math.hypot(dx, dy) < 5) return;
            gesture.moved = true;
            if (gesture.type === 'pan') {
                view.x = gesture.ox + dx;
                view.y = gesture.oy + dy;
                applyView();
            } else if (gesture.type === 'move') {
                gesture.node.x = Math.round(gesture.ox + dx / view.scale);
                gesture.node.y = Math.round(gesture.oy + dy / view.scale);
                const nodeEl = Array.from(wfNodes.children).find(n => n.dataset.id === gesture.node.id);
                nodeEl.style.left = gesture.node.x + 'px';
                nodeEl.style.top = gesture.node.y + 'px';
                renderLines();
            } else {
                renderLines(curve(outPoint(gesture.node, gesture.branch), toWorld(e.clientX, e.clientY)));
            }
        });

        wfCanvas.addEventListener('pointerup', (e) => {
            if (!gesture || e.pointerId !== gesture.id) return;
            const g = gesture;
            gesture = null;
            if (g.type === 'pan') {
                if (!g.moved) { select(null); wfCanvas.focus({ preventScroll: true }); }
                return;
            }
            if (g.type === 'move') {
                if (g.moved) { remember(g.before); saveFlows(); }
                select({ type: 'node', id: g.node.id });
                const nodeEl = Array.from(wfNodes.children).find(n => n.dataset.id === g.node.id);
                if (nodeEl) nodeEl.focus({ preventScroll: true });
                return;
            }
            const hit = document.elementFromPoint(e.clientX, e.clientY);
            const hitNode = g.moved && hit ? hit.closest('.wf-node') : null;
            if (hitNode) {
                const target = nodeById(hitNode.dataset.id);
                if (canConnect(g.node, target, g.branch)) { remember(); connect(g.node, target, g.branch); }
                commit();
                return;
            }
            // Dropped outside the canvas or on a toolbar: cancel
            if (g.moved && (!hit || !wfCanvas.contains(hit) || hit.closest('.wf-tools, .wf-panel'))) { renderLines(); return; }
            remember();
            const at = g.moved ? toWorld(e.clientX, e.clientY) : { x: g.node.x + NODE_W + 80, y: g.node.y + NODE_H / 2 };
            const node = addNode('step', at.x, at.y - NODE_H / 2);
            connect(g.node, node, g.branch);
            commit();
            revealNode(node);
            editTitle();
        });
        wfCanvas.addEventListener('pointercancel', () => {
            if (gesture && gesture.type === 'move') { gesture.node.x = gesture.ox; gesture.node.y = gesture.oy; }
            gesture = null;
            renderFlow();
        });

        wfCanvas.addEventListener('wheel', (e) => {
            if (e.target.closest('.wf-panel')) return;
            e.preventDefault();
            if (e.ctrlKey || e.metaKey) {
                const box = wfCanvas.getBoundingClientRect();
                zoomAt(view.scale * Math.exp(-e.deltaY * 0.002), e.clientX - box.left, e.clientY - box.top);
            } else {
                view.x -= e.shiftKey ? e.deltaY : e.deltaX;
                view.y -= e.shiftKey ? 0 : e.deltaY;
                applyView();
            }
        }, { passive: false });

        wfNodes.addEventListener('dblclick', (e) => { if (e.target.closest('.wf-node') && !e.target.closest('.wf-check')) editTitle(); });
        wfNodes.addEventListener('change', (e) => {
            if (!e.target.classList.contains('wf-check')) return;
            remember();
            nodeById(e.target.closest('.wf-node').dataset.id).done = e.target.checked;
            commit();
        });

        wfCanvas.addEventListener('keydown', (e) => {
            if (e.target.closest('.wf-panel')) {
                if (e.key === 'Escape') { select(null); wfCanvas.focus({ preventScroll: true }); }
                return;
            }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
            if (e.target.closest('.wf-tools, .wf-check')) return;
            const focused = e.target.closest('.wf-node');
            if (e.key === 'Escape') { select(null); return; }
            if (focused && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                select({ type: 'node', id: focused.dataset.id });
                editTitle();
                return;
            }
            if (e.key === 'Delete' || e.key === 'Backspace') {
                e.preventDefault();
                if (focused) selected = { type: 'node', id: focused.dataset.id };
                removeSelected();
                return;
            }
            const move = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
            if (focused && move) {
                e.preventDefault();
                if (!e.repeat) remember();
                const node = nodeById(focused.dataset.id);
                node.x += move[0];
                node.y += move[1];
                commit();
            }
        });

        /* ----- Edit panel ----- */
        let textBefore = null;
        wfPanel.addEventListener('focusin', (e) => { textBefore = e.target.dataset.field ? snapshot() : null; });
        wfPanel.addEventListener('input', (e) => {
            const field = e.target.dataset.field;
            const node = selectedNode();
            if (!field || !node) return;
            if (textBefore) { remember(textBefore); textBefore = null; }
            node[field] = e.target.value;
            saveFlows();
            renderNodes();
        });
        wfPanel.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.isComposing && e.target.matches('input[data-field]')) {
                e.preventDefault();
                select(null);
                wfCanvas.focus({ preventScroll: true });
            }
        });
        wfPanel.addEventListener('change', (e) => {
            if (e.target.dataset.link === undefined) return;
            const node = selectedNode();
            const target = nodeById(e.target.value);
            if (!node || !canConnect(node, target, e.target.dataset.link)) return;
            remember();
            connect(node, target, e.target.dataset.link);
            commit();
        });
        wfPanel.addEventListener('click', (e) => {
            const btn = e.target.closest('button');
            if (!btn) return;
            if (btn.dataset.panel === 'close') select(null);
            if (btn.dataset.panel === 'delete') removeSelected();
            if (btn.dataset.unlink) {
                remember();
                flow.edges = flow.edges.filter(edge => edge.id !== btn.dataset.unlink);
                commit();
            }
        });

        /* ----- Toolbars ----- */
        el('wf-add').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-add]');
            if (!btn) return;
            remember();
            const center = {
                x: (wfCanvas.clientWidth / 2 - view.x) / view.scale - NODE_W / 2,
                y: (wfCanvas.clientHeight / 2 - view.y) / view.scale - NODE_H / 2
            };
            const node = addNode(btn.dataset.add, center.x, center.y);
            commit();
            revealNode(node);
            editTitle();
        });
        el('wf-undo').addEventListener('click', undo);
        el('wf-tidy').addEventListener('click', tidy);
        el('wf-fit').addEventListener('click', fitView);
        el('wf-zoom-in').addEventListener('click', () => zoomAt(view.scale * 1.2));
        el('wf-zoom-out').addEventListener('click', () => zoomAt(view.scale / 1.2));
        el('wf-restart').addEventListener('click', () => {
            remember();
            flow.nodes.forEach(n => { n.done = false; });
            commit();
        });

        const openFlow = (next) => {
            flow = next;
            selected = null;
            undoStack = [];
            el('wf-undo').disabled = true;
            wfName.value = flow.title;
            saveFlows();
            renderBar();
            renderFlow();
            fitView();
        };
        wfSelect.addEventListener('change', () => openFlow(wfData.list.find(f => f.id === wfSelect.value)));
        wfName.addEventListener('input', () => { flow.title = wfName.value; saveFlows(); renderBar(); });
        el('wf-new').addEventListener('click', () => {
            const next = makeFlow('New workflow');
            wfData.list.push(next);
            openFlow(next);
            wfName.focus();
            wfName.select();
        });
        el('wf-delete').addEventListener('click', () => {
            if (!window.confirm(`Delete "${flow.title.trim() || 'Untitled'}"? This cannot be undone.`)) return;
            wfData.list = wfData.list.filter(f => f !== flow);
            if (!wfData.list.length) wfData.list.push(makeFlow('My workflow'));
            openFlow(wfData.list[0]);
        });

        openFlow(flow);
    }

    // Flush any uncommitted edits when leaving or refreshing the page
    window.addEventListener('beforeunload', () => {
        if (notepadArea) {
            const active = getActiveNote();
            if (active) {
                active.content = notepadArea.value;
                saveNotesData();
            }
        }
        saveScheduleTasks();
        saveDayPlanner();
    });

});

