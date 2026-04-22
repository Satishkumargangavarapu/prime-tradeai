import "./style.css";

type Role = "USER" | "ADMIN";
type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";

type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
};

type Task = {
  id: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  dueDate?: string | null;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  owner?: {
    id: string;
    name: string;
    email: string;
  };
};

type TaskDraft = {
  title: string;
  description: string;
  status: TaskStatus;
  dueDate: string;
};

type TaskListResponse = {
  data: Task[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

type AdminUser = User & {
  _count: {
    tasks: number;
  };
};

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api/v1";
const DOCS_URL = import.meta.env.VITE_API_DOCS_URL ?? "http://localhost:4000/api/docs";
const STORAGE_KEY = "tradeai-demo-token";

const appRoot = document.querySelector<HTMLDivElement>("#app");

if (!appRoot) {
  throw new Error("App root not found");
}

const emptyTaskDraft = (): TaskDraft => ({
  title: "",
  description: "",
  status: "TODO",
  dueDate: "",
});

const state = {
  token: sessionStorage.getItem(STORAGE_KEY),
  user: null as User | null,
  tasks: [] as Task[],
  taskMeta: {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  },
  filters: {
    search: "",
    status: "",
  },
  taskDraft: emptyTaskDraft(),
  editingTaskId: null as string | null,
  adminUsers: [] as AdminUser[],
  adminUsersLoaded: false,
  flash: null as { type: "success" | "error"; message: string } | null,
  loading: false,
};

const setFlash = (type: "success" | "error", message: string) => {
  state.flash = { type, message };
  render();
};

const setToken = (token: string | null) => {
  state.token = token;

  if (token) {
    sessionStorage.setItem(STORAGE_KEY, token);
  } else {
    sessionStorage.removeItem(STORAGE_KEY);
  }
};

const toSentenceCase = (value: string) =>
  value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

const formatDate = (value?: string | null) => {
  if (!value) {
    return "No due date";
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
  }).format(new Date(value));
};

const formatInputDate = (value?: string | null) => {
  if (!value) {
    return "";
  }

  return new Date(value).toISOString().slice(0, 10);
};

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const request = async <T>(path: string, init: RequestInit = {}) => {
  const headers = new Headers(init.headers);

  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }

  if (state.token) {
    headers.set("Authorization", `Bearer ${state.token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  const payload = await response
    .json()
    .catch(() => ({ message: response.statusText || "Request failed" }));

  if (!response.ok) {
    const details = Array.isArray(payload.details) ? `: ${payload.details.join(", ")}` : "";
    throw new Error(`${payload.message ?? "Request failed"}${details}`);
  }

  return payload as T;
};

const renderFlash = () => {
  if (!state.flash) {
    return "";
  }

  return `
    <div class="flash flash--${state.flash.type}">
      <span>${escapeHtml(state.flash.message)}</span>
      <button type="button" id="dismiss-flash" class="ghost-button">Dismiss</button>
    </div>
  `;
};

const renderTaskCards = () => {
  if (!state.tasks.length) {
    return `
      <div class="empty-state">
        <p>No tasks yet.</p>
        <span>Create your first task to test the protected CRUD APIs.</span>
      </div>
    `;
  }

  return state.tasks
    .map(
      (task) => `
        <article class="task-card">
          <div class="task-card__header">
            <div>
              <p class="eyebrow">${escapeHtml(toSentenceCase(task.status))}</p>
              <h3>${escapeHtml(task.title)}</h3>
            </div>
            <span class="status-chip status-chip--${task.status.toLowerCase()}">${escapeHtml(
              toSentenceCase(task.status),
            )}</span>
          </div>
          <p class="task-description">${escapeHtml(task.description || "No description added.")}</p>
          <div class="task-meta">
            <span>Due: ${escapeHtml(formatDate(task.dueDate))}</span>
            <span>Updated: ${escapeHtml(formatDate(task.updatedAt))}</span>
            ${
              state.user?.role === "ADMIN" && task.owner
                ? `<span>Owner: ${escapeHtml(task.owner.name)} (${escapeHtml(task.owner.email)})</span>`
                : ""
            }
          </div>
          <div class="task-actions">
            <button type="button" class="secondary-button" data-action="edit-task" data-task-id="${task.id}">
              Edit
            </button>
            <button type="button" class="danger-button" data-action="delete-task" data-task-id="${task.id}">
              Delete
            </button>
          </div>
        </article>
      `,
    )
    .join("");
};

const renderAdminUsers = () => {
  if (!state.user || state.user.role !== "ADMIN") {
    return "";
  }

  if (!state.adminUsersLoaded) {
    return `
      <div class="admin-panel">
        <div class="section-title-row">
          <div>
            <p class="eyebrow">Admin Endpoint</p>
            <h3>User Directory</h3>
          </div>
          <button type="button" id="load-admin-users" class="secondary-button">Load Users</button>
        </div>
        <p class="muted">This hits the admin-only <code>/api/v1/admin/users</code> endpoint.</p>
      </div>
    `;
  }

  return `
    <div class="admin-panel">
      <div class="section-title-row">
        <div>
          <p class="eyebrow">Admin Endpoint</p>
          <h3>User Directory</h3>
        </div>
        <button type="button" id="refresh-admin-users" class="secondary-button">Refresh</button>
      </div>
      <div class="user-list">
        ${state.adminUsers
          .map(
            (user) => `
              <div class="user-row">
                <div>
                  <strong>${escapeHtml(user.name)}</strong>
                  <span>${escapeHtml(user.email)}</span>
                </div>
                <div>
                  <span>${escapeHtml(user.role)}</span>
                  <span>${user._count.tasks} tasks</span>
                </div>
              </div>
            `,
          )
          .join("")}
      </div>
    </div>
  `;
};

const render = () => {
  appRoot.innerHTML = `
    <div class="shell">
      <section class="hero-panel">
        <div class="hero-copy">
          <p class="eyebrow">Backend Developer Intern Assignment</p>
          <h1>Secure task APIs with JWT auth, RBAC, and a live frontend demo.</h1>
          <p class="hero-text">
            This UI is a thin client over the REST API. Use it to register, log in, call protected endpoints,
            and verify task CRUD end-to-end.
          </p>
          <div class="hero-actions">
            <a class="primary-link" href="${DOCS_URL}" target="_blank" rel="noreferrer">Open Swagger Docs</a>
            <span class="subtle-note">API base: ${escapeHtml(API_BASE)}</span>
          </div>
        </div>
        <div class="hero-stat-grid">
          <div class="stat-card">
            <span>Authentication</span>
            <strong>JWT + bcrypt</strong>
          </div>
          <div class="stat-card">
            <span>Authorization</span>
            <strong>User / Admin RBAC</strong>
          </div>
          <div class="stat-card">
            <span>Entity</span>
            <strong>Tasks CRUD</strong>
          </div>
          <div class="stat-card">
            <span>Versioning</span>
            <strong>/api/v1</strong>
          </div>
        </div>
      </section>

      ${renderFlash()}

      <section class="workspace-grid">
        <aside class="panel auth-panel">
          <div class="section-title-row">
            <div>
              <p class="eyebrow">Public APIs</p>
              <h2>Register or Log In</h2>
            </div>
            ${state.user ? '<span class="badge badge--success">Authenticated</span>' : '<span class="badge">Guest</span>'}
          </div>

          <form id="register-form" class="stack-form">
            <h3>Create account</h3>
            <label>
              <span>Name</span>
              <input name="name" type="text" placeholder="Aarav Patel" required />
            </label>
            <label>
              <span>Email</span>
              <input name="email" type="email" placeholder="aarav@example.com" required />
            </label>
            <label>
              <span>Password</span>
              <input name="password" type="password" placeholder="StrongPass@123" required />
            </label>
            <button type="submit" class="primary-button">Register</button>
          </form>

          <form id="login-form" class="stack-form">
            <h3>Log in</h3>
            <label>
              <span>Email</span>
              <input name="email" type="email" placeholder="admin@tradeai.dev" required />
            </label>
            <label>
              <span>Password</span>
              <input name="password" type="password" placeholder="Admin@12345" required />
            </label>
            <button type="submit" class="secondary-button">Log In</button>
          </form>

          <div class="auth-note">
            <p>Demo tip</p>
            <span>The backend seeds an admin user with the default credentials shown above.</span>
          </div>
        </aside>

        <main class="panel dashboard-panel">
          <div class="section-title-row">
            <div>
              <p class="eyebrow">Protected APIs</p>
              <h2>Dashboard</h2>
            </div>
            ${
              state.user
                ? `<div class="toolbar">
                    <button type="button" id="refresh-profile" class="ghost-button">Refresh Profile</button>
                    <button type="button" id="logout-button" class="danger-button">Log Out</button>
                  </div>`
                : ""
            }
          </div>

          ${
            state.user
              ? `
                <section class="profile-banner">
                  <div>
                    <span class="eyebrow">Signed in as</span>
                    <h3>${escapeHtml(state.user.name)}</h3>
                    <p>${escapeHtml(state.user.email)}</p>
                  </div>
                  <div class="profile-meta">
                    <span class="badge">${escapeHtml(state.user.role)}</span>
                    <span>${escapeHtml(formatDate(state.user.createdAt))}</span>
                  </div>
                </section>

                <section class="filter-bar">
                  <form id="filter-form" class="inline-form">
                    <label>
                      <span>Search</span>
                      <input name="search" type="text" placeholder="Search by title or description" value="${escapeHtml(state.filters.search)}" />
                    </label>
                    <label>
                      <span>Status</span>
                      <select name="status">
                        <option value="">All</option>
                        <option value="TODO" ${state.filters.status === "TODO" ? "selected" : ""}>Todo</option>
                        <option value="IN_PROGRESS" ${state.filters.status === "IN_PROGRESS" ? "selected" : ""}>In Progress</option>
                        <option value="DONE" ${state.filters.status === "DONE" ? "selected" : ""}>Done</option>
                      </select>
                    </label>
                    <button type="submit" class="secondary-button">Apply</button>
                    <button type="button" id="clear-filters" class="ghost-button">Reset</button>
                  </form>
                </section>

                <section class="task-layout">
                  <div class="task-editor panel panel--inner">
                    <div class="section-title-row">
                      <div>
                        <p class="eyebrow">Task Mutation</p>
                        <h3>${state.editingTaskId ? "Edit task" : "Create task"}</h3>
                      </div>
                      ${
                        state.editingTaskId
                          ? '<button type="button" id="cancel-edit" class="ghost-button">Cancel</button>'
                          : ""
                      }
                    </div>
                    <form id="task-form" class="stack-form">
                      <label>
                        <span>Title</span>
                        <input name="title" type="text" placeholder="Ship backend assignment" value="${escapeHtml(state.taskDraft.title)}" required />
                      </label>
                      <label>
                        <span>Description</span>
                        <textarea name="description" rows="4" placeholder="Describe the task">${escapeHtml(state.taskDraft.description)}</textarea>
                      </label>
                      <div class="split-fields">
                        <label>
                          <span>Status</span>
                          <select name="status">
                            <option value="TODO" ${state.taskDraft.status === "TODO" ? "selected" : ""}>Todo</option>
                            <option value="IN_PROGRESS" ${state.taskDraft.status === "IN_PROGRESS" ? "selected" : ""}>In Progress</option>
                            <option value="DONE" ${state.taskDraft.status === "DONE" ? "selected" : ""}>Done</option>
                          </select>
                        </label>
                        <label>
                          <span>Due date</span>
                          <input name="dueDate" type="date" value="${escapeHtml(state.taskDraft.dueDate)}" />
                        </label>
                      </div>
                      <button type="submit" class="primary-button">
                        ${state.editingTaskId ? "Update Task" : "Create Task"}
                      </button>
                    </form>
                  </div>

                  <div class="task-list panel panel--inner">
                    <div class="section-title-row">
                      <div>
                        <p class="eyebrow">Task Collection</p>
                        <h3>${state.taskMeta.total} total tasks</h3>
                      </div>
                      <span class="badge">Page ${state.taskMeta.page} / ${state.taskMeta.totalPages}</span>
                    </div>
                    <div class="task-list__items">${renderTaskCards()}</div>
                    <div class="pagination-row">
                      <button type="button" id="previous-page" class="ghost-button" ${
                        state.taskMeta.page <= 1 ? "disabled" : ""
                      }>Previous</button>
                      <button type="button" id="next-page" class="ghost-button" ${
                        state.taskMeta.page >= state.taskMeta.totalPages ? "disabled" : ""
                      }>Next</button>
                    </div>
                  </div>
                </section>
                ${renderAdminUsers()}
              `
              : `
                <div class="empty-state empty-state--large">
                  <p>Authenticate to unlock the dashboard.</p>
                  <span>Your JWT is sent as a Bearer token for every protected request from this page.</span>
                </div>
              `
          }
        </main>
      </section>
    </div>
  `;

  bindEvents();
};

const collectFormData = (form: HTMLFormElement) =>
  Object.fromEntries(new FormData(form).entries());

const populateTaskDraft = (task: Task) => {
  state.editingTaskId = task.id;
  state.taskDraft = {
    title: task.title,
    description: task.description ?? "",
    status: task.status,
    dueDate: formatInputDate(task.dueDate),
  };
  render();
};

const resetTaskDraft = () => {
  state.editingTaskId = null;
  state.taskDraft = emptyTaskDraft();
};

const loadProfile = async () => {
  state.user = await request<User>("/auth/me");
};

const loadTasks = async (page = state.taskMeta.page) => {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(state.taskMeta.limit),
  });

  if (state.filters.search) {
    query.set("search", state.filters.search);
  }

  if (state.filters.status) {
    query.set("status", state.filters.status);
  }

  const result = await request<TaskListResponse>(`/tasks?${query.toString()}`);
  state.tasks = result.data;
  state.taskMeta = result.meta;
};

const loadAdminUsers = async () => {
  state.adminUsers = await request<AdminUser[]>("/admin/users");
  state.adminUsersLoaded = true;
};

const withLoading = async (action: () => Promise<void>) => {
  state.loading = true;

  try {
    await action();
  } finally {
    state.loading = false;
  }
};

const bindEvents = () => {
  document.querySelector<HTMLButtonElement>("#dismiss-flash")?.addEventListener("click", () => {
    state.flash = null;
    render();
  });

  document.querySelector<HTMLFormElement>("#register-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const payload = collectFormData(form);

    await withLoading(async () => {
      try {
        const response = await request<{ token: string; user: User; message: string }>("/auth/register", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setToken(response.token);
        state.user = response.user;
        await loadTasks(1);
        form.reset();
        setFlash("success", response.message);
      } catch (error) {
        setFlash("error", error instanceof Error ? error.message : "Registration failed");
      }
    });
  });

  document.querySelector<HTMLFormElement>("#login-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const payload = collectFormData(form);

    await withLoading(async () => {
      try {
        const response = await request<{ token: string; user: User; message: string }>("/auth/login", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setToken(response.token);
        state.user = response.user;
        await loadTasks(1);
        form.reset();
        setFlash("success", response.message);
      } catch (error) {
        setFlash("error", error instanceof Error ? error.message : "Login failed");
      }
    });
  });

  document.querySelector<HTMLButtonElement>("#logout-button")?.addEventListener("click", () => {
    setToken(null);
    state.user = null;
    state.tasks = [];
    state.adminUsers = [];
    state.adminUsersLoaded = false;
    state.taskMeta = { page: 1, limit: 10, total: 0, totalPages: 1 };
    resetTaskDraft();
    setFlash("success", "Logged out successfully");
  });

  document.querySelector<HTMLButtonElement>("#refresh-profile")?.addEventListener("click", async () => {
    await withLoading(async () => {
      try {
        await loadProfile();
        setFlash("success", "Profile refreshed");
      } catch (error) {
        setFlash("error", error instanceof Error ? error.message : "Unable to load profile");
      }
    });
  });

  document.querySelector<HTMLFormElement>("#filter-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget as HTMLFormElement);
    state.filters.search = String(formData.get("search") ?? "").trim();
    state.filters.status = String(formData.get("status") ?? "").trim();

    await withLoading(async () => {
      try {
        await loadTasks(1);
        setFlash("success", "Filters applied");
      } catch (error) {
        setFlash("error", error instanceof Error ? error.message : "Unable to load tasks");
      }
    });
  });

  document.querySelector<HTMLButtonElement>("#clear-filters")?.addEventListener("click", async () => {
    state.filters.search = "";
    state.filters.status = "";

    await withLoading(async () => {
      try {
        await loadTasks(1);
        setFlash("success", "Filters reset");
      } catch (error) {
        setFlash("error", error instanceof Error ? error.message : "Unable to reset filters");
      }
    });
  });

  document.querySelector<HTMLFormElement>("#task-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const payload = collectFormData(form);

    await withLoading(async () => {
      try {
        const response = await request<{ message?: string }>(
          state.editingTaskId ? `/tasks/${state.editingTaskId}` : "/tasks",
          {
            method: state.editingTaskId ? "PATCH" : "POST",
            body: JSON.stringify(payload),
          },
        );

        resetTaskDraft();
        form.reset();
        await loadTasks(state.taskMeta.page);
        setFlash("success", response.message ?? "Task saved successfully");
      } catch (error) {
        setFlash("error", error instanceof Error ? error.message : "Unable to save task");
      }
    });
  });

  document.querySelector<HTMLButtonElement>("#cancel-edit")?.addEventListener("click", () => {
    resetTaskDraft();
    render();
  });

  document.querySelectorAll<HTMLButtonElement>("[data-action='edit-task']").forEach((button) => {
    button.addEventListener("click", () => {
      const task = state.tasks.find((item) => item.id === button.dataset.taskId);
      if (task) {
        populateTaskDraft(task);
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-action='delete-task']").forEach((button) => {
    button.addEventListener("click", async () => {
      if (!window.confirm("Delete this task?")) {
        return;
      }

      await withLoading(async () => {
        try {
          await request<{ message: string }>(`/tasks/${button.dataset.taskId}`, {
            method: "DELETE",
          });
          await loadTasks(state.taskMeta.page);
          setFlash("success", "Task deleted successfully");
        } catch (error) {
          setFlash("error", error instanceof Error ? error.message : "Unable to delete task");
        }
      });
    });
  });

  document.querySelector<HTMLButtonElement>("#previous-page")?.addEventListener("click", async () => {
    await withLoading(async () => {
      try {
        await loadTasks(state.taskMeta.page - 1);
        render();
      } catch (error) {
        setFlash("error", error instanceof Error ? error.message : "Unable to load previous page");
      }
    });
  });

  document.querySelector<HTMLButtonElement>("#next-page")?.addEventListener("click", async () => {
    await withLoading(async () => {
      try {
        await loadTasks(state.taskMeta.page + 1);
        render();
      } catch (error) {
        setFlash("error", error instanceof Error ? error.message : "Unable to load next page");
      }
    });
  });

  document.querySelector<HTMLButtonElement>("#load-admin-users")?.addEventListener("click", async () => {
    await withLoading(async () => {
      try {
        await loadAdminUsers();
        setFlash("success", "Admin users loaded");
      } catch (error) {
        setFlash("error", error instanceof Error ? error.message : "Unable to load admin users");
      }
    });
  });

  document.querySelector<HTMLButtonElement>("#refresh-admin-users")?.addEventListener("click", async () => {
    await withLoading(async () => {
      try {
        await loadAdminUsers();
        setFlash("success", "Admin users refreshed");
      } catch (error) {
        setFlash("error", error instanceof Error ? error.message : "Unable to refresh admin users");
      }
    });
  });
};

const bootstrap = async () => {
  render();

  if (!state.token) {
    return;
  }

  try {
    await loadProfile();
    await loadTasks(1);
    render();
  } catch {
    setToken(null);
    state.user = null;
    render();
  }
};

void bootstrap();
