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