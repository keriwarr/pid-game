const COLORS = {
    drone: '#00ff00',
    platform: '#666666',
    zone: '#0088ff',
    zoneBorder: '#00ccff',
    thrust: '#ff8800',
    background: '#000000',
    grid: '#222222',
    text: '#ffffff',
    package: '#ffaa00',
    packagePicked: '#ff6600',
    errorLine: '#00ffff',
    velocityVector: '#ff8800',
    targetIndicator: '#ffff00'
};

class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.gameWidth = 800;
        this.gameHeight = 600;
        this.scaleX = canvas.width / this.gameWidth;
        this.scaleY = canvas.height / this.gameHeight;
    }
    
    updateScale() {
        this.scaleX = this.canvas.width / this.gameWidth;
        this.scaleY = this.canvas.height / this.gameHeight;
    }
    
    clear() {
        this.ctx.save();
        this.ctx.scale(this.scaleX, this.scaleY);
        
        this.ctx.fillStyle = COLORS.background;
        this.ctx.fillRect(0, 0, this.gameWidth, this.gameHeight);
        
        this.ctx.strokeStyle = COLORS.grid;
        this.ctx.lineWidth = 0.5;
        for (let x = 0; x < this.gameWidth; x += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.gameHeight);
            this.ctx.stroke();
        }
        for (let y = 0; y < this.gameHeight; y += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.gameWidth, y);
            this.ctx.stroke();
        }
        
        this.ctx.restore();
    }
    
    drawDrone(drone) {
        this.ctx.save();
        this.ctx.scale(this.scaleX, this.scaleY);
        
        const x = drone.position.x;
        const y = this.gameHeight - drone.position.y;
        
        this.ctx.fillStyle = COLORS.drone;
        this.ctx.fillRect(
            x - drone.width/2,
            y - drone.height/2,
            drone.width,
            drone.height
        );
        
        // Draw thrust indicators for both X and Y
        if (drone.thrust.y !== 0) {
            this.ctx.fillStyle = COLORS.thrust;
            const flameHeight = Math.abs(drone.thrust.y) * 3;
            const flameWidth = drone.width * 0.6;
            
            if (drone.thrust.y > 0) {
                this.ctx.beginPath();
                this.ctx.moveTo(x - flameWidth/2, y + drone.height/2);
                this.ctx.lineTo(x + flameWidth/2, y + drone.height/2);
                this.ctx.lineTo(x, y + drone.height/2 + flameHeight);
                this.ctx.closePath();
                this.ctx.fill();
            } else {
                this.ctx.beginPath();
                this.ctx.moveTo(x - flameWidth/2, y - drone.height/2);
                this.ctx.lineTo(x + flameWidth/2, y - drone.height/2);
                this.ctx.lineTo(x, y - drone.height/2 - flameHeight);
                this.ctx.closePath();
                this.ctx.fill();
            }
        }
        
        if (drone.thrust.x !== 0) {
            this.ctx.fillStyle = COLORS.thrust;
            const flameWidth = Math.abs(drone.thrust.x) * 3;
            const flameHeight = drone.height * 0.6;
            
            if (drone.thrust.x > 0) {
                this.ctx.beginPath();
                this.ctx.moveTo(x - drone.width/2, y - flameHeight/2);
                this.ctx.lineTo(x - drone.width/2, y + flameHeight/2);
                this.ctx.lineTo(x - drone.width/2 - flameWidth, y);
                this.ctx.closePath();
                this.ctx.fill();
            } else {
                this.ctx.beginPath();
                this.ctx.moveTo(x + drone.width/2, y - flameHeight/2);
                this.ctx.lineTo(x + drone.width/2, y + flameHeight/2);
                this.ctx.lineTo(x + drone.width/2 - flameWidth, y);
                this.ctx.closePath();
                this.ctx.fill();
            }
        }
        
        this.ctx.restore();
    }
    
    drawPlatform(platform) {
        this.ctx.save();
        this.ctx.scale(this.scaleX, this.scaleY);
        
        const x = platform.position.x;
        const y = this.gameHeight - platform.position.y;
        
        this.ctx.fillStyle = COLORS.platform;
        this.ctx.fillRect(
            x - platform.width/2,
            y - platform.height/2,
            platform.width,
            platform.height
        );
        
        this.ctx.restore();
    }
    
    drawZone(zone, isActive = false) {
        this.ctx.save();
        this.ctx.scale(this.scaleX, this.scaleY);
        
        const x = zone.position.x;
        const y = this.gameHeight - zone.position.y;
        
        this.ctx.strokeStyle = isActive ? COLORS.zone : COLORS.zoneBorder;
        this.ctx.lineWidth = isActive ? 3 : 2;
        this.ctx.strokeRect(
            x - zone.width/2,
            y - zone.height/2,
            zone.width,
            zone.height
        );
        
        if (isActive) {
            this.ctx.fillStyle = COLORS.zone + '22';
            this.ctx.fillRect(
                x - zone.width/2,
                y - zone.height/2,
                zone.width,
                zone.height
            );
        }
        
        this.ctx.restore();
    }
    
    drawText(text, x, y, size = 16, color = COLORS.text, align = 'center') {
        this.ctx.save();
        this.ctx.scale(this.scaleX, this.scaleY);
        
        this.ctx.font = `${size}px Arial`;
        this.ctx.fillStyle = color;
        this.ctx.textAlign = align;
        this.ctx.fillText(text, x, this.gameHeight - y);
        
        this.ctx.restore();
    }
    
    drawElapsedTime(elapsedTime) {
        this.ctx.save();
        this.ctx.scale(this.scaleX, this.scaleY);
        
        const timeText = `Time: ${elapsedTime.toFixed(1)}s`;
        this.ctx.font = '16px Arial';
        this.ctx.fillStyle = COLORS.text;
        this.ctx.textAlign = 'left';
        this.ctx.fillText(timeText, 10, 20);
        
        this.ctx.restore();
    }
    
    drawPackage(pkg) {
        this.ctx.save();
        this.ctx.scale(this.scaleX, this.scaleY);
        
        const x = pkg.position.x;
        const y = this.gameHeight - pkg.position.y;
        
        this.ctx.fillStyle = pkg.pickedUp ? COLORS.packagePicked : COLORS.package;
        this.ctx.fillRect(
            x - pkg.width/2,
            y - pkg.height/2,
            pkg.width,
            pkg.height
        );
        
        // Draw weight indicator
        this.ctx.fillStyle = COLORS.text;
        this.ctx.font = '10px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(`${pkg.weight}kg`, x, y + 25);
        
        this.ctx.restore();
    }
    
    drawErrorLine(drone, target) {
        this.ctx.save();
        this.ctx.scale(this.scaleX, this.scaleY);
        
        const droneX = drone.position.x;
        const droneY = this.gameHeight - drone.position.y;
        const targetX = target.x;
        const targetY = this.gameHeight - target.y;
        
        this.ctx.strokeStyle = COLORS.errorLine;
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([5, 5]);
        
        this.ctx.beginPath();
        this.ctx.moveTo(droneX, droneY);
        this.ctx.lineTo(targetX, targetY);
        this.ctx.stroke();
        
        this.ctx.setLineDash([]);
        this.ctx.restore();
    }
    
    drawVelocityVector(drone) {
        this.ctx.save();
        this.ctx.scale(this.scaleX, this.scaleY);
        
        const x = drone.position.x;
        const y = this.gameHeight - drone.position.y;
        const scale = 2;
        const vx = drone.velocity.x * scale;
        const vy = -drone.velocity.y * scale;
        
        if (Math.abs(vx) > 1 || Math.abs(vy) > 1) {
            this.ctx.strokeStyle = COLORS.velocityVector;
            this.ctx.lineWidth = 3;
            
            this.ctx.beginPath();
            this.ctx.moveTo(x, y);
            this.ctx.lineTo(x + vx, y + vy);
            this.ctx.stroke();
            
            // Arrow head
            const angle = Math.atan2(vy, vx);
            const headLength = 8;
            this.ctx.beginPath();
            this.ctx.moveTo(x + vx, y + vy);
            this.ctx.lineTo(x + vx - headLength * Math.cos(angle - Math.PI/6), y + vy - headLength * Math.sin(angle - Math.PI/6));
            this.ctx.moveTo(x + vx, y + vy);
            this.ctx.lineTo(x + vx - headLength * Math.cos(angle + Math.PI/6), y + vy - headLength * Math.sin(angle + Math.PI/6));
            this.ctx.stroke();
        }
        
        this.ctx.restore();
    }
    
    drawTargetIndicator(x, y, isActive = false) {
        this.ctx.save();
        this.ctx.scale(this.scaleX, this.scaleY);
        
        const drawX = x;
        const drawY = this.gameHeight - y;
        
        this.ctx.strokeStyle = isActive ? COLORS.targetIndicator : COLORS.platform;
        this.ctx.lineWidth = isActive ? 3 : 2;
        this.ctx.setLineDash(isActive ? [3, 3] : []);
        
        const size = 15;
        this.ctx.beginPath();
        this.ctx.arc(drawX, drawY, size, 0, Math.PI * 2);
        this.ctx.stroke();
        
        if (isActive) {
            this.ctx.beginPath();
            this.ctx.moveTo(drawX - size/2, drawY);
            this.ctx.lineTo(drawX + size/2, drawY);
            this.ctx.moveTo(drawX, drawY - size/2);
            this.ctx.lineTo(drawX, drawY + size/2);
            this.ctx.stroke();
        }
        
        this.ctx.setLineDash([]);
        this.ctx.restore();
    }
    
    drawTarget(target, isActive = false) {
        this.ctx.save();
        this.ctx.scale(this.scaleX, this.scaleY);
        
        const x = target.position.x;
        const y = this.gameHeight - target.position.y;
        
        // Draw outer circle
        this.ctx.strokeStyle = isActive ? COLORS.targetIndicator : (target.visited ? '#666' : COLORS.targetIndicator);
        this.ctx.lineWidth = isActive ? 3 : 2;
        this.ctx.setLineDash(isActive ? [5, 5] : []);
        
        this.ctx.beginPath();
        this.ctx.arc(x, y, target.radius, 0, Math.PI * 2);
        this.ctx.stroke();
        
        if (target.visited) {
            // Fill if visited
            this.ctx.fillStyle = '#666';
            this.ctx.fill();
        } else {
            // Draw crosshairs
            this.ctx.beginPath();
            this.ctx.moveTo(x - target.radius * 0.7, y);
            this.ctx.lineTo(x + target.radius * 0.7, y);
            this.ctx.moveTo(x, y - target.radius * 0.7);
            this.ctx.lineTo(x, y + target.radius * 0.7);
            this.ctx.stroke();
            
            // Inner circle
            this.ctx.beginPath();
            this.ctx.arc(x, y, target.radius * 0.3, 0, Math.PI * 2);
            this.ctx.stroke();
        }
        
        this.ctx.setLineDash([]);
        this.ctx.restore();
    }
}