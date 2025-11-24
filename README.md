# LifeOS - Personal Operating System

Sistema operativo personal completo para gestión de conocimiento, salud, finanzas y trading.

## 🚀 Características

### 📝 Gestión del Conocimiento (PKM)
- Editor WYSIWYG con soporte Markdown
- Bloques estructurados (texto, código, tablas, fórmulas)
- Backlinks y grafo de conocimiento
- Daily notes / Zettelkasten
- Etiquetas y taxonomías dinámicas
- Búsqueda universal

### ❤️ Salud y Bienestar
- Registro de métricas de salud
- Seguimiento de hábitos con streaks
- Diario de estado emocional
- Metas y rutinas personalizadas

### 💰 Finanzas Personales
- Control de ingresos y gastos
- Presupuestos por categoría
- Visualización de tendencias
- Exportación de reportes

### 📈 Trading
- Watchlist personalizada
- Paper trading (simulador)
- Journal de operaciones
- Análisis técnico básico

### ⚡ Funcionalidades Adicionales
- Dashboards personalizables
- Tema claro/oscuro
- Modo offline (PWA)
- Atajos de teclado
- Sincronización local

## 🛠️ Tecnologías

- **Frontend**: Vanilla JavaScript (ES6+ Modules)
- **Estilos**: CSS Custom Properties
- **Almacenamiento**: IndexedDB + LocalStorage
- **PWA**: Service Worker + Web Manifest
- **Gráficos**: Chart.js + D3.js
- **Iconos**: Lucide Icons
- **Fórmulas**: KaTeX
- **Código**: Highlight.js

## 📦 Instalación

1. Clona o descarga el repositorio:
```bash
git clone https://github.com/tu-usuario/lifeos.git
cd lifeos
```

2. Inicia un servidor local:
```bash
# Con Python
python -m http.server 8080

# Con Node.js
npx serve .

# Con PHP
php -S localhost:8080
```

3. Abre en el navegador:
```
http://localhost:8080
```

## 🎮 Uso Rápido

### Atajos de Teclado
| Atajo | Acción |
|-------|--------|
| `Ctrl+K` | Abrir paleta de comandos |
| `Ctrl+N` | Nueva nota |
| `Ctrl+S` | Guardar |
| `Ctrl+\` | Toggle sidebar |
| `Escape` | Cerrar modal/panel |

### Primeros Pasos
1. Haz clic en "Probar sin cuenta" para modo demo
2. Explora el Dashboard
3. Crea tu primera nota
4. Configura tus hábitos
5. Registra transacciones

## 📁 Estructura del Proyecto

```
LifeOS/
├── index.html          # Punto de entrada
├── manifest.json       # PWA manifest
├── sw.js              # Service Worker
├── css/
│   ├── main.css       # Imports
│   ├── variables.css  # Design tokens
│   ├── base.css       # Reset y estilos base
│   ├── layout.css     # Layout principal
│   ├── components.css # Componentes UI
│   ├── dashboard.css  # Widgets
│   ├── editor.css     # Editor de notas
│   └── modules.css    # Módulos específicos
├── js/
│   ├── app.js         # Aplicación principal
│   ├── core/
│   │   ├── config.js  # Configuración
│   │   ├── utils.js   # Utilidades
│   │   ├── eventBus.js # Sistema de eventos
│   │   ├── storage.js # IndexedDB
│   │   ├── state.js   # Estado reactivo
│   │   └── auth.js    # Autenticación
│   ├── components/
│   │   ├── layout.js  # Sidebar, TopBar
│   │   └── ui.js      # Toast, Modal, etc.
│   └── views/
│       └── index.js   # Vistas de la app
└── assets/
    └── icons/         # Iconos PWA
```

## 🔧 Configuración

Edita `js/core/config.js` para personalizar:
- Moneda por defecto
- Metas de salud
- Balance inicial de trading
- Configuración de AI
- Y más...

## 🔐 Seguridad

- Datos almacenados localmente en IndexedDB
- Sin envío de datos a servidores externos
- Cifrado disponible para datos sensibles
- Autenticación demo (reemplazar con backend real)

## 📱 PWA

LifeOS funciona como una Progressive Web App:
- Instalable en escritorio y móvil
- Funciona offline
- Actualizaciones automáticas
- Notificaciones push (configurables)

## 🤝 Contribuir

1. Fork el repositorio
2. Crea una rama para tu feature
3. Haz commit de tus cambios
4. Push a la rama
5. Abre un Pull Request

## 📄 Licencia

MIT License - Libre para uso personal y comercial.

## 🙏 Créditos

- [Lucide Icons](https://lucide.dev/)
- [Chart.js](https://www.chartjs.org/)
- [D3.js](https://d3js.org/)
- [KaTeX](https://katex.org/)
- [Highlight.js](https://highlightjs.org/)

---

**LifeOS** - Organiza tu vida, potencia tu productividad 🚀
