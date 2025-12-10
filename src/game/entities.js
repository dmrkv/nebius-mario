export class Player {
    constructor(x, y, audio, assets) {
        this.startX = x;
        this.startY = y;
        this.audio = audio;
        this.assets = assets;

        this.width = 40;
        this.height = 40;

        // Animation
        this.animTimer = 0;
        this.frame = 0;

        this.reset();
    }

    reset() {
        this.x = this.startX;
        this.y = this.startY;
        this.vx = 0;
        this.vy = 0;
        this.grounded = false;
        this.facingRight = true;
        this.speed = 300;
        this.jumpForce = -600;
        this.gravity = 1500;
    }

    update(dt, keys, level) {
        // Horizontal Movement
        if (keys['ArrowLeft'] || keys['KeyA']) {
            this.vx = -this.speed;
            this.facingRight = false;
        } else if (keys['ArrowRight'] || keys['KeyD']) {
            this.vx = this.speed;
            this.facingRight = true;
        } else {
            this.vx = 0;
        }

        // Velocity Deadzone to prevent micro-movements/jitter check
        if (Math.abs(this.vx) < 1) this.vx = 0;

        // Jump
        if ((keys['Space'] || keys['ArrowUp'] || keys['KeyW']) && this.grounded) {
            this.vy = this.jumpForce;
            this.grounded = false;
            this.audio.playSfx('jump');
        }

        // Apply Physics
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.vy += this.gravity * dt;

        this.checkCollisions(level);
        this.checkWorldBounds(level.width, level.height);

        // Animation update
        this.animTimer += dt;
        if (this.animTimer > 0.1) {
            this.animTimer = 0;
            this.frame = (this.frame + 1) % 2; // Toggle run frames
        }
    }

    checkCollisions(level) {
        this.grounded = false;

        // Iterate through all blocks
        for (const block of level.blocks) {
            if (this.intersects(block)) {

                if (block.type === 'flag' || block.type === 'pole') {
                    level.triggerFlag(block, this.y);
                    this.audio.playSfx('yahoo');
                    // Stop player or make them slide? For now, just stop horizontal
                    this.vx = 0;
                    // Optional: Slide down
                    // this.vy = 100; 
                    return; // Don't resolve physical collision to allow passing or custom behavior? 
                    // Or resolve to prevent going through it? 
                    // Let's NOT return, but let standard resolution happen or just ignore checks
                    // Actually, if we hit the flag, we usually stop controlling.
                    // For this simple engine, let's just trigger and bounce back?
                    // Or better, just trigger and let resolution happen but easier.
                }

                this.resolveCollision(block, level);
            }
        }
    }

    intersects(block) {
        return this.x < block.x + block.w &&
            this.x + this.width > block.x &&
            this.y < block.y + block.h &&
            this.y + this.height > block.y;
    }

    resolveCollision(block, level) {
        // Standard AABB resolution
        const dx = (this.x + this.width / 2) - (block.x + block.w / 2);
        const dy = (this.y + this.height / 2) - (block.y + block.h / 2);
        const width = (this.width + block.w) / 2;
        const height = (this.height + block.h) / 2;

        const crossWidth = width * dy;
        const crossHeight = height * dx;

        if (Math.abs(dx) <= width && Math.abs(dy) <= height) {
            if (crossWidth > crossHeight) {
                if (crossWidth > -crossHeight) {
                    // Collision from bottom (Mario hits head)
                    this.y = block.y + block.h;
                    this.vy = 0;
                    if (block.type === 'box') {
                        level.triggerBox(block);
                        this.audio.playSfx('coin');
                    }
                } else {
                    // Collision from left
                    this.x = block.x - this.width;
                    this.vx = 0;
                }
            } else {
                if (crossWidth > -crossHeight) {
                    // Collision from right
                    this.x = block.x + block.w;
                    this.vx = 0;
                } else {
                    // Collision from top (Landing)
                    if (block.type === 'flag') {
                        // Pass through flag slightly or just trigger?
                        // Let's trigger win
                        level.triggerFlag(block);
                        this.audio.playSfx('win');
                        // Bounce up
                        this.vy = -400;
                    } else {
                        this.y = block.y - this.height;
                        this.vy = 0;
                        this.grounded = true;
                    }
                }
            }
        }
    }

    checkWorldBounds(worldW, worldH) {
        if (this.x < 0) this.x = 0;
        // Loop horizontally? Or just block? Requirement says "Infinite" so maybe loop or big level.
        // For now, let's wrap around for "infinite" feeling if they go too far right?
        // Or strictly block at start and effectively infinite to the right?
        // Let's wrap for now to emulate "running around"
        if (this.x > worldW) {
            this.x = 0; // seamless loop
            // Maybe reset blocks to make it re-playable
        }

        // Pit death
        if (this.y > worldH) {
            this.reset();
            this.audio.playSfx('die');
        }
    }

    draw(ctx) {
        let spriteKey = 'mario_idle';
        let frameIndex = 0; // Legacy (unused but kept for minimal diff if needed, or better, remove)

        // Visual "Grounding" - prevent flicker if Vy is tiny or just stepping
        // Only show jump sprite if strictly NOT grounded AND moving vertically significant amount
        if (!this.grounded && Math.abs(this.vy) > 100) {
            spriteKey = 'mario_jump';
            frameIndex = 3;
        } else if (Math.abs(this.vx) > 1 && this.grounded) {
            // Cycle run frames only if moving significantly and on ground
            const runFrame = Math.floor(Date.now() / 100) % 2;
            spriteKey = runFrame === 0 ? 'mario_run_1' : 'mario_run_2';
        } else {
            // Force idle
            spriteKey = 'mario_idle';
        }

        const sprite = this.assets.get(spriteKey);
        if (!sprite) {
            // Fallback
            ctx.fillStyle = '#DAFF33';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            return;
        }

        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        if (!this.facingRight) ctx.scale(-1, 1);

        ctx.drawImage(
            sprite,
            -this.width / 2, -this.height / 2, this.width, this.height
        );
        ctx.restore();
    }
}
