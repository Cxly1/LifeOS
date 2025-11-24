// LifeOS Event Bus - Pub/Sub System
class EventBus {
    constructor() {
        this.events = new Map();
        this.onceEvents = new Map();
        this.history = [];
        this.maxHistory = 100;
    }

    // Subscribe to an event
    on(event, callback, context = null) {
        if (!this.events.has(event)) {
            this.events.set(event, []);
        }
        const handler = { callback, context };
        this.events.get(event).push(handler);
        
        // Return unsubscribe function
        return () => this.off(event, callback);
    }

    // Subscribe to an event once
    once(event, callback, context = null) {
        if (!this.onceEvents.has(event)) {
            this.onceEvents.set(event, []);
        }
        this.onceEvents.get(event).push({ callback, context });
        return () => this.off(event, callback, true);
    }

    // Unsubscribe from an event
    off(event, callback, isOnce = false) {
        const collection = isOnce ? this.onceEvents : this.events;
        if (!collection.has(event)) return;
        
        if (callback) {
            const handlers = collection.get(event).filter(h => h.callback !== callback);
            collection.set(event, handlers);
        } else {
            collection.delete(event);
        }
    }

    // Emit an event
    emit(event, data = null) {
        const timestamp = Date.now();
        
        // Store in history
        this.history.push({ event, data, timestamp });
        if (this.history.length > this.maxHistory) {
            this.history.shift();
        }

        // Regular subscribers
        if (this.events.has(event)) {
            this.events.get(event).forEach(handler => {
                try {
                    handler.callback.call(handler.context, data, event);
                } catch (error) {
                    console.error(`EventBus error in "${event}":`, error);
                }
            });
        }

        // Once subscribers
        if (this.onceEvents.has(event)) {
            const handlers = this.onceEvents.get(event);
            this.onceEvents.delete(event);
            handlers.forEach(handler => {
                try {
                    handler.callback.call(handler.context, data, event);
                } catch (error) {
                    console.error(`EventBus once error in "${event}":`, error);
                }
            });
        }

        // Wildcard subscribers (*)
        if (this.events.has('*')) {
            this.events.get('*').forEach(handler => {
                try {
                    handler.callback.call(handler.context, { event, data }, '*');
                } catch (error) {
                    console.error('EventBus wildcard error:', error);
                }
            });
        }
    }

    // Emit async event
    async emitAsync(event, data = null) {
        const handlers = [];
        
        if (this.events.has(event)) {
            handlers.push(...this.events.get(event));
        }
        
        const results = await Promise.all(
            handlers.map(async handler => {
                try {
                    return await handler.callback.call(handler.context, data, event);
                } catch (error) {
                    console.error(`EventBus async error in "${event}":`, error);
                    return null;
                }
            })
        );
        
        return results;
    }

    // Check if event has subscribers
    has(event) {
        return this.events.has(event) || this.onceEvents.has(event);
    }

    // Get all listeners for an event
    listeners(event) {
        const regular = this.events.get(event) || [];
        const once = this.onceEvents.get(event) || [];
        return [...regular, ...once];
    }

    // Get event history
    getHistory(event = null) {
        if (event) {
            return this.history.filter(h => h.event === event);
        }
        return [...this.history];
    }

    // Clear all subscriptions
    clear() {
        this.events.clear();
        this.onceEvents.clear();
    }

    // Debug: list all events
    debug() {
        console.group('EventBus Debug');
        console.log('Regular events:', [...this.events.keys()]);
        console.log('Once events:', [...this.onceEvents.keys()]);
        console.log('History:', this.history.slice(-10));
        console.groupEnd();
    }
}

// Event Types Constants
export const Events = {
    // App Events
    APP_READY: 'app:ready',
    APP_ERROR: 'app:error',
    
    // Auth Events
    AUTH_LOGIN: 'auth:login',
    AUTH_LOGOUT: 'auth:logout',
    AUTH_ERROR: 'auth:error',
    
    // Navigation Events
    ROUTE_CHANGE: 'route:change',
    VIEW_CHANGE: 'view:change',
    
    // Note Events
    NOTE_CREATE: 'note:create',
    NOTE_UPDATE: 'note:update',
    NOTE_DELETE: 'note:delete',
    NOTE_SELECT: 'note:select',
    NOTE_SAVE: 'note:save',
    
    // Editor Events
    EDITOR_READY: 'editor:ready',
    EDITOR_CHANGE: 'editor:change',
    EDITOR_SAVE: 'editor:save',
    EDITOR_BLUR: 'editor:blur',
    
    // Database Events
    DB_CREATE: 'db:create',
    DB_UPDATE: 'db:update',
    DB_DELETE: 'db:delete',
    DB_QUERY: 'db:query',
    
    // Health Events
    HEALTH_LOG: 'health:log',
    HEALTH_UPDATE: 'health:update',
    HABIT_COMPLETE: 'habit:complete',
    
    // Finance Events
    TRANSACTION_ADD: 'finance:transaction:add',
    BUDGET_UPDATE: 'finance:budget:update',
    
    // Trading Events
    TRADE_OPEN: 'trade:open',
    TRADE_CLOSE: 'trade:close',
    PRICE_UPDATE: 'trade:price:update',
    
    // UI Events
    THEME_CHANGE: 'ui:theme:change',
    SIDEBAR_TOGGLE: 'ui:sidebar:toggle',
    MODAL_OPEN: 'ui:modal:open',
    MODAL_CLOSE: 'ui:modal:close',
    TOAST_SHOW: 'ui:toast:show',
    COMMAND_PALETTE_TOGGLE: 'ui:command:toggle',
    
    // Sync Events
    SYNC_START: 'sync:start',
    SYNC_COMPLETE: 'sync:complete',
    SYNC_ERROR: 'sync:error',
    SYNC_CONFLICT: 'sync:conflict',
    
    // Search Events
    SEARCH_QUERY: 'search:query',
    SEARCH_RESULTS: 'search:results',
    
    // Workflow Events
    WORKFLOW_TRIGGER: 'workflow:trigger',
    WORKFLOW_COMPLETE: 'workflow:complete',
    
    // AI Events
    AI_REQUEST: 'ai:request',
    AI_RESPONSE: 'ai:response',
    AI_ERROR: 'ai:error'
};

// Create singleton instance
export const eventBus = new EventBus();
export default eventBus;
