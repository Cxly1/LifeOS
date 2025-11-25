// LifeOS Views - All View Render Functions
import { store, actions } from '../core/state.js';
import Utils from '../core/utils.js';

export function renderDashboard() {
    const user = store.get('user.profile');
    const habits = store.get('health.habits');
    const summary = store.get('finance.summary');
    const notes = store.get('notes.items');
    const watchlist = store.get('trading.watchlist');
    const greeting = getGreeting();

    return `
        <div class="dashboard">
            <div class="dashboard-header">
                <div>
                    <h1 class="dashboard-title">${greeting}, ${user?.name?.split(' ')[0] || 'Usuario'}</h1>
                    <p class="dashboard-subtitle">${Utils.formatDate(new Date(), 'full')}</p>
                </div>
                <div class="dashboard-actions">
                    <button class="btn btn-primary" id="dash-new-note"><i data-lucide="plus"></i> Nueva Nota</button>
                </div>
            </div>
            
            <div class="widget-grid widget-grid-4">
                ${statCard(notes.length, 'Notas', '+2 esta semana', 'trending-up', true)}
                ${statCard(`${habits.filter(h => isCompletedToday(h)).length}/${habits.length}`, 'Hábitos Hoy', 'Racha: 5 días', 'flame', true)}
                ${statCard(Utils.formatNumber(summary.balance, { currency: 'MXN', compact: true }), 'Balance', `${summary.balance >= 0 ? '+' : ''}${Utils.formatNumber(summary.income - summary.expenses, { compact: true })}`, summary.balance >= 0 ? 'trending-up' : 'trending-down', summary.balance >= 0)}
                ${statCard(watchlist.length, 'Watchlist', 'Activo', 'eye', true)}
            </div>

            <div class="widget-grid widget-grid-2">
                <div class="widget">
                    <div class="widget-header">
                        <div class="widget-title"><i data-lucide="file-text"></i> Notas Recientes</div>
                    </div>
                    <div class="widget-body">
                        <div class="notes-grid">
                            ${notes.slice(0, 4).map(note => `
                                <div class="note-preview" data-note-id="${note.id}">
                                    <div class="note-preview-title">${note.icon || '📄'} ${note.title}</div>
                                    <div class="note-preview-excerpt">${Utils.truncate(Utils.stripHtml(note.content || ''), 60)}</div>
                                    <div class="note-preview-meta">${Utils.formatDate(note.updatedAt, 'relative')}</div>
                                </div>
                            `).join('') || '<p style="color: var(--text-secondary)">No hay notas aún</p>'}
                        </div>
                    </div>
                </div>

                <div class="widget">
                    <div class="widget-header">
                        <div class="widget-title"><i data-lucide="target"></i> Hábitos de Hoy</div>
                    </div>
                    <div class="widget-body">
                        <div class="task-list">
                            ${habits.map(habit => `
                                <div class="task-item ${isCompletedToday(habit) ? 'completed' : ''}" data-habit-id="${habit.id}">
                                    <div class="task-checkbox"></div>
                                    <div class="task-content">
                                        <div class="task-title">${habit.icon || '✓'} ${habit.name}</div>
                                    </div>
                                </div>
                            `).join('') || '<p style="color: var(--text-secondary)">No hay hábitos configurados</p>'}
                        </div>
                    </div>
                </div>
            </div>

            <div class="widget-grid widget-grid-2">
                <div class="widget">
                    <div class="widget-header">
                        <div class="widget-title"><i data-lucide="wallet"></i> Resumen Financiero</div>
                    </div>
                    <div class="widget-body">
                        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-4);">
                            <div><div class="stat-label">Ingresos</div><div class="stat-value" style="color: var(--success)">${Utils.formatNumber(summary.income, { currency: 'MXN' })}</div></div>
                            <div><div class="stat-label">Gastos</div><div class="stat-value" style="color: var(--error)">${Utils.formatNumber(summary.expenses, { currency: 'MXN' })}</div></div>
                            <div><div class="stat-label">Balance</div><div class="stat-value">${Utils.formatNumber(summary.balance, { currency: 'MXN' })}</div></div>
                        </div>
                    </div>
                </div>

                <div class="widget">
                    <div class="widget-header">
                        <div class="widget-title"><i data-lucide="trending-up"></i> Watchlist</div>
                    </div>
                    <div class="widget-body">
                        ${watchlist.slice(0, 4).map(stock => `
                            <div class="watchlist-item">
                                <div class="watchlist-symbol">${stock.symbol}</div>
                                <div class="watchlist-name">${stock.name}</div>
                                <div class="watchlist-price">$${stock.price.toFixed(2)}</div>
                                <div class="watchlist-change ${stock.change >= 0 ? 'positive' : 'negative'}">
                                    ${stock.change >= 0 ? '+' : ''}${stock.changePercent.toFixed(2)}%
                                </div>
                            </div>
                        `).join('') || '<p style="color: var(--text-secondary)">Watchlist vacía</p>'}
                    </div>
                </div>
            </div>
            
            ${renderMoodleBBVAWidgets()}
        </div>
    `;
}

function renderMoodleBBVAWidgets() {
    const moodleConnected = store.get('integrations.moodle.connected');
    const bbvaConnected = store.get('integrations.bbva.connected');
    const moodleTasks = store.get('integrations.moodle.tasks') || [];
    const bbvaData = store.get('integrations.bbva') || {};
    
    if (!moodleConnected && !bbvaConnected) return '';
    
    return `
        <div class="widget-grid widget-grid-2">
            ${moodleConnected ? `
                <div class="widget moodle-widget">
                    <div class="widget-header">
                        <div class="widget-title"><i data-lucide="book-open"></i> Tareas de Moodle</div>
                        <span class="badge badge-warning">${moodleTasks.filter(t => !t.completed).length} pendientes</span>
                    </div>
                    <div class="widget-body">
                        ${moodleTasks.filter(t => !t.completed).slice(0, 4).map(task => `
                            <div class="moodle-task-mini ${task.urgent ? 'urgent' : ''}">
                                <div class="task-info">
                                    <span class="task-course">${task.course}</span>
                                    <span class="task-name">${task.name}</span>
                                </div>
                                <span class="task-due-badge">${getDueLabel(task.dueDate)}</span>
                            </div>
                        `).join('') || '<p style="color: var(--text-secondary)">No hay tareas pendientes 🎉</p>'}
                    </div>
                    <div class="widget-footer">
                        <button class="widget-link-btn" data-view="integrations">Ver todas las tareas →</button>
                    </div>
                </div>
            ` : ''}
            
            ${bbvaConnected ? `
                <div class="widget bbva-widget">
                    <div class="widget-header">
                        <div class="widget-title"><i data-lucide="building-2"></i> BBVA</div>
                        <span class="badge badge-info">Conectado</span>
                    </div>
                    <div class="widget-body">
                        <div class="bbva-balance">
                            <span class="balance-label">Saldo disponible</span>
                            <span class="balance-amount">$${Utils.formatNumber(bbvaData.balance?.available || 0)}</span>
                        </div>
                        <div class="bbva-transactions">
                            ${(bbvaData.transactions || []).slice(0, 3).map(tx => `
                                <div class="bbva-tx ${tx.type}">
                                    <span class="tx-desc">${tx.desc}</span>
                                    <span class="tx-amount ${tx.amount >= 0 ? 'positive' : 'negative'}">${tx.amount >= 0 ? '+' : ''}$${Math.abs(tx.amount).toFixed(2)}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                    <div class="widget-footer">
                        <a href="#" onclick="actions.setView('integrations'); return false;" class="widget-link">Ver más →</a>
                    </div>
                </div>
            ` : ''}
        </div>
    `;
}

function getDueLabel(dateStr) {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = date - now;
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    
    if (days < 0) return 'Vencida';
    if (days === 0) return 'Hoy';
    if (days === 1) return 'Mañana';
    if (days <= 3) return `${days} días`;
    return date.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
}

export function renderNotes() {
    const notes = store.get('notes.items');
    return `
        <div class="notes-view">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-4);">
                <h2>Todas las Notas</h2>
                <button class="btn btn-primary" id="create-note-btn"><i data-lucide="plus"></i> Nueva Nota</button>
            </div>
            ${notes.length ? `
                <div class="notes-list-view">
                    ${notes.map(note => `
                        <div class="note-list-item" data-note-id="${note.id}">
                            <div class="note-list-icon">${note.icon || '📄'}</div>
                            <div class="note-list-content">
                                <div class="note-list-title">${note.title}</div>
                                <div class="note-list-meta">
                                    <span>${Utils.formatDate(note.updatedAt, 'relative')}</span>
                                    ${note.tags?.length ? `<span class="note-list-tags">${note.tags.map(t => `<span class="tag">${t}</span>`).join('')}</span>` : ''}
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            ` : `
                <div class="empty-state">
                    <div class="empty-state-icon"><i data-lucide="file-text"></i></div>
                    <h3 class="empty-state-title">No hay notas</h3>
                    <p class="empty-state-description">Crea tu primera nota para empezar a organizar tu conocimiento</p>
                    <button class="btn btn-primary" id="empty-create-note">Crear Nota</button>
                </div>
            `}
        </div>
    `;
}

export function renderHealth() {
    const gameState = store.get('healthGame') || initHealthGame();
    const { pet, stats, dailyProgress, missions } = gameState;
    
    return `
        <div class="health-game">
            <div class="health-header">
                <h2><i data-lucide="gamepad-2"></i> Salud Quest</h2>
                <div class="health-points">
                    <span class="points-badge">🏆 ${stats.totalPoints.toLocaleString()} pts</span>
                    <span class="streak-badge">🔥 ${stats.streak} días</span>
                </div>
            </div>

            <div class="health-game-grid">
                <!-- Pet Section -->
                <div class="pet-card">
                    <div class="pet-display">
                        <div class="pet-avatar" id="pet-avatar">
                            ${getPetSVG(pet.mood, 120)}
                        </div>
                        <div class="pet-name">${pet.name}</div>
                        <div class="pet-mood">${getMoodEmoji(pet.mood)} ${getMoodText(pet.mood)}</div>
                    </div>
                    
                    <div class="pet-stats">
                        <div class="hp-bar">
                            <div class="bar-label">❤️ Vida</div>
                            <div class="bar-track">
                                <div class="bar-fill hp" style="width: ${(pet.hp / pet.maxHp) * 100}%"></div>
                            </div>
                            <span class="bar-value">${pet.hp}/${pet.maxHp}</span>
                        </div>
                        
                        <div class="xp-bar">
                            <div class="bar-label">⭐ Nivel ${pet.level}</div>
                            <div class="bar-track">
                                <div class="bar-fill xp" style="width: ${(pet.xp / pet.xpToNextLevel) * 100}%"></div>
                            </div>
                            <span class="bar-value">${pet.xp}/${pet.xpToNextLevel} XP</span>
                        </div>
                    </div>
                    
                    <div class="pet-warning ${pet.hp < 30 ? 'show' : ''}">
                        ⚠️ ¡${pet.name} necesita atención! Completa actividades para recuperar vida.
                    </div>
                </div>

                <!-- Quick Actions -->
                <div class="health-actions-card">
                    <h3><i data-lucide="zap"></i> Acciones Rápidas</h3>
                    <div class="action-buttons">
                        <button class="action-btn water" id="drink-water">
                            <span class="action-icon">💧</span>
                            <span class="action-label">Beber agua</span>
                            <span class="action-reward">+10 pts</span>
                        </button>
                        <button class="action-btn food" id="log-meal">
                            <span class="action-icon">🍎</span>
                            <span class="action-label">Registrar comida</span>
                            <span class="action-reward">+15 pts</span>
                        </button>
                        <button class="action-btn exercise" id="log-exercise">
                            <span class="action-icon">💪</span>
                            <span class="action-label">Ejercicio</span>
                            <span class="action-reward">+5/min</span>
                        </button>
                        <button class="action-btn sleep" id="log-sleep">
                            <span class="action-icon">😴</span>
                            <span class="action-label">Sueño</span>
                            <span class="action-reward">+12/hr</span>
                        </button>
                    </div>
                </div>

                <!-- Daily Progress -->
                <div class="daily-progress-card">
                    <h3><i data-lucide="target"></i> Progreso del Día</h3>
                    <div class="progress-items">
                        <div class="progress-item">
                            <span class="progress-icon">💧</span>
                            <div class="progress-info">
                                <span>Agua</span>
                                <div class="mini-progress">
                                    <div class="mini-fill" style="width: ${Math.min(dailyProgress.water / 8, 1) * 100}%"></div>
                                </div>
                            </div>
                            <span class="progress-count">${dailyProgress.water}/8</span>
                        </div>
                        <div class="progress-item">
                            <span class="progress-icon">🚶</span>
                            <div class="progress-info">
                                <span>Pasos</span>
                                <div class="mini-progress">
                                    <div class="mini-fill" style="width: ${Math.min(dailyProgress.steps / 10000, 1) * 100}%"></div>
                                </div>
                            </div>
                            <span class="progress-count">${dailyProgress.steps.toLocaleString()}</span>
                        </div>
                        <div class="progress-item">
                            <span class="progress-icon">💪</span>
                            <div class="progress-info">
                                <span>Ejercicio</span>
                                <div class="mini-progress">
                                    <div class="mini-fill" style="width: ${Math.min(dailyProgress.exercise / 30, 1) * 100}%"></div>
                                </div>
                            </div>
                            <span class="progress-count">${dailyProgress.exercise} min</span>
                        </div>
                        <div class="progress-item">
                            <span class="progress-icon">😴</span>
                            <div class="progress-info">
                                <span>Sueño</span>
                                <div class="mini-progress">
                                    <div class="mini-fill" style="width: ${Math.min(dailyProgress.sleep / 8, 1) * 100}%"></div>
                                </div>
                            </div>
                            <span class="progress-count">${dailyProgress.sleep}h</span>
                        </div>
                    </div>
                </div>

                <!-- Missions -->
                <div class="missions-card">
                    <h3><i data-lucide="scroll"></i> Misiones Diarias</h3>
                    <div class="missions-list">
                        ${missions.slice(0, 5).map(m => `
                            <div class="mission-item ${m.completed ? 'completed' : ''}">
                                <div class="mission-check">
                                    <i data-lucide="${m.completed ? 'check-circle' : 'circle'}"></i>
                                </div>
                                <div class="mission-info">
                                    <span class="mission-name">${m.name}</span>
                                    <span class="mission-desc">${m.desc}</span>
                                </div>
                                <div class="mission-reward"><i data-lucide="trophy"></i> ${m.reward}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <!-- Huawei Health Connection -->
                <div class="huawei-card">
                    <div class="huawei-header">
                        <div class="huawei-logo">
                            <svg viewBox="0 0 24 24" fill="currentColor" width="32" height="32">
                                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
                            </svg>
                        </div>
                        <div class="huawei-info">
                            <h4>Huawei Health</h4>
                            <span class="huawei-status">No conectado</span>
                        </div>
                    </div>
                    <p class="huawei-desc">Sincroniza automáticamente tus pasos, sueño y ejercicio desde Huawei Health.</p>
                    <div class="huawei-notice">
                        <i data-lucide="info"></i>
                        <p>Huawei Health no tiene API pública. Por ahora, ingresa tus datos manualmente o usa la exportación de datos.</p>
                    </div>
                    <button class="btn btn-secondary btn-sm" id="manual-steps">
                        <i data-lucide="footprints"></i> Ingresar pasos manualmente
                    </button>
                </div>
            </div>
        </div>
    `;
}

function initHealthGame() {
    const defaultState = {
        pet: { name: 'Blobby', level: 1, xp: 0, xpToNextLevel: 100, hp: 100, maxHp: 100, mood: 'happy' },
        stats: { totalPoints: 0, waterGlasses: 0, exerciseMinutes: 0, sleepHours: 0, streak: 0, longestStreak: 0 },
        dailyProgress: { water: 0, exercise: 0, sleep: 0, steps: 0, meals: 0 },
        missions: [
            { id: 1, name: 'Hidratación Básica', desc: 'Bebe 4 vasos de agua', target: 4, type: 'water', reward: 50, completed: false },
            { id: 2, name: 'Hidratación Pro', desc: 'Bebe 8 vasos de agua', target: 8, type: 'water', reward: 100, completed: false },
            { id: 3, name: 'Primera Caminata', desc: 'Camina 2,000 pasos', target: 2000, type: 'steps', reward: 75, completed: false },
            { id: 4, name: 'Caminante', desc: 'Camina 5,000 pasos', target: 5000, type: 'steps', reward: 150, completed: false },
            { id: 5, name: 'Ejercicio Matutino', desc: '15 min de ejercicio', target: 15, type: 'exercise', reward: 80, completed: false }
        ]
    };
    store.set('healthGame', defaultState);
    return defaultState;
}

function getPetSVG(mood, size) {
    const colors = { body: '#E07850', eyes: '#1a1a1a', cheeks: '#FF9999', highlight: '#F0A080' };
    const faces = {
        happy: `<rect x="18" y="24" width="6" height="6" fill="${colors.eyes}"/><rect x="40" y="24" width="6" height="6" fill="${colors.eyes}"/><rect x="26" y="38" width="12" height="4" fill="${colors.eyes}"/><rect x="24" y="36" width="2" height="2" fill="${colors.eyes}"/><rect x="38" y="36" width="2" height="2" fill="${colors.eyes}"/>`,
        neutral: `<rect x="18" y="24" width="6" height="6" fill="${colors.eyes}"/><rect x="40" y="24" width="6" height="6" fill="${colors.eyes}"/><rect x="26" y="38" width="12" height="3" fill="${colors.eyes}"/>`,
        sad: `<rect x="18" y="26" width="6" height="6" fill="${colors.eyes}"/><rect x="40" y="26" width="6" height="6" fill="${colors.eyes}"/><rect x="26" y="42" width="12" height="3" fill="${colors.eyes}"/><rect x="24" y="40" width="2" height="2" fill="${colors.eyes}"/><rect x="38" y="40" width="2" height="2" fill="${colors.eyes}"/>`,
        sick: `<rect x="18" y="26" width="6" height="4" fill="${colors.eyes}"/><rect x="40" y="26" width="6" height="4" fill="${colors.eyes}"/><rect x="22" y="40" width="20" height="2" fill="${colors.eyes}"/><rect x="16" y="22" width="8" height="2" fill="${colors.eyes}"/><rect x="40" y="22" width="8" height="2" fill="${colors.eyes}"/>`
    };
    return `<svg viewBox="0 0 64 64" width="${size}" height="${size}"><rect x="12" y="16" width="40" height="36" rx="8" fill="${colors.body}"/><rect x="8" y="24" width="8" height="20" rx="4" fill="${colors.body}"/><rect x="48" y="24" width="8" height="20" rx="4" fill="${colors.body}"/><rect x="16" y="8" width="8" height="12" rx="2" fill="${colors.body}"/><rect x="40" y="8" width="8" height="12" rx="2" fill="${colors.body}"/><rect x="16" y="20" width="4" height="4" fill="${colors.highlight}" opacity="0.5"/>${faces[mood] || faces.happy}${mood === 'happy' ? `<rect x="12" y="32" width="6" height="4" fill="${colors.cheeks}" opacity="0.6"/><rect x="46" y="32" width="6" height="4" fill="${colors.cheeks}" opacity="0.6"/>` : ''}</svg>`;
}

function getMoodEmoji(mood) {
    const emojis = { happy: '😊', neutral: '😐', sad: '😢', sick: '🤒' };
    return emojis[mood] || '😊';
}

function getMoodText(mood) {
    const texts = { happy: '¡Feliz!', neutral: 'Normal', sad: 'Triste', sick: 'Enfermo' };
    return texts[mood] || 'Feliz';
}

export function renderHabits() {
    const habits = store.get('health.habits');
    return `
        <div class="habits-view">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-4);">
                <h2>Mis Hábitos</h2>
                <button class="btn btn-primary"><i data-lucide="plus"></i> Nuevo Hábito</button>
            </div>
            
            <div class="habits-grid">
                ${habits.map(habit => `
                    <div class="habit-card">
                        <div class="habit-header">
                            <div class="habit-name"><span class="habit-icon">${habit.icon || '✓'}</span> ${habit.name}</div>
                            <div class="habit-streak"><i data-lucide="flame"></i> ${getStreak(habit)} días</div>
                        </div>
                        <div class="habit-calendar">
                            ${getLast7Days().map(day => `
                                <div class="habit-day ${isHabitCompletedOn(habit, day) ? 'completed' : ''}" title="${day.toLocaleDateString()}"></div>
                            `).join('')}
                        </div>
                        <div class="habit-progress">
                            <div class="progress">
                                <div class="progress-bar" style="width: ${getHabitProgress(habit)}%"></div>
                            </div>
                        </div>
                    </div>
                `).join('') || `
                    <div class="empty-state" style="grid-column: 1 / -1">
                        <div class="empty-state-icon"><i data-lucide="target"></i></div>
                        <h3 class="empty-state-title">No hay hábitos</h3>
                        <p class="empty-state-description">Crea tu primer hábito para empezar a construir mejores rutinas</p>
                    </div>
                `}
            </div>
        </div>
    `;
}

export function renderFinance() {
    const transactions = store.get('finance.transactions');
    const summary = store.get('finance.summary');
    const currency = store.get('finance.currency');
    
    return `
        <div class="finance-dashboard">
            <h2 style="margin-bottom: var(--space-4)">Finanzas Personales</h2>
            
            <div class="finance-overview">
                <div class="finance-card">
                    <div class="finance-card-label">Ingresos del Mes</div>
                    <div class="finance-card-value positive">${Utils.formatNumber(summary.income, { currency })}</div>
                </div>
                <div class="finance-card">
                    <div class="finance-card-label">Gastos del Mes</div>
                    <div class="finance-card-value negative">${Utils.formatNumber(summary.expenses, { currency })}</div>
                </div>
                <div class="finance-card">
                    <div class="finance-card-label">Balance</div>
                    <div class="finance-card-value ${summary.balance >= 0 ? 'positive' : 'negative'}">${Utils.formatNumber(summary.balance, { currency })}</div>
                </div>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; margin: var(--space-6) 0 var(--space-4);">
                <h3>Transacciones Recientes</h3>
                <button class="btn btn-primary"><i data-lucide="plus"></i> Nueva Transacción</button>
            </div>
            
            <div class="transactions-list">
                ${transactions.length ? transactions.slice(0, 10).map(tx => `
                    <div class="transaction-item">
                        <div class="transaction-icon ${tx.type}"><i data-lucide="${tx.type === 'income' ? 'arrow-down-left' : 'arrow-up-right'}"></i></div>
                        <div class="transaction-details">
                            <div class="transaction-title">${tx.description}</div>
                            <div class="transaction-category">${tx.category}</div>
                        </div>
                        <div>
                            <div class="transaction-amount ${tx.type}">${tx.type === 'income' ? '+' : '-'}${Utils.formatNumber(tx.amount, { currency })}</div>
                            <div class="transaction-date">${Utils.formatDate(tx.date, 'short')}</div>
                        </div>
                    </div>
                `).join('') : `
                    <div class="empty-state">
                        <p>No hay transacciones registradas</p>
                    </div>
                `}
            </div>
        </div>
    `;
}

export function renderTrading() {
    const watchlist = store.get('trading.watchlist');
    const balance = store.get('trading.balance');
    const positions = store.get('trading.positions');
    
    return `
        <div class="trading-dashboard">
            <div class="trading-main">
                <div class="chart-area">
                    <div class="chart-header">
                        <div class="chart-symbol">
                            <span>AAPL</span>
                            <span class="chart-price" style="color: var(--success)">$178.50</span>
                        </div>
                        <div class="chart-timeframes">
                            ${['1D', '1S', '1M', '3M', '1A'].map(tf => `
                                <button class="chart-timeframe ${tf === '1D' ? 'active' : ''}">${tf}</button>
                            `).join('')}
                        </div>
                    </div>
                    <div class="chart-canvas" style="display: flex; align-items: center; justify-content: center; height: 300px; color: var(--text-secondary)">
                        <div style="text-align: center">
                            <i data-lucide="line-chart" style="width: 48px; height: 48px; margin-bottom: var(--space-3)"></i>
                            <p>Gráfico de precios</p>
                            <p style="font-size: var(--text-sm)">Selecciona un símbolo para ver el gráfico</p>
                        </div>
                    </div>
                </div>

                <div class="widget" style="margin-top: var(--space-4)">
                    <div class="widget-header">
                        <div class="widget-title"><i data-lucide="briefcase"></i> Posiciones Abiertas</div>
                    </div>
                    <div class="widget-body">
                        ${positions.filter(p => p.status === 'open').length ? `
                            <table class="database-table">
                                <thead><tr><th>Símbolo</th><th>Cantidad</th><th>Precio Entrada</th><th>P&L</th></tr></thead>
                                <tbody>
                                    ${positions.filter(p => p.status === 'open').map(p => `
                                        <tr>
                                            <td>${p.symbol}</td>
                                            <td>${p.quantity}</td>
                                            <td>$${p.entryPrice}</td>
                                            <td style="color: var(--success)">+5.2%</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        ` : '<p style="color: var(--text-secondary); text-align: center;">No hay posiciones abiertas</p>'}
                    </div>
                </div>
            </div>

            <div class="trading-sidebar">
                <div class="widget stat-card">
                    <div class="stat-label">Balance Paper Trading</div>
                    <div class="stat-value">${Utils.formatNumber(balance, { currency: 'USD' })}</div>
                </div>

                <div class="watchlist">
                    <div class="watchlist-header">
                        <span style="font-weight: 600">Watchlist</span>
                        <button class="btn btn-sm btn-ghost"><i data-lucide="plus"></i></button>
                    </div>
                    ${watchlist.map(stock => `
                        <div class="watchlist-item">
                            <div class="watchlist-symbol">${stock.symbol}</div>
                            <div class="watchlist-name">${stock.name}</div>
                            <div class="watchlist-price">$${stock.price.toFixed(2)}</div>
                            <div class="watchlist-change ${stock.change >= 0 ? 'positive' : 'negative'}">
                                ${stock.change >= 0 ? '+' : ''}${stock.changePercent.toFixed(2)}%
                            </div>
                        </div>
                    `).join('')}
                </div>

                <div class="order-panel">
                    <div class="order-tabs">
                        <div class="order-tab buy active">Comprar</div>
                        <div class="order-tab sell">Vender</div>
                    </div>
                    <div class="order-form">
                        <div class="order-input-group">
                            <label>Símbolo</label>
                            <input type="text" value="AAPL" readonly>
                        </div>
                        <div class="order-input-group">
                            <label>Cantidad</label>
                            <input type="number" value="10">
                        </div>
                        <div class="order-input-group">
                            <label>Tipo de Orden</label>
                            <select><option>Market</option><option>Limit</option><option>Stop</option></select>
                        </div>
                        <div class="order-summary">
                            <div class="order-summary-row"><span>Precio est.</span><span>$178.50</span></div>
                            <div class="order-summary-row"><span>Total</span><span>$1,785.00</span></div>
                        </div>
                        <button class="btn btn-primary btn-full" style="background: var(--success); margin-top: var(--space-3)">Comprar</button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

export function renderSettings() {
    const settings = store.get('user.settings');
    const theme = store.get('ui.theme');
    
    return `
        <div class="settings-view">
            <h2 style="margin-bottom: var(--space-6)">Configuración</h2>
            
            <div class="widget">
                <div class="widget-header"><div class="widget-title"><i data-lucide="palette"></i> Apariencia</div></div>
                <div class="widget-body">
                    <div class="form-group">
                        <label>Tema</label>
                        <select id="theme-select">
                            <option value="dark" ${theme === 'dark' ? 'selected' : ''}>Oscuro</option>
                            <option value="light" ${theme === 'light' ? 'selected' : ''}>Claro</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Tamaño de fuente</label>
                        <select>
                            <option value="14">Pequeño</option>
                            <option value="16" selected>Normal</option>
                            <option value="18">Grande</option>
                        </select>
                    </div>
                </div>
            </div>

            <div class="widget" style="margin-top: var(--space-4)">
                <div class="widget-header"><div class="widget-title"><i data-lucide="bell"></i> Notificaciones</div></div>
                <div class="widget-body">
                    <label class="checkbox-wrapper"><input type="checkbox" checked> Notificaciones de escritorio</label>
                    <label class="checkbox-wrapper" style="margin-top: var(--space-2)"><input type="checkbox"> Notificaciones por email</label>
                    <label class="checkbox-wrapper" style="margin-top: var(--space-2)"><input type="checkbox" checked> Sonidos</label>
                </div>
            </div>

            <div class="widget" style="margin-top: var(--space-4)">
                <div class="widget-header"><div class="widget-title"><i data-lucide="shield"></i> Privacidad</div></div>
                <div class="widget-body">
                    <label class="checkbox-wrapper"><input type="checkbox"> Compartir datos de uso anónimos</label>
                    <label class="checkbox-wrapper" style="margin-top: var(--space-2)"><input type="checkbox" checked> Reportes de errores</label>
                </div>
            </div>

            <div class="widget" style="margin-top: var(--space-4)">
                <div class="widget-header"><div class="widget-title"><i data-lucide="database"></i> Datos</div></div>
                <div class="widget-body">
                    <div style="display: flex; gap: var(--space-3)">
                        <button class="btn btn-secondary"><i data-lucide="download"></i> Exportar Datos</button>
                        <button class="btn btn-secondary"><i data-lucide="upload"></i> Importar Datos</button>
                        <button class="btn btn-danger"><i data-lucide="trash-2"></i> Borrar Todo</button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

export function renderGraph() {
    return `
        <div class="graph-container">
            <div class="graph-controls">
                <button class="graph-control-btn"><i data-lucide="zoom-in"></i></button>
                <button class="graph-control-btn"><i data-lucide="zoom-out"></i></button>
                <button class="graph-control-btn"><i data-lucide="maximize-2"></i></button>
            </div>
            <div style="display: flex; align-items: center; justify-content: center; height: 100%; color: var(--text-secondary)">
                <div style="text-align: center">
                    <i data-lucide="git-branch" style="width: 64px; height: 64px; margin-bottom: var(--space-4)"></i>
                    <h3>Grafo de Conocimiento</h3>
                    <p>Visualiza las conexiones entre tus notas</p>
                    <p style="font-size: var(--text-sm); margin-top: var(--space-2)">Crea más notas con backlinks para ver el grafo</p>
                </div>
            </div>
            <div class="graph-legend">
                <div class="graph-legend-item"><div class="graph-legend-dot" style="background: var(--accent-primary)"></div> Notas</div>
                <div class="graph-legend-item"><div class="graph-legend-dot" style="background: var(--success)"></div> Tareas</div>
                <div class="graph-legend-item"><div class="graph-legend-dot" style="background: var(--warning)"></div> Proyectos</div>
            </div>
        </div>
    `;
}

// Helper functions
function getGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return '☀️ Buenos días';
    if (hour < 18) return '🌤️ Buenas tardes';
    return '🌙 Buenas noches';
}

function statCard(value, label, change, icon, positive) {
    return `
        <div class="widget stat-card">
            <div class="stat-value">${value}</div>
            <div class="stat-label">${label}</div>
            <div class="stat-change ${positive ? 'positive' : 'negative'}"><i data-lucide="${icon}"></i> ${change}</div>
        </div>
    `;
}

function healthMetricCard(icon, label, value, unit, status) {
    return `
        <div class="health-metric-card">
            <div class="health-metric-icon ${icon}"><i data-lucide="${icon}"></i></div>
            <div class="health-metric-value">${value} <small>${unit}</small></div>
            <div class="health-metric-label">${label}</div>
            <div class="health-metric-goal">${status}</div>
        </div>
    `;
}

function isCompletedToday(habit) {
    const today = new Date().toDateString();
    return habit.completedDates?.some(d => new Date(d).toDateString() === today);
}

function isHabitCompletedOn(habit, date) {
    return habit.completedDates?.some(d => new Date(d).toDateString() === date.toDateString());
}

function getStreak(habit) {
    return habit.completedDates?.length || 0;
}

function getHabitProgress(habit) {
    const completed = habit.completedDates?.length || 0;
    const goal = 30; // Monthly goal
    return Math.min((completed / goal) * 100, 100);
}

function getLast7Days() {
    const days = [];
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        days.push(date);
    }
    return days;
}

// =============================================
// TODAY VIEW
// =============================================
export function renderToday() {
    const user = store.get('user.profile');
    const habits = store.get('health.habits');
    const notes = store.get('notes.items');
    const tasks = notes.filter(n => n.type === 'task' && !n.completed);
    const today = new Date();
    const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

    return `
        <div class="today-view">
            <div class="today-header">
                <div class="today-date-big">
                    <span class="today-day-name">${dayNames[today.getDay()]}</span>
                    <span class="today-day-number">${today.getDate()}</span>
                    <span class="today-month">${monthNames[today.getMonth()]} ${today.getFullYear()}</span>
                </div>
                <div class="today-weather" id="weather-widget">
                    <div class="weather-loading"><i data-lucide="loader-2" class="spin"></i> Cargando clima...</div>
                </div>
            </div>

            <div class="today-grid">
                <div class="today-section">
                    <h3><i data-lucide="sunrise"></i> Buenos días, ${user?.name?.split(' ')[0] || 'Usuario'}</h3>
                    <p class="today-summary">Tienes ${habits.length} hábitos para hoy y ${tasks.length} tareas pendientes.</p>
                    
                    <div class="today-focus">
                        <h4><i data-lucide="target"></i> Enfoque del día</h4>
                        <div class="focus-input-wrapper">
                            <input type="text" id="today-focus" placeholder="¿Cuál es tu prioridad #1 de hoy?" class="focus-input">
                            <button class="btn btn-primary btn-sm" id="set-focus-btn"><i data-lucide="check"></i></button>
                        </div>
                    </div>
                </div>

                <div class="today-section">
                    <h3><i data-lucide="check-circle"></i> Hábitos de hoy</h3>
                    <div class="habits-today-list">
                        ${habits.map(habit => `
                            <div class="habit-today-item ${isCompletedToday(habit) ? 'completed' : ''}" data-habit-id="${habit.id}">
                                <div class="habit-check"><i data-lucide="${isCompletedToday(habit) ? 'check-circle' : 'circle'}"></i></div>
                                <div class="habit-info">
                                    <span class="habit-icon">${habit.icon || '✓'}</span>
                                    <span class="habit-name">${habit.name}</span>
                                </div>
                                <div class="habit-streak">🔥 ${getStreak(habit)}</div>
                            </div>
                        `).join('') || '<p class="empty-message">No hay hábitos configurados</p>'}
                    </div>
                </div>

                <div class="today-section">
                    <h3><i data-lucide="list-todo"></i> Tareas pendientes</h3>
                    <div class="tasks-today-list">
                        ${tasks.slice(0, 5).map(task => `
                            <div class="task-today-item" data-note-id="${task.id}">
                                <div class="task-check"><i data-lucide="square"></i></div>
                                <span>${task.title}</span>
                            </div>
                        `).join('') || '<p class="empty-message">No hay tareas pendientes</p>'}
                    </div>
                    <button class="btn btn-secondary btn-sm" id="add-task-btn"><i data-lucide="plus"></i> Agregar tarea</button>
                </div>

                <div class="today-section">
                    <h3><i data-lucide="clock"></i> Timeline</h3>
                    <div class="today-timeline">
                        <div class="timeline-item current">
                            <div class="timeline-time">${today.getHours()}:${today.getMinutes().toString().padStart(2, '0')}</div>
                            <div class="timeline-dot"></div>
                            <div class="timeline-content">Ahora</div>
                        </div>
                        <div class="timeline-item">
                            <div class="timeline-time">12:00</div>
                            <div class="timeline-dot"></div>
                            <div class="timeline-content">Almuerzo</div>
                        </div>
                        <div class="timeline-item">
                            <div class="timeline-time">18:00</div>
                            <div class="timeline-dot"></div>
                            <div class="timeline-content">Revisión diaria</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// =============================================
// CALENDAR VIEW WITH WEATHER
// =============================================
export function renderCalendar() {
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    
    const firstDay = new Date(currentYear, currentMonth, 1).getDay();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const habits = store.get('health.habits');
    const notes = store.get('notes.items');

    let calendarDays = '';
    
    // Empty cells before first day
    for (let i = 0; i < firstDay; i++) {
        calendarDays += '<div class="calendar-day empty"></div>';
    }
    
    // Days of month
    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(currentYear, currentMonth, day);
        const isToday = date.toDateString() === today.toDateString();
        const hasEvents = notes.some(n => n.dueDate && new Date(n.dueDate).toDateString() === date.toDateString());
        const habitsCompleted = habits.filter(h => isHabitCompletedOn(h, date)).length;
        
        calendarDays += `
            <div class="calendar-day ${isToday ? 'today' : ''} ${hasEvents ? 'has-events' : ''}" data-date="${date.toISOString()}">
                <span class="day-number">${day}</span>
                ${habitsCompleted > 0 ? `<span class="day-habits">${habitsCompleted}✓</span>` : ''}
                ${hasEvents ? '<span class="day-dot"></span>' : ''}
            </div>
        `;
    }

    return `
        <div class="calendar-view">
            <div class="calendar-header-bar">
                <div class="calendar-nav">
                    <button class="btn btn-secondary" id="prev-month"><i data-lucide="chevron-left"></i></button>
                    <h2 class="calendar-month-title">${monthNames[currentMonth]} ${currentYear}</h2>
                    <button class="btn btn-secondary" id="next-month"><i data-lucide="chevron-right"></i></button>
                </div>
                <div class="calendar-actions">
                    <button class="btn btn-secondary" id="goto-today"><i data-lucide="calendar-check"></i> Hoy</button>
                    <button class="btn btn-primary" id="new-event-btn"><i data-lucide="plus"></i> Nuevo Evento</button>
                </div>
            </div>

            <div class="calendar-layout">
                <div class="calendar-main">
                    <div class="calendar-weekdays">
                        ${dayNames.map(d => `<div class="weekday">${d}</div>`).join('')}
                    </div>
                    <div class="calendar-grid">
                        ${calendarDays}
                    </div>
                </div>

                <div class="calendar-sidebar">
                    <div class="calendar-weather-card" id="calendar-weather">
                        <h4><i data-lucide="cloud-sun"></i> Clima</h4>
                        <div class="weather-loading"><i data-lucide="loader-2" class="spin"></i> Obteniendo ubicación...</div>
                    </div>

                    <div class="calendar-upcoming">
                        <h4><i data-lucide="calendar-days"></i> Próximos eventos</h4>
                        <div class="upcoming-list">
                            <div class="upcoming-item">
                                <div class="upcoming-date">Hoy</div>
                                <div class="upcoming-title">Revisión diaria</div>
                            </div>
                            <div class="upcoming-item">
                                <div class="upcoming-date">Mañana</div>
                                <div class="upcoming-title">Planificación semanal</div>
                            </div>
                        </div>
                    </div>

                    <div class="calendar-mini-stats">
                        <h4><i data-lucide="bar-chart-3"></i> Este mes</h4>
                        <div class="mini-stat">
                            <span>Hábitos completados</span>
                            <strong>${habits.reduce((acc, h) => acc + (h.completedDates?.filter(d => new Date(d).getMonth() === currentMonth).length || 0), 0)}</strong>
                        </div>
                        <div class="mini-stat">
                            <span>Notas creadas</span>
                            <strong>${notes.filter(n => new Date(n.createdAt).getMonth() === currentMonth).length}</strong>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Weather fetching function (called after render)
export async function loadWeather() {
    try {
        // Get user's location
        const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 });
        });
        
        const { latitude, longitude } = position.coords;
        
        // Use Open-Meteo API (free, no API key required)
        const response = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`
        );
        
        const data = await response.json();
        
        const weatherCodes = {
            0: { icon: '☀️', desc: 'Despejado' },
            1: { icon: '🌤️', desc: 'Principalmente despejado' },
            2: { icon: '⛅', desc: 'Parcialmente nublado' },
            3: { icon: '☁️', desc: 'Nublado' },
            45: { icon: '🌫️', desc: 'Neblina' },
            48: { icon: '🌫️', desc: 'Niebla' },
            51: { icon: '🌧️', desc: 'Llovizna ligera' },
            53: { icon: '🌧️', desc: 'Llovizna' },
            55: { icon: '🌧️', desc: 'Llovizna intensa' },
            61: { icon: '🌧️', desc: 'Lluvia ligera' },
            63: { icon: '🌧️', desc: 'Lluvia' },
            65: { icon: '🌧️', desc: 'Lluvia intensa' },
            80: { icon: '🌦️', desc: 'Chubascos' },
            95: { icon: '⛈️', desc: 'Tormenta' }
        };
        
        const current = data.current;
        const daily = data.daily;
        const code = current.weather_code;
        const weather = weatherCodes[code] || { icon: '🌡️', desc: 'Desconocido' };
        
        // Update Today weather widget
        const todayWidget = document.getElementById('weather-widget');
        if (todayWidget) {
            todayWidget.innerHTML = `
                <div class="weather-current">
                    <span class="weather-icon-big">${weather.icon}</span>
                    <div class="weather-info">
                        <span class="weather-temp">${Math.round(current.temperature_2m)}°C</span>
                        <span class="weather-desc">${weather.desc}</span>
                        <span class="weather-details">💧 ${current.relative_humidity_2m}% | 💨 ${Math.round(current.wind_speed_10m)} km/h</span>
                    </div>
                </div>
            `;
        }
        
        // Update Calendar weather widget
        const calendarWidget = document.getElementById('calendar-weather');
        if (calendarWidget) {
            const forecastHTML = daily.time.slice(0, 5).map((date, i) => {
                const dayWeather = weatherCodes[daily.weather_code[i]] || { icon: '🌡️' };
                const dayName = i === 0 ? 'Hoy' : new Date(date).toLocaleDateString('es', { weekday: 'short' });
                return `
                    <div class="forecast-day">
                        <span class="forecast-name">${dayName}</span>
                        <span class="forecast-icon">${dayWeather.icon}</span>
                        <span class="forecast-temp">${Math.round(daily.temperature_2m_max[i])}° / ${Math.round(daily.temperature_2m_min[i])}°</span>
                    </div>
                `;
            }).join('');
            
            calendarWidget.innerHTML = `
                <h4><i data-lucide="cloud-sun"></i> Clima</h4>
                <div class="weather-current-mini">
                    <span class="weather-icon-big">${weather.icon}</span>
                    <span class="weather-temp-big">${Math.round(current.temperature_2m)}°C</span>
                </div>
                <div class="forecast-week">${forecastHTML}</div>
            `;
            if (window.lucide) lucide.createIcons();
        }
        
    } catch (error) {
        console.warn('Weather error:', error);
        const widgets = ['weather-widget', 'calendar-weather'];
        widgets.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.innerHTML = `
                    <div class="weather-error">
                        <i data-lucide="cloud-off"></i>
                        <p>No se pudo obtener el clima</p>
                        <button class="btn btn-sm btn-secondary" onclick="window.LifeOS?.loadWeatherForView()">Reintentar</button>
                    </div>
                `;
                if (window.lucide) lucide.createIcons();
            }
        });
    }
}

// =============================================
// INTEGRATIONS VIEW (Moodle, BBVA, etc.)
// =============================================
export function renderIntegrations() {
    const moodleConnected = store.get('integrations.moodle.connected') || false;
    const bbvaConnected = store.get('integrations.bbva.connected') || false;
    const moodleTasks = store.get('integrations.moodle.tasks') || [];
    const bbvaBalance = store.get('integrations.bbva.balance') || null;
    
    return `
        <div class="integrations-view">
            <div class="integrations-header">
                <h1><i data-lucide="plug"></i> Integraciones</h1>
                <p class="integrations-subtitle">Conecta tus servicios externos para sincronizar datos automáticamente</p>
            </div>

            <div class="integrations-grid">
                <!-- Moodle Integration -->
                <div class="integration-card ${moodleConnected ? 'connected' : ''}">
                    <div class="integration-header">
                        <div class="integration-logo moodle">
                            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
                        </div>
                        <div class="integration-info">
                            <h3>Moodle</h3>
                            <span class="integration-status ${moodleConnected ? 'active' : ''}">
                                ${moodleConnected ? '✓ Conectado' : 'No conectado'}
                            </span>
                        </div>
                    </div>
                    <p class="integration-desc">Sincroniza tus tareas, calificaciones y anuncios de tu plataforma escolar.</p>
                    
                    ${moodleConnected ? `
                        <div class="integration-stats">
                            <div class="stat"><span class="stat-num">${moodleTasks.filter(t => !t.completed).length}</span><span class="stat-label">Tareas pendientes</span></div>
                            <div class="stat"><span class="stat-num">${moodleTasks.length}</span><span class="stat-label">Total tareas</span></div>
                        </div>
                        <div class="integration-actions">
                            <button class="btn btn-secondary btn-sm" id="moodle-sync"><i data-lucide="refresh-cw"></i> Sincronizar</button>
                            <button class="btn btn-outline btn-sm" id="moodle-disconnect"><i data-lucide="unplug"></i> Desconectar</button>
                        </div>
                    ` : `
                        <div class="integration-form" id="moodle-form">
                            <div class="proxy-status" id="proxy-status" style="padding: var(--space-2); background: var(--warning-bg); color: var(--warning); border-radius: var(--radius-md); font-size: var(--text-sm); margin-bottom: var(--space-3); display: flex; align-items: center; gap: var(--space-2);">
                                <i data-lucide="loader-2" class="spin" style="width: 16px; height: 16px;"></i>
                                <span>Verificando servidor proxy...</span>
                            </div>
                            <div class="form-group">
                                <label>URL de Moodle</label>
                                <input type="url" id="moodle-url" value="https://moodle.unedl.edu.mx" class="form-input">
                            </div>
                            <div class="form-group">
                                <label>Usuario (Matrícula)</label>
                                <input type="text" id="moodle-user" value="23bl7209867" class="form-input">
                            </div>
                            <div class="form-group">
                                <label>Contraseña de Moodle</label>
                                <input type="password" id="moodle-password" placeholder="Tu contraseña de Moodle" class="form-input">
                                <small class="form-hint">La misma que usas para entrar al Moodle de UNEDL</small>
                            </div>
                            <button class="btn btn-primary" id="moodle-connect"><i data-lucide="plug"></i> Conectar Moodle</button>
                        </div>
                    `}
                </div>

                <!-- BBVA Integration - Coming Soon -->
                <div class="integration-card disabled">
                    <div class="integration-header">
                        <div class="integration-logo bbva">
                            <span style="font-weight: 700; font-size: 14px;">BBVA</span>
                        </div>
                        <div class="integration-info">
                            <h3>BBVA México</h3>
                            <span class="integration-status">Próximamente</span>
                        </div>
                    </div>
                    <p class="integration-desc">Consulta tu saldo y movimientos bancarios (solo lectura).</p>
                    <div class="bbva-coming-soon">
                        <i data-lucide="lock"></i>
                        <p>BBVA requiere un contrato empresarial con BBVA API Market para acceder a datos bancarios. Estamos trabajando en alternativas.</p>
                    </div>
                </div>

                <!-- Google Calendar (Future) -->
                <div class="integration-card disabled">
                    <div class="integration-header">
                        <div class="integration-logo google">
                            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.5 3h-15A1.5 1.5 0 003 4.5v15A1.5 1.5 0 004.5 21h15a1.5 1.5 0 001.5-1.5v-15A1.5 1.5 0 0019.5 3zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/></svg>
                        </div>
                        <div class="integration-info">
                            <h3>Google Calendar</h3>
                            <span class="integration-status">Próximamente</span>
                        </div>
                    </div>
                    <p class="integration-desc">Sincroniza tus eventos y recordatorios de Google Calendar.</p>
                </div>

                <!-- Notion (Future) -->
                <div class="integration-card disabled">
                    <div class="integration-header">
                        <div class="integration-logo notion">
                            <span style="font-weight: 700; font-size: 18px;">N</span>
                        </div>
                        <div class="integration-info">
                            <h3>Notion</h3>
                            <span class="integration-status">Próximamente</span>
                        </div>
                    </div>
                    <p class="integration-desc">Importa tus notas y bases de datos de Notion.</p>
                </div>
            </div>

            ${moodleConnected && moodleTasks.length > 0 ? `
                <div class="moodle-tasks-full">
                    <div class="tasks-header">
                        <h3><i data-lucide="book-open"></i> Todas las Tareas de Moodle</h3>
                        <div class="tasks-filters">
                            <button class="btn btn-sm task-filter active" data-filter="all">Todas (${moodleTasks.length})</button>
                            <button class="btn btn-sm task-filter" data-filter="pending">Pendientes (${moodleTasks.filter(t => !t.overdue && !t.completed).length})</button>
                            <button class="btn btn-sm task-filter overdue-filter" data-filter="overdue">Vencidas (${moodleTasks.filter(t => t.overdue).length})</button>
                        </div>
                    </div>
                    <div class="tasks-list-full" id="moodle-tasks-list">
                        ${renderMoodleTasksList(moodleTasks)}
                    </div>
                </div>
            ` : ''}
        </div>
    `;
}

function renderMoodleTasksList(tasks, filter = 'all') {
    let filteredTasks = tasks;
    if (filter === 'pending') filteredTasks = tasks.filter(t => !t.overdue && !t.completed);
    if (filter === 'overdue') filteredTasks = tasks.filter(t => t.overdue);
    
    // Sort: overdue first, then by due date
    filteredTasks.sort((a, b) => {
        if (a.overdue && !b.overdue) return -1;
        if (!a.overdue && b.overdue) return 1;
        return a.dueTimestamp - b.dueTimestamp;
    });
    
    if (filteredTasks.length === 0) {
        return '<p style="color: var(--text-secondary); text-align: center; padding: var(--space-4);">No hay tareas en esta categoría</p>';
    }
    
    return filteredTasks.map(task => {
        // Determine task status
        let statusClass = 'pending';
        let statusText = '📋 PENDIENTE';
        
        if (task.submitted || task.graded) {
            statusClass = 'submitted';
            statusText = task.graded ? '✅ CALIFICADA' : '📤 ENVIADA';
        } else if (task.overdue) {
            statusClass = 'overdue';
            statusText = '⚠️ VENCIDA';
        } else if (task.urgent) {
            statusClass = 'urgent';
            statusText = '🔥 URGENTE';
        }
        
        return `
            <div class="moodle-task-card ${statusClass}" data-task-id="${task.id}">
                <div class="task-status-badge ${statusClass}">
                    ${statusText}
                </div>
                <div class="task-card-header">
                    <span class="task-course-badge">${task.course}</span>
                    <span class="task-due-text ${task.overdue && !task.submitted ? 'overdue' : ''}">
                        <i data-lucide="clock"></i> ${formatDueDateWithStatus(task)}
                    </span>
                </div>
                <h4 class="task-card-title">${task.name}</h4>
                ${task.description ? `<p class="task-card-desc">${Utils.truncate(Utils.stripHtml(task.description), 150)}</p>` : ''}
                <div class="task-card-actions">
                    <button class="btn btn-sm btn-secondary view-task-btn" data-task='${JSON.stringify(task).replace(/'/g, "&#39;")}'>
                        <i data-lucide="eye"></i> Ver detalles
                    </button>
                    ${!task.submitted ? `
                        <button class="btn btn-sm btn-primary do-task-btn" data-task='${JSON.stringify(task).replace(/'/g, "&#39;")}'>
                            <i data-lucide="edit-3"></i> Realizar tarea
                        </button>
                    ` : ''}
                    <a href="${task.url}" target="_blank" class="btn btn-sm btn-outline">
                        <i data-lucide="external-link"></i> Abrir en Moodle
                    </a>
                </div>
            </div>
        `;
    }).join('');
}

function formatDueDateWithStatus(task) {
    const date = new Date(task.dueDate);
    const now = new Date();
    const diff = date - now;
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    
    if (task.submitted) {
        return `Entregada ${date.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}`;
    }
    if (days < 0) return `Vencida hace ${Math.abs(days)} días`;
    if (days === 0) return 'Vence hoy';
    if (days === 1) return 'Vence mañana';
    if (days <= 7) return `Vence en ${days} días`;
    return date.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
}

function isOverdue(dateStr) {
    return new Date(dateStr) < new Date();
}

function formatDueDate(dateStr) {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = date - now;
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    
    if (days < 0) return `Vencida hace ${Math.abs(days)} días`;
    if (days === 0) return 'Vence hoy';
    if (days === 1) return 'Vence mañana';
    if (days <= 7) return `Vence en ${days} días`;
    return date.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
}

// Show proxy help modal
function showProxyHelp() {
    const container = document.getElementById('modal-container');
    container.innerHTML = `
        <div class="modal">
            <div class="modal-backdrop"></div>
            <div class="modal-container modal-md">
                <div class="modal-header">
                    <h3><i data-lucide="terminal"></i> Iniciar Servidor Proxy</h3>
                    <button class="modal-close"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <p style="margin-bottom: var(--space-4);">Para conectar con Moodle necesitas ejecutar el servidor proxy local (evita bloqueo CORS):</p>
                    
                    <div style="background: var(--bg-tertiary); padding: var(--space-4); border-radius: var(--radius-lg); margin-bottom: var(--space-4);">
                        <p style="font-size: var(--text-sm); color: var(--text-secondary); margin-bottom: var(--space-2);">1. Abre una terminal en la carpeta del proyecto</p>
                        <code style="display: block; background: #1a1a2e; color: #00ff88; padding: var(--space-3); border-radius: var(--radius-md); font-family: var(--font-mono);">cd c:\\Users\\migue\\Documents\\Proyectos\\LifeOS</code>
                    </div>
                    
                    <div style="background: var(--bg-tertiary); padding: var(--space-4); border-radius: var(--radius-lg); margin-bottom: var(--space-4);">
                        <p style="font-size: var(--text-sm); color: var(--text-secondary); margin-bottom: var(--space-2);">2. Ejecuta el servidor proxy</p>
                        <code style="display: block; background: #1a1a2e; color: #00ff88; padding: var(--space-3); border-radius: var(--radius-md); font-family: var(--font-mono);">node proxy-server.js</code>
                    </div>
                    
                    <p style="font-size: var(--text-sm); color: var(--text-secondary);">
                        <i data-lucide="info" style="width: 16px; height: 16px; display: inline;"></i>
                        Deberás ver: "LifeOS CORS Proxy Server Running on http://localhost:3001"
                    </p>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary modal-close">Entendido</button>
                </div>
            </div>
        </div>
    `;
    if (window.lucide) lucide.createIcons();
    
    container.querySelectorAll('.modal-close, .modal-backdrop').forEach(el => {
        el.addEventListener('click', () => container.innerHTML = '');
    });
}

// Setup integrations listeners (called from app.js)
export function setupIntegrationsListeners() {
    // Check proxy status on load
    const proxyStatusEl = document.getElementById('proxy-status');
    if (proxyStatusEl) {
        // Check if running on GitHub Pages or other hosted environment
        const isHosted = window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1';
        
        if (isHosted) {
            // Show message for web users
            proxyStatusEl.style.background = 'var(--warning-bg)';
            proxyStatusEl.style.color = 'var(--warning)';
            proxyStatusEl.innerHTML = '<i data-lucide="monitor" style="width: 16px; height: 16px;"></i><span>Moodle solo disponible en versión de escritorio. <a href="https://github.com/Cxly1/LifeOS" target="_blank" style="color: var(--primary); text-decoration: underline;">Descarga el código</a> y ejecuta localmente.</span>';
            if (window.lucide) lucide.createIcons();
            
            // Disable the connect button
            const connectBtn = document.getElementById('moodle-connect');
            if (connectBtn) {
                connectBtn.disabled = true;
                connectBtn.style.opacity = '0.5';
                connectBtn.style.cursor = 'not-allowed';
            }
            return;
        }
        
        fetch('http://localhost:3001/health', { signal: AbortSignal.timeout(2000) })
            .then(r => r.ok)
            .then(ok => {
                if (ok) {
                    proxyStatusEl.style.background = 'var(--success-bg)';
                    proxyStatusEl.style.color = 'var(--success)';
                    proxyStatusEl.innerHTML = '<i data-lucide="check-circle" style="width: 16px; height: 16px;"></i><span>Servidor proxy activo - Listo para conectar</span>';
                } else {
                    throw new Error('not ok');
                }
                if (window.lucide) lucide.createIcons();
            })
            .catch(() => {
                proxyStatusEl.style.background = 'var(--error-bg)';
                proxyStatusEl.style.color = 'var(--error)';
                proxyStatusEl.innerHTML = '<i data-lucide="alert-circle" style="width: 16px; height: 16px;"></i><span>Proxy no detectado. Ejecuta: <code style="background: rgba(0,0,0,0.2); padding: 2px 6px; border-radius: 4px;">node proxy-server.js</code></span>';
                if (window.lucide) lucide.createIcons();
            });
    }
    
    // Moodle connect - REAL API INTEGRATION WITH PASSWORD
    document.getElementById('moodle-connect')?.addEventListener('click', async () => {
        const url = document.getElementById('moodle-url')?.value?.trim();
        const user = document.getElementById('moodle-user')?.value?.trim();
        const password = document.getElementById('moodle-password')?.value;
        
        if (!url || !user || !password) {
            window.LifeOS?.showToast?.({ type: 'error', message: 'Completa todos los campos' });
            return;
        }
        
        // Show loading state
        const btn = document.getElementById('moodle-connect');
        const originalText = btn.innerHTML;
        btn.innerHTML = '<i data-lucide="loader-2" class="spin"></i> Conectando...';
        btn.disabled = true;
        if (window.lucide) lucide.createIcons();
        
        try {
            // Import and use real Moodle API
            const { moodleApi } = await import('../services/moodleApi.js');
            
            // Login with username and password
            const result = await moodleApi.connectWithPassword(url, user, password);
            
            if (result.success) {
                // Get pending tasks
                const tasks = await moodleApi.getPendingTasks();
                
                // Get courses
                const courses = await moodleApi.getCourses();
                
                // Save to store (token for future syncs, NOT password)
                store.set('integrations.moodle', {
                    connected: true,
                    url: url,
                    user: user,
                    token: result.token, // Save the token we got
                    siteInfo: result.siteInfo,
                    lastSync: new Date().toISOString(),
                    tasks: tasks,
                    courses: courses
                });
                
                window.LifeOS?.showToast?.({ 
                    type: 'success', 
                    message: `¡Conectado como ${result.siteInfo.fullname}! ${tasks.length} tareas encontradas.` 
                });
                window.LifeOS?.renderView?.('integrations');
            }
        } catch (error) {
            console.error('Moodle connection error:', error);
            
            let errorMsg = 'Error al conectar con Moodle';
            if (error.message === 'PROXY_NOT_RUNNING') {
                errorMsg = '⚠️ Inicia el servidor proxy primero: node proxy-server.js';
                showProxyHelp();
            } else if (error.message.includes('CORS') || error.message.includes('Failed to fetch')) {
                errorMsg = 'Error de conexión. Ejecuta: node proxy-server.js';
            } else if (error.message.includes('invalidlogin') || error.message.includes('password')) {
                errorMsg = 'Usuario o contraseña incorrectos';
            } else if (error.message.includes('No se pudo')) {
                errorMsg = error.message;
            } else if (error.message) {
                errorMsg = error.message;
            }
            
            window.LifeOS?.showToast?.({ type: 'error', message: errorMsg });
            
            btn.innerHTML = originalText;
            btn.disabled = false;
            if (window.lucide) lucide.createIcons();
        }
    });
    
    // Moodle sync
    document.getElementById('moodle-sync')?.addEventListener('click', async () => {
        const moodleData = store.get('integrations.moodle');
        if (!moodleData?.connected) return;
        
        const btn = document.getElementById('moodle-sync');
        btn.innerHTML = '<i data-lucide="loader-2" class="spin"></i>';
        btn.disabled = true;
        if (window.lucide) lucide.createIcons();
        
        try {
            const { moodleApi } = await import('../services/moodleApi.js');
            moodleApi.configure(moodleData.url, moodleData.token);
            
            const tasks = await moodleApi.getPendingTasks();
            
            store.set('integrations.moodle.tasks', tasks);
            store.set('integrations.moodle.lastSync', new Date().toISOString());
            
            window.LifeOS?.showToast?.({ type: 'success', message: `Sincronizado: ${tasks.length} tareas` });
            window.LifeOS?.renderView?.('integrations');
        } catch (error) {
            console.error('Sync error:', error);
            window.LifeOS?.showToast?.({ type: 'error', message: 'Error al sincronizar' });
            btn.innerHTML = '<i data-lucide="refresh-cw"></i> Sincronizar';
            btn.disabled = false;
            if (window.lucide) lucide.createIcons();
        }
    });
    
    // Moodle disconnect
    document.getElementById('moodle-disconnect')?.addEventListener('click', () => {
        store.set('integrations.moodle', { connected: false, tasks: [], token: null });
        window.LifeOS?.showToast?.({ type: 'info', message: 'Moodle desconectado' });
        window.LifeOS?.renderView?.('integrations');
    });
    
    // BBVA connect
    document.getElementById('bbva-connect')?.addEventListener('click', () => {
        const client = document.getElementById('bbva-client')?.value;
        
        if (!client) {
            window.LifeOS?.showToast?.({ type: 'error', message: 'Ingresa tu número de cliente' });
            return;
        }
        
        // Simulate BBVA connection (in real scenario, would redirect to OAuth)
        store.set('integrations.bbva', {
            connected: true,
            clientId: client,
            lastSync: new Date().toISOString(),
            balance: {
                available: 15750.45,
                current: 16200.00,
                movements: 3
            },
            transactions: [
                { id: 1, desc: 'OXXO - Compra', amount: -89.00, date: new Date().toISOString(), type: 'expense' },
                { id: 2, desc: 'Transferencia recibida', amount: 2500.00, date: new Date().toISOString(), type: 'income' },
                { id: 3, desc: 'Amazon MX', amount: -449.00, date: new Date(Date.now() - 86400000).toISOString(), type: 'expense' }
            ]
        });
        
        window.LifeOS?.showToast?.({ type: 'success', message: 'BBVA conectado exitosamente' });
        window.LifeOS?.renderView?.('integrations');
    });
    
    // BBVA disconnect
    document.getElementById('bbva-disconnect')?.addEventListener('click', () => {
        store.set('integrations.bbva', { connected: false, balance: null });
        window.LifeOS?.showToast?.({ type: 'info', message: 'BBVA desconectado' });
        window.LifeOS?.renderView?.('integrations');
    });
    
    // BBVA sync
    document.getElementById('bbva-sync')?.addEventListener('click', () => {
        window.LifeOS?.showToast?.({ type: 'success', message: 'Saldo de BBVA actualizado' });
    });
    
    // Task filter buttons
    document.querySelectorAll('.task-filter').forEach(btn => {
        btn.addEventListener('click', () => {
            const filter = btn.dataset.filter;
            const tasks = store.get('integrations.moodle.tasks') || [];
            
            // Update active state
            document.querySelectorAll('.task-filter').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Re-render tasks
            const listEl = document.getElementById('moodle-tasks-list');
            if (listEl) {
                listEl.innerHTML = renderMoodleTasksList(tasks, filter);
                if (window.lucide) lucide.createIcons();
                setupTaskCardListeners();
            }
        });
    });
    
    // Setup task card listeners
    setupTaskCardListeners();
}

// Setup listeners for task cards (view details, do task)
function setupTaskCardListeners() {
    // View task details
    document.querySelectorAll('.view-task-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const task = JSON.parse(btn.dataset.task);
            showTaskDetailModal(task);
        });
    });
    
    // Do task - create note
    document.querySelectorAll('.do-task-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const task = JSON.parse(btn.dataset.task);
            createTaskNote(task);
        });
    });
}

// Show task detail modal
function showTaskDetailModal(task) {
    const container = document.getElementById('modal-container');
    const dueDate = new Date(task.dueDate);
    const isOverdue = dueDate < new Date();
    
    container.innerHTML = `
        <div class="modal task-detail-modal">
            <div class="modal-backdrop"></div>
            <div class="modal-container modal-lg">
                <div class="task-detail-header">
                    <div class="task-detail-course">${task.course}</div>
                    <div class="task-detail-title">${task.name}</div>
                </div>
                <div class="task-detail-body">
                    <div class="task-meta">
                        <div class="task-meta-item">
                            <div class="task-meta-label">Estado</div>
                            <div class="task-meta-value" style="color: ${isOverdue ? 'var(--error)' : 'var(--success)'}">
                                ${isOverdue ? '⚠️ VENCIDA' : task.urgent ? '🔥 URGENTE' : '📋 PENDIENTE'}
                            </div>
                        </div>
                        <div class="task-meta-item">
                            <div class="task-meta-label">Fecha de entrega</div>
                            <div class="task-meta-value">${dueDate.toLocaleString('es-MX', { dateStyle: 'full', timeStyle: 'short' })}</div>
                        </div>
                        <div class="task-meta-item">
                            <div class="task-meta-label">Tipo</div>
                            <div class="task-meta-value">${task.type === 'assignment' ? '📝 Tarea' : '📅 Evento'}</div>
                        </div>
                        <div class="task-meta-item">
                            <div class="task-meta-label">Puntos máximos</div>
                            <div class="task-meta-value">${task.maxGrade || 'Sin calificación'}</div>
                        </div>
                    </div>
                    
                    ${task.description ? `
                        <h4 style="margin-bottom: var(--space-2);">Descripción</h4>
                        <div class="task-description">${task.description}</div>
                    ` : '<p style="color: var(--text-secondary);">Sin descripción disponible</p>'}
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary modal-close">Cerrar</button>
                    <a href="${task.url}" target="_blank" class="btn btn-outline">
                        <i data-lucide="external-link"></i> Ver en Moodle
                    </a>
                    <button class="btn btn-primary" id="modal-do-task">
                        <i data-lucide="edit-3"></i> Realizar tarea
                    </button>
                </div>
            </div>
        </div>
    `;
    if (window.lucide) lucide.createIcons();
    
    const closeModal = () => container.innerHTML = '';
    container.querySelector('.modal-backdrop')?.addEventListener('click', closeModal);
    container.querySelector('.modal-close')?.addEventListener('click', closeModal);
    container.querySelector('#modal-do-task')?.addEventListener('click', () => {
        closeModal();
        createTaskNote(task);
    });
}

// Create a note for the task
function createTaskNote(task) {
    const noteId = `moodle_task_${task.id}`;
    const existingNotes = store.get('notes.items') || [];
    
    // Check if note already exists
    const existingNote = existingNotes.find(n => n.id === noteId);
    
    if (existingNote) {
        // Open existing note
        window.LifeOS?.openNote?.(noteId);
        window.LifeOS?.showToast?.({ type: 'info', message: 'Abriendo nota existente para esta tarea' });
    } else {
        // Create new note
        const dueDate = new Date(task.dueDate);
        const newNote = {
            id: noteId,
            title: `📚 ${task.name}`,
            icon: '📚',
            content: `<h2>${task.name}</h2>
<p><strong>Curso:</strong> ${task.course}</p>
<p><strong>Fecha de entrega:</strong> ${dueDate.toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' })}</p>
<p><strong>Estado:</strong> ${task.overdue ? '⚠️ VENCIDA' : task.urgent ? '🔥 URGENTE' : '📋 PENDIENTE'}</p>
<hr>
<h3>📝 Mi trabajo:</h3>
<p>Escribe tu tarea aquí...</p>
<hr>
<h3>📋 Descripción de la tarea:</h3>
${task.description || '<p>Sin descripción</p>'}
<hr>
<p><a href="${task.url}" target="_blank">🔗 Abrir en Moodle</a></p>`,
            tags: ['moodle', task.course.split(' ')[0].toLowerCase()],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            moodleTaskId: task.id,
            moodleUrl: task.url
        };
        
        existingNotes.unshift(newNote);
        store.set('notes.items', existingNotes);
        
        window.LifeOS?.showToast?.({ type: 'success', message: 'Nota creada para la tarea' });
        window.LifeOS?.openNote?.(noteId);
    }
}

// Setup Today view listeners
export function setupTodayListeners() {
    // Focus button
    document.getElementById('set-focus-btn')?.addEventListener('click', () => {
        const focusInput = document.getElementById('today-focus');
        const focusText = focusInput?.value.trim();
        
        if (focusText) {
            store.set('today.focus', focusText);
            window.LifeOS?.showToast?.({ type: 'success', message: `Enfoque del día: "${focusText}"` });
            focusInput.classList.add('saved');
            setTimeout(() => focusInput.classList.remove('saved'), 2000);
        }
    });
    
    // Load saved focus
    const savedFocus = store.get('today.focus');
    if (savedFocus) {
        const focusInput = document.getElementById('today-focus');
        if (focusInput) focusInput.value = savedFocus;
    }
    
    // Add task button
    document.getElementById('add-task-btn')?.addEventListener('click', () => {
        window.LifeOS?.showQuickAddModal?.();
    });
}

// Setup Health Game listeners
export function setupHealthListeners() {
    const gameState = store.get('healthGame');
    if (!gameState) return;
    
    // Drink water
    document.getElementById('drink-water')?.addEventListener('click', () => {
        const game = store.get('healthGame');
        game.dailyProgress.water++;
        game.stats.waterGlasses++;
        game.stats.totalPoints += 10;
        game.pet.hp = Math.min(game.pet.maxHp, game.pet.hp + 2);
        game.pet.xp += 10;
        checkLevelUp(game);
        checkMissions(game, 'water', game.dailyProgress.water);
        updatePetMood(game);
        store.set('healthGame', game);
        
        window.LifeOS?.showToast?.({ type: 'success', message: '+10 pts 💧 ¡Bien hidratado!' });
        animatePet();
        window.LifeOS?.renderView?.('health');
    });
    
    // Log meal
    document.getElementById('log-meal')?.addEventListener('click', () => {
        const game = store.get('healthGame');
        game.dailyProgress.meals++;
        game.stats.totalPoints += 15;
        game.pet.hp = Math.min(game.pet.maxHp, game.pet.hp + 5);
        game.pet.xp += 15;
        checkLevelUp(game);
        updatePetMood(game);
        store.set('healthGame', game);
        
        window.LifeOS?.showToast?.({ type: 'success', message: '+15 pts 🍎 ¡Buen provecho!' });
        animatePet();
        window.LifeOS?.renderView?.('health');
    });
    
    // Log exercise
    document.getElementById('log-exercise')?.addEventListener('click', () => {
        showInputModal('Minutos de ejercicio', 'number', (value) => {
            const minutes = parseInt(value) || 0;
            if (minutes <= 0) return;
            
            const game = store.get('healthGame');
            game.dailyProgress.exercise += minutes;
            game.stats.exerciseMinutes += minutes;
            const points = minutes * 5;
            game.stats.totalPoints += points;
            game.pet.hp = Math.min(game.pet.maxHp, game.pet.hp + minutes);
            game.pet.xp += points;
            checkLevelUp(game);
            checkMissions(game, 'exercise', game.dailyProgress.exercise);
            updatePetMood(game);
            store.set('healthGame', game);
            
            window.LifeOS?.showToast?.({ type: 'success', message: `+${points} pts 💪 ¡Excelente ejercicio!` });
            window.LifeOS?.renderView?.('health');
        });
    });
    
    // Log sleep
    document.getElementById('log-sleep')?.addEventListener('click', () => {
        showInputModal('Horas de sueño', 'number', (value) => {
            const hours = parseFloat(value) || 0;
            if (hours <= 0) return;
            
            const game = store.get('healthGame');
            game.dailyProgress.sleep = hours;
            game.stats.sleepHours += hours;
            const points = Math.round(hours * 12);
            game.stats.totalPoints += points;
            game.pet.hp = Math.min(game.pet.maxHp, game.pet.hp + hours * 3);
            game.pet.xp += points;
            checkLevelUp(game);
            checkMissions(game, 'sleep', hours);
            updatePetMood(game);
            store.set('healthGame', game);
            
            window.LifeOS?.showToast?.({ type: 'success', message: `+${points} pts 😴 ¡Buen descanso!` });
            window.LifeOS?.renderView?.('health');
        });
    });
    
    // Manual steps
    document.getElementById('manual-steps')?.addEventListener('click', () => {
        showInputModal('Pasos de hoy', 'number', (value) => {
            const steps = parseInt(value) || 0;
            if (steps <= 0) return;
            
            const game = store.get('healthGame');
            game.dailyProgress.steps = steps;
            const points = Math.round(steps / 100);
            game.stats.totalPoints += points;
            game.pet.hp = Math.min(game.pet.maxHp, game.pet.hp + Math.round(steps / 500));
            game.pet.xp += points;
            checkLevelUp(game);
            checkMissions(game, 'steps', steps);
            updatePetMood(game);
            store.set('healthGame', game);
            
            window.LifeOS?.showToast?.({ type: 'success', message: `+${points} pts 🚶 ¡Buen caminata!` });
            window.LifeOS?.renderView?.('health');
        });
    });
}

function checkLevelUp(game) {
    while (game.pet.xp >= game.pet.xpToNextLevel) {
        game.pet.xp -= game.pet.xpToNextLevel;
        game.pet.level++;
        game.pet.xpToNextLevel = Math.round(game.pet.xpToNextLevel * 1.5);
        game.pet.maxHp += 10;
        game.pet.hp = game.pet.maxHp;
        window.LifeOS?.showToast?.({ type: 'success', message: `🎉 ¡Subiste a nivel ${game.pet.level}!` });
    }
}

function checkMissions(game, type, value) {
    game.missions.forEach(m => {
        if (!m.completed && m.type === type && value >= m.target) {
            m.completed = true;
            game.stats.totalPoints += m.reward;
            game.pet.xp += m.reward;
            window.LifeOS?.showToast?.({ type: 'success', message: `🏆 Misión completada: ${m.name} (+${m.reward} pts)` });
        }
    });
}

function updatePetMood(game) {
    const hp = game.pet.hp;
    if (hp >= 80) game.pet.mood = 'happy';
    else if (hp >= 50) game.pet.mood = 'neutral';
    else if (hp >= 20) game.pet.mood = 'sad';
    else game.pet.mood = 'sick';
}

function animatePet() {
    const petAvatar = document.getElementById('pet-avatar');
    if (petAvatar) {
        petAvatar.style.animation = 'none';
        petAvatar.offsetHeight; // Trigger reflow
        petAvatar.style.animation = 'petBounce 0.5s ease 3';
    }
}

function showInputModal(label, type, callback) {
    const container = document.getElementById('modal-container');
    container.innerHTML = `
        <div class="modal">
            <div class="modal-backdrop"></div>
            <div class="modal-container modal-sm">
                <div class="modal-header">
                    <h3><i data-lucide="edit"></i> ${label}</h3>
                    <button class="modal-close"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label>${label}</label>
                        <input type="${type}" id="input-value" class="form-input" placeholder="Ingresa el valor" autofocus>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary modal-close">Cancelar</button>
                    <button class="btn btn-primary" id="submit-input">Guardar</button>
                </div>
            </div>
        </div>
    `;
    if (window.lucide) lucide.createIcons();
    
    const closeModal = () => container.innerHTML = '';
    container.querySelector('.modal-backdrop')?.addEventListener('click', closeModal);
    container.querySelectorAll('.modal-close').forEach(el => el.addEventListener('click', closeModal));
    
    container.querySelector('#submit-input')?.addEventListener('click', () => {
        const value = document.getElementById('input-value')?.value;
        closeModal();
        callback(value);
    });
    
    // Enter key submit
    container.querySelector('#input-value')?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const value = e.target.value;
            closeModal();
            callback(value);
        }
    });
}
