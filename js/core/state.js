// LifeOS State Management - Reactive Store
import { eventBus, Events } from './eventBus.js';
import { storage } from './storage.js';
import { CONFIG } from './config.js';
import Utils from './utils.js';

class Store {
    constructor() {
        this.state = this.getInitialState();
        this.listeners = new Map();
        this.history = [];
        this.maxHistory = 50;
        this.middlewares = [];
    }

    getInitialState() {
        return {
            // App State
            app: {
                ready: false,
                loading: true,
                error: null,
                currentView: 'dashboard',
                previousView: null,
                breadcrumbs: [{ label: 'Dashboard', view: 'dashboard' }]
            },

            // User State
            user: {
                isAuthenticated: false,
                profile: null,
                settings: Utils.deepClone(CONFIG.DEFAULT_SETTINGS),
                subscription: 'free'
            },

            // UI State
            ui: {
                theme: 'dark',
                sidebarCollapsed: false,
                sidebarMobileOpen: false,
                rightPanelOpen: false,
                rightPanelContent: null,
                commandPaletteOpen: false,
                activeModal: null,
                notifications: [],
                toasts: []
            },

            // Notes State
            notes: {
                items: [],
                currentNote: null,
                isEditing: false,
                searchQuery: '',
                filters: {
                    tags: [],
                    dateRange: null,
                    type: null
                },
                sortBy: 'updatedAt',
                sortOrder: 'desc'
            },

            // Databases State
            databases: {
                items: [],
                currentDatabase: null,
                currentView: 'table'
            },

            // Health State
            health: {
                metrics: [],
                todayLogs: [],
                goals: Utils.deepClone(CONFIG.HEALTH.DEFAULT_GOALS),
                habits: [],
                mood: null,
                streaks: {}
            },

            // Finance State
            finance: {
                accounts: [],
                transactions: [],
                budgets: [],
                categories: Utils.deepClone(CONFIG.FINANCE.CATEGORIES),
                currency: CONFIG.FINANCE.DEFAULT_CURRENCY,
                summary: {
                    balance: 0,
                    income: 0,
                    expenses: 0
                }
            },

            // Trading State
            trading: {
                watchlist: [],
                positions: [],
                orders: [],
                journal: [],
                balance: CONFIG.TRADING.INITIAL_BALANCE,
                selectedSymbol: null,
                timeframe: '1d',
                indicators: ['Volume']
            },

            // Workflows State
            workflows: {
                items: [],
                running: [],
                history: []
            },

            // Search State
            search: {
                query: '',
                results: [],
                isSearching: false,
                filters: {}
            },

            // Sync State
            sync: {
                status: 'idle', // idle, syncing, error
                lastSync: null,
                pendingChanges: 0,
                conflicts: []
            }
        };
    }

    // Get state or nested property
    get(path = null) {
        if (!path) return Utils.deepClone(this.state);
        
        return path.split('.').reduce((obj, key) => {
            return obj && obj[key] !== undefined ? obj[key] : undefined;
        }, this.state);
    }

    // Set state with path notation
    set(path, value, silent = false) {
        const oldValue = this.get(path);
        
        // Apply middlewares
        let newValue = value;
        for (const middleware of this.middlewares) {
            newValue = middleware(path, newValue, oldValue);
        }

        // Save to history
        if (!silent) {
            this.history.push({
                path,
                oldValue: Utils.deepClone(oldValue),
                newValue: Utils.deepClone(newValue),
                timestamp: Date.now()
            });
            if (this.history.length > this.maxHistory) {
                this.history.shift();
            }
        }

        // Update state
        const keys = path.split('.');
        let current = this.state;
        for (let i = 0; i < keys.length - 1; i++) {
            if (!current[keys[i]]) current[keys[i]] = {};
            current = current[keys[i]];
        }
        current[keys[keys.length - 1]] = newValue;

        // Notify listeners
        if (!silent) {
            this.notifyListeners(path, newValue, oldValue);
        }

        return newValue;
    }

    // Update state (merge)
    update(path, updates) {
        const current = this.get(path);
        if (typeof current === 'object' && !Array.isArray(current)) {
            return this.set(path, { ...current, ...updates });
        }
        return this.set(path, updates);
    }

    // Subscribe to state changes
    subscribe(path, callback) {
        if (!this.listeners.has(path)) {
            this.listeners.set(path, new Set());
        }
        this.listeners.get(path).add(callback);

        // Return unsubscribe function
        return () => {
            this.listeners.get(path)?.delete(callback);
        };
    }

    // Notify listeners
    notifyListeners(path, newValue, oldValue) {
        // Direct path listeners
        if (this.listeners.has(path)) {
            this.listeners.get(path).forEach(callback => {
                try {
                    callback(newValue, oldValue, path);
                } catch (error) {
                    console.error('Store listener error:', error);
                }
            });
        }

        // Parent path listeners (e.g., 'user' should trigger when 'user.profile' changes)
        const parts = path.split('.');
        for (let i = parts.length - 1; i > 0; i--) {
            const parentPath = parts.slice(0, i).join('.');
            if (this.listeners.has(parentPath)) {
                this.listeners.get(parentPath).forEach(callback => {
                    try {
                        callback(this.get(parentPath), null, parentPath);
                    } catch (error) {
                        console.error('Store parent listener error:', error);
                    }
                });
            }
        }

        // Emit event
        eventBus.emit('state:change', { path, newValue, oldValue });
    }

    // Add middleware
    use(middleware) {
        this.middlewares.push(middleware);
        return () => {
            const index = this.middlewares.indexOf(middleware);
            if (index > -1) this.middlewares.splice(index, 1);
        };
    }

    // Undo last change
    undo() {
        if (this.history.length === 0) return false;
        
        const last = this.history.pop();
        this.set(last.path, last.oldValue, true);
        return true;
    }

    // Reset state to initial
    reset(path = null) {
        if (path) {
            const initial = this.getInitialState();
            const value = path.split('.').reduce((obj, key) => obj?.[key], initial);
            this.set(path, value);
        } else {
            this.state = this.getInitialState();
            eventBus.emit('state:reset');
        }
    }

    // Persist state to storage
    async persist(keys = ['user.settings', 'ui.theme', 'ui.sidebarCollapsed']) {
        const data = {};
        for (const key of keys) {
            data[key] = this.get(key);
        }
        storage.setLocal('state', data);
    }

    // Restore state from storage - Only restore UI preferences, NOT user data
    async restore() {
        const saved = storage.getLocal('state', {});
        // Only restore UI settings, not actual data (data comes from Firestore)
        const allowedPaths = ['ui.theme', 'ui.sidebarCollapsed', 'app.currentView'];
        for (const [path, value] of Object.entries(saved)) {
            if (value !== undefined && allowedPaths.some(p => path.startsWith(p))) {
                this.set(path, value, true);
            }
        }
    }
    
    // Clear all user data (for logout or reset)
    clearUserData() {
        this.set('notes.items', []);
        this.set('health.habits', []);
        this.set('health.metrics', []);
        this.set('finance.transactions', []);
        this.set('finance.accounts', []);
        this.set('trading.watchlist', []);
        this.set('trading.positions', []);
        storage.clearAll();
    }

    // Computed values
    computed = {
        // Get note by ID
        getNoteById: (id) => {
            return this.get('notes.items').find(n => n.id === id);
        },

        // Get today's tasks
        getTodayTasks: () => {
            const today = new Date().toDateString();
            return this.get('notes.items').filter(n => 
                n.type === 'task' && 
                n.dueDate && 
                new Date(n.dueDate).toDateString() === today
            );
        },

        // Get uncompleted habits for today
        getTodayHabits: () => {
            const today = new Date().toDateString();
            return this.get('health.habits').filter(h => {
                const lastCompleted = h.completedDates?.[h.completedDates.length - 1];
                return !lastCompleted || new Date(lastCompleted).toDateString() !== today;
            });
        },

        // Get recent transactions
        getRecentTransactions: (limit = 10) => {
            return this.get('finance.transactions')
                .sort((a, b) => new Date(b.date) - new Date(a.date))
                .slice(0, limit);
        },

        // Get open positions
        getOpenPositions: () => {
            return this.get('trading.positions').filter(p => p.status === 'open');
        },

        // Get all tags from notes
        getAllTags: () => {
            const notes = this.get('notes.items');
            const tags = new Set();
            notes.forEach(note => {
                (note.tags || []).forEach(tag => tags.add(tag));
            });
            return Array.from(tags);
        }
    };
}

// Actions - Organized state mutations
export const actions = {
    // App actions
    setLoading: (loading) => store.set('app.loading', loading),
    setError: (error) => store.set('app.error', error),
    setView: (view) => {
        const current = store.get('app.currentView');
        store.set('app.previousView', current);
        store.set('app.currentView', view);
        eventBus.emit(Events.VIEW_CHANGE, { view, previous: current });
    },

    // User actions
    setUser: (user) => store.set('user.profile', user),
    updateSettings: (settings) => store.update('user.settings', settings),
    setAuthenticated: (isAuth) => store.set('user.isAuthenticated', isAuth),

    // UI actions
    toggleSidebar: () => store.set('ui.sidebarCollapsed', !store.get('ui.sidebarCollapsed')),
    toggleTheme: () => {
        const current = store.get('ui.theme');
        const newTheme = current === 'dark' ? 'light' : 'dark';
        store.set('ui.theme', newTheme);
        document.documentElement.setAttribute('data-theme', newTheme);
        eventBus.emit(Events.THEME_CHANGE, newTheme);
    },
    setTheme: (theme) => {
        store.set('ui.theme', theme);
        document.documentElement.setAttribute('data-theme', theme);
    },
    openModal: (modalId, data = null) => {
        store.set('ui.activeModal', { id: modalId, data });
        eventBus.emit(Events.MODAL_OPEN, { id: modalId, data });
    },
    closeModal: () => {
        const current = store.get('ui.activeModal');
        store.set('ui.activeModal', null);
        eventBus.emit(Events.MODAL_CLOSE, current);
    },
    showToast: (toast) => {
        const toasts = store.get('ui.toasts');
        const newToast = { id: Date.now(), ...toast };
        store.set('ui.toasts', [...toasts, newToast]);
        setTimeout(() => {
            store.set('ui.toasts', store.get('ui.toasts').filter(t => t.id !== newToast.id));
        }, toast.duration || 5000);
    },
    toggleCommandPalette: () => store.set('ui.commandPaletteOpen', !store.get('ui.commandPaletteOpen')),
    toggleRightPanel: (content = null) => {
        const isOpen = store.get('ui.rightPanelOpen');
        store.set('ui.rightPanelOpen', !isOpen);
        if (content) store.set('ui.rightPanelContent', content);
    },

    // Notes actions
    setNotes: (notes) => store.set('notes.items', notes),
    addNote: (note) => store.set('notes.items', [...store.get('notes.items'), note]),
    updateNote: (id, updates) => {
        const notes = store.get('notes.items').map(n => 
            n.id === id ? { ...n, ...updates, updatedAt: new Date().toISOString() } : n
        );
        store.set('notes.items', notes);
    },
    deleteNote: (id) => {
        store.set('notes.items', store.get('notes.items').filter(n => n.id !== id));
    },
    setCurrentNote: (note) => store.set('notes.currentNote', note),

    // Health actions
    logMetric: (metric, value) => {
        const logs = store.get('health.todayLogs');
        store.set('health.todayLogs', [...logs, { metric, value, timestamp: new Date().toISOString() }]);
    },
    completeHabit: (habitId) => {
        const habits = store.get('health.habits').map(h => {
            if (h.id === habitId) {
                const dates = h.completedDates || [];
                dates.push(new Date().toISOString());
                return { ...h, completedDates: dates };
            }
            return h;
        });
        store.set('health.habits', habits);
        eventBus.emit(Events.HABIT_COMPLETE, habitId);
    },

    // Finance actions
    addTransaction: (transaction) => {
        const transactions = store.get('finance.transactions');
        store.set('finance.transactions', [transaction, ...transactions]);
        actions.updateFinanceSummary();
    },
    updateFinanceSummary: () => {
        const transactions = store.get('finance.transactions');
        const summary = transactions.reduce((acc, t) => {
            if (t.type === 'income') acc.income += t.amount;
            else acc.expenses += t.amount;
            return acc;
        }, { income: 0, expenses: 0, balance: 0 });
        summary.balance = summary.income - summary.expenses;
        store.set('finance.summary', summary);
    },

    // Trading actions
    addToWatchlist: (symbol) => {
        const watchlist = store.get('trading.watchlist');
        if (!watchlist.find(s => s.symbol === symbol.symbol)) {
            store.set('trading.watchlist', [...watchlist, symbol]);
        }
    },
    openPosition: (position) => {
        const positions = store.get('trading.positions');
        store.set('trading.positions', [...positions, { ...position, status: 'open', openedAt: new Date().toISOString() }]);
        eventBus.emit(Events.TRADE_OPEN, position);
    },
    closePosition: (positionId, closePrice) => {
        const positions = store.get('trading.positions').map(p => {
            if (p.id === positionId) {
                return { ...p, status: 'closed', closePrice, closedAt: new Date().toISOString() };
            }
            return p;
        });
        store.set('trading.positions', positions);
        eventBus.emit(Events.TRADE_CLOSE, positionId);
    }
};

// Singleton store instance
export const store = new Store();
export default store;
