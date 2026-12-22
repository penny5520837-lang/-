// 待辦清單以原生 JavaScript 實作，並儲存在瀏覽器的 localStorage。

const STORAGE_KEY = 'todo-list-v1';
const FILTER_STORAGE_KEY = 'todo-list-filter';
const validFilters = ['all', 'active', 'completed'];

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const list = document.getElementById('todo-list');
const emptyState = document.getElementById('empty-state');
const remainingCount = document.getElementById('remaining-count');
const clearCompletedButton = document.getElementById('clear-completed');
const filters = document.getElementById('todo-filters');
const themeToggle = document.getElementById('theme-toggle');
const themeMediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

let todos = loadTodos();
let activeFilter = loadActiveFilter();
let savedTheme = localStorage.getItem('todo-list-theme');
let hasManualTheme = savedTheme === 'light' || savedTheme === 'dark';
let currentTheme = hasManualTheme
  ? savedTheme
  : themeMediaQuery.matches ? 'dark' : 'light';

// 從 localStorage 載入格式正確的待辦事項。
function loadTodos() {
  try {
    const savedTodos = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(savedTodos)) return [];

    return savedTodos.filter((todo) =>
      todo &&
      typeof todo.id === 'string' &&
      typeof todo.text === 'string' &&
      typeof todo.completed === 'boolean'
    );
  } catch (error) {
    console.warn('載入待辦清單失敗，將以空清單開始。', error);
    return [];
  }
}

// 將目前的待辦清單儲存至 localStorage。
function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

// 從 localStorage 載入篩選條件；無效值或讀取失敗時回退為全部。
function loadActiveFilter() {
  try {
    const savedFilter = localStorage.getItem(FILTER_STORAGE_KEY);
    return validFilters.includes(savedFilter) ? savedFilter : 'all';
  } catch (error) {
    console.warn('載入篩選條件失敗，將顯示全部待辦事項。', error);
    return 'all';
  }
}

// 儲存目前選擇的篩選條件。
function saveActiveFilter() {
  localStorage.setItem(FILTER_STORAGE_KEY, activeFilter);
}

// 更新篩選按鈕的選中狀態。
function updateFilterButtons() {
  filters.querySelectorAll('[data-filter]').forEach((filterButton) => {
    const isActive = filterButton.dataset.filter === activeFilter;
    filterButton.classList.toggle('active', isActive);
    filterButton.setAttribute('aria-pressed', String(isActive));
  });
}

// 依照目前資料更新清單、空狀態提示與未完成數量。
function render() {
  list.replaceChildren();

  const visibleTodos = todos.filter((todo) => {
    if (activeFilter === 'active') return !todo.completed;
    if (activeFilter === 'completed') return todo.completed;
    return true;
  });

  visibleTodos.forEach((todo) => {
    const item = document.createElement('li');
    item.className = todo.completed ? 'todo-item completed' : 'todo-item';
    item.dataset.id = todo.id;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = todo.completed;
    checkbox.setAttribute('aria-label', `標記「${todo.text}」為完成`);

    const text = document.createElement('span');
    text.className = 'todo-text';
    text.textContent = todo.text;

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'btn-delete';
    deleteButton.textContent = '刪除';
    deleteButton.setAttribute('aria-label', `刪除「${todo.text}」`);

    item.append(checkbox, text, deleteButton);
    list.append(item);
  });

  emptyState.hidden = visibleTodos.length > 0;
  if (activeFilter === 'all') {
    emptyState.textContent = '還沒有任何待辦事項,新增一個吧!';
  } else if (todos.length === 0) {
    emptyState.textContent = '目前還沒有待辦事項，新增事項後即可使用篩選。';
  } else if (visibleTodos.length === 0) {
    const filterLabel = activeFilter === 'active' ? '未完成' : '已完成';
    emptyState.textContent = `目前沒有符合「${filterLabel}」篩選的事項；事項並未刪除，只是被篩選條件隱藏。切換至「全部」即可查看。`;
  } else if (activeFilter === 'active') {
    emptyState.textContent = '沒有未完成的待辦事項。';
  } else {
    emptyState.textContent = '沒有已完成的待辦事項。';
  }

  remainingCount.textContent = `未完成:${todos.filter((todo) => !todo.completed).length} 項`;
  const completedCount = todos.filter((todo) => todo.completed).length;
  clearCompletedButton.disabled = completedCount === 0;
  clearCompletedButton.textContent = completedCount > 0
    ? `清除已完成（${completedCount}）`
    : '清除已完成';
}

// 套用深淺色主題並更新切換按鈕。
function applyTheme(theme) {
  currentTheme = theme;
  document.documentElement.dataset.theme = theme;
  const isDark = theme === 'dark';
  themeToggle.textContent = isDark ? '☀️ 淺色模式' : '🌙 深色模式';
  themeToggle.setAttribute('aria-label', isDark ? '切換淺色模式' : '切換深色模式');
}

// 使用者手動選擇後記住主題；尚未選擇時跟隨作業系統設定。
themeToggle.addEventListener('click', () => {
  const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('todo-list-theme', nextTheme);
  hasManualTheme = true;
  applyTheme(nextTheme);
});

themeMediaQuery.addEventListener('change', (event) => {
  if (!hasManualTheme) {
    applyTheme(event.matches ? 'dark' : 'light');
  }
});

filters.addEventListener('click', (event) => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;

  activeFilter = button.dataset.filter;
  saveActiveFilter();
  updateFilterButtons();
  render();
});

// 產生待辦事項識別碼。
function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const text = input.value.trim();
  if (!text) return;

  todos.push({ id: createId(), text, completed: false });
  saveTodos();
  render();
  form.reset();
  input.focus();
});

list.addEventListener('click', (event) => {
  const item = event.target.closest('.todo-item');
  if (!item) return;

  const { id } = item.dataset;
  const todo = todos.find((entry) => entry.id === id);
  if (!todo) return;

  if (event.target.matches('input[type="checkbox"]')) {
    todo.completed = event.target.checked;
  } else if (event.target.matches('.btn-delete')) {
    todos = todos.filter((entry) => entry.id !== id);
  } else {
    return;
  }

  saveTodos();
  render();
});

clearCompletedButton.addEventListener('click', () => {
  const completedCount = todos.filter((todo) => todo.completed).length;
  if (completedCount === 0) return;

  const confirmed = confirm(`確定要清除全部 ${completedCount} 筆已完成的待辦事項嗎？`);
  if (!confirmed) return;

  todos = todos.filter((todo) => !todo.completed);
  saveTodos();
  render();
});

applyTheme(currentTheme);
updateFilterButtons();
render();
