// LifeOS - Main Application
import { CONFIG } from './core/config.js';
import { eventBus, Events } from './core/eventBus.js';
import { storage } from './core/storage.js';
import { store, actions } from './core/state.js';
import { auth } from './core/auth.js';
import Utils from './core/utils.js';
import { renderDashboard, renderNotes, renderHealth, renderFinance, renderTrading, renderHabits, renderSettings, renderGraph, renderToday, renderCalendar, loadWeather, renderIntegrations, setupIntegrationsListeners, setupTodayListeners, setupHealthListeners } from './views/index.js';
import { renderSidebar, renderTopBar, renderAuthScreen, setupSidebarListeners, setupAuthListeners } from './components/layout.js';
import { showToast, showQuickAddModal, renderCommandPalette } from './components/ui.js';

class LifeOS {
    constructor() {
        this.version = CONFIG.VERSION;
        this.ready = false;
    }

    async init() {
        console.log(`🚀 LifeOS v${this.version} starting...`);
        try {
            console.log('📦 Initializing storage...');
            await storage.init();
            console.log('✅ Storage ready');
            
            console.log('🔄 Restoring state...');
            await store.restore();
            console.log('✅ State restored');
            
            console.log('🔐 Checking authentication...');
            const isAuth = await auth.init();
            console.log('✅ Auth check complete:', isAuth);
            
            if (window.lucide) lucide.createIcons();
            this.setupEventListeners();
            this.setupKeyboardShortcuts();
            this.initTheme();
            
            if (isAuth) {
                console.log('👤 User authenticated - showing app');
                this.showApp();
                await this.loadInitialData();
            } else {
                console.log('🔑 No user - showing login');
                this.showAuth();
            }
            this.hideLoader();
            this.ready = true;
            actions.setLoading(false);
            store.set('app.ready', true);
            eventBus.emit(Events.APP_READY);
            console.log('✓ LifeOS ready!');
        } catch (error) {
            console.error('❌ LifeOS init error:', error);
            actions.setError(error.message);
            this.hideLoader();
            // Show auth screen on error as fallback
            this.showAuth();
        }
    }

    setupEventListeners() {
        eventBus.on(Events.AUTH_LOGIN, () => { this.showApp(); this.loadInitialData(); });
        eventBus.on(Events.AUTH_LOGOUT, () => this.showAuth());
        eventBus.on(Events.VIEW_CHANGE, ({ view }) => this.renderView(view));
        eventBus.on(Events.THEME_CHANGE, (theme) => {
            document.documentElement.setAttribute('data-theme', theme);
            storage.setLocal('theme', theme);
        });
        window.addEventListener('beforeunload', () => store.persist());
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            const mod = navigator.platform.includes('Mac') ? e.metaKey : e.ctrlKey;
            if (mod && e.key === 'k') { e.preventDefault(); actions.toggleCommandPalette(); }
            if (mod && e.key === 'n') { e.preventDefault(); this.createNewNote(); }
            if (mod && e.key === 's') { e.preventDefault(); eventBus.emit(Events.EDITOR_SAVE); }
            if (mod && e.key === '\\') { e.preventDefault(); actions.toggleSidebar(); document.getElementById('sidebar')?.classList.toggle('collapsed'); }
            if (e.key === 'Escape') {
                if (store.get('ui.commandPaletteOpen')) actions.toggleCommandPalette();
                else if (store.get('ui.activeModal')) actions.closeModal();
            }
        });
    }

    initTheme() {
        const theme = storage.getLocal('theme', 'dark');
        document.documentElement.setAttribute('data-theme', theme);
        store.set('ui.theme', theme, true);
    }

    showApp() {
        document.getElementById('auth-screen')?.classList.add('hidden');
        document.getElementById('app')?.classList.remove('hidden');
        renderSidebar();
        renderTopBar();
        this.renderView(store.get('app.currentView'));
    }

    showAuth() {
        document.getElementById('app')?.classList.add('hidden');
        document.getElementById('auth-screen')?.classList.remove('hidden');
        renderAuthScreen();
    }

    hideLoader() {
        const loader = document.getElementById('app-loader');
        if (loader) { loader.classList.add('hidden'); setTimeout(() => loader.remove(), 500); }
    }

    async loadInitialData() {
        const notes = await storage.getAll('notes');
        actions.setNotes(notes);
        const habits = await storage.getAll('habits');
        store.set('health.habits', habits);
        const transactions = await storage.getAll('finance');
        store.set('finance.transactions', transactions);
        actions.updateFinanceSummary();
    }

    renderView(view) {
        const content = document.getElementById('content-area');
        const titles = { dashboard: 'Dashboard', notes: 'Notas', health: 'Salud', habits: 'Hábitos', finance: 'Finanzas', trading: 'Trading', settings: 'Configuración', graph: 'Grafo', 'daily-notes': 'Daily Notes', calendar: 'Calendario', goals: 'Metas', workflows: 'Workflows', databases: 'Bases de Datos', today: 'Hoy', integrations: 'Integraciones' };
        document.getElementById('breadcrumbs').innerHTML = `<span class="breadcrumb-item">${titles[view] || view}</span>`;
        const views = { 
            dashboard: renderDashboard, 
            notes: renderNotes, 
            health: renderHealth, 
            habits: renderHabits, 
            finance: renderFinance, 
            trading: renderTrading, 
            settings: renderSettings, 
            graph: renderGraph,
            today: renderToday,
            calendar: renderCalendar,
            integrations: renderIntegrations
        };
        content.innerHTML = views[view] ? views[view]() : `<div class="empty-state"><h3>${titles[view] || view}</h3><p>Módulo en desarrollo</p></div>`;
        if (window.lucide) lucide.createIcons();
        this.setupViewListeners(view);
        
        // Load weather for views that need it
        if (view === 'today' || view === 'calendar') {
            loadWeather();
        }
        
        // Setup specific view listeners
        if (view === 'integrations') {
            setupIntegrationsListeners();
        }
        if (view === 'today') {
            setupTodayListeners();
        }
        if (view === 'health') {
            setupHealthListeners();
        }
    }
    
    loadWeatherForView() {
        loadWeather();
    }

    setupViewListeners(view) {
        document.querySelectorAll('[data-note-id]').forEach(el => {
            el.addEventListener('click', () => this.openNote(el.dataset.noteId));
        });
        document.querySelectorAll('[data-habit-id]').forEach(el => {
            el.addEventListener('click', () => {
                actions.completeHabit(el.dataset.habitId);
                el.classList.toggle('completed');
            });
        });
        document.getElementById('create-note-btn')?.addEventListener('click', () => this.createNewNote());
        document.getElementById('dash-new-note')?.addEventListener('click', () => this.createNewNote());
        document.getElementById('empty-create-note')?.addEventListener('click', () => this.createNewNote());
        
        // Widget link buttons - navigate to view
        document.querySelectorAll('.widget-link-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const targetView = btn.dataset.view;
                if (targetView) {
                    actions.setView(targetView);
                    this.renderView(targetView);
                }
            });
        });
    }

    async createNewNote() {
        const note = await storage.create('notes', {
            title: 'Nueva Nota',
            content: '',
            type: 'note',
            tags: [],
            icon: '📝'
        });
        actions.addNote(note);
        this.openNote(note.id);
        showToast({ type: 'success', message: 'Nota creada' });
    }

    openNote(id) {
        const note = store.get('notes.items').find(n => n.id === id);
        if (note) {
            actions.setCurrentNote(note);
            actions.setView('editor');
            this.renderEditor(note);
        }
    }

    renderEditor(note) {
        const content = document.getElementById('content-area');
        content.innerHTML = `
            <div class="editor-container">
                <div class="editor-toolbar">
                    <div class="toolbar-group">
                        <button class="toolbar-btn" data-action="bold"><i data-lucide="bold"></i></button>
                        <button class="toolbar-btn" data-action="italic"><i data-lucide="italic"></i></button>
                        <button class="toolbar-btn" data-action="underline"><i data-lucide="underline"></i></button>
                    </div>
                    <div class="toolbar-group">
                        <select class="toolbar-select" id="heading-select">
                            <option value="p">Párrafo</option>
                            <option value="h1">Título 1</option>
                            <option value="h2">Título 2</option>
                            <option value="h3">Título 3</option>
                        </select>
                    </div>
                    <div class="toolbar-group">
                        <button class="toolbar-btn" data-action="list"><i data-lucide="list"></i></button>
                        <button class="toolbar-btn" data-action="checklist"><i data-lucide="check-square"></i></button>
                        <button class="toolbar-btn" data-action="code"><i data-lucide="code"></i></button>
                    </div>
                </div>
                <div class="editor-content">
                    <input type="text" class="editor-title" id="note-title" value="${note.title}" placeholder="Sin título">
                    <div class="editor-body" id="note-body" contenteditable="true" data-placeholder="Escribe algo...">${note.content || ''}</div>
                </div>
                <div class="editor-status">
                    <div class="editor-status-left">
                        <span class="status-item status-saved"><i data-lucide="check"></i> Guardado</span>
                    </div>
                    <div class="editor-status-right">
                        <span class="status-item">${Utils.formatDate(note.updatedAt, 'relative')}</span>
                    </div>
                </div>
            </div>
        `;
        if (window.lucide) lucide.createIcons();
        this.setupEditorListeners(note);
    }

    setupEditorListeners(note) {
        const titleEl = document.getElementById('note-title');
        const bodyEl = document.getElementById('note-body');
        const saveDebounced = Utils.debounce(async () => {
            const updates = { title: titleEl.value, content: bodyEl.innerHTML };
            await storage.update('notes', note.id, updates);
            actions.updateNote(note.id, updates);
        }, 1000);
        titleEl?.addEventListener('input', saveDebounced);
        bodyEl?.addEventListener('input', saveDebounced);
        document.querySelectorAll('.toolbar-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const action = btn.dataset.action;
                document.execCommand(action, false, null);
            });
        });
        document.getElementById('heading-select')?.addEventListener('change', (e) => {
            document.execCommand('formatBlock', false, e.target.value);
        });
    }
}

// Initialize app
const app = new LifeOS();
document.addEventListener('DOMContentLoaded', () => app.init());
window.LifeOS = app;
