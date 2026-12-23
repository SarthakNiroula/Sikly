const menuBtn = document.getElementById("menu-btn");
const closeBtn = document.getElementById("close-btn");
const sidebar = document.getElementById("sidebar");

menuBtn.addEventListener("click", () => {
  sidebar.classList.add("open");
  menuBtn.classList.add("open");
});

closeBtn.addEventListener("click", () => {
  sidebar.classList.remove("open");
    menuBtn.classList.remove("open");
});

// Adding task

(() => {
  const taskForm = document.getElementById("myTaskForm");
  const taskInput = document.getElementById("myTaskInput");
  const taskDateInput = document.getElementById("myTaskDate");
  const taskListEl = document.getElementById("myTaskList");
  const filterBtns = document.querySelectorAll("#taskFilters .filter-btn");

  if (!taskForm) return;

  let myTasks = JSON.parse(localStorage.getItem("sikly_my_tasks")) || [];
  let currentFilter = "all";

  function saveMyTasks() {
    localStorage.setItem("sikly_my_tasks", JSON.stringify(myTasks));
  }

  function renderMyTasks() {
    taskListEl.innerHTML = "";

    const filteredTasks = myTasks.filter((task) => {
      if (currentFilter === "completed") return task.completed;
      if (currentFilter === "in-progress") return !task.completed;
      return true;
    });

    if (filteredTasks.length === 0) {
      taskListEl.innerHTML = `<li class="empty-tasks-msg">No tasks found in this view.</li>`;
      return;
    }

    filteredTasks.forEach((task) => {
      const li = document.createElement("li");
      li.className = `my-task-item ${task.completed ? "completed" : ""}`;

      li.innerHTML = `
        <div class="my-task-left">
          <input type="checkbox" class="my-task-checkbox" ${task.completed ? "checked" : ""} />
          <div class="my-task-info">
            <span class="my-task-title">${task.title}</span>
            <span class="my-task-date">Due: ${task.dueDate}</span>
          </div>
        </div>
        <div class="my-task-right">
          <span class="status-badge ${task.completed ? "completed" : "in-progress"}">
            ${task.completed ? "Completed" : "In Progress"}
          </span>
          <button type="button" class="delete-task-btn" title="Delete task">✕</button>
        </div>
      `;

      // Toggle Completed / In Progress
      li.querySelector(".my-task-checkbox").addEventListener("change", () => {
        task.completed = !task.completed;
        saveMyTasks();
        renderMyTasks();
      });

      // Delete task
      li.querySelector(".delete-task-btn").addEventListener("click", () => {
        myTasks = myTasks.filter((t) => t.id !== task.id);
        saveMyTasks();
        renderMyTasks();
      });

      taskListEl.appendChild(li);
    });
  }

  // Add new task
  taskForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = taskInput.value.trim();
    const dueDate = taskDateInput.value;

    if (!title || !dueDate) return;

    myTasks.unshift({
      id: Date.now(),
      title,
      dueDate,
      completed: false
    });

    saveMyTasks();
    renderMyTasks();
    taskForm.reset();
  });

  // Filter buttons
  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.dataset.filter;
      renderMyTasks();
    });
  });

  // Initial render
  renderMyTasks();
})();


// Dynamic Today's Tasks section synced with My Tasks (only tasks due today)

(() => {
  const myTaskForm = document.getElementById("myTaskForm");
  const myTaskListEl = document.getElementById("myTaskList");
  const todaysList = document.getElementById("today-task-list");
  const taskCountEl = document.querySelector(".todays-tasks-card .task-count");

  if (!myTaskForm || !myTaskListEl || !todaysList) return;

  function getLocalTodayDateString() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function updateTodayCount(count) {
    if (taskCountEl) {
      taskCountEl.textContent = `${count} ${count === 1 ? "item" : "items"}`;
    }
  }

  function renderTodaysTasks() {
    todaysList.innerHTML = "";

    const todayStr = getLocalTodayDateString();
    const storedTasks = JSON.parse(localStorage.getItem("sikly_my_tasks")) || [];
    const todaysTasks = storedTasks.filter((task) => task.dueDate === todayStr);

    updateTodayCount(todaysTasks.length);

    if (todaysTasks.length === 0) {
      todaysList.innerHTML = `<li class="empty-tasks-msg">No tasks due today.</li>`;
      return;
    }

    todaysTasks.forEach((task) => {
      const li = document.createElement("li");
      li.setAttribute("data-task-id", String(task.id));
      li.className = `my-task-item synced-today-item ${task.completed ? "completed" : ""}`;

      li.innerHTML = `
        <div class="my-task-left">
          <input type="checkbox" class="my-task-checkbox" ${task.completed ? "checked" : ""} />
          <div class="my-task-info">
            <span class="my-task-title">${task.title}</span>
            <span class="my-task-date">Due: ${task.dueDate}</span>
          </div>
        </div>
        <div class="my-task-right">
          <span class="status-badge ${task.completed ? "completed" : "in-progress"}">
            ${task.completed ? "Completed" : "In Progress"}
          </span>
        </div>
      `;

      // Toggle completion in localStorage and re-render both views
      li.querySelector(".my-task-checkbox").addEventListener("change", () => {
        const latest = JSON.parse(localStorage.getItem("sikly_my_tasks")) || [];
        const updated = latest.map((item) =>
          item.id === task.id ? { ...item, completed: !item.completed } : item
        );
        localStorage.setItem("sikly_my_tasks", JSON.stringify(updated));
        renderTodaysTasks();

        // Sync checkbox state in My Tasks DOM if currently rendered
        const myTaskItems = myTaskListEl.querySelectorAll(".my-task-item");
        myTaskItems.forEach((row) => {
          const titleText = row.querySelector(".my-task-title")?.textContent;
          if (titleText === task.title) {
            const box = row.querySelector(".my-task-checkbox");
            if (box && box.checked !== !task.completed) {
              box.checked = !task.completed;
              box.dispatchEvent(new Event("change"));
            }
          }
        });
      });

      todaysList.appendChild(li);
    });
  }

  myTaskForm.addEventListener("submit", () => {
    setTimeout(renderTodaysTasks, 0);
  });

  const observer = new MutationObserver(() => {
    renderTodaysTasks();
  });

  observer.observe(myTaskListEl, { childList: true, subtree: true });

  // Initial render
  renderTodaysTasks();
})();


// Dynamic Stats Grid (Total Tasks, Pending, Completed, Progress)

(() => {
  const statsGrid = document.querySelector(".stats-grid");
  const myTaskForm = document.getElementById("myTaskForm");
  const myTaskListEl = document.getElementById("myTaskList");
  const todaysList = document.getElementById("today-task-list");

  if (!statsGrid) return;

  const statCards = statsGrid.querySelectorAll(".stat-card");
  const totalEl = statCards[0]?.querySelector(".stat-number");
  const pendingEl = statCards[1]?.querySelector(".stat-number");
  const completedEl = statCards[2]?.querySelector(".stat-number");
  const progressEl = statCards[3]?.querySelector(".stat-number");
  const progressFillEl = statCards[3]?.querySelector(".progress-fill");

  function padTwo(num) {
    return String(num).padStart(2, "0");
  }

  function updateStats() {
    const tasks = JSON.parse(localStorage.getItem("sikly_my_tasks")) || [];
    const total = tasks.length;
    const completed = tasks.filter((t) => Boolean(t.completed)).length;
    const pending = total - completed;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

    if (totalEl) totalEl.textContent = String(total);
    if (pendingEl) pendingEl.textContent = padTwo(pending);
    if (completedEl) completedEl.textContent = padTwo(completed);
    if (progressEl) progressEl.textContent = `${percentage}%`;
    if (progressFillEl) progressFillEl.style.width = `${percentage}%`;
  }

  if (myTaskForm) {
    myTaskForm.addEventListener("submit", () => {
      setTimeout(updateStats, 0);
    });
  }

  const observer = new MutationObserver(() => {
    updateStats();
  });

  if (myTaskListEl) {
    observer.observe(myTaskListEl, { childList: true, subtree: true });
  }
  if (todaysList) {
    observer.observe(todaysList, { childList: true, subtree: true });
  }

  // Initial stats sync
  updateStats();
})();


// calender integration
(() => {
  const STORAGE_KEY = "sikly_calendar_notes";

  const monthYearEl = document.getElementById("calMonthYear");
  const gridEl = document.getElementById("calGrid");
  const prevBtn = document.getElementById("calPrev");
  const nextBtn = document.getElementById("calNext");
  const jumpTodayBtn = document.getElementById("calJumpToday");

  const selectedTitleEl = document.getElementById("calSelectedTitle");
  const selectedMetaEl = document.getElementById("calSelectedMeta");
  const noteInput = document.getElementById("calNoteInput");
  const saveBtn = document.getElementById("calSaveNote");
  const deleteBtn = document.getElementById("calDeleteNote");
  const notesListEl = document.getElementById("calNotesList");
  const monthCountEl = document.getElementById("calMonthCount");
  const tagButtons = document.querySelectorAll(".cal-tag-btn");

  if (!gridEl) return;

  const today = new Date();
  const makeKey = (year, month, day) => {
    const m = String(month + 1).padStart(2, "0");
    const d = String(day).padStart(2, "0");
    return `${year}-${m}-${d}`;
  };

  let viewDate = new Date(today.getFullYear(), today.getMonth(), 1);
  let selectedKey = makeKey(today.getFullYear(), today.getMonth(), today.getDate());

  const loadNotes = () => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch {
      return {};
    }
  };

  const saveNotes = (notes) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  };

  const formatDateLabel = (key) => {
    const [y, m, d] = key.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const syncLeftPanel = (notes) => {
    const noteText = notes[selectedKey] || "";
    selectedTitleEl.textContent = formatDateLabel(selectedKey);
    selectedMetaEl.textContent = noteText
      ? "Circled date with a saved note"
      : "No note saved yet — add one below";
    noteInput.value = noteText;
    deleteBtn.style.display = noteText ? "inline-block" : "none";
  };

  const syncRightPanel = (notes, year, month) => {
    const prefix = `${year}-${String(month + 1).padStart(2, "0")}-`;
    const entries = Object.entries(notes)
      .filter(([key, val]) => key.startsWith(prefix) && val)
      .sort(([a], [b]) => a.localeCompare(b));

    monthCountEl.textContent = `${entries.length} circled`;
    notesListEl.innerHTML = "";

    if (!entries.length) {
      const empty = document.createElement("li");
      empty.className = "cal-empty-notes";
      empty.textContent = "No circled dates this month yet.";
      notesListEl.appendChild(empty);
      return;
    }

    entries.forEach(([key, text]) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-note-item";
      btn.innerHTML = `<span class="cal-note-date">${formatDateLabel(key)}</span><span class="cal-note-text"></span>`;
      btn.querySelector(".cal-note-text").textContent = text;

      btn.addEventListener("click", () => {
        selectedKey = key;
        renderCalendar();
      });

      li.appendChild(btn);
      notesListEl.appendChild(li);
    });
  };

  const renderCalendar = () => {
    const notes = loadNotes();
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();

    monthYearEl.textContent = viewDate.toLocaleString("default", {
      month: "long",
      year: "numeric",
    });

    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    gridEl.innerHTML = "";

    for (let i = 0; i < firstDayIndex; i++) {
      gridEl.appendChild(document.createElement("div"));
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const key = makeKey(year, month, day);
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "cal-day";
      cell.textContent = day;

      if (
        day === today.getDate() &&
        month === today.getMonth() &&
        year === today.getFullYear()
      ) {
        cell.classList.add("is-today");
      }

      if (key === selectedKey) {
        cell.classList.add("is-selected");
      }

      if (notes[key]) {
        cell.classList.add("has-note");
        cell.setAttribute("data-note", notes[key]);
      }

      cell.addEventListener("click", () => {
        selectedKey = key;
        renderCalendar();
        noteInput.focus();
      });

      gridEl.appendChild(cell);
    }

    syncLeftPanel(notes);
    syncRightPanel(notes, year, month);
  };

  tagButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const tag = btn.dataset.tag;
      const current = noteInput.value.trim();
      if (!current.startsWith(`[${tag}]`)) {
        noteInput.value = current ? `[${tag}] ${current}` : `[${tag}] `;
      }
      noteInput.focus();
    });
  });

  saveBtn.addEventListener("click", () => {
    if (!selectedKey) return;
    const text = noteInput.value.trim();
    const notes = loadNotes();

    if (text) {
      notes[selectedKey] = text;
    } else {
      delete notes[selectedKey];
    }

    saveNotes(notes);
    renderCalendar();
  });

  deleteBtn.addEventListener("click", () => {
    if (!selectedKey) return;
    const notes = loadNotes();
    delete notes[selectedKey];
    saveNotes(notes);
    renderCalendar();
  });

  prevBtn.addEventListener("click", () => {
    viewDate.setMonth(viewDate.getMonth() - 1);
    renderCalendar();
  });

  nextBtn.addEventListener("click", () => {
    viewDate.setMonth(viewDate.getMonth() + 1);
    renderCalendar();
  });

  jumpTodayBtn.addEventListener("click", () => {
    viewDate = new Date(today.getFullYear(), today.getMonth(), 1);
    selectedKey = makeKey(today.getFullYear(), today.getMonth(), today.getDate());
    renderCalendar();
  });

  renderCalendar();
})();

(() => {
  const SESSIONS_KEY = "sikly_pomodoro_sessions";
  const RADIUS = 96;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

  const modeBtns = document.querySelectorAll(".focus-mode-btn");
  const ringEl = document.getElementById("focusRingProgress");
  const modeLabelEl = document.getElementById("focusModeLabel");
  const timeEl = document.getElementById("focusTime");
  const taskInput = document.getElementById("focusTaskInput");
  const startBtn = document.getElementById("focusStartBtn");
  const pauseBtn = document.getElementById("focusPauseBtn");
  const resetBtn = document.getElementById("focusResetBtn");
  const sessionsEl = document.getElementById("focusSessionsCount");
  const soundToggle = document.getElementById("focusSoundToggle");

  if (!timeEl || !ringEl) return;

  ringEl.style.strokeDasharray = `${CIRCUMFERENCE}`;

  const todayKey = new Date().toISOString().slice(0, 10);
  let totalSeconds = 25 * 60;
  let remainingSeconds = totalSeconds;
  let currentLabel = "Focus";
  let timerId = null;
  let soundEnabled = true;

  const loadSessions = () => {
    try {
      const data = JSON.parse(localStorage.getItem(SESSIONS_KEY)) || {};
      return Number(data[todayKey] || 0);
    } catch {
      return 0;
    }
  };

  const incrementSessions = () => {
    try {
      const data = JSON.parse(localStorage.getItem(SESSIONS_KEY)) || {};
      data[todayKey] = Number(data[todayKey] || 0) + 1;
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(data));
      sessionsEl.textContent = String(data[todayKey]);
    } catch {
      // Ignore storage errors
    }
  };

  const playChime = () => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 880;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      setTimeout(() => {
        osc.stop();
        ctx.close();
      }, 320);
    } catch {
      // Ignore audio errors
    }
  };

  const updateUI = () => {
    const mins = Math.floor(remainingSeconds / 60);
    const secs = remainingSeconds % 60;
    timeEl.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

    const progress = totalSeconds ? remainingSeconds / totalSeconds : 0;
    ringEl.style.strokeDashoffset = `${CIRCUMFERENCE * (1 - progress)}`;
    modeLabelEl.textContent = currentLabel;
  };

  const stopTimer = () => {
    clearInterval(timerId);
    timerId = null;
    startBtn.disabled = false;
    pauseBtn.disabled = true;
  };

  startBtn.addEventListener("click", () => {
    if (timerId) return;
    startBtn.disabled = true;
    pauseBtn.disabled = false;

    timerId = setInterval(() => {
      if (remainingSeconds > 0) {
        remainingSeconds -= 1;
        updateUI();
      } else {
        stopTimer();
        playChime();
        if (currentLabel === "Focus") {
          incrementSessions();
        }
      }
    }, 1000);
  });

  pauseBtn.addEventListener("click", stopTimer);

  resetBtn.addEventListener("click", () => {
    stopTimer();
    remainingSeconds = totalSeconds;
    updateUI();
  });

  modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      stopTimer();
      modeBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      totalSeconds = Number(btn.dataset.minutes) * 60;
      remainingSeconds = totalSeconds;
      currentLabel = btn.dataset.label || "Focus";
      updateUI();
    });
  });

  soundToggle.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundToggle.textContent = `Chime: ${soundEnabled ? "On" : "Off"}`;
  });

  const savedFocusTask = localStorage.getItem("sikly_focus_task");
  if (savedFocusTask) taskInput.value = savedFocusTask;
  taskInput.addEventListener("input", () => {
    localStorage.setItem("sikly_focus_task", taskInput.value);
  });

  sessionsEl.textContent = String(loadSessions());
  updateUI();
})();

(() => {
  const section = document.getElementById("focus-mode");
  const card = section ? section.querySelector(".focus-card") : null;
  const pauseBtn = document.getElementById("focusPauseBtn");
  if (!section || !card) return;

  let isDocked = false;
  let isSectionVisible = true;
  let placeholder = null;

  const isTimerRunning = () => {
    if (typeof window.siklyFocusIsRunning === "function") {
      return Boolean(window.siklyFocusIsRunning());
    }
    return Boolean(pauseBtn && !pauseBtn.disabled);
  };

  const animateFlip = (dockTarget) => {
    const firstRect = card.getBoundingClientRect();

    if (dockTarget && !placeholder) {
      placeholder = document.createElement("div");
      placeholder.style.width = `${firstRect.width}px`;
      placeholder.style.height = `${firstRect.height}px`;
      placeholder.style.margin = "0 auto";
      placeholder.setAttribute("aria-hidden", "true");
      card.parentNode.insertBefore(placeholder, card);
    }

    card.classList.toggle("is-docked", dockTarget);
    isDocked = dockTarget;

    if (!dockTarget && placeholder) {
      placeholder.remove();
      placeholder = null;
    }

    const lastRect = card.getBoundingClientRect();
    const dx = firstRect.left - lastRect.left;
    const dy = firstRect.top - lastRect.top;
    const scaleX = firstRect.width / (lastRect.width || 1);

    card.style.transformOrigin = "top left";
    card.style.transition = "none";
    card.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${scaleX})`;

    requestAnimationFrame(() => {
      card.style.transition = "transform 380ms cubic-bezier(0.22, 1, 0.36, 1)";
      card.style.transform = "translate3d(0, 0, 0) scale(1)";
      card.addEventListener(
        "transitionend",
        () => {
          card.style.transition = "";
          card.style.transform = "";
          card.style.transformOrigin = "";
        },
        { once: true }
      );
    });
  };

  const syncDockState = () => {
    const shouldDock = !isSectionVisible && isTimerRunning();
    if (shouldDock !== isDocked) {
      animateFlip(shouldDock);
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      isSectionVisible = entries[0].isIntersecting;
      syncDockState();
    },
    { threshold: 0.15 }
  );

  observer.observe(section);

  document.getElementById("focusStartBtn")?.addEventListener("click", () => {
    requestAnimationFrame(syncDockState);
  });

  document.getElementById("focusResetBtn")?.addEventListener("click", () => {
    if (isDocked) animateFlip(false);
  });
})();

// // Ai Assistant
// (() => {
//   const CHAT_KEY = "sikly_ai_messages";
//   const form = document.getElementById("aiForm");
//   const input = document.getElementById("aiInput");
//   const messagesEl = document.getElementById("aiMessages");
//   const clearBtn = document.getElementById("aiClearBtn");
//   const promptBtns = document.querySelectorAll(".ai-prompt-btn");

//   if (!form || !input || !messagesEl) return;

//   const loadHistory = () => {
//     try {
//       return JSON.parse(localStorage.getItem(CHAT_KEY)) || [];
//     } catch {
//       return [];
//     }
//   };

//   const saveHistory = (history) => {
//     localStorage.setItem(CHAT_KEY, JSON.stringify(history));
//   };

//   const renderHistory = (history) => {
//     messagesEl.innerHTML = "";
//     if (!history.length) {
//       const welcome = document.createElement("div");
//       welcome.className = "ai-msg assistant";
//       welcome.textContent = "Hi! Ask about your tasks, circled calendar dates, or a quick study breakdown.";
//       messagesEl.appendChild(welcome);
//       return;
//     }

//     history.forEach((msg) => {
//       const div = document.createElement("div");
//       div.className = `ai-msg ${msg.role}`;
//       div.textContent = msg.content;
//       messagesEl.appendChild(div);
//     });
//     messagesEl.scrollTop = messagesEl.scrollHeight;
//   };

//   const buildLocalContextReply = (prompt) => {
//     const tasks = JSON.parse(localStorage.getItem("sikly_my_tasks") || "[]");
//     const notes = JSON.parse(localStorage.getItem("sikly_calendar_notes") || "{}");
//     const lower = prompt.toLowerCase();

//     if (lower.includes("task")) {
//       const pending = tasks.filter((t) => !t.completed);
//       return pending.length
//         ? `You have ${pending.length} pending task(s): ${pending.map((t) => t.title).join(", ")}.`
//         : "You don't have any pending tasks right now.";
//     }

//     if (lower.includes("calendar") || lower.includes("circled") || lower.includes("note")) {
//       const entries = Object.entries(notes);
//       return entries.length
//         ? `Circled dates: ${entries.map(([d, n]) => `${d} (${n})`).join("; ")}.`
//         : "No circled calendar notes saved yet.";
//     }

//     return "Try a 25-minute Focus block on your top pending task, then take a 5-minute break. Connect callAssistantAPI() to your backend for full LLM replies.";
//   };

//   // Replace this body with a fetch('/api/sikly-assistant', ...) call to your backend
//   const callAssistantAPI = async (history) => {
//     const lastUserMsg = [...history].reverse().find((m) => m.role === "user")?.content || "";
//     return buildLocalContextReply(lastUserMsg);
//   };

//   const sendMessage = async (text) => {
//     const clean = text.trim();
//     if (!clean) return;

//     const history = loadHistory();
//     history.push({ role: "user", content: clean });
//     saveHistory(history);
//     renderHistory(history);
//     input.value = "";

//     const reply = await callAssistantAPI(history);
//     history.push({ role: "assistant", content: reply });
//     saveHistory(history);
//     renderHistory(history);
//   };

//   form.addEventListener("submit", (e) => {
//     e.preventDefault();
//     sendMessage(input.value);
//   });

//   promptBtns.forEach((btn) => {
//     btn.addEventListener("click", () => sendMessage(btn.dataset.prompt || ""));
//   });

//   clearBtn?.addEventListener("click", () => {
//     localStorage.removeItem(CHAT_KEY);
//     renderHistory([]);
//   });

//   renderHistory(loadHistory());
// })();


// Ai Assistant
(() => {
  const CHAT_KEY = "sikly_ai_messages";
  const form = document.getElementById("aiForm");
  const input = document.getElementById("aiInput");
  const messagesEl = document.getElementById("aiMessages");
  const clearBtn = document.getElementById("aiClearBtn");
  const promptBtns = document.querySelectorAll(".ai-prompt-btn");

  if (!form || !input || !messagesEl) return;

  const loadHistory = () => {
    try {
      return JSON.parse(localStorage.getItem(CHAT_KEY)) || [];
    } catch {
      return [];
    }
  };

  const saveHistory = (history) => {
    localStorage.setItem(CHAT_KEY, JSON.stringify(history));
  };

  const renderHistory = (history) => {
    messagesEl.innerHTML = "";
    if (!history.length) {
      const welcome = document.createElement("div");
      welcome.className = "ai-msg assistant";
      welcome.textContent = "Hi! Ask about your tasks, circled calendar dates, or a quick study breakdown.";
      messagesEl.appendChild(welcome);
      return;
    }

    history.forEach((msg) => {
      const div = document.createElement("div");
      div.className = `ai-msg ${msg.role}`;
      div.textContent = msg.content;
      messagesEl.appendChild(div);
    });
    messagesEl.scrollTop = messagesEl.scrollHeight;
  };

  const buildLocalContextReply = (prompt) => {
    const tasks = JSON.parse(localStorage.getItem("sikly_my_tasks") || "[]");
    const notes = JSON.parse(localStorage.getItem("sikly_calendar_notes") || "{}");
    const lower = prompt.toLowerCase();

    if (lower.includes("task")) {
      const pending = tasks.filter((t) => !t.completed);
      return pending.length
        ? `You have ${pending.length} pending task(s): ${pending.map((t) => t.title).join(", ")}.`
        : "You don't have any pending tasks right now.";
    }

    if (lower.includes("calendar") || lower.includes("circled") || lower.includes("note")) {
      const entries = Object.entries(notes);
      return entries.length
        ? `Circled dates: ${entries.map(([d, n]) => `${d} (${n})`).join("; ")}.`
        : "No circled calendar notes saved yet.";
    }

    return "Try a 25-minute Focus block on your top pending task, then take a 5-minute break. Connect callAssistantAPI() to your backend for full LLM replies.";
  };

  const callAssistantAPI = async (history) => {
    const lastUserMsg = [...history].reverse().find((m) => m.role === "user")?.content || "";
    const tasks = JSON.parse(localStorage.getItem("sikly_my_tasks") || "[]");
    const notes = JSON.parse(localStorage.getItem("sikly_calendar_notes") || "{}");
    const focusTask = localStorage.getItem("sikly_focus_task") || "";
    const focusTime = document.getElementById("focusTime")?.textContent || "25:00";

    try {
      const res = await fetch("https://sikly-backend.onrender.com/api/sikly-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: lastUserMsg,
          history,
          context: {
            tasks,
            circledDates: notes,
            focusStatus: `${focusTime}${focusTask ? ` — ${focusTask}` : ""}`,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        return data.error || "Gemini request failed.";
      }
      return data.reply || buildLocalContextReply(lastUserMsg);
    } catch (err) {
      console.error("Assistant fetch error:", err);
      return "Could not reach Sikly backend. Make sure `node server.js` is running on port 3000.";
    }
  };

  const sendMessage = async (text) => {
    const clean = text.trim();
    if (!clean) return;

    const history = loadHistory();
    history.push({ role: "user", content: clean });
    saveHistory(history);
    renderHistory(history);
    input.value = "";

    const reply = await callAssistantAPI(history);
    history.push({ role: "assistant", content: reply });
    saveHistory(history);
    renderHistory(history);
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    sendMessage(input.value);
  });

  promptBtns.forEach((btn) => {
    btn.addEventListener("click", () => sendMessage(btn.dataset.prompt || ""));
  });

  clearBtn?.addEventListener("click", () => {
    localStorage.removeItem(CHAT_KEY);
    renderHistory([]);
  });

  renderHistory(loadHistory());
})();
