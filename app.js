// --- State & Storage ---
let tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
let editingTaskId = null;

// --- DOM Elements ---
const groupedTasks = document.getElementById('groupedTasks');
const modalOverlay = document.getElementById('modalOverlay');
const taskForm = document.getElementById('taskForm');
const themeToggle = document.getElementById('themeToggle');
const cancelModal = document.getElementById('cancelModal');
const modalTitle = document.getElementById('modalTitle');
const quickAddForm = document.getElementById('quickAddForm');
const quickAddInput = document.getElementById('quickAddInput');

// --- Theme Management ---
function setTheme(theme) {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('theme', theme);
    themeToggle.innerHTML = theme === 'dark' ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
}
const userTheme = localStorage.getItem('theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
setTheme(userTheme);
themeToggle.addEventListener('click', () => {
    const newTheme = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
    setTheme(newTheme);
});

// --- Modal Functions ---
function openModal(editTask = null) {
    modalOverlay.classList.add('active');
    modalOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    taskForm.reset();
    editingTaskId = null;
    modalTitle.textContent = editTask ? 'Edit Task' : 'Add Task';
    if (editTask) {
        editingTaskId = editTask.id;
        taskForm.title.value = editTask.title;
        taskForm.description.value = editTask.description || '';
        taskForm.dueDate.value = editTask.dueDate || '';
        taskForm.tags.value = (editTask.tags || []).join(', ');
    }
    setTimeout(() => taskForm.title.focus(), 100);
}
function closeModal() {
    modalOverlay.classList.remove('active');
    modalOverlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    editingTaskId = null;
}
modalOverlay.addEventListener('mousedown', e => {
    if (e.target === modalOverlay) closeModal();
});
cancelModal.addEventListener('click', closeModal);
document.addEventListener('keydown', e => {
    if (modalOverlay.classList.contains('active') && e.key === 'Escape') closeModal();
});

// --- CRUD Logic ---
function renderTasks() {
    groupedTasks.innerHTML = '';
    if (tasks.length === 0) {
        groupedTasks.innerHTML = `<div class="empty-state"><div class="empty-icon"><i class='fas fa-clipboard-list'></i></div><h2>No Tasks</h2><p>Click "+ Add Task" to get started!</p></div>`;
        return;
    }
    // Group tasks by date (YYYY-MM-DD)
    const groups = {};
    tasks.forEach(task => {
        let dateKey = task.dueDate ? task.dueDate.slice(0, 10) : 'No Date';
        if (!groups[dateKey]) groups[dateKey] = [];
        groups[dateKey].push(task);
    });
    // Sort groups by date (No Date last)
    const sortedKeys = Object.keys(groups).sort((a, b) => {
        if (a === 'No Date') return 1;
        if (b === 'No Date') return -1;
        return a.localeCompare(b);
    });
    sortedKeys.forEach(dateKey => {
        const groupDiv = document.createElement('div');
        groupDiv.className = 'task-group';
        groupDiv.innerHTML = `<div class="task-group-date">${dateKey === 'No Date' ? 'No Date' : formatGroupDate(dateKey)}</div>`;
        const listDiv = document.createElement('div');
        listDiv.className = 'task-list';
        groups[dateKey].forEach(task => {
            const el = document.createElement('div');
            el.className = 'task-item' + (task.completed ? ' completed' : '');
            el.innerHTML = `
                <div class="task-header">
                    <div style="display:flex;align-items:center;gap:0.7rem;">
                        <input type="checkbox" ${task.completed ? 'checked' : ''} aria-label="Mark complete" class="complete-checkbox">
                        <span class="task-title${task.completed ? ' completed' : ''}">${escapeHTML(task.title)}</span>
                    </div>
                    <div class="task-actions">
                        <button class="icon-btn edit-btn" title="Edit" aria-label="Edit"><i class="fas fa-edit"></i></button>
                        <button class="icon-btn delete-btn" title="Delete" aria-label="Delete"><i class="fas fa-trash"></i></button>
                    </div>
                </div>
                ${task.description ? `<div class="task-description">${escapeHTML(task.description)}</div>` : ''}
                <div class="task-meta">
                    ${task.dueDate ? `<span class="due-date ${dueDateClass(task.dueDate)}">${formatDueDate(task.dueDate)}</span>` : ''}
                    ${task.tags && task.tags.length ? `<div class="task-tags">${task.tags.map(tag => `<span class="tag">${escapeHTML(tag)}</span>`).join('')}</div>` : ''}
                </div>
            `;
            // Actions
            el.querySelector('.complete-checkbox').addEventListener('change', () => toggleComplete(task.id));
            el.querySelector('.edit-btn').addEventListener('click', () => openModal(task));
            el.querySelector('.delete-btn').addEventListener('click', () => deleteTask(task.id));
            // Animation
            el.classList.add('task-enter');
            setTimeout(() => el.classList.add('task-enter-active'), 10);
            setTimeout(() => el.classList.remove('task-enter', 'task-enter-active'), 350);
            listDiv.appendChild(el);
        });
        groupDiv.appendChild(listDiv);
        groupedTasks.appendChild(groupDiv);
    });
}
function addTask(data) {
    const task = {
        id: Date.now().toString(),
        title: data.title.trim(),
        description: data.description.trim(),
        dueDate: data.dueDate,
        tags: data.tags.split(',').map(t => t.trim()).filter(Boolean),
        completed: false,
        createdAt: new Date().toISOString()
    };
    tasks.unshift(task);
    saveTasks();
    renderTasks();
}
function updateTask(id, data) {
    const idx = tasks.findIndex(t => t.id === id);
    if (idx !== -1) {
        tasks[idx] = {
            ...tasks[idx],
            title: data.title.trim(),
            description: data.description.trim(),
            dueDate: data.dueDate,
            tags: data.tags.split(',').map(t => t.trim()).filter(Boolean)
        };
        saveTasks();
        renderTasks();
    }
}
function deleteTask(id) {
    if (confirm('Delete this task?')) {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        renderTasks();
    }
}
function toggleComplete(id) {
    const t = tasks.find(t => t.id === id);
    if (t) {
        t.completed = !t.completed;
        saveTasks();
        renderTasks();
    }
}
function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

// --- Form Handling ---
quickAddForm.addEventListener('submit', e => {
    e.preventDefault();
    const title = quickAddInput.value.trim();
    if (!title) return;
    addTask({ title, description: '', dueDate: '', tags: '' });
    quickAddInput.value = '';
});
taskForm.addEventListener('submit', e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(taskForm));
    if (!data.title.trim()) {
        taskForm.title.focus();
        return;
    }
    if (editingTaskId) {
        updateTask(editingTaskId, data);
    } else {
        addTask(data);
    }
    closeModal();
});

// --- Utilities ---
function escapeHTML(str) {
    return str.replace(/[&<>"]|'/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
}
function formatDueDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = (date - now) / (1000 * 60 * 60 * 24);
    if (diff < -1) return 'Overdue';
    if (diff < 0) return 'Today';
    if (diff < 1) return 'Tomorrow';
    if (diff < 7) return date.toLocaleDateString(undefined, { weekday: 'short' });
    return date.toLocaleDateString();
}
function dueDateClass(dateStr) {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = (date - now) / (1000 * 60 * 60 * 24);
    if (diff < 0) return '';
    if (diff < 1) return 'soon';
    return 'later';
}
function formatGroupDate(dateKey) {
    if (dateKey === 'No Date') return 'No Date';
    const d = new Date(dateKey);
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', weekday: 'short' });
}

// --- Initial Render ---
renderTasks();
