const PHYSICS = {
    gravity: -117.6,
    maxThrust: 15,
    thrustPower: 240,
    dt: 1/60
};

const PID_SCALING = {
    p: 0.01,  // UI P value * this = actual P gain
    i: 0.001, // UI I value * this = actual I gain (much smaller than P)
    d: 0.01   // UI D value * this = actual D gain
};

class PIDController {
    constructor() {
        this.pGain = 0;
        this.iGain = 0;
        this.dGain = 0;
        this.targetX = 0;
        this.targetY = 0;
        this.integralX = 0;
        this.integralY = 0;
        this.previousErrorX = 0;
        this.previousErrorY = 0;
        this.enabled = false;
        // No longer need gainScale - we'll use exponential scaling instead
    }
    
    reset() {
        this.integralX = 0;
        this.integralY = 0;
        this.previousErrorX = 0;
        this.previousErrorY = 0;
    }
    
    update(currentX, currentY, dt) {
        if (!this.enabled) return { x: 0, y: 0 };
        
        const errorX = this.targetX - currentX;
        const errorY = this.targetY - currentY;
        
        this.integralX += errorX * dt;
        this.integralY += errorY * dt;
        
        const derivativeX = (errorX - this.previousErrorX) / dt;
        const derivativeY = (errorY - this.previousErrorY) / dt;
        
        const outputX = (this.pGain * PID_SCALING.p) * errorX + (this.iGain * PID_SCALING.i) * this.integralX - (this.dGain * PID_SCALING.d) * derivativeX;
        const outputY = (this.pGain * PID_SCALING.p) * errorY + (this.iGain * PID_SCALING.i) * this.integralY - (this.dGain * PID_SCALING.d) * derivativeY;
        
        this.previousErrorX = errorX;
        this.previousErrorY = errorY;
        
        return { x: outputX, y: outputY };
    }
    
    getComponents(currentX, currentY, dt) {
        if (!this.enabled) return { px: 0, py: 0, ix: 0, iy: 0, dx: 0, dy: 0, errorX: 0, errorY: 0 };
        
        const errorX = this.targetX - currentX;
        const errorY = this.targetY - currentY;
        
        const derivativeX = (errorX - this.previousErrorX) / dt;
        const derivativeY = (errorY - this.previousErrorY) / dt;
        
        return {
            errorX: errorX,
            errorY: errorY,
            px: (this.pGain * PID_SCALING.p) * errorX,
            py: (this.pGain * PID_SCALING.p) * errorY,
            ix: (this.iGain * PID_SCALING.i) * this.integralX,
            iy: (this.iGain * PID_SCALING.i) * this.integralY,
            dx: -(this.dGain * PID_SCALING.d) * derivativeX,
            dy: -(this.dGain * PID_SCALING.d) * derivativeY
        };
    }
}

class Drone {
    constructor(x, y) {
        this.position = { x, y };
        this.velocity = { x: 0, y: 0 };
        this.acceleration = { x: 0, y: 0 };
        this.thrust = { x: 0, y: 0 };
        this.width = 30;
        this.height = 20;
        this.hasPackage = false;
        this.packageWeight = 0;
        this.pidController = new PIDController();
    }
    
    applyThrust(thrustX, thrustY) {
        this.thrust.x = Math.max(-PHYSICS.maxThrust, Math.min(PHYSICS.maxThrust, thrustX));
        this.thrust.y = Math.max(-PHYSICS.maxThrust, Math.min(PHYSICS.maxThrust, thrustY));
    }
    
    update(dt, gameWidth, gameHeight, platforms = []) {
        const gravity = this.hasPackage ? PHYSICS.gravity * this.packageWeight : PHYSICS.gravity;
        
        // Update accelerations
        this.acceleration.x = this.thrust.x * PHYSICS.thrustPower;
        this.acceleration.y = this.thrust.y * PHYSICS.thrustPower + gravity;
        
        // Update velocities
        this.velocity.x += this.acceleration.x * dt;
        this.velocity.y += this.acceleration.y * dt;
        
        // Calculate new positions
        const newX = this.position.x + this.velocity.x * dt;
        const newY = this.position.y + this.velocity.y * dt;
        
        // Check X boundaries and clamp position
        const minX = this.width / 2;
        const maxX = gameWidth - this.width / 2;
        
        let finalX = newX;
        if (newX < minX) {
            finalX = minX;
            if (this.velocity.x < 0) {
                this.velocity.x = 0;
            }
        } else if (newX > maxX) {
            finalX = maxX;
            if (this.velocity.x > 0) {
                this.velocity.x = 0;
            }
        }
        
        // Check Y boundaries and clamp position
        const minY = this.height / 2;
        const maxY = gameHeight - this.height / 2;
        
        let finalY = newY;
        if (newY < minY) {
            finalY = minY;
            if (this.velocity.y < 0) {
                this.velocity.y = 0;
            }
        } else if (newY > maxY) {
            finalY = maxY;
            if (this.velocity.y > 0) {
                this.velocity.y = 0;
            }
        } else {
            // Check platform collisions (only for Y movement)
            for (let platform of platforms) {
                if (this.wouldLandOnPlatform(platform, finalX, finalY)) {
                    const platformBounds = platform.getBounds();
                    finalY = platformBounds.top + this.height / 2 - 1;
                    if (this.velocity.y < 0) {
                        this.velocity.y = 0;
                    }
                    break;
                }
            }
        }
        
        this.position.x = finalX;
        this.position.y = finalY;
    }
    
    wouldLandOnPlatform(platform, newX, newY) {
        // Check horizontal overlap with new X position
        const droneLeft = newX - this.width / 2;
        const droneRight = newX + this.width / 2;
        const platformLeft = platform.position.x - platform.width / 2;
        const platformRight = platform.position.x + platform.width / 2;
        
        const horizontalOverlap = !(droneRight < platformLeft || droneLeft > platformRight);
        if (!horizontalOverlap) return false;
        
        // Check if drone would intersect with platform top
        const droneBottom = newY - this.height / 2;
        const platformBounds = platform.getBounds();
        const platformTop = platformBounds.top;
        const currentDroneBottom = this.position.y - this.height / 2;
        
        // Land if:
        // 1. Moving downward and would cross platform top (allow overlap for smooth landing), OR
        // 2. Already on platform and would fall through (maintain landing)
        return (this.velocity.y < 0 && 
                currentDroneBottom > platformTop - 2 && // Start checking 2 pixels before platform
                droneBottom <= platformTop + 2) || // Allow 2 pixel overlap for smooth landing
               (this.velocity.y <= 0 && 
                Math.abs(currentDroneBottom - platformTop) < 5 && 
                droneBottom < platformTop + 2);
    }
    
    getBounds() {
        return {
            left: this.position.x - this.width / 2,
            right: this.position.x + this.width / 2,
            top: this.position.y + this.height / 2,    // top = higher Y
            bottom: this.position.y - this.height / 2  // bottom = lower Y
        };
    }
    
    reset(x, y) {
        this.position = { x, y };
        this.velocity = { x: 0, y: 0 };
        this.acceleration = { x: 0, y: 0 };
        this.thrust = { x: 0, y: 0 };
        this.hasPackage = false;
        this.packageWeight = 0;
        this.pidController.reset();
    }
}

class Platform {
    constructor(x, y, width, height) {
        this.position = { x, y };
        this.width = width;
        this.height = height;
    }
    
    getBounds() {
        return {
            left: this.position.x - this.width / 2,
            right: this.position.x + this.width / 2,
            top: this.position.y + this.height / 2,    // top = higher Y
            bottom: this.position.y - this.height / 2  // bottom = lower Y
        };
    }
    
    checkCollision(drone) {
        const droneBounds = drone.getBounds();
        const platformBounds = this.getBounds();
        
        return !(droneBounds.right < platformBounds.left ||
                droneBounds.left > platformBounds.right ||
                droneBounds.bottom < platformBounds.top ||
                droneBounds.top > platformBounds.bottom);
    }
    
    checkLanding(drone) {
        const droneBounds = drone.getBounds();
        const platformBounds = this.getBounds();
        
        const horizontalOverlap = !(droneBounds.right < platformBounds.left ||
                                  droneBounds.left > platformBounds.right);
        
        if (!horizontalOverlap) return false;
        
        const droneBottom = droneBounds.bottom;
        const platformTop = platformBounds.top;
        const threshold = 5;
        
        const isAbovePlatform = droneBottom <= platformTop + threshold;
        const isNearPlatform = Math.abs(droneBottom - platformTop) < threshold;
        const isMovingDown = drone.velocity.y < 0;
        
        return isAbovePlatform && isNearPlatform && isMovingDown;
    }
    
    isLandedOn(drone) {
        // Check if drone is currently sitting on TOP of this platform
        const droneBounds = drone.getBounds();
        const platformBounds = this.getBounds();
        
        const horizontalOverlap = !(droneBounds.right < platformBounds.left ||
                                  droneBounds.left > platformBounds.right);
        
        if (!horizontalOverlap) return false;
        
        const droneBottom = droneBounds.bottom;
        const droneTop = droneBounds.top;
        const platformTop = platformBounds.top;
        const platformBottom = platformBounds.bottom;
        const threshold = 5;
        
        // Debug logging
        const isOnTopSurface = Math.abs(droneBottom - platformTop) < threshold;
        const isAbovePlatformCenter = drone.position.y > this.position.y; // Drone center above platform center
        const wasMovingDown = drone.velocity.y <= 0; // Was moving downward (came from above)
        
        
        return isOnTopSurface && isAbovePlatformCenter && wasMovingDown;
    }
}

class Package {
    constructor(x, y, weight) {
        this.position = { x, y };
        this.weight = weight;
        this.width = 15;
        this.height = 15;
        this.pickedUp = false;
    }
    
    getBounds() {
        return {
            left: this.position.x - this.width / 2,
            right: this.position.x + this.width / 2,
            top: this.position.y + this.height / 2,
            bottom: this.position.y - this.height / 2
        };
    }
    
    checkPickup(drone) {
        if (this.pickedUp) return false;
        
        const droneBounds = drone.getBounds();
        const packageBounds = this.getBounds();
        
        return !(droneBounds.right < packageBounds.left ||
                droneBounds.left > packageBounds.right ||
                droneBounds.bottom > packageBounds.top ||
                droneBounds.top < packageBounds.bottom);
    }
}

class Zone {
    constructor(x, y, width, height) {
        this.position = { x, y };
        this.width = width;
        this.height = height;
    }
    
    getBounds() {
        return {
            left: this.position.x - this.width / 2,
            right: this.position.x + this.width / 2,
            top: this.position.y + this.height / 2,    // top = higher Y
            bottom: this.position.y - this.height / 2  // bottom = lower Y
        };
    }
    
    contains(drone) {
        const droneBounds = drone.getBounds();
        const zoneBounds = this.getBounds();
        
        return droneBounds.left >= zoneBounds.left &&
               droneBounds.right <= zoneBounds.right &&
               droneBounds.top <= zoneBounds.top &&      // drone top ≤ zone top (below zone top)
               droneBounds.bottom >= zoneBounds.bottom;  // drone bottom ≥ zone bottom (above zone bottom)
    }
}

class Target {
    constructor(x, y, radius = 30) {
        this.position = { x, y };
        this.radius = radius;
        this.visited = false;
    }
    
    isReached(drone, threshold = 25) {
        const dx = drone.position.x - this.position.x;
        const dy = drone.position.y - this.position.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance <= threshold;
    }
    
    reset() {
        this.visited = false;
    }
}

function updatePhysics(drone, dt, gameWidth, gameHeight, platforms = []) {
    drone.update(dt, gameWidth, gameHeight, platforms);
}