// LifeOS Firebase Service
// Handles authentication and database operations with Firebase

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.0/firebase-app.js';
import { 
    getAuth, 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    signOut, 
    onAuthStateChanged,
    updateProfile,
    sendPasswordResetEmail,
    GoogleAuthProvider,
    signInWithPopup
} from 'https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js';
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
    onSnapshot,
    serverTimestamp 
} from 'https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js';

// Firebase configuration - LifeOS Project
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
let app = null;
let auth = null;
let db = null;

export function initFirebase(config = null) {
    try {
        app = initializeApp(config || firebaseConfig);
        auth = getAuth(app);
        db = getFirestore(app);
        console.log('🔥 Firebase initialized successfully');
        return { app, auth, db };
    } catch (error) {
        console.error('Firebase initialization error:', error);
        throw error;
    }
}

// =============================================
// AUTHENTICATION
// =============================================

export const firebaseAuth = {
    // Register new user
    async register(email, password, displayName) {
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;
            
            // Update profile with display name
            await updateProfile(user, { displayName });
            
            // Create user document in Firestore
            await setDoc(doc(db, 'users', user.uid), {
                uid: user.uid,
                email: user.email,
                displayName: displayName,
                createdAt: serverTimestamp(),
                subscription: 'free',
                settings: {
                    theme: 'dark',
                    language: 'es'
                }
            });
            
            return {
                success: true,
                user: {
                    id: user.uid,
                    email: user.email,
                    name: displayName,
                    avatar: user.photoURL
                }
            };
        } catch (error) {
            console.error('Registration error:', error);
            throw new Error(getAuthErrorMessage(error.code));
        }
    },
    
    // Login with email/password
    async login(email, password) {
        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;
            
            // Get additional user data from Firestore
            const userDoc = await getDoc(doc(db, 'users', user.uid));
            const userData = userDoc.exists() ? userDoc.data() : {};
            
            return {
                success: true,
                user: {
                    id: user.uid,
                    email: user.email,
                    name: user.displayName || userData.displayName,
                    avatar: user.photoURL,
                    ...userData
                }
            };
        } catch (error) {
            console.error('Login error:', error);
            throw new Error(getAuthErrorMessage(error.code));
        }
    },
    
    // Login with Google
    async loginWithGoogle() {
        try {
            const provider = new GoogleAuthProvider();
            const result = await signInWithPopup(auth, provider);
            const user = result.user;
            
            // Check if user exists in Firestore, if not create
            const userDoc = await getDoc(doc(db, 'users', user.uid));
            if (!userDoc.exists()) {
                await setDoc(doc(db, 'users', user.uid), {
                    uid: user.uid,
                    email: user.email,
                    displayName: user.displayName,
                    photoURL: user.photoURL,
                    createdAt: serverTimestamp(),
                    subscription: 'free'
                });
            }
            
            return {
                success: true,
                user: {
                    id: user.uid,
                    email: user.email,
                    name: user.displayName,
                    avatar: user.photoURL
                }
            };
        } catch (error) {
            console.error('Google login error:', error);
            throw new Error(getAuthErrorMessage(error.code));
        }
    },
    
    // Logout
    async logout() {
        try {
            await signOut(auth);
            return { success: true };
        } catch (error) {
            console.error('Logout error:', error);
            throw error;
        }
    },
    
    // Password reset
    async resetPassword(email) {
        try {
            await sendPasswordResetEmail(auth, email);
            return { success: true };
        } catch (error) {
            throw new Error(getAuthErrorMessage(error.code));
        }
    },
    
    // Listen to auth state changes
    onAuthStateChanged(callback) {
        return onAuthStateChanged(auth, callback);
    },
    
    // Get current user
    getCurrentUser() {
        return auth?.currentUser;
    }
};

// =============================================
// FIRESTORE DATABASE
// =============================================

export const firebaseDB = {
    // Create document
    async create(collectionName, data, customId = null) {
        try {
            const user = auth.currentUser;
            if (!user) throw new Error('Usuario no autenticado');
            
            const docData = {
                ...data,
                userId: user.uid,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp()
            };
            
            if (customId) {
                await setDoc(doc(db, collectionName, customId), docData);
                return { id: customId, ...docData };
            } else {
                const docRef = doc(collection(db, collectionName));
                await setDoc(docRef, { ...docData, id: docRef.id });
                return { id: docRef.id, ...docData };
            }
        } catch (error) {
            console.error('Create error:', error);
            throw error;
        }
    },
    
    // Read single document
    async get(collectionName, docId) {
        try {
            const docSnap = await getDoc(doc(db, collectionName, docId));
            return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
        } catch (error) {
            console.error('Get error:', error);
            throw error;
        }
    },
    
    // Read all documents for current user
    async getAll(collectionName, orderField = 'createdAt') {
        try {
            const user = auth.currentUser;
            if (!user) throw new Error('Usuario no autenticado');
            
            const q = query(
                collection(db, collectionName),
                where('userId', '==', user.uid),
                orderBy(orderField, 'desc')
            );
            
            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            console.error('GetAll error:', error);
            throw error;
        }
    },
    
    // Update document
    async update(collectionName, docId, data) {
        try {
            await updateDoc(doc(db, collectionName, docId), {
                ...data,
                updatedAt: serverTimestamp()
            });
            return { id: docId, ...data };
        } catch (error) {
            console.error('Update error:', error);
            throw error;
        }
    },
    
    // Delete document
    async delete(collectionName, docId) {
        try {
            await deleteDoc(doc(db, collectionName, docId));
            return { success: true };
        } catch (error) {
            console.error('Delete error:', error);
            throw error;
        }
    },
    
    // Real-time listener
    subscribe(collectionName, callback, orderField = 'createdAt') {
        const user = auth.currentUser;
        if (!user) return () => {};
        
        const q = query(
            collection(db, collectionName),
            where('userId', '==', user.uid),
            orderBy(orderField, 'desc')
        );
        
        return onSnapshot(q, (snapshot) => {
            const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            callback(data);
        });
    }
};

// =============================================
// ERROR MESSAGES
// =============================================

function getAuthErrorMessage(code) {
    const messages = {
        'auth/email-already-in-use': 'Este correo ya está registrado',
        'auth/invalid-email': 'El correo electrónico no es válido',
        'auth/operation-not-allowed': 'Operación no permitida',
        'auth/weak-password': 'La contraseña es muy débil (mínimo 6 caracteres)',
        'auth/user-disabled': 'Esta cuenta ha sido deshabilitada',
        'auth/user-not-found': 'No existe una cuenta con este correo',
        'auth/wrong-password': 'Contraseña incorrecta',
        'auth/invalid-credential': 'Credenciales inválidas',
        'auth/too-many-requests': 'Demasiados intentos. Intenta más tarde',
        'auth/popup-closed-by-user': 'Se cerró la ventana de autenticación'
    };
    return messages[code] || 'Error de autenticación';
}

// Export instances
export { app, auth, db };
