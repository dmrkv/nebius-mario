export class Level {
    constructor(width, height, assets, onScore) {
        this.width = width;
        this.height = height;
        this.assets = assets;
        this.onScore = onScore || (() => { }); // Callback
        this.particles = [];
        this.flagTimer = 0;

        this.generateLevel();
    }

    reset() {
        this.particles = [];
        this.flagTimer = 0;
        // Regenerate bonuses? Or keep level static?
        // Let's keep blocks static but clear particles
    }

    generateLevel() {
        this.blocks = [];
        this.setupLevel();
    }

    setupLevel() {
        // Ground
        this.addBlock(0, this.height - 40, this.width * 2, 40, 'ground');

        // Single Brick/Box (Start) -- Left side
        this.addBlock(200, this.height - 200, 40, 40, 'box');

        // Pyramid Stairs -- Middle
        // 2-sided: Up and Down
        const startX = 350;
        const groundY = this.height - 40;

        // Left side up
        this.addBlock(startX, groundY - 40, 40, 40, 'brick');
        this.addBlock(startX + 40, groundY - 80, 40, 40, 'brick');
        this.addBlock(startX + 40, groundY - 40, 40, 40, 'brick'); // Filler
        this.addBlock(startX + 80, groundY - 120, 40, 40, 'brick');
        this.addBlock(startX + 80, groundY - 80, 40, 40, 'brick'); // Filler
        this.addBlock(startX + 80, groundY - 40, 40, 40, 'brick'); // Filler

        // Right side down
        this.addBlock(startX + 120, groundY - 80, 40, 40, 'brick');
        this.addBlock(startX + 120, groundY - 40, 40, 40, 'brick'); // Filler
        this.addBlock(startX + 160, groundY - 40, 40, 40, 'brick');


        // Flagstock -- Right (after stairs)
        // Pole
        this.addBlock(700, this.height - 300, 10, 260, 'pole');
        // Flag (Trigger)
        this.addBlock(710, this.height - 280, 40, 30, 'flag');
    }

    addBlock(x, y, w, h, type) {
        this.blocks.push({ x, y, w, h, type, active: true });
    }

    triggerBox(block) {
        // Infinite hits allowed? "Every time Mario hit brick/box"
        // Yes.
        const bonusTypes = ['coin', 'ticker', 'sparkles'];
        const bonus = bonusTypes[Math.floor(Math.random() * bonusTypes.length)];

        // Box Bump Animation
        this.onScore(100);
        block.bumpY = 0;
        block.bumpVy = -160; // Reduced from -300 for subtler bump

        this.spawnParticle(block.x, block.y - 40, bonus);

        // Floating Score
        this.particles.push({
            x: block.x + block.w / 2,
            y: block.y,
            vx: 0,
            vy: -100,
            life: 1.0,
            type: "+100",
            isText: true
        });
    }

    triggerFlag(block, playerY) {
        if (this.flagTimer > 0) return;
        this.flagTimer = 1.0; // 1 second cooldown

        // Calculate score based on height
        // Flag bottom is roughly block.y + block.h
        // Pole top is roughly block.y
        // We can just imply height mapping: higher Y (smaller value) = more points
        // Let's fake it nicely: 1000 points at top, 100 at bottom
        // Normalized height calculation is tricky without strict bounds passed in, 
        // but we know pole is ~260px high.
        // Let's just award a random "High Jump" bonus or rough estimate
        let rawPoints = Math.min(1000, Math.max(100, Math.floor((this.height - playerY) * 2)));
        // Round to nearest 100
        const points = Math.round(rawPoints / 100) * 100;
        this.onScore(points);

        // Floating Score for Flag
        this.particles.push({
            x: block.x + block.w / 2, // Centered on pole
            y: playerY,               // At player height
            vx: 0,
            vy: -100,
            life: 1.5,
            type: "+" + points,
            isText: true
        });

        // Festive Messages
        const messages = [
            "Happy Holidays, team!",
            "Great year — well done!",
            "To the good ones!",
            "Cheers to clean commits!",
            "Thanks for the hard work!",
            "Fantastic year — congrats!",
            "Proud to build with you!",
            "You make magic happen!",
            "Celebrating our wins!",
            "Onward to a great new year!"
        ];

        // Spawn ONE centered text message
        this.particles.push({
            x: this.width / 2,
            y: this.height / 2,
            vx: 0,
            vy: -50, // Float up slowly
            life: 2.0,
            type: messages[Math.floor(Math.random() * messages.length)],
            isText: true
        });

        // Burst of celebratory particles
        for (let i = 0; i < 20; i++) {
            const p = {
                x: block.x + block.w / 2,
                y: block.y + Math.random() * block.h, // Emit from full height of pole/flag
                vx: (Math.random() - 0.5) * 600, // Faster X spread
                vy: -Math.random() * 500 - 200, // Higher jump
                life: 1.5 + Math.random(),
                type: 'sparkles', // Use sparkles image
                isText: false
            };
            this.particles.push(p);
        }
    }

    spawnParticle(x, y, type) {
        this.particles.push({
            x, y, type,
            vx: (Math.random() - 0.5) * 100, // Slight X movement for standard particles
            vy: -200,
            life: 2.0,
            isText: false
        });
    }

    update(dt, player) {
        if (this.flagTimer > 0) this.flagTimer -= dt;

        // Block Animations (Bump)
        this.blocks.forEach(b => {
            if (b.bumpVy !== undefined) {
                b.bumpY += b.bumpVy * dt;
                b.bumpVy += 1500 * dt; // Increased Gravity (was 800) for faster return

                if (b.bumpY > 0) {
                    b.bumpY = 0;
                    delete b.bumpVy; // Stop animation
                }
            }
        });

        // Particles
        this.particles.forEach(p => {
            p.x += p.vx * dt; // Apply horizontal movement
            p.y += p.vy * dt;
            p.vy += 200 * dt; // Gravity
            p.life -= dt;
        });
        this.particles = this.particles.filter(p => p.life > 0);
    }

    draw(ctx) {
        // Blocks
        this.blocks.forEach(b => {
            const yOffset = b.bumpY || 0;
            const drawY = b.y + yOffset;

            // Map types to asset keys
            let assetKey = b.type; // ground, brick, box
            if (b.type === 'pole') assetKey = 'pole';

            let img = this.assets.get(assetKey);

            if (b.type === 'flag') {
                // Primitive flag
                ctx.fillStyle = '#5D52F6';
                ctx.beginPath();
                ctx.moveTo(b.x, drawY);
                ctx.lineTo(b.x + b.w, drawY + b.h / 2);
                ctx.lineTo(b.x, drawY + b.h);
                ctx.fill();
            } else if (img) {
                // Tiled Rendering Logic with single image asset
                // User provided 256x256 tiles, we draw them into 40x40 blocks
                const cols = Math.ceil(b.w / 40);
                const rows = Math.ceil(b.h / 40);

                for (let r = 0; r < rows; r++) {
                    for (let c = 0; c < cols; c++) {
                        const dx = b.x + c * 40;
                        const dy = drawY + r * 40;
                        const dw = Math.min(40, b.x + b.w - dx);
                        const dh = Math.min(40, b.y + b.h - (drawY + r * 40)); // Careful with height clip if Y moves?
                        // Actually b.y is base, box is 40x40.
                        // drawY moves up. 

                        // Just draw full image at offset
                        ctx.drawImage(img, dx, dy, dw, dh);
                    }
                }
            } else {
                // Fallback rendering
                if (b.type === 'ground') ctx.fillStyle = '#005043';
                else if (b.type === 'box') ctx.fillStyle = '#DAFF33';
                else ctx.fillStyle = '#5D52F6';
                ctx.fillRect(b.x, drawY, b.w, b.h);
            }
        });

        // Particles
        this.particles.forEach(p => {
            let img = null;
            if (p.type === 'coin') img = this.assets.get('coin');
            if (p.type === 'ticker') img = this.assets.get('ticker');
            if (p.type === 'sparkles') img = this.assets.get('sparkles');

            if (img) {
                ctx.save();
                ctx.globalAlpha = Math.min(1, p.life);
                // Items are 128x128 but we draw them small
                ctx.drawImage(img, p.x, p.y, 30, 30);
                ctx.restore();
            } else {
                const text = p.type === 'happy' ? "Happy New Year!" : (p.type === 'merry' ? "Merry Christmas!" : p.type);

                // Centered text for festive messages (isText=true)
                if (p.isText) {
                    // Distinguish score ("+100") from festive messages?
                    // Simple check: starts with "+" -> Score
                    const isScore = text.startsWith('+');

                    if (isScore) {
                        ctx.font = 'bold 24px Outfit, sans-serif';
                        ctx.fillStyle = '#FFFFFF'; // White text for score
                    } else {
                        ctx.font = 'bold 40px Outfit, sans-serif'; // Larger font for messages
                        ctx.fillStyle = '#DAFF33';
                    }

                    ctx.strokeStyle = '#005043';
                    ctx.lineWidth = 3;
                    ctx.textAlign = 'center';
                } else {
                    ctx.font = 'bold 20px Outfit, sans-serif';
                    ctx.fillStyle = '#DAFF33';
                    ctx.textAlign = 'center';
                }

                ctx.save();
                ctx.globalAlpha = Math.min(1, p.life);

                if (p.isText) {
                    ctx.strokeText(text, p.x, p.y);
                }
                ctx.fillText(text, p.x, p.y);

                ctx.restore();
                ctx.shadowBlur = 0;
                ctx.lineWidth = 1;
                ctx.textAlign = 'left';
            }
        });
    }
}
