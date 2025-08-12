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
        
        this.pidControlsEl = document.getElementById('pid-controls');
        this.pGainSlider = document.getElementById('p-gain');
        this.iGainSlider = document.getElementById('i-gain');
        this.dGainSlider = document.getElementById('d-gain');
        this.pValueEl = document.getElementById('p-value');
        this.iValueEl = document.getElementById('i-value');
        this.dValueEl = document.getElementById('d-value');
        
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
        
        // Check for level query parameter
        const urlParams = new URLSearchParams(window.location.search);
        const levelParam = urlParams.get('level');
        if (levelParam) {
            const levelNumber = parseInt(levelParam);
            if (levelNumber >= 1 && levelNumber <= LEVELS.length) {
                this.currentLevelIndex = levelNumber - 1;
            }
        }
    }
    
    initializeEventListeners() {
        this.startButton.addEventListener('click', () => this.startLevel());
        this.nextLevelButton.addEventListener('click', () => this.nextLevel());
        this.restartButton.addEventListener('click', () => this.restartLevel());
        window.addEventListener('resize', () => this.resizeCanvas());
        
        this.pGainSlider.addEventListener('input', () => this.updatePIDValues());
        this.iGainSlider.addEventListener('input', () => this.updatePIDValues());
        this.dGainSlider.addEventListener('input', () => this.updatePIDValues());
    }
    
    convertSliderToPID(sliderValue) {
        if (sliderValue === 0) return 0;
        const sign = sliderValue > 0 ? 1 : -1;
        const absValue = Math.abs(sliderValue);
        return sign * Math.pow(10, (absValue / 50) - 1);
    }
    
    convertPIDToSlider(pidValue) {
        if (pidValue === 0) return 0;
        const sign = pidValue > 0 ? 1 : -1;
        const absValue = Math.abs(pidValue);
        return sign * (Math.log10(absValue) + 1) * 50;
    }
    
    updatePIDValues() {
        // Convert linear slider values (-100 to +100) to exponential PID values (-10.0 to +10.0)
        const pSliderValue = parseFloat(this.pGainSlider.value);
        const iSliderValue = parseFloat(this.iGainSlider.value);
        const dSliderValue = parseFloat(this.dGainSlider.value);
        
        // Exponential scaling with sign preservation
        // For positive values: 10^(abs(sliderValue)/50 - 1)
        // For negative values: -10^(abs(sliderValue)/50 - 1)
        const pValue = this.convertSliderToPID(pSliderValue);
        const iValue = this.convertSliderToPID(iSliderValue);
        const dValue = this.convertSliderToPID(dSliderValue);
        
        this.pValueEl.textContent = pValue.toFixed(2);
        this.iValueEl.textContent = iValue.toFixed(2);
        this.dValueEl.textContent = dValue.toFixed(2);
        
        if (this.drone) {
            this.drone.pidController.pGain = pValue;
            this.drone.pidController.iGain = iValue;
            this.drone.pidController.dGain = dValue;
        }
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
        // Cancel any existing animation frame first
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        
        this.currentLevel = createLevel(this.currentLevelIndex);
        if (!this.currentLevel) return;
        
        // Reset state immediately
        this.state = GAME_STATES.PLAYING;
        
        this.drone.reset(
            this.currentLevel.droneStart.x,
            this.currentLevel.droneStart.y
        );
        
        this.updateUI();
        this.setupLevelControls();
        
        this.startButton.classList.add('hidden');
        this.nextLevelButton.classList.add('hidden');
        this.restartButton.classList.remove('hidden');
        this.messageEl.textContent = '';
        
        initializeInput();
        this.levelStartTime = performance.now();
        this.lastTime = performance.now();
        
        // Force an immediate render to ensure drone is visible
        this.render();
        
        // Start game loop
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
        this.drone.hasPackage = false;
        this.drone.packageWeight = 0;
        this.messageEl.textContent = '';
        this.levelStartTime = performance.now(); // Reset timer
        this.elapsedTime = 0;
        
        // Reset PID controller if needed
        if (this.currentLevel.controlMode === "pid") {
            this.drone.pidController.reset();
            const targetPos = this.currentLevel.getCurrentTarget();
            this.drone.pidController.targetX = targetPos.x;
            this.drone.pidController.targetY = targetPos.y;
        }
        
        // Always restart the game loop when restarting a level
        this.state = GAME_STATES.PLAYING;
        // Force an immediate render to ensure drone is visible
        this.render();
        this.gameLoop();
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
    
    setupLevelControls() {
        if (this.currentLevel.controlMode === "pid") {
            this.pidControlsEl.classList.remove('hidden');
            
            // Set slider availability
            this.pGainSlider.disabled = !this.currentLevel.enabledPID.p;
            this.iGainSlider.disabled = !this.currentLevel.enabledPID.i;
            this.dGainSlider.disabled = !this.currentLevel.enabledPID.d;
            
            // Set default values - convert PID values back to slider positions
            this.pGainSlider.value = this.convertPIDToSlider(this.currentLevel.pidDefaults.p);
            this.iGainSlider.value = this.convertPIDToSlider(this.currentLevel.pidDefaults.i);
            this.dGainSlider.value = this.convertPIDToSlider(this.currentLevel.pidDefaults.d);
            
            this.updatePIDValues();
            
            // Enable PID control
            this.drone.pidController.enabled = true;
            const targetPos = this.currentLevel.getCurrentTarget();
            this.drone.pidController.targetX = targetPos.x;
            this.drone.pidController.targetY = targetPos.y;
        } else {
            this.pidControlsEl.classList.add('hidden');
            this.drone.pidController.enabled = false;
        }
    }
    
    gameLoop() {
        if (this.state !== GAME_STATES.PLAYING) return;
        
        const currentTime = performance.now();
        const dt = Math.min((currentTime - this.lastTime) / 1000, 0.1);
        this.elapsedTime = (currentTime - this.levelStartTime) / 1000;
        this.lastTime = currentTime;
        
        let thrustX = 0;
        let thrustY = 0;
        if (this.currentLevel.controlMode === "pid" && this.drone.pidController.enabled) {
            // Update PID target
            const targetPos = this.currentLevel.getCurrentTarget();
            if (targetPos) {
                this.drone.pidController.targetX = targetPos.x;
                this.drone.pidController.targetY = targetPos.y;
                const thrust = this.drone.pidController.update(this.drone.position.x, this.drone.position.y, dt);
                thrustX = thrust.x;
                thrustY = thrust.y;
            }
        } else {
            thrustY = getManualThrust();
        }
        
        this.drone.applyThrust(thrustX, thrustY);
        
        // Enable platform collision for manual control levels and levels that require landing
        const needsPlatformCollision = this.currentLevel.controlMode === "manual" || 
                                     this.currentLevel.successCondition.type === "gentleLanding" ||
                                     this.currentLevel.successCondition.type === "deliverPackage";
        const platformsForCollision = needsPlatformCollision ? this.currentLevel.platforms : [];
        updatePhysics(this.drone, dt, this.gameWidth, this.gameHeight, platformsForCollision);
        
        // Handle package pickup
        this.currentLevel.packages.forEach(pkg => {
            if (!pkg.pickedUp && pkg.checkPickup(this.drone)) {
                pkg.pickedUp = true;
                this.drone.hasPackage = true;
                this.drone.packageWeight = pkg.weight;
            }
        });
        
        const success = this.currentLevel.checkSuccess(this.drone, dt, this.elapsedTime);
        if (success === true) {
            this.levelComplete();
            return;
        } else if (success === "timeout") {
            this.messageEl.textContent = "Too slow! Try a higher P gain.";
            // Cancel current game loop before restarting
            if (this.animationId) {
                cancelAnimationFrame(this.animationId);
                this.animationId = null;
            }
            this.restartLevel();
            return;
        } else if (success === "tooFast") {
            this.messageEl.textContent = "Landing too fast! Use more D gain to slow down.";
            // Cancel current game loop before restarting
            if (this.animationId) {
                cancelAnimationFrame(this.animationId);
                this.animationId = null;
            }
            this.restartLevel();
            return;
        }
        
        if (this.currentLevel.showTimer) {
            this.timerEl.textContent = this.currentLevel.getTimerText();
        }
        
        this.render();
        
        this.animationId = requestAnimationFrame(() => this.gameLoop());
    }
    
    levelComplete() {
        // Cancel animation frame to stop game loop
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        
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
        
        // Draw platforms with target indicators
        this.currentLevel.platforms.forEach((platform, index) => {
            this.renderer.drawPlatform(platform);
            
            // Highlight current target platform
            if (this.currentLevel.controlMode === "pid") {
                const isCurrentTarget = this.isCurrentTargetPlatform(index);
                if (isCurrentTarget) {
                    this.renderer.drawTargetIndicator(platform.position.x, platform.position.y, true);
                }
            }
        });
        
        // Draw targets
        if (this.currentLevel.targets && this.currentLevel.targets.length > 0) {
            this.currentLevel.targets.forEach((target, index) => {
                if (target && target.position) {
                    const isCurrentTarget = this.isCurrentTarget(index);
                    this.renderer.drawTarget(target, isCurrentTarget);
                }
            });
        }
        
        // Draw zones
        this.currentLevel.zones.forEach((zone, index) => {
            const isActive = this.currentLevel.successCondition.type === 'stayInZone' && 
                           this.currentLevel.successCondition.zoneIndex === index &&
                           zone.contains(this.drone);
            this.renderer.drawZone(zone, isActive);
        });
        
        // Draw packages (only if not picked up)
        this.currentLevel.packages.forEach(pkg => {
            if (!pkg.pickedUp) {
                this.renderer.drawPackage(pkg);
            }
        });
        
        // Draw PID visual aids
        if (this.currentLevel.controlMode === "pid" && this.drone.pidController.enabled) {
            const target = { x: this.drone.pidController.targetX, y: this.drone.pidController.targetY };
            this.renderer.drawErrorLine(this.drone, target);
        }
        
        // Draw velocity vector for levels that need it
        if (this.currentLevel.successCondition.type === 'gentleLanding' || 
            this.currentLevel.enabledPID.d) {
            this.renderer.drawVelocityVector(this.drone);
        }
        
        this.renderer.drawDrone(this.drone);
        this.renderer.drawElapsedTime(this.elapsedTime);
        
        // Legacy text indicators
        if (this.currentLevel.successCondition.type === 'touchPlatform') {
            const platform = this.currentLevel.platforms[this.currentLevel.successCondition.platformIndex];
            if (platform) {
                this.renderer.drawText('LAND HERE', platform.position.x, platform.position.y + 40, 14, '#ffff00');
            }
        }
    }
    
    isCurrentTargetPlatform(platformIndex) {
        const condition = this.currentLevel.successCondition;
        switch (condition.type) {
            case "touchSequentialPlatforms":
            case "touchSequentialPlatformsWithTime":
                return condition.platformSequence[this.currentLevel.currentTargetIndex] === platformIndex;
            case "touchPlatform":
            case "gentleLanding":
                return condition.platformIndex === platformIndex;
            case "deliverPackage":
                return condition.platformIndex === platformIndex && this.drone.hasPackage;
            default:
                return false;
        }
    }
    
    isCurrentTarget(targetIndex) {
        const condition = this.currentLevel.successCondition;
        switch (condition.type) {
            case "touchSequentialTargets":
            case "touchSequentialTargetsWithTime":
                return condition.targetSequence[this.currentLevel.currentTargetIndex] === targetIndex;
            default:
                return false;
        }
    }
}

const game = new Game();