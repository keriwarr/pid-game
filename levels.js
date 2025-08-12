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
            { x: 400, y: 300, width: 150, height: 60 }
        ],
        successCondition: {
            type: "stayInZone",
            zoneIndex: 0,
            duration: 10
        },
        successMessage: "This is exhausting! What if the drone could do this automatically?",
        showTimer: true,
        timeLimit: null
    },
    {
        id: 3,
        title: "Level 3: Autopilot Engaged",
        goal: "Navigate to three waypoints in sequence (30 seconds total)",
        instructions: "Adjust P gain slider to control autopilot",
        droneStart: { x: 200, y: 100 },
        platforms: [],
        zones: [],
        packages: [],
        targets: [
            { x: 200, y: 400, radius: 30 },
            { x: 400, y: 300, radius: 30 },
            { x: 600, y: 450, radius: 30 }
        ],
        successCondition: {
            type: "touchSequentialTargets",
            targetSequence: [0, 1, 2]
        },
        controlMode: "pid",
        enabledPID: { p: true, i: false, d: false },
        pidDefaults: { p: 1.0, i: 0.0, d: 0.0 },
        successMessage: "P control works! Though high values cause bouncing...",
        showTimer: true,
        timeLimit: 30
    },
    // Level 4 temporarily disabled - too difficult
    /*
    {
        id: 4,
        title: "Level 4: The Speed Challenge",
        goal: "Reach five waypoints, each within 3 seconds",
        instructions: "Adjust P gain for speed - oscillation is fine!",
        droneStart: { x: 150, y: 200 },
        platforms: [],
        zones: [],
        packages: [],
        targets: [
            { x: 150, y: 450, radius: 25 },
            { x: 300, y: 350, radius: 25 },
            { x: 500, y: 500, radius: 25 },
            { x: 650, y: 250, radius: 25 },
            { x: 400, y: 400, radius: 25 }
        ],
        successCondition: {
            type: "touchSequentialTargetsWithTime",
            targetSequence: [0, 1, 2, 3, 4],
            timePerTarget: 3
        },
        controlMode: "pid",
        enabledPID: { p: true, i: false, d: false },
        pidDefaults: { p: 1.0, i: 0.0, d: 0.0 },
        successMessage: "Fast response means oscillation. We need something to oppose velocity...",
        showTimer: true,
        timeLimit: 15
    },
    */
    {
        id: 4,
        title: "Level 4: Steady Autopilot",
        goal: "Hover in the target zone for 5 seconds using PID control",
        instructions: "Use P and D gains - notice how D prevents oscillation",
        droneStart: { x: 150, y: 200 },
        platforms: [],
        zones: [
            { x: 500, y: 300, width: 80, height: 60 }
        ],
        packages: [],
        successCondition: {
            type: "stayInZone",
            zoneIndex: 0,
            duration: 10
        },
        controlMode: "pid",
        enabledPID: { p: true, i: false, d: true },
        pidDefaults: { p: 1.0, i: 0.0, d: 0.0 },
        successMessage: "Perfect! D dampens the motion without making it sluggish",
        showTimer: true,
        timeLimit: null
    },
    {
        id: 5,
        title: "Level 5: Heavy Cargo Challenge",
        goal: "Pick up heavy package and hover precisely for 10 seconds",
        instructions: "Heavy cargo makes oscillation worse - you'll need D gain!",
        droneStart: { x: 150, y: 200 },
        platforms: [],
        zones: [
            { x: 600, y: 350, width: 60, height: 50 }
        ],
        packages: [
            { x: 300, y: 300, weight: 5.0 }
        ],
        successCondition: {
            type: "deliverPackageAndHover",
            zoneIndex: 0,
            packageIndex: 0,
            duration: 10
        },
        controlMode: "pid",
        enabledPID: { p: true, i: true, d: true },
        pidDefaults: { p: 1.0, i: 0.0, d: 0.0 },
        successMessage: "Excellent! D gain prevents oscillation even with heavy cargo.",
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
        this.packages = (config.packages || []).map(p => new Package(p.x, p.y, p.weight));
        this.targets = (config.targets || []).map(t => new Target(t.x, t.y, t.radius));
        
        this.controlMode = config.controlMode || "manual";
        this.enabledPID = config.enabledPID || { p: false, i: false, d: false };
        this.pidDefaults = config.pidDefaults || { p: 0, i: 0, d: 0 };
        
        this.timeInZone = 0;
        this.isComplete = false;
        this.currentTargetIndex = 0;
        this.platformTouchTimes = [];
        this.lastPlatformTouchTime = 0;
    }
    
    reset() {
        this.timeInZone = 0;
        this.isComplete = false;
        this.currentTargetIndex = 0;
        this.platformTouchTimes = [];
        this.lastPlatformTouchTime = 0;
        this.packages.forEach(pkg => pkg.pickedUp = false);
        this.targets.forEach(target => target.reset());
    }
    
    checkSuccess(drone, dt, elapsedTime) {
        if (this.isComplete) return true;
        
        switch (this.successCondition.type) {
            case "touchPlatform":
                const platform = this.platforms[this.successCondition.platformIndex];
                if (platform && platform.isLandedOn(drone)) {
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
                
            case "touchSequentialPlatforms":
                const targetPlatform = this.platforms[this.successCondition.platformSequence[this.currentTargetIndex]];
                if (targetPlatform && targetPlatform.isLandedOn(drone)) {
                    this.currentTargetIndex++;
                    if (this.currentTargetIndex >= this.successCondition.platformSequence.length) {
                        this.isComplete = true;
                        return true;
                    }
                }
                break;
                
            case "touchSequentialTargets":
                const target = this.targets[this.successCondition.targetSequence[this.currentTargetIndex]];
                if (target && target.isReached(drone)) {
                    target.visited = true;
                    this.currentTargetIndex++;
                    if (this.currentTargetIndex >= this.successCondition.targetSequence.length) {
                        this.isComplete = true;
                        return true;
                    }
                }
                break;
                
            case "touchSequentialPlatformsWithTime":
                const timePlatform = this.platforms[this.successCondition.platformSequence[this.currentTargetIndex]];
                if (timePlatform && timePlatform.isLandedOn(drone)) {
                    this.currentTargetIndex++;
                    this.lastPlatformTouchTime = elapsedTime;
                    if (this.currentTargetIndex >= this.successCondition.platformSequence.length) {
                        this.isComplete = true;
                        return true;
                    }
                } else if (this.currentTargetIndex > 0) {
                    const timeSinceLastTouch = elapsedTime - this.lastPlatformTouchTime;
                    if (timeSinceLastTouch > this.successCondition.timePerPlatform) {
                        return "timeout";
                    }
                }
                break;
                
            case "touchSequentialTargetsWithTime":
                const timeTarget = this.targets[this.successCondition.targetSequence[this.currentTargetIndex]];
                if (timeTarget && timeTarget.isReached(drone)) {
                    timeTarget.visited = true;
                    this.currentTargetIndex++;
                    this.lastPlatformTouchTime = elapsedTime;
                    if (this.currentTargetIndex >= this.successCondition.targetSequence.length) {
                        this.isComplete = true;
                        return true;
                    }
                } else if (this.currentTargetIndex > 0) {
                    const timeSinceLastTouch = elapsedTime - this.lastPlatformTouchTime;
                    if (timeSinceLastTouch > this.successCondition.timePerTarget) {
                        return "timeout";
                    }
                }
                break;
                
            case "gentleLanding":
                const landingPlatform = this.platforms[this.successCondition.platformIndex];
                if (landingPlatform && landingPlatform.isLandedOn(drone)) {
                    const speed = Math.abs(drone.velocity.y);
                    if (speed <= this.successCondition.maxVelocity) {
                        this.isComplete = true;
                        return true;
                    } else {
                        return "tooFast";
                    }
                }
                break;
                
            case "deliverPackage":
                const pkg = this.packages[this.successCondition.packageIndex];
                const deliveryPlatform = this.platforms[this.successCondition.platformIndex];
                
                if (pkg && !pkg.pickedUp && pkg.checkPickup(drone)) {
                    pkg.pickedUp = true;
                    drone.hasPackage = true;
                    drone.packageWeight = pkg.weight;
                }
                
                if (deliveryPlatform && deliveryPlatform.isLandedOn(drone) && drone.hasPackage) {
                    this.isComplete = true;
                    return true;
                }
                break;
                
            case "deliverPackageAndHover":
                const hoverPkg = this.packages[this.successCondition.packageIndex];
                const hoverZone = this.zones[this.successCondition.zoneIndex];
                
                // First pick up the package
                if (hoverPkg && !hoverPkg.pickedUp && hoverPkg.checkPickup(drone)) {
                    hoverPkg.pickedUp = true;
                    drone.hasPackage = true;
                    drone.packageWeight = hoverPkg.weight;
                }
                
                // Then hover in zone with package
                if (drone.hasPackage && hoverZone && hoverZone.contains(drone)) {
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
        if (this.successCondition.type === "stayInZone" || this.successCondition.type === "deliverPackageAndHover") {
            return `Time in zone: ${this.timeInZone.toFixed(1)}s / ${this.successCondition.duration}s`;
        }
        return "";
    }
    
    getCurrentTarget() {
        switch (this.successCondition.type) {
            case "touchSequentialPlatforms":
            case "touchSequentialPlatformsWithTime":
                if (this.currentTargetIndex < this.successCondition.platformSequence.length) {
                    const platformIndex = this.successCondition.platformSequence[this.currentTargetIndex];
                    return { x: this.platforms[platformIndex].position.x, y: this.platforms[platformIndex].position.y };
                }
                break;
            case "touchSequentialTargets":
            case "touchSequentialTargetsWithTime":
                if (this.currentTargetIndex < this.successCondition.targetSequence.length) {
                    const targetIndex = this.successCondition.targetSequence[this.currentTargetIndex];
                    return { x: this.targets[targetIndex].position.x, y: this.targets[targetIndex].position.y };
                }
                break;
            case "touchPlatform":
            case "gentleLanding":
                return { x: this.platforms[this.successCondition.platformIndex].position.x, y: this.platforms[this.successCondition.platformIndex].position.y };
            case "deliverPackage":
                if (!this.packages[this.successCondition.packageIndex].pickedUp) {
                    return { x: this.packages[this.successCondition.packageIndex].position.x, y: this.packages[this.successCondition.packageIndex].position.y };
                } else {
                    return { x: this.platforms[this.successCondition.platformIndex].position.x, y: this.platforms[this.successCondition.platformIndex].position.y };
                }
            case "stayInZone":
                return { x: this.zones[this.successCondition.zoneIndex].position.x, y: this.zones[this.successCondition.zoneIndex].position.y };
            case "deliverPackageAndHover":
                if (!this.packages[this.successCondition.packageIndex].pickedUp) {
                    return { x: this.packages[this.successCondition.packageIndex].position.x, y: this.packages[this.successCondition.packageIndex].position.y };
                } else {
                    return { x: this.zones[this.successCondition.zoneIndex].position.x, y: this.zones[this.successCondition.zoneIndex].position.y };
                }
        }
        return { x: 400, y: 300 }; // Default target
    }
}

function createLevel(index) {
    if (index >= 0 && index < LEVELS.length) {
        return new Level(LEVELS[index]);
    }
    return null;
}