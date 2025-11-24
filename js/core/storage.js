// LifeOS Storage System - Firestore + IndexedDB + LocalStorage
import { CONFIG } from './config.js';
import { eventBus, Events } from './eventBus.js';

// Firebase imports for Firestore
import { 
    getFirestore, 
    collection, 
    doc, 
    setDoc, 
    getDoc, 
    getDocs, 
    updateDoc, 
    deleteDoc, 
    query, 
    where, 
    orderBy,
    serverTimestamp 
} from 'https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js';

class StorageManager {
    constructor() {
        this.db = null; // IndexedDB
        this.firestore = null; // Firestore
        this.dbName = 'LifeOS_DB';
        this.dbVersion = 1;
        this.stores = {
            notes: 'notes',
            databases: 'databases',
            health: 'health',
            finance: 'finance',
            trading: 'trading',
            habits: 'habits',
            workflows: 'workflows',
            settings: 'settings',
            sync: 'sync'
        };
        this.cache = new Map();
        this.pendingWrites = new Map();
        this.writeDebounce = 1000;
        this.useFirestore = true; // Flag to enable/disable Firestore
    }
    
    // Get current Firebase user ID
    getCurrentUserId() {
        try {
            const auth = getAuth();
            return auth?.currentUser?.uid || null;
        } catch {
            return null;
        }
    }
    
    // Get Firestore instance
    getFirestore() {
        if (!this.firestore) {
            try {
                this.firestore = getFirestore();
            } catch (e) {
                console.log('Firestore not available:', e);
            }
        }
        return this.firestore;
    }
    
    // Check if should use Firestore
    shouldUseFirestore() {
        return this.useFirestore && this.getCurrentUserId() && this.getFirestore();
    }

    // Initialize IndexedDB with timeout
    async init() {
        return new Promise((resolve) => {
            // Timeout after 3 seconds
            const timeout = setTimeout(() => {
                console.warn('⚠️ IndexedDB timeout - continuing without local DB');
                resolve(null);
            }, 3000);
            
            const request = indexedDB.open(this.dbName, this.dbVersion);

            request.onerror = () => {
                clearTimeout(timeout);
                console.error('IndexedDB error:', request.error);
                resolve(null); // Don't reject, just continue
            };
            
            request.onsuccess = () => {
                clearTimeout(timeout);
                this.db = request.result;
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                
                // Create object stores
                Object.values(this.stores).forEach(storeName => {
                    if (!db.objectStoreNames.contains(storeName)) {
                        const store = db.createObjectStore(storeName, { keyPath: 'id' });
                        store.createIndex('updatedAt', 'updatedAt', { unique: false });
                        store.createIndex('createdAt', 'createdAt', { unique: false });
                        
                        if (storeName === 'notes') {
                            store.createIndex('title', 'title', { unique: false });
                            store.createIndex('parentId', 'parentId', { unique: false });
                            store.createIndex('type', 'type', { unique: false });
                        }
                    }
                });
            };
        });
    }

    // Generic CRUD Operations - Now with Firestore support
    async create(storeName, data) {
        const item = {
            ...data,
            id: data.id || this.generateId(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        // Try Firestore first
        if (this.shouldUseFirestore()) {
            try {
                const userId = this.getCurrentUserId();
                const fs = this.getFirestore();
                const docRef = doc(fs, storeName, item.id);
                await setDoc(docRef, {
                    ...item,
                    userId: userId,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp()
                });
                console.log(`✅ Saved to Firestore: ${storeName}/${item.id}`);
            } catch (e) {
                console.error('Firestore create error:', e);
            }
        }
        
        // Also save to IndexedDB as cache
        await this.put(storeName, item);
        this.cache.set(`${storeName}:${item.id}`, item);
        return item;
    }

    async read(storeName, id) {
        const cacheKey = `${storeName}:${id}`;
        if (this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        // Try Firestore first
        if (this.shouldUseFirestore()) {
            try {
                const fs = this.getFirestore();
                const docSnap = await getDoc(doc(fs, storeName, id));
                if (docSnap.exists()) {
                    const data = { id: docSnap.id, ...docSnap.data() };
                    this.cache.set(cacheKey, data);
                    return data;
                }
            } catch (e) {
                console.log('Firestore read fallback to IndexedDB:', e);
            }
        }

        // Fallback to IndexedDB
        if (!this.db) {
            return null; // No local DB available
        }
        
        return new Promise((resolve, reject) => {
            try {
                const transaction = this.db.transaction(storeName, 'readonly');
                const store = transaction.objectStore(storeName);
                const request = store.get(id);

                request.onsuccess = () => {
                    const result = request.result;
                    if (result) this.cache.set(cacheKey, result);
                    resolve(result);
                };
                request.onerror = () => reject(request.error);
            } catch (e) {
                resolve(null);
            }
        });
    }

    async update(storeName, id, updates) {
        const existing = await this.read(storeName, id);
        if (!existing) throw new Error(`Item ${id} not found in ${storeName}`);

        const updated = {
            ...existing,
            ...updates,
            id,
            updatedAt: new Date().toISOString()
        };

        // Try Firestore first
        if (this.shouldUseFirestore()) {
            try {
                const fs = this.getFirestore();
                await updateDoc(doc(fs, storeName, id), {
                    ...updates,
                    updatedAt: serverTimestamp()
                });
            } catch (e) {
                console.error('Firestore update error:', e);
            }
        }

        await this.put(storeName, updated);
        this.cache.set(`${storeName}:${id}`, updated);
        return updated;
    }

    async delete(storeName, id) {
        // Try Firestore first
        if (this.shouldUseFirestore()) {
            try {
                const fs = this.getFirestore();
                await deleteDoc(doc(fs, storeName, id));
            } catch (e) {
                console.error('Firestore delete error:', e);
            }
        }

        // Skip if IndexedDB not available
        if (!this.db) {
            this.cache.delete(`${storeName}:${id}`);
            return true;
        }

        return new Promise((resolve, reject) => {
            try {
                const transaction = this.db.transaction(storeName, 'readwrite');
                const store = transaction.objectStore(storeName);
                const request = store.delete(id);

                request.onsuccess = () => {
                    this.cache.delete(`${storeName}:${id}`);
                    resolve(true);
                };
                request.onerror = () => reject(request.error);
            } catch (e) {
                this.cache.delete(`${storeName}:${id}`);
                resolve(true);
            }
        });
    }

    // Put (create or update) - Now checks if IndexedDB is available
    async put(storeName, item) {
        // Skip if IndexedDB is not available
        if (!this.db) {
            console.log('IndexedDB not available, skipping local save');
            return item;
        }
        
        return new Promise((resolve, reject) => {
            try {
                const transaction = this.db.transaction(storeName, 'readwrite');
                const store = transaction.objectStore(storeName);
                const request = store.put(item);

                request.onsuccess = () => resolve(item);
                request.onerror = () => reject(request.error);
            } catch (e) {
                console.warn('IndexedDB put error:', e);
                resolve(item); // Don't fail, just skip local storage
            }
        });
    }

    // Get all items from a store - Now with Firestore support
    async getAll(storeName, options = {}) {
        const { limit: itemLimit, offset = 0, orderBy: orderField = 'updatedAt', order = 'desc' } = options;

        // Try Firestore first
        if (this.shouldUseFirestore()) {
            try {
                const userId = this.getCurrentUserId();
                const fs = this.getFirestore();
                const q = query(
                    collection(fs, storeName),
                    where('userId', '==', userId)
                );
                const snapshot = await getDocs(q);
                let results = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                
                // Sort locally (Firestore requires composite indexes for multiple orderBy)
                results.sort((a, b) => {
                    const aVal = a[orderField] || '';
                    const bVal = b[orderField] || '';
                    if (order === 'desc') return bVal > aVal ? 1 : -1;
                    return aVal > bVal ? 1 : -1;
                });
                
                // Pagination
                if (itemLimit) {
                    results = results.slice(offset, offset + itemLimit);
                }
                
                return results;
            } catch (e) {
                console.log('Firestore getAll fallback to IndexedDB:', e);
            }
        }

        // Fallback to IndexedDB
        if (!this.db) {
            return []; // No local DB available
        }
        
        return new Promise((resolve, reject) => {
            try {
                const transaction = this.db.transaction(storeName, 'readonly');
                const store = transaction.objectStore(storeName);
                const request = store.getAll();

                request.onsuccess = () => {
                    let results = request.result || [];
                    
                    // Sort
                    results.sort((a, b) => {
                        const aVal = a[orderField];
                        const bVal = b[orderField];
                        if (order === 'desc') return bVal > aVal ? 1 : -1;
                        return aVal > bVal ? 1 : -1;
                    });
                    
                    // Pagination
                    if (itemLimit) {
                        results = results.slice(offset, offset + itemLimit);
                    }
                    
                    resolve(results);
                };
                request.onerror = () => reject(request.error);
            } catch (e) {
                resolve([]);
            }
        });
    }

    // Query with filter
    async query(storeName, filter = {}) {
        const all = await this.getAll(storeName);
        return all.filter(item => {
            return Object.entries(filter).every(([key, value]) => {
                if (typeof value === 'function') return value(item[key]);
                if (Array.isArray(value)) return value.includes(item[key]);
                return item[key] === value;
            });
        });
    }

    // Search across stores
    async search(query, stores = Object.values(this.stores)) {
        const results = [];
        const lowerQuery = query.toLowerCase();

        for (const storeName of stores) {
            const items = await this.getAll(storeName);
            const matches = items.filter(item => {
                return JSON.stringify(item).toLowerCase().includes(lowerQuery);
            }).map(item => ({ ...item, _store: storeName }));
            results.push(...matches);
        }

        return results;
    }

    // Bulk operations
    async bulkCreate(storeName, items) {
        const results = [];
        for (const item of items) {
            results.push(await this.create(storeName, item));
        }
        return results;
    }

    async bulkUpdate(storeName, updates) {
        const results = [];
        for (const { id, ...data } of updates) {
            results.push(await this.update(storeName, id, data));
        }
        return results;
    }

    async bulkDelete(storeName, ids) {
        for (const id of ids) {
            await this.delete(storeName, id);
        }
        return true;
    }

    // Clear a store
    async clearStore(storeName) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(storeName, 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.clear();

            request.onsuccess = () => {
                // Clear cache for this store
                for (const key of this.cache.keys()) {
                    if (key.startsWith(`${storeName}:`)) {
                        this.cache.delete(key);
                    }
                }
                resolve(true);
            };
            request.onerror = () => reject(request.error);
        });
    }

    // Export data
    async exportData(stores = Object.values(this.stores)) {
        const data = {};
        for (const storeName of stores) {
            data[storeName] = await this.getAll(storeName);
        }
        return {
            version: this.dbVersion,
            exportedAt: new Date().toISOString(),
            data
        };
    }

    // Import data
    async importData(exportedData, merge = false) {
        const { data } = exportedData;
        
        for (const [storeName, items] of Object.entries(data)) {
            if (!merge) {
                await this.clearStore(storeName);
            }
            await this.bulkCreate(storeName, items);
        }
        
        return true;
    }

    // LocalStorage helpers for settings
    getLocal(key, defaultValue = null) {
        try {
            const prefixedKey = CONFIG.STORAGE_PREFIX + key;
            const item = localStorage.getItem(prefixedKey);
            return item ? JSON.parse(item) : defaultValue;
        } catch {
            return defaultValue;
        }
    }

    setLocal(key, value) {
        try {
            const prefixedKey = CONFIG.STORAGE_PREFIX + key;
            localStorage.setItem(prefixedKey, JSON.stringify(value));
            return true;
        } catch {
            return false;
        }
    }

    removeLocal(key) {
        const prefixedKey = CONFIG.STORAGE_PREFIX + key;
        localStorage.removeItem(prefixedKey);
    }

    // Generate unique ID
    generateId() {
        return `${Date.now().toString(36)}${Math.random().toString(36).substr(2, 9)}`;
    }

    // Get storage stats
    async getStats() {
        const stats = {};
        for (const storeName of Object.values(this.stores)) {
            const items = await this.getAll(storeName);
            stats[storeName] = {
                count: items.length,
                size: new Blob([JSON.stringify(items)]).size
            };
        }
        return stats;
    }

    // Clear all data
    async clearAll() {
        for (const storeName of Object.values(this.stores)) {
            await this.clearStore(storeName);
        }
        // Clear localStorage
        Object.keys(localStorage).forEach(key => {
            if (key.startsWith(CONFIG.STORAGE_PREFIX)) {
                localStorage.removeItem(key);
            }
        });
        this.cache.clear();
        return true;
    }
}

// Singleton instance
export const storage = new StorageManager();
export default storage;
