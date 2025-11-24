// LifeOS - Health Gamification System
// Pixel Pet + Points + Lives + Missions

import { store, actions } from '../core/state.js';

class HealthGame {
    constructor() {
        this.initializeState();
    }

    initializeState() {
        const existing = store.get('healthGame');
        if (!existing) {
            store.set('healthGame', {
                pet: {
                    name: 'Blobby',
                    level: 1,
                    xp: 0,
                    xpToNextLevel: 100,
                    hp: 100,
                    maxHp: 100,
                    mood: 'happy', // happy, neutral, sad, sick
                    lastFed: null,
                    lastHydrated: null,
                    lastExercise: null
                },
                stats: {
                    totalPoints: 0,
                    waterGlasses: 0,
                    exerciseMinutes: 0,
                    sleepHours: 0,
                    streak: 0,
                    longestStreak: 0
                },
                dailyProgress: {
                    water: 0, // glasses (goal: 8)
                    exercise: 0, // minutes (goal: 30)
                    sleep: 0, // hours (goal: 8)
                    steps: 0, // (goal: 10000)
                    meals: 0 // (goal: 3)
                },
                missions: [
                    { id: 1, name: 'Hidratación Básica', desc: 'Bebe 4 vasos de agua', target: 4, type: 'water', reward: 50, completed: false },
                    { id: 2, name: 'Hidratación Pro', desc: 'Bebe 8 vasos de agua', target: 8, type: 'water', reward: 100, completed: false },
                    { id: 3, name: 'Primera Caminata', desc: 'Camina 2,000 pasos', target: 2000, type: 'steps', reward: 75, completed: false },
                    { id: 4, name: 'Caminante', desc: 'Camina 5,000 pasos', target: 5000, type: 'steps', reward: 150, completed: false },
                    { id: 5, name: 'Maratonista', desc: 'Camina 10,000 pasos', target: 10000, type: 'steps', reward: 300, completed: false },
                    { id: 6, name: 'Ejercicio Matutino', desc: '15 minutos de ejercicio', target: 15, type: 'exercise', reward: 80, completed: false },
                    { id: 7, name: 'Guerrero Fitness', desc: '30 minutos de ejercicio', target: 30, type: 'exercise', reward: 200, completed: false },
                    { id: 8, name: 'Descanso Reparador', desc: 'Duerme 7+ horas', target: 7, type: 'sleep', reward: 100, completed: false }
                ],
                achievements: [],
                inventory: [],
                lastDailyReset: new Date().toDateString()
            });
        }
        
        // Check for daily reset
        this.checkDailyReset();
    }

    checkDailyReset() {
        const game = store.get('healthGame');
        const today = new Date().toDateString();
        
        if (game.lastDailyReset !== today) {
            // Reset daily progress but keep cumulative stats
            const wasGoodDay = this.calculateDayScore(game.dailyProgress) >= 50;
            
            // Update streak
            if (wasGoodDay) {
                game.stats.streak++;
                if (game.stats.streak > game.stats.longestStreak) {
                    game.stats.longestStreak = game.stats.streak;
                }
            } else {
                game.stats.streak = 0;
                // Pet loses HP for bad day
                game.pet.hp = Math.max(0, game.pet.hp - 10);
            }
            
            // Reset daily progress
            game.dailyProgress = {
                water: 0,
                exercise: 0,
                sleep: 0,
                steps: 0,
                meals: 0
            };
            
            // Reset daily missions
            game.missions.forEach(m => m.completed = false);
            
            game.lastDailyReset = today;
            store.set('healthGame', game);
        }
    }

    calculateDayScore(progress) {
        const waterScore = Math.min(progress.water / 8, 1) * 25;
        const exerciseScore = Math.min(progress.exercise / 30, 1) * 25;
        const sleepScore = Math.min(progress.sleep / 8, 1) * 25;
        const stepsScore = Math.min(progress.steps / 10000, 1) * 25;
        return waterScore + exerciseScore + sleepScore + stepsScore;
    }

    // Actions
    drinkWater(glasses = 1) {
        const game = store.get('healthGame');
        game.dailyProgress.water += glasses;
        game.stats.waterGlasses += glasses;
        game.pet.lastHydrated = new Date().toISOString();
        
        // Points for water
        const points = glasses * 10;
        game.stats.totalPoints += points;
        
        // Pet happiness
        game.pet.hp = Math.min(game.pet.maxHp, game.pet.hp + 2 * glasses);
        this.updatePetMood(game);
        
        // XP
        this.addXP(game, points);
        
        // Check missions
        this.checkMissions(game, 'water', game.dailyProgress.water);
        
        store.set('healthGame', game);
        return { points, message: `+${points} puntos por hidratarte! 💧` };
    }

    logExercise(minutes) {
        const game = store.get('healthGame');
        game.dailyProgress.exercise += minutes;
        game.stats.exerciseMinutes += minutes;
        game.pet.lastExercise = new Date().toISOString();
        
        const points = minutes * 5;
        game.stats.totalPoints += points;
        game.pet.hp = Math.min(game.pet.maxHp, game.pet.hp + minutes);
        
        this.updatePetMood(game);
        this.addXP(game, points);
        this.checkMissions(game, 'exercise', game.dailyProgress.exercise);
        
        store.set('healthGame', game);
        return { points, message: `+${points} puntos por ejercitarte! 💪` };
    }

    logSleep(hours) {
        const game = store.get('healthGame');
        game.dailyProgress.sleep = hours;
        game.stats.sleepHours += hours;
        
        const points = Math.round(hours * 12);
        game.stats.totalPoints += points;
        game.pet.hp = Math.min(game.pet.maxHp, game.pet.hp + hours * 3);
        
        this.updatePetMood(game);
        this.addXP(game, points);
        this.checkMissions(game, 'sleep', hours);
        
        store.set('healthGame', game);
        return { points, message: `+${points} puntos por descansar! 😴` };
    }

    logSteps(steps) {
        const game = store.get('healthGame');
        game.dailyProgress.steps = steps;
        
        const points = Math.round(steps / 100);
        game.stats.totalPoints += points;
        game.pet.hp = Math.min(game.pet.maxHp, game.pet.hp + Math.round(steps / 500));
        
        this.updatePetMood(game);
        this.addXP(game, points);
        this.checkMissions(game, 'steps', steps);
        
        store.set('healthGame', game);
        return { points, message: `+${points} puntos por caminar! 🚶` };
    }

    logMeal() {
        const game = store.get('healthGame');
        game.dailyProgress.meals++;
        game.pet.lastFed = new Date().toISOString();
        
        const points = 15;
        game.stats.totalPoints += points;
        game.pet.hp = Math.min(game.pet.maxHp, game.pet.hp + 5);
        
        this.updatePetMood(game);
        this.addXP(game, points);
        
        store.set('healthGame', game);
        return { points, message: `+${points} puntos por comer! 🍎` };
    }

    updatePetMood(game) {
        const hp = game.pet.hp;
        if (hp >= 80) game.pet.mood = 'happy';
        else if (hp >= 50) game.pet.mood = 'neutral';
        else if (hp >= 20) game.pet.mood = 'sad';
        else game.pet.mood = 'sick';
    }

    addXP(game, amount) {
        game.pet.xp += amount;
        
        while (game.pet.xp >= game.pet.xpToNextLevel) {
            game.pet.xp -= game.pet.xpToNextLevel;
            game.pet.level++;
            game.pet.xpToNextLevel = Math.round(game.pet.xpToNextLevel * 1.5);
            game.pet.maxHp += 10;
            game.pet.hp = game.pet.maxHp; // Full heal on level up
            
            // Achievement
            game.achievements.push({
                id: `level_${game.pet.level}`,
                name: `Nivel ${game.pet.level}`,
                unlockedAt: new Date().toISOString()
            });
        }
    }

    checkMissions(game, type, value) {
        game.missions.forEach(mission => {
            if (!mission.completed && mission.type === type && value >= mission.target) {
                mission.completed = true;
                game.stats.totalPoints += mission.reward;
                this.addXP(game, mission.reward);
            }
        });
    }

    getState() {
        this.checkDailyReset();
        return store.get('healthGame');
    }

    // Pet pixel art (returns SVG string)
    getPetSVG(mood = 'happy', size = 64) {
        const colors = {
            body: '#E07850', // Coral/salmon color like the image
            eyes: '#1a1a1a',
            cheeks: '#FF9999',
            highlight: '#F0A080'
        };

        const moodFaces = {
            happy: `
                <rect x="18" y="24" width="6" height="6" fill="${colors.eyes}"/>
                <rect x="40" y="24" width="6" height="6" fill="${colors.eyes}"/>
                <rect x="26" y="38" width="12" height="4" fill="${colors.eyes}"/>
                <rect x="24" y="36" width="2" height="2" fill="${colors.eyes}"/>
                <rect x="38" y="36" width="2" height="2" fill="${colors.eyes}"/>
            `,
            neutral: `
                <rect x="18" y="24" width="6" height="6" fill="${colors.eyes}"/>
                <rect x="40" y="24" width="6" height="6" fill="${colors.eyes}"/>
                <rect x="26" y="38" width="12" height="3" fill="${colors.eyes}"/>
            `,
            sad: `
                <rect x="18" y="26" width="6" height="6" fill="${colors.eyes}"/>
                <rect x="40" y="26" width="6" height="6" fill="${colors.eyes}"/>
                <rect x="26" y="40" width="12" height="3" fill="${colors.eyes}"/>
                <rect x="24" y="42" width="2" height="2" fill="${colors.eyes}"/>
                <rect x="38" y="42" width="2" height="2" fill="${colors.eyes}"/>
            `,
            sick: `
                <rect x="18" y="26" width="6" height="4" fill="${colors.eyes}"/>
                <rect x="40" y="26" width="6" height="4" fill="${colors.eyes}"/>
                <rect x="22" y="40" width="20" height="2" fill="${colors.eyes}"/>
                <rect x="16" y="22" width="8" height="2" fill="${colors.eyes}"/>
                <rect x="40" y="22" width="8" height="2" fill="${colors.eyes}"/>
            `
        };

        return `
            <svg viewBox="0 0 64 64" width="${size}" height="${size}">
                <!-- Body -->
                <rect x="12" y="16" width="40" height="36" rx="8" fill="${colors.body}"/>
                <rect x="8" y="24" width="8" height="20" rx="4" fill="${colors.body}"/>
                <rect x="48" y="24" width="8" height="20" rx="4" fill="${colors.body}"/>
                
                <!-- Ears/horns -->
                <rect x="16" y="8" width="8" height="12" rx="2" fill="${colors.body}"/>
                <rect x="40" y="8" width="8" height="12" rx="2" fill="${colors.body}"/>
                
                <!-- Highlight -->
                <rect x="16" y="20" width="4" height="4" fill="${colors.highlight}" opacity="0.5"/>
                
                <!-- Face based on mood -->
                ${moodFaces[mood] || moodFaces.happy}
                
                <!-- Cheeks when happy -->
                ${mood === 'happy' ? `
                    <rect x="12" y="32" width="6" height="4" fill="${colors.cheeks}" opacity="0.6"/>
                    <rect x="46" y="32" width="6" height="4" fill="${colors.cheeks}" opacity="0.6"/>
                ` : ''}
            </svg>
        `;
    }

    // HP Bar
    getHPBarHTML(hp, maxHp) {
        const percent = (hp / maxHp) * 100;
        const color = percent > 60 ? 'var(--success)' : percent > 30 ? 'var(--warning)' : 'var(--error)';
        
        return `
            <div class="hp-bar">
                <div class="hp-label">❤️ ${hp}/${maxHp}</div>
                <div class="hp-track">
                    <div class="hp-fill" style="width: ${percent}%; background: ${color}"></div>
                </div>
            </div>
        `;
    }

    // XP Bar
    getXPBarHTML(xp, xpToNext, level) {
        const percent = (xp / xpToNext) * 100;
        
        return `
            <div class="xp-bar">
                <div class="xp-label">⭐ Nivel ${level}</div>
                <div class="xp-track">
                    <div class="xp-fill" style="width: ${percent}%"></div>
                </div>
                <div class="xp-text">${xp}/${xpToNext} XP</div>
            </div>
        `;
    }
}

export const healthGame = new HealthGame();
export default healthGame;
