import { GameEngine } from './game/engine.js';

window.addEventListener('load', () => {
    const canvas = document.getElementById('gameCanvas');
    const game = new GameEngine(canvas);
    game.start();

    // Help UI
    const helpBtn = document.getElementById('help-btn');
    const helpModal = document.getElementById('help-modal');
    const closeHelp = document.getElementById('close-help');

    helpBtn.addEventListener('click', () => {
        helpModal.classList.remove('hidden');
        game.pause();
    });

    closeHelp.addEventListener('click', () => {
        helpModal.classList.add('hidden');
        game.resume();
    });

    // Game already started at line 6, remove duplicate start or keep if it was meant to be initial
    // Removing line 23 duplicate start call as line 6 covers it

});
