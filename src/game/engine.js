import { Player } from './entities.js';
import { Level } from './level.js';
import { AudioController } from './audio.js';
import { AssetLoader } from './assets.js';

export class GameEngine {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        // Disable smoothing for pixel art look
        this.ctx.imageSmoothingEnabled = false;

        this.width = 800; // Fixed internal resolution
        this.height = 600;
        this.resize();

        this.assets = new AssetLoader();
        this.audio = new AudioController();
        // Delay level/player creation until assets load (in start) logic, 
        // or just pass assets ref and let them use it when rendering
        this.level = null;
        this.player = null;

        this.keys = {};
        this.lastTime = 0;
        this.running = false;
        this.paused = false;
        this.loaded = false;

        // Score state
        this.score = 0;

        this.bindInput();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        // Fit to window while maintaining aspect ratio or filling
        this.canvas.width = this.width;
        this.canvas.height = this.height;
        this.ctx.imageSmoothingEnabled = false; // Re-apply on resize
    }

    addScore(points) {
        this.score += points;
    }

    bindInput() {
        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
            if (e.code === 'KeyR') this.reset();
            // Mute toggle
            if (e.code === 'KeyM') {
                const isMuted = !this.audio.isMuted;
                this.audio.muteTheme(isMuted);

                // Visual Notification
                const overlay = document.getElementById('message-overlay');
                overlay.innerText = isMuted ? "MUSIC OFF" : "MUSIC ON";
                overlay.classList.remove('hidden');

                // Reset animation
                overlay.style.animation = 'none';
                overlay.offsetHeight; /* trigger reflow */
                overlay.style.animation = null;

                // Hide after 2 seconds
                if (this.muteTimer) clearTimeout(this.muteTimer);
                this.muteTimer = setTimeout(() => {
                    overlay.classList.add('hidden');
                }, 2000);
            }

            // Start audio context on first interaction if needed, but throttle it
            if (this.audio.ctx.state === 'suspended') {
                // Try resume, but don't spam
                this.audio.ctx.resume().catch(() => { });
            }
        });
        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
    }

    async start() {
        if (!this.loaded) {
            await this.assets.loadAll();
            // Pass addScore callback
            this.level = new Level(this.width, this.height, this.assets, (p) => this.addScore(p));
            this.player = new Player(100, this.height - 150, this.audio, this.assets);
            this.loaded = true;
        }

        this.running = true;

        const loader = document.getElementById('loading-indicator');
        if (loader) loader.style.display = 'none';

        this.audio.playTheme();
        requestAnimationFrame((t) => this.loop(t));
    }

    pause() {
        this.paused = true;
        this.audio.muteTheme(true);
    }

    resume() {
        this.paused = false;
        this.audio.muteTheme(false);
        this.lastTime = performance.now();
        requestAnimationFrame((t) => this.loop(t));
    }

    reset() {
        this.score = 0; // Reset score
        if (this.player) this.player.reset();
        if (this.level) this.level.reset();
        this.audio.playSfx('restart');
    }

    loop(timestamp) {
        if (!this.running || this.paused) return;

        const dt = (timestamp - this.lastTime) / 1000;
        this.lastTime = timestamp;

        this.update(dt);
        this.draw();

        requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
        // Cap dt to prevent huge jumps
        if (dt > 0.1) dt = 0.1;

        if (!this.player || !this.level) return;

        this.player.update(dt, this.keys, this.level);
        this.level.update(dt, this.player);
    }

    draw() {
        // Clear screen
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        if (!this.player || !this.level) return;

        this.level.draw(this.ctx);
        this.player.draw(this.ctx);

        // Draw HUD (Score)
        this.ctx.save();
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.strokeStyle = '#000000';
        this.ctx.lineWidth = 4;
        this.ctx.font = 'bold 24px Outfit, sans-serif';
        this.ctx.shadowColor = 'black';
        this.ctx.shadowBlur = 0; // Disable blur for stroke
        this.ctx.textAlign = 'left';
        this.ctx.strokeText(`SCORE: ${this.score}`, 20, 40);
        this.ctx.fillText(`SCORE: ${this.score}`, 20, 40);
        this.ctx.restore();
    }
}
