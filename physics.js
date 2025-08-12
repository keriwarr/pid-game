const PHYSICS = {
    gravity: -117.6,
    maxThrust: 15,
    thrustPower: 240,
    dt: 1/60
};

class Drone {
    constructor(x, y) {
        this.position = { x, y };
        this.velocity = { x: 0, y: 0 };
        this.acceleration = { x: 0, y: 0 };
        this.thrust = 0;
        this.width = 30;
        this.height = 20;
        this.hasPackage = false;
        this.packageWeight = 0;
    }
    
    applyThrust(amount) {
        this.thrust = Math.max(-PHYSICS.maxThrust, Math.min(PHYSICS.maxThrust, amount));
    }
    
    update(dt, gameHeight) {
        const gravity = this.hasPackage ? PHYSICS.gravity * this.packageWeight : PHYSICS.gravity;
        
        this.acceleration.y = this.thrust * PHYSICS.thrustPower + gravity;
        
        this.velocity.y += this.acceleration.y * dt;
        
        // Calculate new position
        const newY = this.position.y + this.velocity.y * dt;
        
        // Check boundaries and clamp position
        const minY = this.height / 2;
        const maxY = gameHeight - this.height / 2;
        
        if (newY < minY) {
            // Hit bottom boundary
            this.position.y = minY;
            if (this.velocity.y < 0) {
                this.velocity.y = 0; // Stop downward movement
            }
        } else if (newY > maxY) {
            // Hit top boundary
            this.position.y = maxY;
            if (this.velocity.y > 0) {
                this.velocity.y = 0; // Stop upward movement
            }
        } else {
            // Normal movement
            this.position.y = newY;
        }
    }
    
    getBounds() {
        return {
            left: this.position.x - this.width / 2,
            right: this.position.x + this.width / 2,
            top: this.position.y - this.height / 2,
            bottom: this.position.y + this.height / 2
        };
    }
    
    reset(x, y) {
        this.position = { x, y };
        this.velocity = { x: 0, y: 0 };
        this.acceleration = { x: 0, y: 0 };
        this.thrust = 0;
        this.hasPackage = false;
        this.packageWeight = 0;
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
            top: this.position.y - this.height / 2,
            bottom: this.position.y + this.height / 2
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
            top: this.position.y - this.height / 2,
            bottom: this.position.y + this.height / 2
        };
    }
    
    contains(drone) {
        const droneBounds = drone.getBounds();
        const zoneBounds = this.getBounds();
        
        return droneBounds.left >= zoneBounds.left &&
               droneBounds.right <= zoneBounds.right &&
               droneBounds.top >= zoneBounds.top &&
               droneBounds.bottom <= zoneBounds.bottom;
    }
}

function updatePhysics(drone, dt, gameHeight) {
    drone.update(dt, gameHeight);
}