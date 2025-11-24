# 🔥 Guía de Configuración de Firebase para LifeOS

## Paso 1: Crear Proyecto en Firebase Console

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Haz clic en **"Agregar proyecto"** o **"Create a project"**
3. Nombre del proyecto: `LifeOS` (o el que prefieras)
4. **Google Analytics**: Puedes desactivarlo para empezar (opcional)
5. Haz clic en **"Crear proyecto"**

---

## Paso 2: Configurar Authentication

1. En el menú lateral, ve a **Build → Authentication**
2. Haz clic en **"Comenzar"** o **"Get started"**
3. En la pestaña **"Sign-in method"**, habilita:
   - **Email/Password** → Activar → Guardar
   - **Google** (opcional) → Activar → Selecciona tu email → Guardar

---

## Paso 3: Configurar Firestore Database

1. En el menú lateral, ve a **Build → Firestore Database**
2. Haz clic en **"Crear base de datos"**
3. Selecciona **"Modo de producción"** (o "test" para desarrollo)
4. Selecciona la ubicación: **us-central1** (o la más cercana)
5. Haz clic en **"Habilitar"**

### Reglas de Seguridad (Firestore Rules)
Ve a **Firestore → Rules** y pega estas reglas:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users collection
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Notes collection
    match /notes/{noteId} {
      allow read, write: if request.auth != null && resource.data.userId == request.auth.uid;
      allow create: if request.auth != null;
    }
    
    // Habits collection
    match /habits/{habitId} {
      allow read, write: if request.auth != null && resource.data.userId == request.auth.uid;
      allow create: if request.auth != null;
    }
    
    // Finance collection
    match /finance/{transactionId} {
      allow read, write: if request.auth != null && resource.data.userId == request.auth.uid;
      allow create: if request.auth != null;
    }
    
    // Health/Game data
    match /healthGame/{docId} {
      allow read, write: if request.auth != null && resource.data.userId == request.auth.uid;
      allow create: if request.auth != null;
    }
    
    // User settings
    match /settings/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

---

## Paso 4: Obtener Configuración del Proyecto

1. En Firebase Console, haz clic en el **ícono de engranaje** ⚙️ (junto a "Project Overview")
2. Selecciona **"Configuración del proyecto"**
3. Baja hasta **"Tus apps"**
4. Haz clic en el ícono **"</>"** (Web)
5. Registra tu app con el nombre: `LifeOS Web`
6. **NO** marques Firebase Hosting por ahora
7. Haz clic en **"Registrar app"**
8. **COPIA** el objeto `firebaseConfig`:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "tu-proyecto.firebaseapp.com",
  projectId: "tu-proyecto",
  storageBucket: "tu-proyecto.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
};
```

---

## Paso 5: Configurar en LifeOS

1. Abre el archivo `js/services/firebase.js`
2. Reemplaza el `firebaseConfig` con TUS datos:

```javascript
const firebaseConfig = {
    apiKey: "TU_API_KEY",
    authDomain: "TU_PROYECTO.firebaseapp.com",
    projectId: "TU_PROJECT_ID",
    storageBucket: "TU_PROYECTO.appspot.com",
    messagingSenderId: "TU_SENDER_ID",
    appId: "TU_APP_ID"
};
```

---

## Paso 6: Estructura de Colecciones en Firestore

LifeOS usará las siguientes colecciones:

| Colección | Descripción |
|-----------|-------------|
| `users` | Perfil del usuario |
| `notes` | Notas del usuario |
| `habits` | Hábitos |
| `finance` | Transacciones financieras |
| `healthGame` | Estado del juego de salud |
| `settings` | Configuraciones personales |

---

## Paso 7: Testing

1. Ejecuta LifeOS
2. Intenta registrar un nuevo usuario
3. Verifica en Firebase Console → Authentication que el usuario aparezca
4. Verifica en Firestore que se creen los documentos

---

## 🔒 Seguridad Importante

- **NUNCA** subas tu `firebaseConfig` a un repositorio público
- Usa **variables de entorno** en producción
- Las reglas de Firestore protegen que cada usuario solo vea sus datos

---

## 📱 Dominios Autorizados (para Google Login)

1. Ve a **Authentication → Settings → Authorized domains**
2. Agrega los dominios donde correrá tu app:
   - `localhost`
   - Tu dominio de producción (ej: `lifeos.tudominio.com`)

---

## ❓ Problemas Comunes

### Error: "Firebase App not initialized"
- Asegúrate de llamar `initFirebase()` antes de usar cualquier servicio

### Error: "Permission denied"
- Revisa las reglas de Firestore
- Asegúrate de estar autenticado antes de acceder a datos

### Error: "Auth domain not authorized"
- Agrega tu dominio en Authentication → Settings → Authorized domains

---

## 📞 Soporte

Si tienes problemas, revisa:
- [Firebase Docs](https://firebase.google.com/docs)
- [Firebase Console](https://console.firebase.google.com/)
