class TaskManager {
    constructor() {
        this.tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        this.currentFilter = 'all';
        this.currentCategory = null;
        this.editingTaskId = null;
        this.init();
    }

    init() {
        this.renderTasks();
        this.updateStats();
        this.setupEventListeners();
        this.loadTheme();
    }

    setupEventListeners() {
        const filterButtons = document.querySelectorAll('.filter-btn');
        filterButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                filterButtons.forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentFilter = e.target.dataset.filter;
                this.renderTasks();
            });
        });

        const categoryItems = document.querySelectorAll('.category-item');
        categoryItems.forEach(item => {
            item.addEventListener('click', (e) => {
                categoryItems.forEach(i => i.classList.remove('active'));
                e.currentTarget.classList.add('active');
                this.currentCategory = e.currentTarget.dataset.category;
                this.renderTasks();
            });
        });
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    addTask(taskData) {
        const task = {
            id: this.generateId(),
            title: taskData.title,
            description: taskData.description,
            category: taskData.category,
            priority: taskData.priority,
            deadline: taskData.deadline,
            completed: false,
            createdAt: new Date().toISOString()
        };

        this.tasks.unshift(task);
        this.saveTasks();
        this.renderTasks();
        this.updateStats();
        this.showNotification('Tarefa criada com sucesso!', 'success');
    }

    updateTask(taskId, taskData) {
        const taskIndex = this.tasks.findIndex(task => task.id === taskId);
        if (taskIndex !== -1) {
            this.tasks[taskIndex] = {
                ...this.tasks[taskIndex],
                ...taskData
            };
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            this.showNotification('Tarefa atualizada com sucesso!', 'success');
        }
    }

    deleteTask(taskId) {
        if (confirm('Tem certeza que deseja excluir esta tarefa?')) {
            this.tasks = this.tasks.filter(task => task.id !== taskId);
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            this.showNotification('Tarefa excluída com sucesso!', 'success');
        }
    }

    toggleTaskComplete(taskId) {
        const task = this.tasks.find(task => task.id === taskId);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            const message = task.completed ? 'Tarefa concluída!' : 'Tarefa reaberta!';
            this.showNotification(message, 'success');
        }
    }

    getFilteredTasks() {
        let filteredTasks = [...this.tasks];

        if (this.currentFilter !== 'all') {
            switch (this.currentFilter) {
                case 'pending':
                    filteredTasks = filteredTasks.filter(task => !task.completed);
                    break;
                case 'completed':
                    filteredTasks = filteredTasks.filter(task => task.completed);
                    break;
                case 'high':
                    filteredTasks = filteredTasks.filter(task => task.priority === 'high');
                    break;
            }
        }

        if (this.currentCategory) {
            filteredTasks = filteredTasks.filter(task => task.category === this.currentCategory);
        }

        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        if (searchTerm) {
            filteredTasks = filteredTasks.filter(task =>
                task.title.toLowerCase().includes(searchTerm) ||
                task.description.toLowerCase().includes(searchTerm)
            );
        }

        return filteredTasks;
    }

    sortTasks(tasks) {
        const sortBy = document.getElementById('sortSelect').value;
        
        return tasks.sort((a, b) => {
            switch (sortBy) {
                case 'priority':
                    const priorityOrder = { high: 3, medium: 2, low: 1 };
                    return priorityOrder[b.priority] - priorityOrder[a.priority];
                case 'deadline':
                    if (!a.deadline && !b.deadline) return 0;
                    if (!a.deadline) return 1;
                    if (!b.deadline) return -1;
                    return new Date(a.deadline) - new Date(b.deadline);
                case 'alphabetical':
                    return a.title.localeCompare(b.title);
                case 'date':
                default:
                    return new Date(b.createdAt) - new Date(a.createdAt);
            }
        });
    }

    renderTasks() {
        const taskList = document.getElementById('taskList');
        const filteredTasks = this.getFilteredTasks();
        const sortedTasks = this.sortTasks(filteredTasks);

        if (sortedTasks.length === 0) {
            taskList.innerHTML = `
                <div class="empty-state">
                    <h3>Nenhuma tarefa encontrada</h3>
                    <p>Crie uma nova tarefa para começar!</p>
                </div>
            `;
            return;
        }

        taskList.innerHTML = sortedTasks.map(task => this.createTaskHTML(task)).join('');
    }

    createTaskHTML(task) {
        const isOverdue = task.deadline && new Date(task.deadline) < new Date() && !task.completed;
        const deadlineText = task.deadline ? 
            new Date(task.deadline).toLocaleString('pt-BR') : 
            'Sem prazo definido';

        return `
            <div class="task-item ${task.completed ? 'completed' : ''}" data-task-id="${task.id}">
                <div class="task-priority ${task.priority}"></div>
                <div class="task-header-item">
                    <div>
                        <div class="task-title">${task.title}</div>
                        <span class="task-category ${task.category}">${this.getCategoryName(task.category)}</span>
                    </div>
                    <div class="task-actions">
                        <button class="task-action complete" onclick="taskManager.toggleTaskComplete('${task.id}')" title="${task.completed ? 'Reabrir' : 'Concluir'}">
                            ${task.completed ? '↶' : '✓'}
                        </button>
                        <button class="task-action edit" onclick="taskManager.editTask('${task.id}')" title="Editar">
                            ✎
                        </button>
                        <button class="task-action delete" onclick="taskManager.deleteTask('${task.id}')" title="Excluir">
                            🗑
                        </button>
                    </div>
                </div>
                ${task.description ? `<div class="task-description">${task.description}</div>` : ''}
                <div class="task-footer">
                    <div class="task-deadline ${isOverdue ? 'overdue' : ''}">
                        ${isOverdue ? '⚠️ ' : '📅 '}${deadlineText}
                    </div>
                    <div class="task-priority-text">
                        Prioridade: ${this.getPriorityName(task.priority)}
                    </div>
                </div>
            </div>
        `;
    }

    getCategoryName(category) {
        const categories = {
            trabalho: 'Trabalho',
            pessoal: 'Pessoal',
            estudos: 'Estudos'
        };
        return categories[category] || category;
    }

    getPriorityName(priority) {
        const priorities = {
            high: 'Alta',
            medium: 'Média',
            low: 'Baixa'
        };
        return priorities[priority] || priority;
    }

    updateStats() {
        const totalTasks = this.tasks.length;
        const completedTasks = this.tasks.filter(task => task.completed).length;
        const pendingTasks = totalTasks - completedTasks;

        document.getElementById('totalTasks').textContent = totalTasks;
        document.getElementById('completedTasks').textContent = completedTasks;
        document.getElementById('pendingTasks').textContent = pendingTasks;
    }

    editTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            this.editingTaskId = taskId;
            document.getElementById('modalTitle').textContent = 'Editar Tarefa';
            document.getElementById('taskTitle').value = task.title;
            document.getElementById('taskDescription').value = task.description;
            document.getElementById('taskCategory').value = task.category;
            document.getElementById('taskPriority').value = task.priority;
            
            if (task.deadline) {
                const deadline = new Date(task.deadline);
                deadline.setMinutes(deadline.getMinutes() - deadline.getTimezoneOffset());
                document.getElementById('taskDeadline').value = deadline.toISOString().slice(0, 16);
            }
            
            openTaskModal();
        }
    }

    saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(this.tasks));
    }

    showNotification(message, type = 'success') {
        const notification = document.getElementById('notification');
        notification.textContent = message;
        notification.className = `notification ${type}`;
        notification.classList.add('show');

        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }

    loadTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        const themeToggle = document.querySelector('.theme-toggle');
        themeToggle.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        
        const themeToggle = document.querySelector('.theme-toggle');
        themeToggle.textContent = newTheme === 'dark' ? '☀️' : '🌙';
    }
}

const taskManager = new TaskManager();

function openTaskModal() {
    document.getElementById('taskModal').style.display = 'block';
    document.body.style.overflow = 'hidden';
}

function closeTaskModal() {
    document.getElementById('taskModal').style.display = 'none';
    document.body.style.overflow = 'auto';
    document.getElementById('taskForm').reset();
    document.getElementById('modalTitle').textContent = 'Nova Tarefa';
    taskManager.editingTaskId = null;
}

function saveTask(event) {
    event.preventDefault();
    
    const taskData = {
        title: document.getElementById('taskTitle').value,
        description: document.getElementById('taskDescription').value,
        category: document.getElementById('taskCategory').value,
        priority: document.getElementById('taskPriority').value,
        deadline: document.getElementById('taskDeadline').value || null
    };

    if (taskManager.editingTaskId) {
        taskManager.updateTask(taskManager.editingTaskId, taskData);
    } else {
        taskManager.addTask(taskData);
    }

    closeTaskModal();
}

function searchTasks() {
    taskManager.renderTasks();
}

function sortTasks() {
    taskManager.renderTasks();
}

function toggleTheme() {
    taskManager.toggleTheme();
}

window.onclick = function(event) {
    const modal = document.getElementById('taskModal');
    if (event.target === modal) {
        closeTaskModal();
    }
}

document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        closeTaskModal();
    }
});

setInterval(() => {
    const overdueTasks = taskManager.tasks.filter(task => 
        task.deadline && 
        new Date(task.deadline) < new Date() && 
        !task.completed
    );
    
    if (overdueTasks.length > 0) {
        taskManager.renderTasks();
    }
}, 60000);
