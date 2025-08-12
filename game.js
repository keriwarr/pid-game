const GAME_STATES = {
    MENU: 'menu',
    PLAYING: 'playing',
    LEVEL_COMPLETE: 'levelComplete'
};

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.gameWidth = 800;
        this.gameHeight = 600;
        this.renderer = new Renderer(this.canvas);
        
        this.levelTitleEl = document.getElementById('level-title');
        this.levelGoalEl = document.getElementById('level-goal');
        this.instructionsEl = document.getElementById('instructions');
        this.timerEl = document.getElementById('timer');
        this.messageEl = document.getElementById('message');
        this.startButton = document.getElementById('startButton');
        this.nextLevelButton = document.getElementById('nextLevelButton');
        this.restartButton = document.getElementById('restartButton');
        
        this.state = GAME_STATES.MENU;
        this.currentLevelIndex = 0;
        this.currentLevel = null;
        this.drone = new Drone(400, 100);
        this.lastTime = 0;
        this.animationId = null;
        this.levelStartTime = 0;
        this.elapsedTime = 0;
        
        this.resizeCanvas();
        this.initializeEventListeners();
        initializeGlobalInput();
        window.game = this;
    }
    
    initializeEventListeners() {
        this.startButton.addEventListener('click', () => this.startLevel());
        this.nextLevelButton.addEventListener('click', () => this.nextLevel());
        this.restartButton.addEventListener('click', () => this.restartLevel());
        window.addEventListener('resize', () => this.resizeCanvas());
    }
    
    resizeCanvas() {
        const container = document.getElementById('game-container');
        const otherElements = container.querySelectorAll(':not(#gameCanvas)');
        let usedHeight = 20;
        
        otherElements.forEach(el => {
            if (el.offsetHeight > 0) {
                usedHeight += el.offsetHeight + parseInt(window.getComputedStyle(el).marginTop) + parseInt(window.getComputedStyle(el).marginBottom);
            }
        });
        
        const availableHeight = Math.max(400, window.innerHeight - usedHeight);
        const availableWidth = window.innerWidth - 40;
        
        // Maintain aspect ratio of 800:600 (4:3)
        const targetAspectRatio = this.gameWidth / this.gameHeight;
        const availableAspectRatio = availableWidth / availableHeight;
        
        if (availableAspectRatio > targetAspectRatio) {
            // Too wide, constrain by height
            this.canvas.height = availableHeight;
            this.canvas.width = availableHeight * targetAspectRatio;
        } else {
            // Too tall, constrain by width
            this.canvas.width = availableWidth;
            this.canvas.height = availableWidth / targetAspectRatio;
        }
        
        this.renderer.updateScale();
    }
    
    getTotalLevels() {
        return LEVELS.length;
    }
    
    startLevel() {
        this.currentLevel = createLevel(this.currentLevelIndex);
        if (!this.currentLevel) return;
        
        this.drone.reset(
            this.currentLevel.droneStart.x,
            this.currentLevel.droneStart.y
        );
        
        this.updateUI();
        this.state = GAME_STATES.PLAYING;
        
        this.startButton.classList.add('hidden');
        this.nextLevelButton.classList.add('hidden');
        this.restartButton.classList.remove('hidden');
        this.messageEl.textContent = '';
        
        initializeInput();
        this.levelStartTime = performance.now();
        this.lastTime = performance.now();
        this.gameLoop();
    }
    
    nextLevel() {
        this.currentLevelIndex++;
        if (this.currentLevelIndex >= LEVELS.length) {
            this.messageEl.textContent = "Congratulations! You've completed all available levels.";
            this.nextLevelButton.classList.add('hidden');
            this.currentLevelIndex = 0;
            this.startButton.textContent = 'Play Again';
            this.startButton.classList.remove('hidden');
        } else {
            this.startLevel();
        }
    }
    
    restartLevel() {
        this.currentLevel.reset();
        this.drone.reset(
            this.currentLevel.droneStart.x,
            this.currentLevel.droneStart.y
        );
        this.messageEl.textContent = '';
        if (this.state === GAME_STATES.LEVEL_COMPLETE) {
            this.state = GAME_STATES.PLAYING;
            this.gameLoop();
        }
    }
    
    updateUI() {
        this.levelTitleEl.textContent = this.currentLevel.title;
        this.levelGoalEl.textContent = `Goal: ${this.currentLevel.goal}`;
        this.instructionsEl.textContent = this.currentLevel.instructions;
        
        if (this.currentLevel.showTimer) {
            this.timerEl.classList.remove('hidden');
        } else {
            this.timerEl.classList.add('hidden');
        }
    }
    
    gameLoop() {
        if (this.state !== GAME_STATES.PLAYING) return;
        
        const currentTime = performance.now();
        const dt = Math.min((currentTime - this.lastTime) / 1000, 0.1);
        this.elapsedTime = (currentTime - this.levelStartTime) / 1000;
        this.lastTime = currentTime;
        
        const thrust = getManualThrust();
        this.drone.applyThrust(thrust);
        
        updatePhysics(this.drone, dt, this.gameHeight);
        
        // One-way platform collision
        this.currentLevel.platforms.forEach(platform => {
            if (platform.checkLanding(this.drone)) {
                const platformBounds = platform.getBounds();
                this.drone.position.y = platformBounds.top + this.drone.height / 2;
                if (this.drone.velocity.y < 0) {
                    this.drone.velocity.y = 0;
                }
            }
        });
        
        const success = this.currentLevel.checkSuccess(this.drone, dt);
        if (success) {
            this.levelComplete();
            return;
        }
        
        if (this.currentLevel.showTimer) {
            this.timerEl.textContent = this.currentLevel.getTimerText();
        }
        
        this.render();
        
        this.animationId = requestAnimationFrame(() => this.gameLoop());
    }
    
    levelComplete() {
        this.state = GAME_STATES.LEVEL_COMPLETE;
        this.messageEl.textContent = this.currentLevel.successMessage;
        this.restartButton.classList.add('hidden');
        
        if (this.currentLevelIndex < LEVELS.length - 1) {
            this.nextLevelButton.classList.remove('hidden');
        } else {
            this.startButton.textContent = 'Play Again [SPACE]';
            this.startButton.classList.remove('hidden');
        }
        
        cleanupInput();
    }
    
    render() {
        this.renderer.clear();
        
        this.currentLevel.platforms.forEach(platform => {
            this.renderer.drawPlatform(platform);
        });
        
        this.currentLevel.zones.forEach((zone, index) => {
            const isActive = this.currentLevel.successCondition.type === 'stayInZone' && 
                           this.currentLevel.successCondition.zoneIndex === index &&
                           zone.contains(this.drone);
            this.renderer.drawZone(zone, isActive);
        });
        
        this.renderer.drawDrone(this.drone);
        
        this.renderer.drawElapsedTime(this.elapsedTime);
        
        if (this.currentLevel.successCondition.type === 'touchPlatform') {
            const platform = this.currentLevel.platforms[this.currentLevel.successCondition.platformIndex];
            if (platform) {
                this.renderer.drawText('LAND HERE', platform.position.x, platform.position.y + 40, 14, '#ffff00');
            }
        }
    }
}

const game = new Game();