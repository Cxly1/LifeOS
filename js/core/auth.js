// LifeOS Authentication System - Firebase Integrated
import { store, actions } from './state.js';
import { storage } from './storage.js';
import { eventBus, Events } from './eventBus.js';
import { CONFIG } from './config.js';
import Utils from './utils.js';

// Firebase imports
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.0/firebase-app.js';
import { 
    getAuth, 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    signOut, 
    onAuthStateChanged,
    updateProfile
} from 'https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js';
import { 
    getFirestore, 
    doc, 
    setDoc, 
    getDoc,
    serverTimestamp 
} from 'https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js';

// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyDDvbFvDVmMDtTsottzenIgKCtCLL3JNOw",
    authDomain: "lifeos-4d08d.firebaseapp.com",
    projectId: "lifeos-4d08d",
    storageBucket: "lifeos-4d08d.firebasestorage.app",
    messagingSenderId: "945192694090",
    appId: "1:945192694090:web:5ef33c7d7daa2b08c111b3",
    measurementId: "G-3W6V5TBNG1"
};

// Initialize Firebase
const firebaseApp = initializeApp(firebaseConfig);
const firebaseAuth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);

class AuthManager {
    constructor() {
        this.tokenKey = CONFIG.STORAGE_PREFIX + CONFIG.STORAGE_KEYS.TOKEN;
        this.userKey = CONFIG.STORAGE_PREFIX + CONFIG.STORAGE_KEYS.USER;
        this.firebaseAuth = firebaseAuth;
        this.db = db;
    }

    // Initialize auth state with timeout
    async init() {
        return new Promise((resolve) => {
            let resolved = false;
            
            // Timeout after 5 seconds - show login screen if Firebase is slow
            const timeout = setTimeout(() => {
                if (!resolved) {
                    console.log('⚠️ Firebase auth timeout - showing login screen');
                    resolved = true;
                    actions.setUser(null);
                    actions.setAuthenticated(false);
                    resolve(false);
                }
            }, 5000);
            
            onAuthStateChanged(this.firebaseAuth, async (firebaseUser) => {
                if (resolved) return; // Already timed out
                clearTimeout(timeout);
                resolved = true;
                
                if (firebaseUser) {
                    // User is signed in
                    console.log('✅ Firebase user found:', firebaseUser.email);
                    const user = {
                        id: firebaseUser.uid,
                        email: firebaseUser.email,
                        name: firebaseUser.displayName || firebaseUser.email.split('@')[0],
                        avatar: firebaseUser.photoURL,
                        createdAt: firebaseUser.metadata.creationTime
                    };
                    
                    // Get additional user data from Firestore
                    try {
                        const userDoc = await getDoc(doc(this.db, 'users', firebaseUser.uid));
                        if (userDoc.exists()) {
                            Object.assign(user, userDoc.data());
                        }
                    } catch (e) {
                        console.log('Could not fetch user data:', e);
                    }
                    
                    this.setStoredUser(user, true);
                    actions.setUser(user);
                    actions.setAuthenticated(true);
                    resolve(true);
                } else {
                    // User is signed out
                    console.log('ℹ️ No Firebase user - showing login');
                    actions.setUser(null);
                    actions.setAuthenticated(false);
                    resolve(false);
                }
            });
        });
    }

    // Login with email/password - REAL FIREBASE AUTH
    async login(email, password, remember = false) {
        try {
            if (!email || !password) {
                throw new Error('Email y contraseña son requeridos');
            }

            const userCredential = await signInWithEmailAndPassword(this.firebaseAuth, email, password);
            const firebaseUser = userCredential.user;
            
            const user = {
                id: firebaseUser.uid,
                email: firebaseUser.email,
                name: firebaseUser.displayName || firebaseUser.email.split('@')[0],
                avatar: firebaseUser.photoURL,
                createdAt: firebaseUser.metadata.creationTime
            };
            
            // Get additional user data from Firestore
            try {
                const userDoc = await getDoc(doc(this.db, 'users', firebaseUser.uid));
                if (userDoc.exists()) {
                    Object.assign(user, userDoc.data());
                }
            } catch (e) {
                console.log('Could not fetch user data:', e);
            }
            
            this.setStoredUser(user, remember);
            actions.setUser(user);
            actions.setAuthenticated(true);
            
            eventBus.emit(Events.AUTH_LOGIN, user);
            
            return { success: true, user };
        } catch (error) {
            const errorMessage = this.getErrorMessage(error.code);
            eventBus.emit(Events.AUTH_ERROR, errorMessage);
            throw new Error(errorMessage);
        }
    }

    // Register new user - REAL FIREBASE AUTH
    async register(name, email, password) {
        try {
            if (!name || !email || !password) {
                throw new Error('Todos los campos son requeridos');
            }

            if (password.length < 6) {
                throw new Error('La contraseña debe tener al menos 6 caracteres');
            }

            // Create user in Firebase Auth
            const userCredential = await createUserWithEmailAndPassword(this.firebaseAuth, email, password);
            const firebaseUser = userCredential.user;
            
            // Update profile with display name
            await updateProfile(firebaseUser, { displayName: name });
            
            const user = {
                id: firebaseUser.uid,
                email: firebaseUser.email,
                name: name,
                avatar: null,
                createdAt: new Date().toISOString(),
                subscription: 'free'
            };

            // Save user data to Firestore
            await setDoc(doc(this.db, 'users', firebaseUser.uid), {
                uid: firebaseUser.uid,
                email: user.email,
                displayName: name,
                createdAt: serverTimestamp(),
                subscription: 'free',
                settings: {
                    theme: 'dark',
                    language: 'es'
                }
            });
            
            this.setStoredUser(user, true);
            actions.setUser(user);
            actions.setAuthenticated(true);
            
            // Create initial data for new user
            await this.initializeUserData(user);
            
            eventBus.emit(Events.AUTH_LOGIN, user);
            
            return { success: true, user };
        } catch (error) {
            const errorMessage = this.getErrorMessage(error.code) || error.message;
            eventBus.emit(Events.AUTH_ERROR, errorMessage);
            throw new Error(errorMessage);
        }
    }

    // Demo login (creates a temporary local session for testing)
    async demoLogin() {
        const user = {
            id: 'demo_user_' + Date.now(),
            email: 'demo@lifeos.app',
            name: 'Usuario Demo',
            avatar: null,
            createdAt: new Date().toISOString(),
            subscription: 'pro',
            isDemo: true
        };
        
        this.setStoredUser(user, false);
        actions.setUser(user);
        actions.setAuthenticated(true);
        
        // Try to create welcome note, but don't fail if storage isn't available
        try {
            await this.initializeUserData(user);
        } catch (e) {
            console.log('Could not create initial data for demo:', e);
        }
        
        eventBus.emit(Events.AUTH_LOGIN, user);
        
        return { success: true, user };
    }

    // Initialize user data - Only welcome note, no demo data
    async initializeUserData(user) {
        // Create welcome note with proper HTML formatting
        await storage.create('notes', {
            title: '👋 Bienvenido a LifeOS',
            content: `<h1>🚀 Bienvenido a LifeOS</h1>
<p>Tu <strong>sistema operativo personal</strong> para organizar tu vida de manera inteligente.</p>

<h2>✨ ¿Qué puedes hacer aquí?</h2>
<ul>
    <li><strong>📝 Notas</strong> - Organiza tus ideas y conocimiento</li>
    <li><strong>❤️ Salud</strong> - Cuida tu bienestar con tu mascota virtual</li>
    <li><strong>💰 Finanzas</strong> - Controla tus gastos e ingresos</li>
    <li><strong>📈 Trading</strong> - Monitorea tus inversiones</li>
    <li><strong>🎯 Hábitos</strong> - Construye rutinas positivas</li>
    <li><strong>📚 Moodle</strong> - Sincroniza tus tareas escolares</li>
</ul>

<h2>🎯 Primeros pasos</h2>
<ol>
    <li>Explora el <strong>Dashboard</strong> para ver tu resumen</li>
    <li>Visita <strong>Salud</strong> y conoce a tu mascota Blobby</li>
    <li>Conecta tu <strong>Moodle</strong> en Integraciones</li>
    <li>Crea tu primera nota con el botón <strong>+ Nueva Nota</strong></li>
</ol>

<h2>💡 Tip</h2>
<p>Usa <kbd>Ctrl</kbd> + <kbd>K</kbd> para abrir la paleta de comandos rápidos.</p>

<hr>
<p><em>¡Disfruta organizando tu vida! 🌟</em></p>`,
            type: 'note',
            tags: ['bienvenida', 'tutorial'],
            icon: '👋',
            isFavorite: true,
            parentId: null
        });
    }

    // Logout - FIREBASE
    async logout() {
        try {
            // Sign out from Firebase
            await signOut(this.firebaseAuth);
        } catch (e) {
            console.log('Firebase signout error:', e);
        }
        
        this.clearToken();
        this.clearStoredUser();
        
        actions.setUser(null);
        actions.setAuthenticated(false);
        store.reset();
        
        eventBus.emit(Events.AUTH_LOGOUT);
        
        return { success: true };
    }
    
    // Get user-friendly error messages
    getErrorMessage(code) {
        const messages = {
            'auth/email-already-in-use': 'Este correo ya está registrado',
            'auth/invalid-email': 'El correo electrónico no es válido',
            'auth/operation-not-allowed': 'Operación no permitida',
            'auth/weak-password': 'La contraseña es muy débil (mínimo 6 caracteres)',
            'auth/user-disabled': 'Esta cuenta ha sido deshabilitada',
            'auth/user-not-found': 'No existe una cuenta con este correo',
            'auth/wrong-password': 'Contraseña incorrecta',
            'auth/invalid-credential': 'Credenciales inválidas. Verifica tu correo y contraseña',
            'auth/too-many-requests': 'Demasiados intentos fallidos. Intenta más tarde',
            'auth/network-request-failed': 'Error de conexión. Verifica tu internet'
        };
        return messages[code] || null;
    }

    // Update profile
    async updateProfile(updates) {
        const currentUser = store.get('user.profile');
        const updatedUser = { ...currentUser, ...updates };
        
        this.setStoredUser(updatedUser, true);
        actions.setUser(updatedUser);
        
        return updatedUser;
    }

    // Change password
    async changePassword(currentPassword, newPassword) {
        await Utils.sleep(500);
        
        if (newPassword.length < 8) {
            throw new Error('La nueva contraseña debe tener al menos 8 caracteres');
        }
        
        // In a real app, this would call the API
        return { success: true };
    }

    // Token management
    generateToken() {
        return `lifeos_${Date.now()}_${Math.random().toString(36).substr(2)}`;
    }

    getToken() {
        return localStorage.getItem(this.tokenKey) || sessionStorage.getItem(this.tokenKey);
    }

    setToken(token, persist = false) {
        if (persist) {
            localStorage.setItem(this.tokenKey, token);
        } else {
            sessionStorage.setItem(this.tokenKey, token);
        }
    }

    clearToken() {
        localStorage.removeItem(this.tokenKey);
        sessionStorage.removeItem(this.tokenKey);
    }

    // User storage
    getStoredUser() {
        const stored = localStorage.getItem(this.userKey) || sessionStorage.getItem(this.userKey);
        return stored ? JSON.parse(stored) : null;
    }

    setStoredUser(user, persist = false) {
        const data = JSON.stringify(user);
        if (persist) {
            localStorage.setItem(this.userKey, data);
        } else {
            sessionStorage.setItem(this.userKey, data);
        }
    }

    clearStoredUser() {
        localStorage.removeItem(this.userKey);
        sessionStorage.removeItem(this.userKey);
    }

    // Check if authenticated
    isAuthenticated() {
        return store.get('user.isAuthenticated');
    }

    // Get current user
    getCurrentUser() {
        return store.get('user.profile');
    }

    // Password strength checker
    checkPasswordStrength(password) {
        let strength = 0;
        const checks = {
            length: password.length >= 8,
            lowercase: /[a-z]/.test(password),
            uppercase: /[A-Z]/.test(password),
            numbers: /\d/.test(password),
            special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
        };

        Object.values(checks).forEach(passed => {
            if (passed) strength++;
        });

        return {
            score: strength,
            level: strength <= 2 ? 'weak' : strength <= 3 ? 'medium' : 'strong',
            checks
        };
    }
}

// Singleton instance
export const auth = new AuthManager();
export default auth;
