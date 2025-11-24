// LifeOS UI Components
import { store, actions } from '../core/state.js';

export function showToast({ type = 'info', title = '', message = '', duration = 5000 }) {
    const container = document.getElementById('toast-container');
    const id = Date.now();
    const icons = { success: 'check-circle', error: 'x-circle', warning: 'alert-triangle', info: 'info' };

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.id = `toast-${id}`;
    toast.innerHTML = `
        <i data-lucide="${icons[type]}" class="toast-icon"></i>
        <div class="toast-content">
            ${title ? `<div class="toast-title">${title}</div>` : ''}
            <div class="toast-message">${message}</div>
        </div>
        <button class="toast-close"><i data-lucide="x"></i></button>
    `;

    container.appendChild(toast);
    if (window.lucide) lucide.createIcons();

    toast.querySelector('.toast-close')?.addEventListener('click', () => {
        toast.remove();
    });

    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

export function renderCommandPalette() {
    const isOpen = store.get('ui.commandPaletteOpen');
    const palette = document.getElementById('command-palette');
    
    if (!isOpen) {
        palette?.classList.add('hidden');
        return;
    }

    palette.classList.remove('hidden');
    palette.innerHTML = `
        <div class="command-palette-backdrop"></div>
        <div class="command-palette-container">
            <div class="command-palette-header">
                <i data-lucide="search"></i>
                <input type="text" id="command-input" placeholder="Escribe un comando o busca..." autofocus>
                <kbd>ESC</kbd>
            </div>
            <div class="command-palette-content">
                <div class="command-section">
                    <div class="command-section-title">Acciones Rápidas</div>
                    <ul class="command-list">
                        ${commandItem('Nueva Nota', 'file-plus', 'Ctrl+N', 'new-note')}
                        ${commandItem('Nueva Tarea', 'check-square', '', 'new-task')}
                        ${commandItem('Buscar Notas', 'search', 'Ctrl+Shift+F', 'search-notes')}
                        ${commandItem('Ir a Dashboard', 'layout-dashboard', '', 'go-dashboard')}
                        ${commandItem('Cambiar Tema', 'moon', '', 'toggle-theme')}
                    </ul>
                </div>
                <div class="command-section">
                    <div class="command-section-title">Navegación</div>
                    <ul class="command-list">
                        ${commandItem('Notas', 'file-text', '', 'go-notes')}
                        ${commandItem('Salud', 'heart-pulse', '', 'go-health')}
                        ${commandItem('Finanzas', 'wallet', '', 'go-finance')}
                        ${commandItem('Trading', 'candlestick-chart', '', 'go-trading')}
                        ${commandItem('Configuración', 'settings', '', 'go-settings')}
                    </ul>
                </div>
            </div>
            <div class="command-palette-footer">
                <span><kbd>↑↓</kbd> navegar</span>
                <span><kbd>↵</kbd> seleccionar</span>
                <span><kbd>ESC</kbd> cerrar</span>
            </div>
        </div>
    `;

    if (window.lucide) lucide.createIcons();

    palette.querySelector('.command-palette-backdrop')?.addEventListener('click', () => {
        actions.toggleCommandPalette();
    });

    palette.querySelector('#command-input')?.focus();

    const input = palette.querySelector('#command-input');
    input?.addEventListener('input', (e) => {
        filterCommands(e.target.value);
    });

    palette.querySelectorAll('.command-item').forEach(item => {
        item.addEventListener('click', () => {
            executeCommand(item.dataset.action);
        });
    });

    // Keyboard navigation
    let selectedIndex = 0;
    const items = palette.querySelectorAll('.command-item');
    
    input?.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            selectedIndex = Math.min(selectedIndex + 1, items.length - 1);
            updateSelection(items, selectedIndex);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            selectedIndex = Math.max(selectedIndex - 1, 0);
            updateSelection(items, selectedIndex);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const selected = items[selectedIndex];
            if (selected) executeCommand(selected.dataset.action);
        }
    });
}

function commandItem(label, icon, shortcut, action) {
    return `
        <li class="command-item" data-action="${action}">
            <i data-lucide="${icon}"></i>
            <span>${label}</span>
            ${shortcut ? `<kbd>${shortcut}</kbd>` : ''}
        </li>
    `;
}

function updateSelection(items, index) {
    items.forEach((item, i) => {
        item.classList.toggle('active', i === index);
    });
}

function filterCommands(query) {
    const items = document.querySelectorAll('.command-item');
    const lowerQuery = query.toLowerCase();
    
    items.forEach(item => {
        const text = item.textContent.toLowerCase();
        item.style.display = text.includes(lowerQuery) ? 'flex' : 'none';
    });
}

function executeCommand(action) {
    actions.toggleCommandPalette();
    
    const commands = {
        'new-note': () => window.LifeOS?.createNewNote(),
        'new-task': () => showToast({ type: 'info', message: 'Creando tarea...' }),
        'search-notes': () => actions.setView('notes'),
        'go-dashboard': () => actions.setView('dashboard'),
        'go-notes': () => actions.setView('notes'),
        'go-health': () => actions.setView('health'),
        'go-finance': () => actions.setView('finance'),
        'go-trading': () => actions.setView('trading'),
        'go-settings': () => actions.setView('settings'),
        'toggle-theme': () => actions.toggleTheme()
    };

    commands[action]?.();
}

// Subscribe to command palette state changes
store.subscribe('ui.commandPaletteOpen', () => {
    renderCommandPalette();
});

export function showModal(content, options = {}) {
    const container = document.getElementById('modal-container');
    const { title = '', size = 'md', onClose = null } = options;

    container.innerHTML = `
        <div class="modal">
            <div class="modal-backdrop"></div>
            <div class="modal-container modal-${size}">
                ${title ? `<div class="modal-header"><h3>${title}</h3><button class="modal-close"><i data-lucide="x"></i></button></div>` : ''}
                <div class="modal-body">${content}</div>
            </div>
        </div>
    `;

    if (window.lucide) lucide.createIcons();

    const closeModal = () => {
        container.innerHTML = '';
        if (onClose) onClose();
    };

    container.querySelector('.modal-backdrop')?.addEventListener('click', closeModal);
    container.querySelector('.modal-close')?.addEventListener('click', closeModal);

    return { close: closeModal };
}

export function showConfirm(message, onConfirm, onCancel = null) {
    const container = document.getElementById('modal-container');

    container.innerHTML = `
        <div class="modal">
            <div class="modal-backdrop"></div>
            <div class="modal-container modal-sm">
                <div class="modal-header"><h3>Confirmar</h3></div>
                <div class="modal-body"><p>${message}</p></div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" id="confirm-cancel">Cancelar</button>
                    <button class="btn btn-primary" id="confirm-ok">Confirmar</button>
                </div>
            </div>
        </div>
    `;

    document.getElementById('confirm-cancel')?.addEventListener('click', () => {
        container.innerHTML = '';
        if (onCancel) onCancel();
    });

    document.getElementById('confirm-ok')?.addEventListener('click', () => {
        container.innerHTML = '';
        onConfirm();
    });
}

export function showQuickAddModal() {
    const container = document.getElementById('modal-container');
    container.innerHTML = `
        <div class="modal" id="quick-add-modal">
            <div class="modal-backdrop"></div>
            <div class="modal-container modal-md">
                <div class="modal-header">
                    <h3>Añadir Rápido</h3>
                    <button class="modal-close"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <div class="quick-actions-grid">
                        <div class="quick-action-item" data-type="note"><div class="quick-action-icon"><i data-lucide="file-plus"></i></div><span class="quick-action-label">Nueva Nota</span></div>
                        <div class="quick-action-item" data-type="task"><div class="quick-action-icon"><i data-lucide="check-square"></i></div><span class="quick-action-label">Nueva Tarea</span></div>
                        <div class="quick-action-item" data-type="transaction"><div class="quick-action-icon"><i data-lucide="receipt"></i></div><span class="quick-action-label">Transacción</span></div>
                        <div class="quick-action-item" data-type="habit"><div class="quick-action-icon"><i data-lucide="target"></i></div><span class="quick-action-label">Nuevo Hábito</span></div>
                        <div class="quick-action-item" data-type="health"><div class="quick-action-icon"><i data-lucide="activity"></i></div><span class="quick-action-label">Registro Salud</span></div>
                        <div class="quick-action-item" data-type="trade"><div class="quick-action-icon"><i data-lucide="trending-up"></i></div><span class="quick-action-label">Nueva Operación</span></div>
                    </div>
                </div>
            </div>
        </div>
    `;
    if (window.lucide) lucide.createIcons();

    container.querySelector('.modal-backdrop')?.addEventListener('click', () => container.innerHTML = '');
    container.querySelector('.modal-close')?.addEventListener('click', () => container.innerHTML = '');
    container.querySelectorAll('.quick-action-item').forEach(item => {
        item.addEventListener('click', () => {
            container.innerHTML = '';
            const type = item.dataset.type;
            if (type === 'note') window.LifeOS?.createNewNote();
            else showToast({ type: 'info', message: `Creando ${type}...` });
        });
    });
}

export function renderDropdown(trigger, items, onSelect) {
    const dropdown = document.createElement('div');
    dropdown.className = 'dropdown-menu';
    dropdown.innerHTML = items.map(item => 
        item.divider 
            ? '<div class="dropdown-divider"></div>'
            : `<div class="dropdown-item" data-value="${item.value}"><i data-lucide="${item.icon}"></i>${item.label}</div>`
    ).join('');

    document.body.appendChild(dropdown);

    const rect = trigger.getBoundingClientRect();
    dropdown.style.position = 'fixed';
    dropdown.style.top = `${rect.bottom + 4}px`;
    dropdown.style.left = `${rect.left}px`;
    dropdown.style.opacity = '1';
    dropdown.style.visibility = 'visible';
    dropdown.style.transform = 'translateY(0)';

    if (window.lucide) lucide.createIcons();

    dropdown.querySelectorAll('.dropdown-item').forEach(item => {
        item.addEventListener('click', () => {
            onSelect(item.dataset.value);
            dropdown.remove();
        });
    });

    const closeDropdown = (e) => {
        if (!dropdown.contains(e.target) && !trigger.contains(e.target)) {
            dropdown.remove();
            document.removeEventListener('click', closeDropdown);
        }
    };

    setTimeout(() => document.addEventListener('click', closeDropdown), 0);
}
