export class AssetLoader {
    constructor() {
        this.images = {};
        this.toLoad = {
            'mario_idle': './public/assets/mario_stay.png',
            'mario_run_1': './public/assets/mario_step_1.png',
            'mario_run_2': './public/assets/mario_step_2.png',
            'mario_jump': './public/assets/mario_jump.png',
            'ground': './public/assets/tile_grass.png',
            'brick': './public/assets/tile_bricks.png',
            'box': './public/assets/tile_box.png',
            'pole': './public/assets/tile_metal.png',
            'coin': './public/assets/item_coin.png',
            'ticker': './public/assets/item_nbis.png',
            'sparkles': './public/assets/item_sparkle.png'
        };
    }

    async loadAll() {
        const promises = Object.entries(this.toLoad).map(([key, src]) => {
            return new Promise((resolve, reject) => {
                const img = new Image();
                img.src = src;
                img.onload = () => {
                    console.log(`Loaded ${src}`);
                    this.images[key] = img;
                    resolve();
                };
                img.onerror = (e) => {
                    console.error(`Failed to load asset: ${src}`, e);
                    const errDiv = document.createElement('div');
                    errDiv.style.color = 'red';
                    errDiv.style.zIndex = '10000';
                    errDiv.style.position = 'absolute';
                    errDiv.style.top = '10px';
                    errDiv.innerText = `Failed to load: ${src}`;
                    document.body.appendChild(errDiv);
                    resolve(); // Resolve anyway
                };
            });
        });

        // Force resolve after 2 seconds to prevent hang
        const timeout = new Promise(resolve => setTimeout(resolve, 2000));

        await Promise.race([Promise.all(promises), timeout]);
    }

    get(name) {
        return this.images[name];
    }
}
