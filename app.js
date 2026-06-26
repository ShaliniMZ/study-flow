/* ============================================
   STUDYFLOW — App Logic
   ============================================ */

// ===== STATE =====
let users = JSON.parse(localStorage.getItem('sf_users') || '[]');
let currentUser = JSON.parse(localStorage.getItem('sf_current') || 'null');
let tasks = [];
let activeFilter = 'all';
let activePriority = 'all';
let deleteTargetId = null;
let searchQuery = '';

// ===== INIT =====
window.addEventListener('DOMContentLoaded', () => {
  const saved = localStorage.getItem('sf_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeUI(saved);
  if (currentUser) showApp();
  else showAuth();
  setMinDate();
});

function setMinDate() {
  const today = new Date().toISOString().split('T')[0];
  const el = document.getElementById('task-due');
  if (el) el.setAttribute('min', today);
}

// ===== AUTH =====
function showAuth() {
  document.getElementById('auth-screen').classList.remove('hidden');
  document.getElementById('app-screen').classList.add('hidden');
}

function showApp() {
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app-screen').classList.remove('hidden');
  tasks = JSON.parse(localStorage.getItem('sf_tasks_' + currentUser.email) || '[]');
  updateUserUI();
  renderAll();
}

function switchTab(tab) {
  const indicator = document.getElementById('tab-indicator');
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-signup').classList.toggle('active', tab === 'signup');
  indicator.classList.toggle('right', tab === 'signup');
  loginForm.classList.toggle('hidden', tab !== 'login');
  signupForm.classList.toggle('hidden', tab !== 'signup');
  clearErrors();
}

function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const pass = document.getElementById('login-password').value;
  const user = users.find(u => u.email === email && u.password === pass);
  if (!user) return showError('login-error', 'Invalid email or password.');
  currentUser = user;
  localStorage.setItem('sf_current', JSON.stringify(user));
  showApp();
}

function handleSignup(e) {
  e.preventDefault();
  const name = document.getElementById('signup-name').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const pass = document.getElementById('signup-password').value;
  if (users.find(u => u.email === email)) return showError('signup-error', 'Account already exists with this email.');
  const user = { name, email, password: pass };
  users.push(user);
  localStorage.setItem('sf_users', JSON.stringify(users));
  currentUser = user;
  localStorage.setItem('sf_current', JSON.stringify(user));
  showApp();
}

function handleLogout() {
  currentUser = null;
  localStorage.removeItem('sf_current');
  showAuth();
  switchTab('login');
}

function showError(id, msg) {
  const el = document.getElementById(id);
  el.textContent = msg;
  el.classList.remove('hidden');
}

function clearErrors() {
  ['login-error','signup-error'].forEach(id => {
    const el = document.getElementById(id);
    el.classList.add('hidden');
    el.textContent = '';
  });
}

function togglePassword(id, btn) {
  const input = document.getElementById(id);
  input.type = input.type === 'password' ? 'text' : 'password';
  btn.style.opacity = input.type === 'text' ? '1' : '0.5';
}

// ===== USER UI =====
function updateUserUI() {
  const name = currentUser.name || 'User';
  const initial = name.charAt(0).toUpperCase();
  document.getElementById('user-name-display').textContent = name;
  document.getElementById('user-email-display').textContent = currentUser.email;
  document.getElementById('user-avatar-sidebar').textContent = initial;
  document.getElementById('user-avatar-topbar').textContent = initial;
}

// ===== TASKS CRUD =====
function saveTasks() {
  localStorage.setItem('sf_tasks_' + currentUser.email, JSON.stringify(tasks));
}

function openTaskModal(id = null) {
  const form = document.getElementById('task-form');
  form.reset();
  document.getElementById('desc-count').textContent = '0 / 300';
  document.getElementById('task-id').value = '';
  document.getElementById('modal-title').textContent = 'Add New Task';
  document.getElementById('submit-label').textContent = 'Add Task';
  setMinDate();

  if (id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    document.getElementById('task-id').value = task.id;
    document.getElementById('task-title').value = task.title;
    document.getElementById('task-desc').value = task.desc || '';
    document.getElementById('task-due').value = task.due;
    document.getElementById('task-priority').value = task.priority;
    document.getElementById('task-subject').value = task.subject || '';
    document.getElementById('desc-count').textContent = (task.desc || '').length + ' / 300';
    document.getElementById('modal-title').textContent = 'Edit Task';
    document.getElementById('submit-label').textContent = 'Save Changes';
  }

  document.getElementById('task-modal').classList.remove('hidden');
  setTimeout(() => document.getElementById('task-title').focus(), 100);

  // Char counter
  document.getElementById('task-desc').oninput = function () {
    document.getElementById('desc-count').textContent = this.value.length + ' / 300';
  };
}

function closeTaskModal() {
  document.getElementById('task-modal').classList.add('hidden');
}

function handleModalOverlayClick(e) {
  if (e.target === document.getElementById('task-modal')) closeTaskModal();
}

function handleTaskSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('task-id').value;
  const title = document.getElementById('task-title').value.trim();
  const desc = document.getElementById('task-desc').value.trim();
  const due = document.getElementById('task-due').value;
  const priority = document.getElementById('task-priority').value;
  const subject = document.getElementById('task-subject').value.trim();

  if (id) {
    const idx = tasks.findIndex(t => t.id === id);
    tasks[idx] = { ...tasks[idx], title, desc, due, priority, subject };
    showToast('Task updated!', 'success');
  } else {
    tasks.push({ id: Date.now().toString(), title, desc, due, priority, subject, completed: false, createdAt: new Date().toISOString() });
    showToast('Task added!', 'success');
  }

  saveTasks();
  closeTaskModal();
  renderAll();
}

function toggleComplete(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.completed = !task.completed;
  saveTasks();
  renderAll();
  showToast(task.completed ? 'Task completed! 🎉' : 'Task marked incomplete', task.completed ? 'success' : 'error');
}

function openDeleteModal(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  deleteTargetId = id;
  document.getElementById('delete-task-name').textContent = `Delete "${task.title}"? This cannot be undone.`;
  document.getElementById('delete-modal').classList.remove('hidden');
}

function closeDeleteModal() {
  deleteTargetId = null;
  document.getElementById('delete-modal').classList.add('hidden');
}

function handleDeleteOverlayClick(e) {
  if (e.target === document.getElementById('delete-modal')) closeDeleteModal();
}

function confirmDelete() {
  tasks = tasks.filter(t => t.id !== deleteTargetId);
  saveTasks();
  closeDeleteModal();
  renderAll();
  showToast('Task deleted.', 'error');
}

// ===== FILTERS & SORT =====
function filterTasks(filter, btn) {
  activeFilter = filter;
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  btn.classList.add('active');
  const titles = { all: 'All Tasks', today: 'Due Today', upcoming: 'Upcoming', completed: 'Completed' };
  const subs = { all: 'Stay organized, stay ahead', today: 'Tasks due today', upcoming: 'Tasks in the next 7 days', completed: 'Your finished tasks' };
  document.getElementById('page-title').textContent = titles[filter];
  document.getElementById('page-subtitle').textContent = subs[filter];
  renderAll();
  closeSidebar();
}

function setPriorityFilter(priority, btn) {
  activePriority = priority;
  document.querySelectorAll('.priority-pill').forEach(el => el.classList.remove('active'));
  btn.classList.add('active');
  renderAll();
}

function sortTasks() { renderAll(); }

function searchTasks() {
  searchQuery = document.getElementById('search-input').value.toLowerCase();
  renderAll();
}

function getFilteredTasks() {
  const today = new Date().toISOString().split('T')[0];
  const in7 = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];

  let result = tasks.filter(t => {
    if (searchQuery) {
      const q = searchQuery;
      if (!t.title.toLowerCase().includes(q) && !(t.desc || '').toLowerCase().includes(q) && !(t.subject || '').toLowerCase().includes(q)) return false;
    }
    if (activePriority !== 'all' && t.priority !== activePriority) return false;
    if (activeFilter === 'today') return t.due === today && !t.completed;
    if (activeFilter === 'upcoming') return t.due > today && t.due <= in7 && !t.completed;
    if (activeFilter === 'completed') return t.completed;
    return true;
  });

  const sortVal = document.getElementById('sort-select')?.value || 'dueDate';
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  result.sort((a, b) => {
    if (sortVal === 'priority') return (priorityOrder[a.priority] ?? 3) - (priorityOrder[b.priority] ?? 3);
    if (sortVal === 'title') return a.title.localeCompare(b.title);
    if (sortVal === 'created') return new Date(b.createdAt) - new Date(a.createdAt);
    return new Date(a.due) - new Date(b.due);
  });

  return result;
}

// ===== RENDER =====
function renderAll() {
  renderStats();
  renderTasks();
  updateBadges();
}

function renderStats() {
  const today = new Date().toISOString().split('T')[0];
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const dueToday = tasks.filter(t => t.due === today && !t.completed).length;
  const overdue = tasks.filter(t => t.due < today && !t.completed).length;
  const pct = total ? Math.round((completed / total) * 100) : 0;

  document.getElementById('stat-total').textContent = total;
  document.getElementById('stat-completed').textContent = completed;
  document.getElementById('stat-due-today').textContent = dueToday;
  document.getElementById('stat-overdue').textContent = overdue;
  document.getElementById('progress-pct').textContent = pct + '%';
  document.getElementById('progress-bar-fill').style.width = pct + '%';
}

function updateBadges() {
  const today = new Date().toISOString().split('T')[0];
  const in7 = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
  document.getElementById('badge-all').textContent = tasks.filter(t => !t.completed).length;
  document.getElementById('badge-today').textContent = tasks.filter(t => t.due === today && !t.completed).length;
  document.getElementById('badge-upcoming').textContent = tasks.filter(t => t.due > today && t.due <= in7 && !t.completed).length;
  document.getElementById('badge-completed').textContent = tasks.filter(t => t.completed).length;
}

function getDueDateLabel(due) {
  const today = new Date().toISOString().split('T')[0];
  if (due < today) return { label: '⚠ Overdue', cls: 'overdue' };
  if (due === today) return { label: '📅 Today', cls: 'today' };
  const diff = Math.ceil((new Date(due) - new Date(today)) / 86400000);
  if (diff === 1) return { label: '📅 Tomorrow', cls: '' };
  return { label: '📅 ' + new Date(due + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), cls: '' };
}

function renderTasks() {
  const list = document.getElementById('tasks-list');
  const empty = document.getElementById('empty-state');
  const filtered = getFilteredTasks();

  document.getElementById('tasks-count').textContent = filtered.length + (filtered.length === 1 ? ' task' : ' tasks');

  if (!filtered.length) {
    list.innerHTML = '';
    empty.classList.remove('hidden');
    const isEmpty = tasks.length === 0;
    document.getElementById('empty-title').textContent = isEmpty ? 'No tasks yet!' : 'Nothing here!';
    document.getElementById('empty-sub').innerHTML = isEmpty ? 'Click <strong>Add Task</strong> to get started.' : 'No tasks match your current filter.';
    return;
  }

  empty.classList.add('hidden');
  const today = new Date().toISOString().split('T')[0];

  list.innerHTML = filtered.map(task => {
    const due = getDueDateLabel(task.due);
    const isOverdue = task.due < today && !task.completed;
    return `
    <div class="task-card ${task.priority} ${task.completed ? 'completed' : ''} ${isOverdue ? 'overdue' : ''}" id="task-${task.id}">
      <button class="task-check ${task.completed ? 'checked' : ''}" onclick="toggleComplete('${task.id}')" title="${task.completed ? 'Mark incomplete' : 'Mark complete'}">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5"><polyline points="20 6 9 17 4 12"/></svg>
      </button>
      <div class="task-body">
        <div class="task-title">${escHtml(task.title)}</div>
        ${task.desc ? `<div class="task-desc">${escHtml(task.desc)}</div>` : ''}
        <div class="task-meta">
          <span class="task-tag tag-priority ${task.priority}">${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}</span>
          <span class="task-tag tag-due ${due.cls}">${due.label}</span>
          ${task.subject ? `<span class="task-tag tag-subject">📚 ${escHtml(task.subject)}</span>` : ''}
        </div>
      </div>
      <div class="task-actions">
        <button class="task-btn edit" onclick="openTaskModal('${task.id}')" title="Edit task">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
        </button>
        <button class="task-btn del" onclick="openDeleteModal('${task.id}')" title="Delete task">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="m19 6-.867 12.142A2 2 0 0 1 16.138 20H7.862a2 2 0 0 1-1.995-1.858L5 6"/><path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
        </button>
      </div>
    </div>`;
  }).join('');
}

// ===== THEME =====
function toggleTheme() {
  const curr = document.documentElement.getAttribute('data-theme');
  const next = curr === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('sf_theme', next);
  updateThemeUI(next);
}

function updateThemeUI(theme) {
  const moon = document.getElementById('theme-icon-moon');
  const sun  = document.getElementById('theme-icon-sun');
  const lbl  = document.getElementById('theme-label');
  if (!moon) return;
  if (theme === 'dark') {
    moon.classList.remove('hidden');
    sun.classList.add('hidden');
    lbl.textContent = 'Light Mode';
  } else {
    moon.classList.add('hidden');
    sun.classList.remove('hidden');
    lbl.textContent = 'Dark Mode';
  }
}

// ===== SIDEBAR MOBILE =====
function openSidebar() {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebar-overlay').classList.remove('hidden');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-overlay').classList.add('hidden');
}

// ===== TOAST =====
let toastTimer = null;
function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  const icon  = document.getElementById('toast-icon');
  document.getElementById('toast-message').textContent = msg;
  toast.className = 'toast ' + type;

  if (type === 'success') {
    icon.innerHTML = `<path d="m9 11 3 3 8-8"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>`;
  } else {
    icon.innerHTML = `<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>`;
  }

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.add('closing');
    setTimeout(() => toast.className = 'toast hidden', 280);
  }, 2800);
}

// ===== HELPERS =====
function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
