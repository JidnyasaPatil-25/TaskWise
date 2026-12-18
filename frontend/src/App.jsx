
import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  ClipboardList,
  Search,
  Plus,
  CheckCircle2,
  Clock3,
  AlertCircle,
  ListTodo,
  CalendarDays,
  Pencil,
  Trash2,
  X,
  Menu,
  ArrowUpRight,
  CircleCheck,
  RefreshCw,
} from "lucide-react";
import "./App.css";

const API_URL = "/api/tasks";

const today = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatDate = (date) => {
  if (!date) return "No due date";
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const isOverdue = (task) =>
  !task.completed && task.dueDate && task.dueDate < today();

function App() {
  const [tasks, setTasks] = useState([]);
  const [activePage, setActivePage] = useState("Dashboard");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);

  const [form, setForm] = useState({
    title: "",
    description: "",
    priority: "medium",
    dueDate: "",
  });

  const showToast = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3000);
  };

  const loadTasks = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to load tasks.");
      }

      setTasks(result.data || []);
    } catch (err) {
      setError(err.message || "Could not connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((task) => task.completed).length;
    const pending = total - completed;
    const overdue = tasks.filter(isOverdue).length;
    const percentage = total
      ? Math.round((completed / total) * 100)
      : 0;

    return { total, completed, pending, overdue, percentage };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesSearch =
        task.title.toLowerCase().includes(search.toLowerCase()) ||
        (task.description || "").toLowerCase().includes(search.toLowerCase());

      const matchesPriority =
        priorityFilter === "all" || task.priority === priorityFilter;

      let matchesFilter = true;

      if (filter === "pending") matchesFilter = !task.completed;
      if (filter === "completed") matchesFilter = task.completed;
      if (filter === "overdue") matchesFilter = isOverdue(task);

      return matchesSearch && matchesPriority && matchesFilter;
    });
  }, [tasks, search, priorityFilter, filter]);

  const upcomingTasks = useMemo(() => {
    return tasks
      .filter((task) => !task.completed && task.dueDate)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 4);
  }, [tasks]);

  const openCreateModal = () => {
    setEditingTask(null);
    setForm({
      title: "",
      description: "",
      priority: "medium",
      dueDate: "",
    });
    setShowModal(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description || "",
      priority: task.priority,
      dueDate: task.dueDate || "",
    });
    setShowModal(true);
  };

  const saveTask = async (event) => {
    event.preventDefault();

    if (!form.title.trim()) return;

    try {
      setSaving(true);

      const url = editingTask
        ? `${API_URL}/${editingTask.id}`
        : API_URL;

      const response = await fetch(url, {
        method: editingTask ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          title: form.title.trim(),
          description: form.description.trim(),
          dueDate: form.dueDate || null,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.errors?.join(" ") || result.message || "Unable to save task."
        );
      }

      if (editingTask) {
        setTasks((current) =>
          current.map((task) =>
            task.id === editingTask.id ? result.data : task
          )
        );
        showToast("Task updated successfully.");
      } else {
        setTasks((current) => [result.data, ...current]);
        showToast("Task created successfully.");
      }

      setShowModal(false);
    } catch (err) {
      showToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleTask = async (task) => {
    try {
      const response = await fetch(`${API_URL}/${task.id}/toggle`, {
        method: "PATCH",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to update task.");
      }

      setTasks((current) =>
        current.map((item) =>
          item.id === task.id ? result.data : item
        )
      );

      showToast(
        result.data.completed
          ? "Task marked as completed."
          : "Task moved back to pending."
      );
    } catch (err) {
      showToast(err.message);
    }
  };

  const deleteTask = async (task) => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;

    try {
      const response = await fetch(`${API_URL}/${task.id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to delete task.");
      }

      setTasks((current) =>
        current.filter((item) => item.id !== task.id)
      );
      showToast("Task deleted successfully.");
    } catch (err) {
      showToast(err.message);
    }
  };

  const navigate = (page) => {
    setActivePage(page);
    setMobileMenu(false);

    if (page === "Dashboard") {
      setFilter("all");
      setSearch("");
      setPriorityFilter("all");
    } else {
      setFilter("all");
    }
  };

  const showTasksPage = (selectedFilter = "all") => {
    setActivePage("My Tasks");
    setFilter(selectedFilter);
    setMobileMenu(false);
  };

  const pageTitle =
    activePage === "Dashboard" ? "Dashboard" : "My Tasks";

  const visibleTasks =
    activePage === "Dashboard"
      ? [...filteredTasks]
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .slice(0, 5)
      : filteredTasks;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <CheckCircle2 size={25} />
          </div>
          <span>Task<span className="brand-accent">Wise</span></span>
          <button
            className="mobile-close"
            onClick={() => setMobileMenu(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="sidebar-nav">
          <button
            className={`nav-link ${activePage === "Dashboard" ? "active" : ""}`}
            onClick={() => navigate("Dashboard")}
          >
            <LayoutDashboard size={19} />
            <span>Dashboard</span>
          </button>

          <button
            className={`nav-link ${activePage === "My Tasks" ? "active" : ""}`}
            onClick={() => navigate("My Tasks")}
          >
            <ClipboardList size={19} />
            <span>My Tasks</span>
            <span className="nav-count">{stats.pending}</span>
          </button>
        </nav>

        <div className="sidebar-label filter-label">TASK FILTERS</div>

        <nav className="sidebar-nav">
          <button className="nav-link" onClick={() => showTasksPage("all")}>
            <ListTodo size={19} />
            <span>All tasks</span>
          </button>
          <button className="nav-link" onClick={() => showTasksPage("pending")}>
            <Clock3 size={19} />
            <span>Pending</span>
          </button>
          <button className="nav-link" onClick={() => showTasksPage("completed")}>
            <CircleCheck size={19} />
            <span>Completed</span>
          </button>
          <button className="nav-link" onClick={() => showTasksPage("overdue")}>
            <AlertCircle size={19} />
            <span>Overdue</span>
            {stats.overdue > 0 && (
              <span className="nav-count overdue-count">{stats.overdue}</span>
            )}
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <div className="tip-icon"><CheckCircle2 size={20} /></div>
            <h4>Stay on track</h4>
            <p>Small steps every day lead to big results.</p>
          </div>
          <div className="sidebar-footer">TaskFlow · Personal workspace</div>
        </div>
      </aside>

      {mobileMenu && (
        <button
          className="sidebar-overlay"
          onClick={() => setMobileMenu(false)}
          aria-label="Close navigation"
        />
      )}

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="menu-toggle"
              onClick={() => setMobileMenu(true)}
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>
            <div>
              <div className="breadcrumb">Workspace / {pageTitle}</div>
              <h1>{pageTitle}</h1>
            </div>
          </div>

          <div className="topbar-right">
            <div className="today-label">
              <CalendarDays size={17} />
              {new Date().toLocaleDateString("en-IN", {
                weekday: "short",
                day: "numeric",
                month: "short",
              })}
            </div>
            <button className="primary-button" onClick={openCreateModal}>
              <Plus size={18} />
              <span>New Task</span>
            </button>
          </div>
        </header>

        <div className="page-content">
          {error && (
            <div className="error-banner">
              <AlertCircle size={19} />
              <span>{error}</span>
              <button onClick={loadTasks}><RefreshCw size={16} /> Retry</button>
            </div>
          )}

          {activePage === "Dashboard" && (
            <>
              <section className="welcome-section">
                <div>
                  <p className="eyebrow">YOUR PRODUCTIVITY SPACE</p>
                  <h2>Make today count.</h2>
                  <p className="welcome-description">
                    Organize your work, focus on what matters, and keep moving forward.
                  </p>
                </div>
                <div className="welcome-art">
                  <div className="art-circle art-circle-one" />
                  <div className="art-circle art-circle-two" />
                  <div className="art-check"><CheckCircle2 size={43} /></div>
                </div>
              </section>

              <section className="stats-grid">
                <StatCard
                  title="Total Tasks"
                  value={stats.total}
                  detail="All your tasks"
                  icon={<ListTodo size={21} />}
                  color="blue"
                />
                <StatCard
                  title="Pending"
                  value={stats.pending}
                  detail="Waiting to be done"
                  icon={<Clock3 size={21} />}
                  color="orange"
                />
                <StatCard
                  title="Completed"
                  value={stats.completed}
                  detail="Successfully finished"
                  icon={<CheckCircle2 size={21} />}
                  color="green"
                />
                <StatCard
                  title="Overdue"
                  value={stats.overdue}
                  detail="Past their due date"
                  icon={<AlertCircle size={21} />}
                  color="red"
                />
              </section>

              <section className="dashboard-grid">
                <div className="panel progress-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Overall Progress</h3>
                      <p>Track your productivity</p>
                    </div>
                    <span className="progress-icon"><ArrowUpRight size={19} /></span>
                  </div>

                  <div className="progress-summary">
                    <div>
                      <strong>{stats.percentage}%</strong>
                      <span>completed</span>
                    </div>
                    <div className="progress-count">
                      {stats.completed} of {stats.total} tasks
                    </div>
                  </div>

                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${stats.percentage}%` }}
                    />
                  </div>

                  <div className="progress-bottom">
                    <span><span className="legend-dot completed-dot" /> Completed</span>
                    <span><span className="legend-dot pending-dot" /> Remaining</span>
                  </div>
                </div>

                <div className="panel upcoming-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Upcoming Tasks</h3>
                      <p>Your next deadlines</p>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => showTasksPage("pending")}
                    >
                      View all <ArrowUpRight size={15} />
                    </button>
                  </div>

                  {upcomingTasks.length === 0 ? (
                    <div className="small-empty">
                      <CalendarDays size={25} />
                      <p>No upcoming deadlines</p>
                    </div>
                  ) : (
                    <div className="upcoming-list">
                      {upcomingTasks.map((task) => (
                        <div className="upcoming-item" key={task.id}>
                          <div className="upcoming-marker" />
                          <div className="upcoming-info">
                            <strong>{task.title}</strong>
                            <span>{formatDate(task.dueDate)}</span>
                          </div>
                          <span className={`priority-dot ${task.priority}`} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            </>
          )}

          <section className="panel tasks-panel">
            <div className="panel-heading tasks-heading">
              <div>
                <h3>{activePage === "Dashboard" ? "Recent Tasks" : "All Tasks"}</h3>
                <p>
                  {activePage === "Dashboard"
                    ? "A quick look at what you're working on"
                    : "Manage and organize your tasks"}
                </p>
              </div>
              <button className="secondary-button" onClick={openCreateModal}>
                <Plus size={17} /> Add task
              </button>
            </div>

            <div className="task-toolbar">
              <div className="search-box">
                <Search size={18} />
                <input
                  type="search"
                  placeholder="Search tasks..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>

              <div className="toolbar-filters">
                {activePage === "My Tasks" && (
                  <select
                    value={filter}
                    onChange={(event) => setFilter(event.target.value)}
                    aria-label="Filter by status"
                  >
                    <option value="all">All statuses</option>
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                    <option value="overdue">Overdue</option>
                  </select>
                )}

                <select
                  value={priorityFilter}
                  onChange={(event) => setPriorityFilter(event.target.value)}
                  aria-label="Filter by priority"
                >
                  <option value="all">All priorities</option>
                  <option value="high">High priority</option>
                  <option value="medium">Medium priority</option>
                  <option value="low">Low priority</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="loading-state">
                <RefreshCw className="spin" size={25} />
                <p>Loading your tasks...</p>
              </div>
            ) : visibleTasks.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon"><ClipboardList size={30} /></div>
                <h3>{tasks.length === 0 ? "Your task list is empty" : "No tasks found"}</h3>
                <p>
                  {tasks.length === 0
                    ? "Create your first task and start organizing your day."
                    : "Try changing your search or filters."}
                </p>
                {tasks.length === 0 && (
                  <button className="primary-button" onClick={openCreateModal}>
                    <Plus size={17} /> Create your first task
                  </button>
                )}
              </div>
            ) : (
              <div className="task-list">
                {visibleTasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    onToggle={toggleTask}
                    onEdit={openEditModal}
                    onDelete={deleteTask}
                  />
                ))}
              </div>
            )}

            {activePage === "Dashboard" && tasks.length > 5 && (
              <button
                className="view-all-button"
                onClick={() => showTasksPage("all")}
              >
                View all tasks <ArrowUpRight size={16} />
              </button>
            )}
          </section>

          <footer className="page-footer">
            <span>© {new Date().getFullYear()} TaskFlow</span>
            <span>Stay focused. Get things done.</span>
          </footer>
        </div>
      </main>

      {showModal && (
        <div className="modal-backdrop" onMouseDown={(e) => {
          if (e.target === e.currentTarget) setShowModal(false);
        }}>
          <div className="task-modal">
            <div className="modal-heading">
              <div>
                <p className="eyebrow">{editingTask ? "UPDATE TASK" : "NEW TASK"}</p>
                <h2>{editingTask ? "Edit your task" : "Create a task"}</h2>
              </div>
              <button
                className="icon-button"
                onClick={() => setShowModal(false)}
                aria-label="Close dialog"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={saveTask}>
              <label htmlFor="task-title">Task name <span>*</span></label>
              <input
                id="task-title"
                type="text"
                maxLength="100"
                placeholder="What needs to get done?"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
                autoFocus
              />

              <label htmlFor="task-description">Description</label>
              <textarea
                id="task-description"
                rows="3"
                placeholder="Add some details (optional)"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />

              <div className="form-row">
                <div>
                  <label htmlFor="task-priority">Priority</label>
                  <select
                    id="task-priority"
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="task-date">Due date</label>
                  <input
                    id="task-date"
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="primary-button" disabled={saving}>
                  {saving ? "Saving..." : editingTask ? "Save changes" : "Create task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast-message">
          <CheckCircle2 size={18} />
          {toast}
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, detail, icon, color }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>{icon}</div>
      <div className="stat-content">
        <span>{title}</span>
        <strong>{value}</strong>
        <small>{detail}</small>
      </div>
    </div>
  );
}

function TaskRow({ task, onToggle, onEdit, onDelete }) {
  return (
    <div className={`task-row ${task.completed ? "task-completed" : ""}`}>
      <button
        className={`task-checkbox ${task.completed ? "checked" : ""}`}
        onClick={() => onToggle(task)}
        aria-label={task.completed ? "Mark as pending" : "Mark as completed"}
      >
        {task.completed && <CheckCircle2 size={17} />}
      </button>

      <div className="task-main">
        <strong>{task.title}</strong>
        {task.description && <p>{task.description}</p>}
        <div className="task-meta">
          <span className={`priority-badge ${task.priority}`}>
            {task.priority} priority
          </span>
          <span className={`due-date ${isOverdue(task) ? "date-overdue" : ""}`}>
            <CalendarDays size={14} />
            {task.dueDate ? formatDate(task.dueDate) : "No due date"}
            {isOverdue(task) && " · Overdue"}
          </span>
        </div>
      </div>

      <div className="task-actions">
        <button
          className="icon-button"
          onClick={() => onEdit(task)}
          aria-label="Edit task"
          title="Edit task"
        >
          <Pencil size={17} />
        </button>
        <button
          className="icon-button delete-action"
          onClick={() => onDelete(task)}
          aria-label="Delete task"
          title="Delete task"
        >
          <Trash2 size={17} />
        </button>
      </div>
    </div>
  );
}

export default App;
