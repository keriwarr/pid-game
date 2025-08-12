const LEVELS = [
    {
        id: 1,
        title: "Level 1: First Flight",
        goal: "Reach the landing platform",
        instructions: "Use UP/DOWN arrow keys to control thrust",
        droneStart: { x: 400, y: 100 },
        platforms: [
            { x: 400, y: 450, width: 100, height: 20 }
        ],
        zones: [],
        successCondition: {
            type: "touchPlatform",
            platformIndex: 0
        },
        successMessage: "You made it! But notice how you overshoot when you cut thrust...",
        showTimer: false,
        timeLimit: null
    },
    {
        id: 2,
        title: "Level 2: Steady Hover",
        goal: "Stay within the target zone for 10 seconds",
        instructions: "Use UP/DOWN arrow keys to maintain position",
        droneStart: { x: 400, y: 100 },
        platforms: [],
        zones: [
            { x: 400, y: 300, width: 150, height: 100 }
        ],
        successCondition: {
            type: "stayInZone",
            zoneIndex: 0,
            duration: 10
        },
        successMessage: "This is exhausting! What if the drone could do this automatically?",
        showTimer: true,
        timeLimit: null
    }
];

class Level {
    constructor(config) {
        this.id = config.id;
        this.title = config.title;
        this.goal = config.goal;
        this.instructions = config.instructions;
        this.droneStart = config.droneStart;
        this.successCondition = config.successCondition;
        this.successMessage = config.successMessage;
        this.showTimer = config.showTimer;
        this.timeLimit = config.timeLimit;
        
        this.platforms = config.platforms.map(p => new Platform(p.x, p.y, p.width, p.height));
        this.zones = config.zones.map(z => new Zone(z.x, z.y, z.width, z.height));
        
        this.timeInZone = 0;
        this.isComplete = false;
    }
    
    reset() {
        this.timeInZone = 0;
        this.isComplete = false;
    }
    
    checkSuccess(drone, dt) {
        if (this.isComplete) return true;
        
        switch (this.successCondition.type) {
            case "touchPlatform":
                const platform = this.platforms[this.successCondition.platformIndex];
                if (platform && platform.checkLanding(drone)) {
                    this.isComplete = true;
                    return true;
                }
                break;
                
            case "stayInZone":
                const zone = this.zones[this.successCondition.zoneIndex];
                if (zone && zone.contains(drone)) {
                    this.timeInZone += dt;
                    if (this.timeInZone >= this.successCondition.duration) {
                        this.isComplete = true;
                        return true;
                    }
                } else {
                    this.timeInZone = 0;
                }
                break;
        }
        
        return false;
    }
    
    getTimerText() {
        if (this.successCondition.type === "stayInZone") {
            return `Time in zone: ${this.timeInZone.toFixed(1)}s / ${this.successCondition.duration}s`;
        }
        return "";
    }
}

function createLevel(index) {
    if (index >= 0 && index < LEVELS.length) {
        return new Level(LEVELS[index]);
    }
    return null;
}