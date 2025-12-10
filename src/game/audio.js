export class AudioController {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.muted = false;

        // Simple sequencing for "Mario Theme"
        this.isMuted = false;

        this.themeMelody = [
            // Intro
            'E5', 'E5', 'rest', 'E5', 'rest', 'C5', 'E5', 'rest', 'G5', 'rest', 'rest', 'G4', 'rest',
            // Main Theme (extended)
            'C5', 'G4', 'E4', 'A4', 'B4', 'A#4', 'A4', 'G4', 'E5', 'G5', 'A5', 'F5', 'G5',
            'rest', 'E5', 'C5', 'D5', 'B4',
            'C5', 'G4', 'E4', 'A4', 'B4', 'A#4', 'A4', 'G4', 'E5', 'G5', 'A5', 'F5', 'G5',
            'rest', 'E5', 'C5', 'D5', 'B4',
            // Simple bridge
            'rest', 'G5', 'F#5', 'F5', 'D#5', 'E5', 'rest', 'G#4', 'A4', 'C5', 'A4', 'C5', 'D5',
            'rest', 'G5', 'F#5', 'F5', 'D#5', 'E5', 'rest', 'C6', 'C6', 'C6',
            'rest'
        ];
        this.themeIndex = 0;
        this.nextNoteTime = 0;
        this.tempo = 0.15; // Slightly slower for relaxed feel? or keep 0.1
        this.isPlayingTheme = false;

        // Gain Nodes for mixing
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.1;
        this.musicGain.connect(this.ctx.destination);
    }

    playTheme() {
        if (this.isPlayingTheme) return;
        this.isPlayingTheme = true;
        this.scheduleNote();
    }

    scheduleNote() {
        if (!this.isPlayingTheme) return; // Only stop if explicitly stopped, not just muted

        const currentTime = this.ctx.currentTime;
        if (currentTime >= this.nextNoteTime) {
            const noteChar = this.themeMelody[this.themeIndex];

            if (noteChar !== 'rest') {
                const freq = this.getFreq(noteChar);
                // Play through musicGain
                this.playTone(freq, 'square', 1.0, this.tempo * 0.8, this.musicGain);
            }

            this.nextNoteTime = currentTime + this.tempo;
            this.themeIndex = (this.themeIndex + 1) % this.themeMelody.length;
        }

        // Check again soon
        requestAnimationFrame(() => this.scheduleNote());
    }

    getFreq(note) {
        const notes = {
            'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'G4': 392.00, 'G#4': 415.30, 'A4': 440.00, 'A#4': 466.16, 'B4': 493.88,
            'C5': 523.25, 'D5': 587.33, 'D#5': 622.25, 'E5': 659.25, 'F5': 698.46, 'F#5': 739.99, 'G5': 783.99, 'G#5': 830.61, 'A5': 880.00, 'A#5': 932.33, 'B5': 987.77,
            'C6': 1046.50
        };
        return notes[note] || 440;
    }

    muteTheme(mute) {
        this.isMuted = mute;

        // Force resume context if interacting
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }

        if (mute) {
            // STOP everything
            this.isPlayingTheme = false;
            this.musicGain.gain.value = 0;
        } else {
            // RESTART everything
            this.musicGain.gain.value = 0.1;

            if (!this.isPlayingTheme) {
                this.isPlayingTheme = true;
                this.themeIndex = 0; // Restart song from beginning
                this.nextNoteTime = this.ctx.currentTime + 0.1;
                this.scheduleNote();
            }
        }
    }

    playTone(freq, type, vol, duration, destinationNode = null) {
        if (this.ctx.state === 'suspended') return;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

        gain.gain.setValueAtTime(vol, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);

        osc.connect(gain);

        // Connect to custom node (music bus) or default destination (sfx)
        if (destinationNode) {
            gain.connect(destinationNode);
        } else {
            gain.connect(this.ctx.destination);
        }

        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }

    playSfx(type) {
        if (this.muted) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();

        switch (type) {
            case 'jump':
                this.playTone(400, 'square', 0.1, 0.1);
                // Slide pitch up for classic jump sound?
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.frequency.setValueAtTime(300, this.ctx.currentTime);
                osc.frequency.linearRampToValueAtTime(600, this.ctx.currentTime + 0.1);
                gain.gain.value = 0.1;
                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start();
                osc.stop(this.ctx.currentTime + 0.1);
                break;
            case 'bump':
                this.playTone(150, 'sawtooth', 0.2, 0.1);
                break;
            case 'coin':
                this.playTone(987, 'square', 0.1, 0.1);
                setTimeout(() => this.playTone(1318, 'square', 0.1, 0.2), 50);
                break;
            case 'die':
                this.playTone(150, 'sawtooth', 0.3, 0.5);
                break;
                break;
            case 'yahoo':
                // Rapid slide up
                if (this.ctx.state === 'suspended') return;
                const oscY = this.ctx.createOscillator();
                const gainY = this.ctx.createGain();
                oscY.type = 'sine';
                oscY.frequency.setValueAtTime(400, this.ctx.currentTime);
                oscY.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.2);

                gainY.gain.setValueAtTime(0.2, this.ctx.currentTime);
                gainY.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);

                oscY.connect(gainY);
                gainY.connect(this.ctx.destination);
                oscY.start();
                oscY.stop(this.ctx.currentTime + 0.2);
                break;
            case 'win':
                // Merry Christmas jingle snippet?
                // Joy to the world-ish
                [523, 493, 440, 392, 349, 329, 293, 261].forEach((n, i) => {
                    setTimeout(() => this.playTone(n, 'sine', 0.2, 0.2), i * 200);
                });
                break;
        }
    }
}
