// LifeOS Configuration
export const CONFIG = {
    APP_NAME: 'LifeOS',
    VERSION: '1.0.0',
    API_BASE_URL: '/api',
    
    // Storage Keys
    STORAGE_PREFIX: 'lifeos_',
    STORAGE_KEYS: {
        USER: 'user',
        TOKEN: 'token',
        SETTINGS: 'settings',
        NOTES: 'notes',
        DATABASES: 'databases',
        HEALTH: 'health',
        FINANCE: 'finance',
        TRADING: 'trading',
        HABITS: 'habits',
        WORKFLOWS: 'workflows',
        THEME: 'theme',
        SIDEBAR_COLLAPSED: 'sidebar_collapsed',
        RECENT_ITEMS: 'recent_items',
        FAVORITES: 'favorites'
    },

    // Default Settings
    DEFAULT_SETTINGS: {
        theme: 'dark',
        language: 'es',
        fontSize: 16,
        fontFamily: 'Inter',
        editorWidth: 'default',
        autoSave: true,
        autoSaveInterval: 30000,
        spellCheck: true,
        showLineNumbers: false,
        enableAI: true,
        aiModel: 'local',
        notifications: {
            desktop: true,
            email: false,
            sound: true
        },
        privacy: {
            analytics: false,
            crashReports: true
        },
        shortcuts: {
            newNote: 'Ctrl+N',
            search: 'Ctrl+K',
            save: 'Ctrl+S',
            toggleSidebar: 'Ctrl+\\',
            commandPalette: 'Ctrl+Shift+P'
        }
    },

    // Editor Config
    EDITOR: {
        BLOCK_TYPES: ['text', 'h1', 'h2', 'h3', 'quote', 'code', 'checklist', 'table', 'image', 'video', 'embed', 'divider', 'callout', 'formula'],
        MAX_HISTORY: 100,
        AUTOSAVE_DELAY: 2000,
        MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
        SUPPORTED_IMAGES: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'],
        SUPPORTED_VIDEOS: ['mp4', 'webm', 'ogg']
    },

    // Database Config
    DATABASE: {
        FIELD_TYPES: ['text', 'number', 'select', 'multi_select', 'date', 'person', 'files', 'checkbox', 'url', 'email', 'phone', 'formula', 'relation', 'rollup', 'created_time', 'last_edited_time', 'created_by', 'last_edited_by'],
        VIEW_TYPES: ['table', 'board', 'calendar', 'timeline', 'gallery', 'list'],
        MAX_ROWS: 10000
    },

    // Health Module Config
    HEALTH: {
        METRICS: ['weight', 'height', 'steps', 'calories', 'sleep', 'heart_rate', 'blood_pressure', 'glucose', 'water', 'exercise'],
        MOOD_OPTIONS: ['😊', '🙂', '😐', '😔', '😢'],
        DEFAULT_GOALS: {
            steps: 10000,
            water: 8,
            sleep: 8,
            exercise: 30
        }
    },

    // Finance Module Config
    FINANCE: {
        CURRENCIES: ['USD', 'EUR', 'MXN', 'GBP', 'JPY', 'CAD', 'AUD'],
        DEFAULT_CURRENCY: 'MXN',
        CATEGORIES: {
            income: ['Salary', 'Freelance', 'Investments', 'Gifts', 'Other'],
            expense: ['Food', 'Transport', 'Housing', 'Utilities', 'Entertainment', 'Health', 'Education', 'Shopping', 'Other']
        },
        CHART_PERIODS: ['week', 'month', 'quarter', 'year']
    },

    // Trading Module Config
    TRADING: {
        MARKETS: ['stocks', 'crypto', 'forex', 'commodities'],
        ORDER_TYPES: ['market', 'limit', 'stop', 'stop_limit'],
        TIMEFRAMES: ['1m', '5m', '15m', '30m', '1h', '4h', '1d', '1w', '1M'],
        INDICATORS: ['SMA', 'EMA', 'RSI', 'MACD', 'BB', 'Volume'],
        INITIAL_BALANCE: 100000, // Paper trading
        RISK_LEVELS: ['conservative', 'moderate', 'aggressive']
    },

    // AI Config
    AI: {
        MODELS: {
            local: { name: 'Local', endpoint: null },
            openai: { name: 'OpenAI', endpoint: 'https://api.openai.com/v1' },
            anthropic: { name: 'Anthropic', endpoint: 'https://api.anthropic.com' }
        },
        MAX_TOKENS: 4096,
        TEMPERATURE: 0.7,
        FEATURES: ['summarize', 'expand', 'rewrite', 'translate', 'explain', 'suggest']
    },

    // Sync Config
    SYNC: {
        INTERVAL: 60000, // 1 minute
        RETRY_ATTEMPTS: 3,
        RETRY_DELAY: 5000,
        CONFLICT_RESOLUTION: 'latest_wins' // 'latest_wins', 'manual', 'merge'
    },

    // Performance
    PERFORMANCE: {
        DEBOUNCE_DELAY: 300,
        THROTTLE_DELAY: 100,
        VIRTUAL_LIST_THRESHOLD: 100,
        LAZY_LOAD_THRESHOLD: 50
    }
};

// Feature Flags
export const FEATURES = {
    AI_ASSISTANT: true,
    COLLABORATION: false,
    TRADING_LIVE: false,
    HEALTH_INTEGRATIONS: true,
    FINANCE_BANKING: false,
    OFFLINE_MODE: true,
    ENCRYPTION: true,
    EXPORT_PDF: true,
    CUSTOM_THEMES: true
};

// Routes
export const ROUTES = {
    DASHBOARD: 'dashboard',
    INBOX: 'inbox',
    TODAY: 'today',
    CALENDAR: 'calendar',
    NOTES: 'notes',
    DAILY_NOTES: 'daily-notes',
    GRAPH: 'graph',
    DATABASES: 'databases',
    TEMPLATES: 'templates',
    HEALTH: 'health',
    HABITS: 'habits',
    FINANCE: 'finance',
    TRADING: 'trading',
    GOALS: 'goals',
    WORKFLOWS: 'workflows',
    INTEGRATIONS: 'integrations',
    SETTINGS: 'settings'
};

export default CONFIG;
