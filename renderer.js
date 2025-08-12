const COLORS = {
    drone: '#00ff00',
    platform: '#666666',
    zone: '#0088ff',
    zoneBorder: '#00ccff',
    thrust: '#ff8800',
    background: '#000000',
    grid: '#222222',
    text: '#ffffff'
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
        
        if (drone.thrust !== 0) {
            this.ctx.fillStyle = COLORS.thrust;
            const flameHeight = Math.abs(drone.thrust) * 3;
            const flameWidth = drone.width * 0.6;
            
            if (drone.thrust > 0) {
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
}