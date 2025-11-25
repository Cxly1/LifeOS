// LifeOS Layout Components
import { store, actions } from '../core/state.js';
import { auth } from '../core/auth.js';
import { storage } from '../core/storage.js';
import Utils from '../core/utils.js';
import { showToast, showQuickAddModal } from './ui.js';

export function renderSidebar() {
    const sidebar = document.getElementById('sidebar');
    const user = store.get('user.profile');
    const currentView = store.get('app.currentView');

    // Create overlay for mobile if it doesn't exist
    if (!document.getElementById('sidebar-overlay')) {
        const overlay = document.createElement('div');
        overlay.id = 'sidebar-overlay';
        overlay.className = 'sidebar-overlay';
        document.body.appendChild(overlay);
    }

    const isCollapsed = store.get('ui.sidebarCollapsed');
    sidebar.innerHTML = `
        <div class="sidebar-header">
            <div class="logo"><i data-lucide="orbit"></i><span>LifeOS</span></div>
            <button class="sidebar-toggle" id="sidebar-toggle" title="${isCollapsed ? 'Expandir' : 'Colapsar'}">
                <i data-lucide="${isCollapsed ? 'panel-right-close' : 'panel-left-close'}"></i>
            </button>
            <button class="mobile-close-sidebar" id="mobile-close-sidebar">
                <i data-lucide="x"></i>
            </button>
        </div>
        <div class="sidebar-search">
            <div class="search-wrapper">
                <i data-lucide="search"></i>
                <input type="text" id="global-search" placeholder="Buscar... (Ctrl+K)">
                <kbd>⌘K</kbd>
            </div>
        </div>
        <nav class="sidebar-nav">
            <div class="nav-section">
                <div class="nav-section-title">Principal</div>
                <ul class="nav-list">
                    ${navItem('dashboard', 'layout-dashboard', 'Dashboard', currentView)}
                    ${navItem('today', 'calendar-check', 'Hoy', currentView)}
                    ${navItem('calendar', 'calendar', 'Calendario', currentView)}
                </ul>
            </div>
            <div class="nav-section">
                <div class="nav-section-title"><span>Conocimiento</span><button class="nav-section-action" id="new-note-btn"><i data-lucide="plus"></i></button></div>
                <ul class="nav-list">
                    ${navItem('notes', 'file-text', 'Notas', currentView)}
                    ${navItem('daily-notes', 'book-open', 'Daily Notes', currentView)}
                    ${navItem('graph', 'git-branch', 'Grafo', currentView)}
                    ${navItem('databases', 'database', 'Bases de Datos', currentView)}
                </ul>
            </div>
            <div class="nav-section">
                <div class="nav-section-title">Módulos</div>
                <ul class="nav-list">
                    ${navItem('health', 'heart-pulse', 'Salud', currentView)}
                    ${navItem('habits', 'target', 'Hábitos', currentView)}
                    ${navItem('finance', 'wallet', 'Finanzas', currentView)}
                    ${navItem('trading', 'candlestick-chart', 'Trading', currentView)}
                    ${navItem('goals', 'flag', 'Metas', currentView)}
                </ul>
            </div>
            <div class="nav-section">
                <div class="nav-section-title">Sistema</div>
                <ul class="nav-list">
                    ${navItem('workflows', 'workflow', 'Workflows', currentView)}
                    ${navItem('integrations', 'plug', 'Integraciones', currentView)}
                    ${navItem('settings', 'settings', 'Configuración', currentView)}
                </ul>
            </div>
        </nav>
        <div class="sidebar-footer">
            <div class="user-menu" id="user-menu">
                <div class="user-avatar">${Utils.getInitials(user?.name || 'U')}</div>
                <div class="user-info">
                    <span class="user-name">${user?.name || 'Usuario'}</span>
                    <span class="user-plan">${user?.subscription === 'pro' ? 'Plan Pro' : 'Plan Free'}</span>
                </div>
            </div>
            <div class="sidebar-actions">
                <button class="sidebar-action" id="theme-toggle"><i data-lucide="${store.get('ui.theme') === 'dark' ? 'sun' : 'moon'}"></i></button>
                <button class="sidebar-action" id="logout-btn"><i data-lucide="log-out"></i></button>
            </div>
        </div>
    `;

    if (store.get('ui.sidebarCollapsed')) sidebar.classList.add('collapsed');
    if (window.lucide) lucide.createIcons();
    setupSidebarListeners();
}

function navItem(view, icon, label, currentView) {
    return `<li class="nav-item ${currentView === view ? 'active' : ''}" data-view="${view}"><i data-lucide="${icon}"></i><span>${label}</span></li>`;
}

// Function to close mobile sidebar
function closeMobileSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    sidebar?.classList.remove('open');
    overlay?.classList.remove('active');
}

// Function to open mobile sidebar
window.openMobileSidebar = function() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    sidebar?.classList.add('open');
    overlay?.classList.add('active');
};

export function setupSidebarListeners() {
    document.querySelectorAll('.nav-item[data-view]').forEach(item => {
        item.addEventListener('click', () => {
            document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            actions.setView(item.dataset.view);
            // Close sidebar on mobile after selecting
            if (window.innerWidth <= 1024) {
                closeMobileSidebar();
            }
        });
    });
    
    // Mobile close button
    document.getElementById('mobile-close-sidebar')?.addEventListener('click', closeMobileSidebar);
    
    // Overlay click to close
    document.getElementById('sidebar-overlay')?.addEventListener('click', closeMobileSidebar);
    
    document.getElementById('sidebar-toggle')?.addEventListener('click', () => {
        actions.toggleSidebar();
        const sidebar = document.getElementById('sidebar');
        sidebar.classList.toggle('collapsed');
        // Re-render to update icon
        renderSidebar();
    });
    
    // Also add new note button handler
    document.getElementById('new-note-btn')?.addEventListener('click', () => {
        window.LifeOS?.createNewNote();
    });
    document.getElementById('theme-toggle')?.addEventListener('click', () => {
        actions.toggleTheme();
        renderSidebar();
    });
    document.getElementById('logout-btn')?.addEventListener('click', () => auth.logout());
    document.getElementById('global-search')?.addEventListener('focus', () => actions.toggleCommandPalette());
}

export function renderTopBar() {
    const topBar = document.getElementById('top-bar');
    const currentView = store.get('app.currentView');
    const titles = { dashboard: 'Dashboard', notes: 'Notas', health: 'Salud', habits: 'Hábitos', finance: 'Finanzas', trading: 'Trading', settings: 'Configuración', graph: 'Grafo' };

    topBar.innerHTML = `
        <div class="top-bar-left">
            <button class="mobile-menu-toggle" id="mobile-menu"><i data-lucide="menu"></i></button>
            <nav class="breadcrumbs" id="breadcrumbs"><span class="breadcrumb-item">${titles[currentView] || currentView}</span></nav>
        </div>
        <div class="top-bar-center">
            <div class="view-switcher">
                <button class="view-btn active" data-view-type="default"><i data-lucide="layout-grid"></i></button>
                <button class="view-btn" data-view-type="list"><i data-lucide="list"></i></button>
                <button class="view-btn" data-view-type="board"><i data-lucide="trello"></i></button>
            </div>
        </div>
        <div class="top-bar-right">
            <button class="top-bar-action" id="ai-btn" title="Asistente AI"><i data-lucide="sparkles"></i></button>
            <button class="top-bar-action" id="notifications-btn" title="Notificaciones">
                <i data-lucide="bell"></i>
                ${store.get('ui.notifications')?.length > 0 ? '<span class="notification-dot"></span>' : ''}
            </button>
            <button class="top-bar-action" id="quick-add-btn" title="Añadir"><i data-lucide="plus"></i></button>
        </div>
    `;

    if (window.lucide) lucide.createIcons();
    setupTopBarListeners();
}

function setupTopBarListeners() {
    // Quick add button
    document.getElementById('quick-add-btn')?.addEventListener('click', () => showQuickAddModal());
    
    // Mobile menu - use global function
    document.getElementById('mobile-menu')?.addEventListener('click', () => {
        if (window.openMobileSidebar) {
            window.openMobileSidebar();
        }
    });
    
    // View switcher buttons
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const viewType = btn.dataset.viewType;
            store.set('ui.viewType', viewType);
            
            // Apply layout changes to content area
            const contentArea = document.getElementById('content-area');
            contentArea.classList.remove('view-grid', 'view-list', 'view-board');
            contentArea.classList.add(`view-${viewType === 'default' ? 'grid' : viewType}`);
            
            // Update widget grids
            document.querySelectorAll('.widget-grid').forEach(grid => {
                grid.classList.remove('layout-grid', 'layout-list', 'layout-board');
                grid.classList.add(`layout-${viewType === 'default' ? 'grid' : viewType}`);
            });
            
            showToast({ type: 'success', message: `Vista: ${viewType === 'default' ? 'Grid' : viewType === 'list' ? 'Lista' : 'Board'}` });
        });
    });
    
    // AI Assistant button
    document.getElementById('ai-btn')?.addEventListener('click', () => {
        showAIPanel();
    });
    
    // Notifications button
    document.getElementById('notifications-btn')?.addEventListener('click', () => {
        showNotificationsPanel();
    });
}

function showAIPanel() {
    const container = document.getElementById('modal-container');
    container.innerHTML = `
        <div class="modal">
            <div class="modal-backdrop"></div>
            <div class="modal-container modal-lg">
                <div class="modal-header">
                    <h3><i data-lucide="sparkles"></i> Asistente AI</h3>
                    <button class="modal-close"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body" style="min-height: 400px;">
                    <div class="ai-chat-container" style="display: flex; flex-direction: column; height: 100%; gap: var(--space-4);">
                        <div id="ai-messages" style="flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: var(--space-3);">
                            <div class="ai-message assistant" style="padding: var(--space-3); background: var(--bg-tertiary); border-radius: var(--radius-md); max-width: 85%;">
                                <p style="margin: 0;">👋 ¡Hola! Soy tu asistente AI. ¿En qué puedo ayudarte hoy?</p>
                            </div>
                        </div>
                        <div style="display: flex; flex-wrap: wrap; gap: var(--space-2);">
                            <button class="btn btn-secondary btn-sm ai-suggestion" data-prompt="Resume mis notas recientes y dame los puntos clave">📝 Resumir notas</button>
                            <button class="btn btn-secondary btn-sm ai-suggestion" data-prompt="Dame 5 ideas creativas para mejorar mi productividad">💡 Generar ideas</button>
                            <button class="btn btn-secondary btn-sm ai-suggestion" data-prompt="Analiza mis gastos y sugiere formas de ahorrar">📊 Analizar gastos</button>
                            <button class="btn btn-secondary btn-sm ai-suggestion" data-prompt="Sugiere 3 hábitos saludables que puedo empezar hoy">🎯 Sugerir hábitos</button>
                        </div>
                        <div style="display: flex; gap: var(--space-2);">
                            <textarea id="ai-input" placeholder="Escribe tu pregunta aquí..." style="flex: 1; min-height: 60px; resize: none;"></textarea>
                            <button class="btn btn-primary" id="ai-send-btn" style="align-self: flex-end;"><i data-lucide="send"></i></button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    if (window.lucide) lucide.createIcons();
    
    const closeModal = () => container.innerHTML = '';
    container.querySelector('.modal-backdrop')?.addEventListener('click', closeModal);
    container.querySelector('.modal-close')?.addEventListener('click', closeModal);
    
    const messagesDiv = container.querySelector('#ai-messages');
    const inputEl = container.querySelector('#ai-input');
    const sendBtn = container.querySelector('#ai-send-btn');
    
    // Simple markdown to HTML parser
    const parseMarkdown = (text) => {
        return text
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.+?)\*/g, '<em>$1</em>')
            .replace(/^### (.+)$/gm, '<h4 class="ai-h4">$1</h4>')
            .replace(/^## (.+)$/gm, '<h3 class="ai-h3">$1</h3>')
            .replace(/^# (.+)$/gm, '<h2 class="ai-h2">$1</h2>')
            .replace(/^- (.+)$/gm, '<li class="ai-li">$1</li>')
            .replace(/^(\d+)\. (.+)$/gm, '<li class="ai-li-num"><span class="num">$1.</span> $2</li>')
            .replace(/\n\n/g, '</p><p>')
            .replace(/\n/g, '<br>');
    };
    
    const sendMessage = async () => {
        const text = inputEl.value.trim();
        if (!text) return;
        
        // Add user message
        messagesDiv.innerHTML += `<div class="ai-message user">${text}</div>`;
        inputEl.value = '';
        
        // Add typing indicator
        messagesDiv.innerHTML += `<div class="ai-typing"><span class="typing-dots"><span></span><span></span><span></span></span> Pensando...</div>`;
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
        
        // Simulate AI response
        await new Promise(r => setTimeout(r, 1200));
        
        const responses = {
            'notas': '📝 **Resumen de tus notas:**\n\nTienes varias notas importantes:\n\n1. **Plan Semanal** - Organización de tareas\n2. **Ideas de Proyecto** - Creatividad y desarrollo\n3. **Lista de Lectura** - Libros pendientes\n\n💡 **Tip:** Considera agrupar tus notas por categorías para mejor organización.',
            'ideas': '💡 **5 Ideas para mejorar tu productividad:**\n\n1. **Técnica Pomodoro** - 25 min trabajo, 5 min descanso\n2. **Time blocking** - Asigna horarios específicos\n3. **Regla de los 2 minutos** - Si tarda menos, hazlo ahora\n4. **Morning routine** - Empieza el día con intención\n5. **Weekly review** - Revisa y planifica cada domingo',
            'gastos': '📊 **Análisis de tus gastos:**\n\n- **Ingresos:** $25,000\n- **Gastos:** $2,499\n- **Balance:** $22,501\n\n💰 **Recomendaciones:**\n\n1. El 6% es en entretenimiento - considera reducir\n2. Crea un fondo de emergencia (3-6 meses)\n3. Considera automatizar ahorros del 20%',
            'hábitos': '🎯 **3 hábitos saludables para empezar hoy:**\n\n1. **Hidratación** 💧 - Meta: 8 vasos de agua\n2. **Movimiento** 🏃 - Meta: 30 min de actividad\n3. **Mindfulness** 🧘 - Meta: 5 min de meditación',
            'tarea': '📚 **Tareas de Moodle:**\n\nPara ver tus tareas pendientes, conecta tu cuenta de Moodle en **Configuración → Integraciones**.\n\nUna vez conectado, podrás ver:\n- Tareas próximas a vencer\n- Calificaciones\n- Anuncios de cursos',
            'banco': '🏦 **Información Bancaria:**\n\nPara ver tu saldo y movimientos de BBVA, conecta tu cuenta en **Configuración → Integraciones**.\n\nPodrás ver:\n- Saldo actual\n- Últimos movimientos\n- Análisis de gastos'
        };
        
        let response = '🤖 Entiendo tu pregunta. Basándome en tus datos de LifeOS, te sugiero revisar las diferentes secciones de la aplicación. ¿Te gustaría que analice algún área en particular?';
        
        const lowerText = text.toLowerCase();
        if (lowerText.includes('nota') || lowerText.includes('resum')) response = responses.notas;
        else if (lowerText.includes('idea') || lowerText.includes('productiv')) response = responses.ideas;
        else if (lowerText.includes('gasto') || lowerText.includes('dinero') || lowerText.includes('finanz')) response = responses.gastos;
        else if (lowerText.includes('hábit') || lowerText.includes('salud')) response = responses.hábitos;
        else if (lowerText.includes('tarea') || lowerText.includes('moodle') || lowerText.includes('escuela')) response = responses.tarea;
        else if (lowerText.includes('banco') || lowerText.includes('bbva') || lowerText.includes('saldo')) response = responses.banco;
        else if (lowerText.includes('gracia') || lowerText.includes('thank')) response = '¡De nada! 😊 Estoy aquí para ayudarte. ¿Hay algo más en lo que pueda asistirte?';
        
        // Remove typing indicator and add response
        container.querySelector('.ai-typing')?.remove();
        const formattedResponse = parseMarkdown(response);
        messagesDiv.innerHTML += `<div class="ai-message assistant"><div class="ai-content">${formattedResponse}</div></div>`;
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
    };
    
    sendBtn?.addEventListener('click', sendMessage);
    inputEl?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
    
    container.querySelectorAll('.ai-suggestion').forEach(btn => {
        btn.addEventListener('click', () => {
            inputEl.value = btn.dataset.prompt;
            sendMessage();
        });
    });
}

function showNotificationsPanel() {
    const container = document.getElementById('modal-container');
    container.innerHTML = `
        <div class="modal">
            <div class="modal-backdrop"></div>
            <div class="modal-container modal-sm" style="position: fixed; top: 60px; right: 20px; transform: none;">
                <div class="modal-header">
                    <h3><i data-lucide="bell"></i> Notificaciones</h3>
                    <button class="modal-close"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <div class="empty-state" style="padding: var(--space-4);">
                        <div class="empty-state-icon"><i data-lucide="bell-off"></i></div>
                        <p style="color: var(--text-secondary);">No tienes notificaciones nuevas</p>
                    </div>
                </div>
            </div>
        </div>
    `;
    if (window.lucide) lucide.createIcons();
    
    container.querySelector('.modal-backdrop')?.addEventListener('click', () => container.innerHTML = '');
    container.querySelector('.modal-close')?.addEventListener('click', () => container.innerHTML = '');
}

export function renderAuthScreen() {
    const authScreen = document.getElementById('auth-screen');
    
    // Check if first visit - show welcome intro
    const hasSeenIntro = localStorage.getItem('lifeos_seen_intro');
    
    if (!hasSeenIntro) {
        renderWelcomeIntro(authScreen);
        return;
    }
    
    renderLoginForm(authScreen);
}

function renderWelcomeIntro(authScreen) {
    authScreen.innerHTML = `
        <!-- Animated Galaxy Background -->
        <div class="galaxy-bg">
            <div class="stars"></div>
            <div class="stars2"></div>
            <div class="stars3"></div>
            <div class="shooting-star"></div>
            <div class="shooting-star delay-1"></div>
            <div class="nebula"></div>
            <div class="planet"></div>
        </div>
        
        <div class="intro-wrapper">
            <div class="intro-slides" id="intro-slides">
                <!-- Slide 1: Welcome -->
                <div class="intro-slide active" data-slide="1">
                    <div class="intro-content">
                        <div class="intro-logo">
                            <svg viewBox="0 0 100 100" width="100" height="100">
                                <defs>
                                    <linearGradient id="introGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                        <stop offset="0%" style="stop-color:#818cf8"/>
                                        <stop offset="100%" style="stop-color:#c084fc"/>
                                    </linearGradient>
                                </defs>
                                <circle cx="50" cy="50" r="45" fill="none" stroke="url(#introGrad)" stroke-width="2" opacity="0.3"/>
                                <circle cx="50" cy="50" r="35" fill="none" stroke="url(#introGrad)" stroke-width="2" opacity="0.5"/>
                                <circle cx="50" cy="50" r="25" fill="none" stroke="url(#introGrad)" stroke-width="2" opacity="0.7"/>
                                <circle cx="50" cy="50" r="8" fill="url(#introGrad)"/>
                            </svg>
                        </div>
                        <h1 class="intro-title">LifeOS</h1>
                        <p class="intro-tagline">Tu sistema operativo personal</p>
                        <p class="intro-desc">Organiza tu vida, alcanza tus metas y evoluciona cada día con una plataforma diseñada para ti.</p>
                    </div>
                    <div class="intro-actions">
                        <button class="btn btn-glow btn-lg" onclick="window.nextIntroSlide(2)">
                            Descubrir más <i data-lucide="arrow-right"></i>
                        </button>
                        <button class="btn btn-ghost" onclick="window.skipIntro()">
                            Saltar introducción
                        </button>
                    </div>
                </div>
                
                <!-- Slide 2: Features -->
                <div class="intro-slide" data-slide="2">
                    <div class="intro-content">
                        <h2 class="intro-subtitle">Todo en un solo lugar</h2>
                        <div class="feature-showcase">
                            <div class="feature-card">
                                <div class="feature-icon">📝</div>
                                <h4>Notas Inteligentes</h4>
                                <p>Organiza ideas con un editor tipo Notion</p>
                            </div>
                            <div class="feature-card">
                                <div class="feature-icon">🎮</div>
                                <h4>Salud Gamificada</h4>
                                <p>Cuida tu bienestar jugando con tu mascota</p>
                            </div>
                            <div class="feature-card">
                                <div class="feature-icon">📚</div>
                                <h4>Integración Moodle</h4>
                                <p>Sincroniza tus tareas escolares</p>
                            </div>
                            <div class="feature-card">
                                <div class="feature-icon">💰</div>
                                <h4>Finanzas</h4>
                                <p>Controla tus gastos e ingresos</p>
                            </div>
                        </div>
                    </div>
                    <div class="intro-actions">
                        <button class="btn btn-glass" onclick="window.nextIntroSlide(1)">
                            <i data-lucide="arrow-left"></i>
                        </button>
                        <button class="btn btn-glow" onclick="window.nextIntroSlide(3)">
                            Siguiente <i data-lucide="arrow-right"></i>
                        </button>
                    </div>
                </div>
                
                <!-- Slide 3: Ready -->
                <div class="intro-slide" data-slide="3">
                    <div class="intro-content">
                        <div class="intro-emoji">🚀</div>
                        <h2 class="intro-subtitle">¿Listo para empezar?</h2>
                        <p class="intro-desc">Crea tu cuenta gratuita y personaliza tu experiencia, o explora el demo sin registrarte.</p>
                        <div class="intro-benefits">
                            <div class="benefit"><i data-lucide="check-circle"></i> 100% Gratis</div>
                            <div class="benefit"><i data-lucide="check-circle"></i> Sin anuncios</div>
                            <div class="benefit"><i data-lucide="check-circle"></i> Tus datos son tuyos</div>
                        </div>
                    </div>
                    <div class="intro-actions vertical">
                        <button class="btn btn-glow btn-lg btn-full" onclick="window.skipIntro()">
                            <i data-lucide="rocket"></i> ¡Comenzar ahora!
                        </button>
                        <button class="btn btn-glass" onclick="window.nextIntroSlide(2)">
                            <i data-lucide="arrow-left"></i> Volver
                        </button>
                    </div>
                </div>
            </div>
            
            <!-- Progress dots -->
            <div class="intro-dots">
                <span class="dot active" data-dot="1"></span>
                <span class="dot" data-dot="2"></span>
                <span class="dot" data-dot="3"></span>
            </div>
        </div>
    `;
    if (window.lucide) lucide.createIcons();
}

window.nextIntroSlide = function(slideNum) {
    document.querySelectorAll('.intro-slide').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.intro-dots .dot').forEach(d => d.classList.remove('active'));
    
    document.querySelector(`.intro-slide[data-slide="${slideNum}"]`)?.classList.add('active');
    document.querySelector(`.intro-dots .dot[data-dot="${slideNum}"]`)?.classList.add('active');
    
    if (window.lucide) lucide.createIcons();
};

window.skipIntro = function() {
    localStorage.setItem('lifeos_seen_intro', 'true');
    const authScreen = document.getElementById('auth-screen');
    renderLoginForm(authScreen);
};

function renderLoginForm(authScreen) {
    authScreen.innerHTML = `
        <!-- Animated Galaxy Background -->
        <div class="galaxy-bg">
            <div class="stars"></div>
            <div class="stars2"></div>
            <div class="stars3"></div>
            <div class="shooting-star"></div>
            <div class="shooting-star delay-1"></div>
            <div class="shooting-star delay-2"></div>
            <div class="nebula"></div>
            <div class="planet"></div>
        </div>
        
        <div class="auth-wrapper">
            <div class="auth-container glass">
                <div class="auth-header">
                    <div class="auth-logo pulse-glow">
                        <svg viewBox="0 0 100 100" width="64" height="64">
                            <defs>
                                <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                    <stop offset="0%" style="stop-color:#818cf8"/>
                                    <stop offset="100%" style="stop-color:#c084fc"/>
                                </linearGradient>
                            </defs>
                            <circle cx="50" cy="50" r="45" fill="none" stroke="url(#logoGrad)" stroke-width="2" opacity="0.3"/>
                            <circle cx="50" cy="50" r="35" fill="none" stroke="url(#logoGrad)" stroke-width="2" opacity="0.5"/>
                            <circle cx="50" cy="50" r="25" fill="none" stroke="url(#logoGrad)" stroke-width="2" opacity="0.7"/>
                            <circle cx="50" cy="50" r="8" fill="url(#logoGrad)"/>
                            <circle cx="50" cy="15" r="4" fill="#818cf8" class="orbit-dot"/>
                            <circle cx="85" cy="50" r="3" fill="#c084fc" class="orbit-dot"/>
                            <circle cx="50" cy="85" r="5" fill="#818cf8" class="orbit-dot"/>
                        </svg>
                    </div>
                    <h1 class="auth-title">LifeOS</h1>
                    <p class="auth-subtitle">Tu sistema operativo personal</p>
                    <p class="auth-tagline">Organiza tu vida. Alcanza tus metas. Evoluciona.</p>
                </div>
                
                <div class="auth-tabs">
                    <button class="auth-tab active" data-tab="login">
                        <i data-lucide="log-in"></i> Iniciar Sesión
                    </button>
                    <button class="auth-tab" data-tab="register">
                        <i data-lucide="user-plus"></i> Registrarse
                    </button>
                </div>
                
                <form id="login-form" class="auth-form">
                    <div class="form-group">
                        <label><i data-lucide="mail"></i> Email</label>
                        <input type="email" id="login-email" placeholder="tu@email.com" required class="glass-input">
                    </div>
                    <div class="form-group">
                        <label><i data-lucide="lock"></i> Contraseña</label>
                        <input type="password" id="login-password" placeholder="••••••••" required class="glass-input">
                    </div>
                    <button type="submit" class="btn btn-glow btn-full">
                        <i data-lucide="rocket"></i> Iniciar Sesión
                    </button>
                </form>
                
                <form id="register-form" class="auth-form hidden">
                    <div class="form-group">
                        <label><i data-lucide="user"></i> Nombre</label>
                        <input type="text" id="register-name" placeholder="¿Cómo te llamamos?" required class="glass-input">
                    </div>
                    <div class="form-group">
                        <label><i data-lucide="mail"></i> Email</label>
                        <input type="email" id="register-email" placeholder="tu@email.com" required class="glass-input">
                    </div>
                    <div class="form-group">
                        <label><i data-lucide="lock"></i> Contraseña</label>
                        <input type="password" id="register-password" placeholder="Mínimo 8 caracteres" required minlength="8" class="glass-input">
                    </div>
                    <button type="submit" class="btn btn-glow btn-full">
                        <i data-lucide="sparkles"></i> Crear Mi Cuenta
                    </button>
                </form>
                
                <div class="auth-divider"><span>o continúa con</span></div>
                
                <button id="demo-login" class="btn btn-glass btn-full">
                    <i data-lucide="play-circle"></i> Explorar Demo
                </button>
                
                <div class="auth-features">
                    <div class="feature-item"><i data-lucide="check-circle"></i> Gratis para siempre</div>
                    <div class="feature-item"><i data-lucide="shield"></i> Tus datos, tu control</div>
                    <div class="feature-item"><i data-lucide="zap"></i> Sincronización instantánea</div>
                </div>
            </div>
        </div>
    `;

    if (window.lucide) lucide.createIcons();
    setupAuthListeners();
}

// Onboarding wizard after registration
export function showOnboarding(userName) {
    const authScreen = document.getElementById('auth-screen');
    authScreen.innerHTML = `
        <div class="galaxy-bg">
            <div class="stars"></div>
            <div class="stars2"></div>
            <div class="nebula"></div>
        </div>
        
        <div class="onboarding-wrapper">
            <div class="onboarding-container glass">
                <div class="onboarding-progress">
                    <div class="progress-bar" id="onboarding-progress" style="width: 20%"></div>
                </div>
                
                <div id="onboarding-step" class="onboarding-step">
                    <!-- Step 1: Welcome -->
                    <div class="step-content" data-step="1">
                        <div class="welcome-emoji">🚀</div>
                        <h2>¡Bienvenido, <span class="highlight-name">${userName}</span>!</h2>
                        <p>Vamos a personalizar tu experiencia en LifeOS.<br>Solo tomará un momento.</p>
                        <button class="btn btn-glow btn-lg" onclick="window.LifeOS?.nextOnboardingStep(2)">
                            <i data-lucide="arrow-right"></i> Comenzar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    if (window.lucide) lucide.createIcons();
}

// Onboarding steps
window.nextOnboardingStep = function(step) {
    const stepContainer = document.getElementById('onboarding-step');
    const progressBar = document.getElementById('onboarding-progress');
    
    const steps = {
        2: `
            <div class="step-content fade-in" data-step="2">
                <div class="step-icon">🎯</div>
                <h2>¿Cómo te gustaría que te llamemos?</h2>
                <p>Este nombre aparecerá en tus saludos y notificaciones</p>
                <div class="onboarding-input-group">
                    <input type="text" id="onb-nickname" class="glass-input lg" placeholder="Ej: Miguel, Migue, Boss..." value="${store.get('user.profile.name')?.split(' ')[0] || ''}">
                </div>
                <div class="onboarding-buttons">
                    <button class="btn btn-glass" onclick="window.nextOnboardingStep(1)"><i data-lucide="arrow-left"></i></button>
                    <button class="btn btn-glow" onclick="window.saveOnboardingStep(2); window.nextOnboardingStep(3)">Siguiente <i data-lucide="arrow-right"></i></button>
                </div>
            </div>
        `,
        3: `
            <div class="step-content fade-in" data-step="3">
                <div class="step-icon">💪</div>
                <h2>Cuéntanos sobre ti</h2>
                <p>Esto nos ayuda a personalizar tu experiencia de salud</p>
                <div class="onboarding-grid">
                    <div class="onboarding-input-group">
                        <label>Edad</label>
                        <input type="number" id="onb-age" class="glass-input" placeholder="25" min="10" max="120">
                    </div>
                    <div class="onboarding-input-group">
                        <label>Peso (kg)</label>
                        <input type="number" id="onb-weight" class="glass-input" placeholder="70" step="0.1">
                    </div>
                    <div class="onboarding-input-group">
                        <label>Altura (cm)</label>
                        <input type="number" id="onb-height" class="glass-input" placeholder="170">
                    </div>
                    <div class="onboarding-input-group">
                        <label>Meta de pasos diarios</label>
                        <select id="onb-steps-goal" class="glass-input">
                            <option value="5000">5,000 - Principiante</option>
                            <option value="8000">8,000 - Moderado</option>
                            <option value="10000" selected>10,000 - Activo</option>
                            <option value="15000">15,000 - Atleta</option>
                        </select>
                    </div>
                </div>
                <div class="onboarding-buttons">
                    <button class="btn btn-glass" onclick="window.nextOnboardingStep(2)"><i data-lucide="arrow-left"></i></button>
                    <button class="btn btn-glow" onclick="window.saveOnboardingStep(3); window.nextOnboardingStep(4)">Siguiente <i data-lucide="arrow-right"></i></button>
                </div>
            </div>
        `,
        4: `
            <div class="step-content fade-in" data-step="4">
                <div class="step-icon">📰</div>
                <h2>¿Qué temas te interesan?</h2>
                <p>Te mostraremos contenido relevante en tu dashboard</p>
                <div class="interest-tags">
                    <label class="interest-tag"><input type="checkbox" value="tech" checked> <span>🖥️ Tecnología</span></label>
                    <label class="interest-tag"><input type="checkbox" value="health"> <span>🏥 Salud</span></label>
                    <label class="interest-tag"><input type="checkbox" value="finance"> <span>💰 Finanzas</span></label>
                    <label class="interest-tag"><input type="checkbox" value="sports"> <span>⚽ Deportes</span></label>
                    <label class="interest-tag"><input type="checkbox" value="science"> <span>🔬 Ciencia</span></label>
                    <label class="interest-tag"><input type="checkbox" value="gaming" checked> <span>🎮 Gaming</span></label>
                    <label class="interest-tag"><input type="checkbox" value="music"> <span>🎵 Música</span></label>
                    <label class="interest-tag"><input type="checkbox" value="movies"> <span>🎬 Películas</span></label>
                    <label class="interest-tag"><input type="checkbox" value="travel"> <span>✈️ Viajes</span></label>
                    <label class="interest-tag"><input type="checkbox" value="food"> <span>🍕 Comida</span></label>
                </div>
                <div class="onboarding-buttons">
                    <button class="btn btn-glass" onclick="window.nextOnboardingStep(3)"><i data-lucide="arrow-left"></i></button>
                    <button class="btn btn-glow" onclick="window.saveOnboardingStep(4); window.nextOnboardingStep(5)">Siguiente <i data-lucide="arrow-right"></i></button>
                </div>
            </div>
        `,
        5: `
            <div class="step-content fade-in" data-step="5">
                <div class="step-icon">🎨</div>
                <h2>Elige tu tema</h2>
                <p>Puedes cambiarlo después en configuración</p>
                <div class="theme-options">
                    <label class="theme-option">
                        <input type="radio" name="theme" value="dark" checked>
                        <div class="theme-preview dark">
                            <div class="theme-preview-header"></div>
                            <div class="theme-preview-content"></div>
                        </div>
                        <span>🌙 Oscuro</span>
                    </label>
                    <label class="theme-option">
                        <input type="radio" name="theme" value="light">
                        <div class="theme-preview light">
                            <div class="theme-preview-header"></div>
                            <div class="theme-preview-content"></div>
                        </div>
                        <span>☀️ Claro</span>
                    </label>
                </div>
                <div class="onboarding-buttons">
                    <button class="btn btn-glass" onclick="window.nextOnboardingStep(4)"><i data-lucide="arrow-left"></i></button>
                    <button class="btn btn-glow" onclick="window.saveOnboardingStep(5); window.nextOnboardingStep(6)">Siguiente <i data-lucide="arrow-right"></i></button>
                </div>
            </div>
        `,
        6: `
            <div class="step-content fade-in" data-step="6">
                <div class="complete-animation">
                    <div class="confetti"></div>
                    <div class="step-icon big">🎉</div>
                </div>
                <h2>¡Todo listo!</h2>
                <p>Tu LifeOS está configurado y personalizado.<br>Es hora de comenzar tu viaje.</p>
                <div class="ready-features">
                    <div class="ready-feature"><i data-lucide="check"></i> Perfil configurado</div>
                    <div class="ready-feature"><i data-lucide="check"></i> Preferencias guardadas</div>
                    <div class="ready-feature"><i data-lucide="check"></i> Dashboard personalizado</div>
                </div>
                <button class="btn btn-glow btn-lg" onclick="window.completeOnboarding()">
                    <i data-lucide="rocket"></i> ¡Empezar a usar LifeOS!
                </button>
            </div>
        `
    };
    
    if (steps[step]) {
        stepContainer.innerHTML = steps[step];
        progressBar.style.width = `${(step / 6) * 100}%`;
        if (window.lucide) lucide.createIcons();
    }
};

window.saveOnboardingStep = function(step) {
    if (step === 2) {
        const nickname = document.getElementById('onb-nickname')?.value;
        if (nickname) store.set('user.profile.nickname', nickname);
    }
    if (step === 3) {
        const age = document.getElementById('onb-age')?.value;
        const weight = document.getElementById('onb-weight')?.value;
        const height = document.getElementById('onb-height')?.value;
        const stepsGoal = document.getElementById('onb-steps-goal')?.value;
        
        if (age) store.set('user.profile.age', parseInt(age));
        if (weight) store.set('user.health.weight', parseFloat(weight));
        if (height) store.set('user.health.height', parseInt(height));
        if (stepsGoal) store.set('health.goals.steps', parseInt(stepsGoal));
    }
    if (step === 4) {
        const interests = [...document.querySelectorAll('.interest-tag input:checked')].map(i => i.value);
        store.set('user.interests', interests);
    }
    if (step === 5) {
        const theme = document.querySelector('input[name="theme"]:checked')?.value || 'dark';
        store.set('ui.theme', theme);
        document.documentElement.setAttribute('data-theme', theme);
    }
};

window.completeOnboarding = function() {
    store.set('user.onboardingComplete', true);
    window.LifeOS?.showApp?.();
    window.LifeOS?.loadInitialData?.();
    showToast({ type: 'success', message: '¡Bienvenido a LifeOS! 🚀' });
};

export function setupAuthListeners() {
    document.querySelectorAll('.auth-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const isLogin = tab.dataset.tab === 'login';
            document.getElementById('login-form').classList.toggle('hidden', !isLogin);
            document.getElementById('register-form').classList.toggle('hidden', isLogin);
        });
    });

    document.getElementById('login-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        try {
            await auth.login(email, password);
        } catch (error) {
            showToast({ type: 'error', message: error.message });
        }
    });

    document.getElementById('register-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('register-name').value;
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;
        
        const btn = e.target.querySelector('button[type="submit"]');
        btn.innerHTML = '<i data-lucide="loader-2" class="spin"></i> Creando cuenta...';
        btn.disabled = true;
        if (window.lucide) lucide.createIcons();
        
        try {
            const result = await auth.register(name, email, password);
            // Show onboarding wizard instead of going directly to app
            showOnboarding(name);
        } catch (error) {
            showToast({ type: 'error', message: error.message });
            btn.innerHTML = '<i data-lucide="sparkles"></i> Crear Mi Cuenta';
            btn.disabled = false;
            if (window.lucide) lucide.createIcons();
        }
    });

    document.getElementById('demo-login')?.addEventListener('click', async () => {
        const btn = document.getElementById('demo-login');
        btn.innerHTML = '<i data-lucide="loader-2" class="spin"></i> Preparando demo...';
        btn.disabled = true;
        if (window.lucide) lucide.createIcons();
        
        await auth.demoLogin();
    });
}

