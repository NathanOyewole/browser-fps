import * as THREE from 'three';
import { InputManager } from './systems/InputManager.js';
import { Player } from './components/Player.js';
import { World } from './components/World.js';
import { WeaponSystem } from './systems/WeaponSystem.js';
import { UIManager } from './systems/UIManager.js';
import { GameState } from './utils/GameState.js';

class Game {
  constructor() {
    this.canvas = document.createElement('canvas');
    document.getElementById('app').appendChild(this.canvas);

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: false });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050505);
    this.scene.fog = new THREE.Fog(0x050505, 30, 120);

    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 200);
    this.camera.position.set(0, 1.7, 0);

    this.clock = new THREE.Clock();
    this.deltaTime = 0;
    this.running = false;

    this.input = new InputManager(this.canvas);
    this.gameState = new GameState();
    this.ui = new UIManager(this.gameState);

    this.world = new World(this.scene);
    this.player = new Player(this.camera, this.scene, this.input, this.world);
    this.weapons = new WeaponSystem(this.player, this.scene, this.world, this.gameState, this.ui);

    this.setupEventListeners();
    this.initLoading();
  }

  setupEventListeners() {
    window.addEventListener('resize', () => this.onResize());
    document.getElementById('btn-play').addEventListener('click', () => this.start());
    document.getElementById('btn-settings').addEventListener('click', () => this.openSettings());

    this.input.on('pointerlockchange', (locked) => {
      if (!locked && this.running) this.pause();
    });
  }

  async initLoading() {
    const fill = document.getElementById('loading-fill');
    const text = document.getElementById('loading-text');
    const steps = [
      { p: 10, t: 'LOADING ASSETS...' },
      { p: 30, t: 'BUILDING WORLD...' },
      { p: 60, t: 'INITIALIZING PLAYER...' },
      { p: 80, t: 'SETTING UP WEAPONS...' },
      { p: 100, t: 'READY' }
    ];
    for (const s of steps) {
      fill.style.width = s.p + '%';
      text.textContent = s.t;
      await new Promise(r => setTimeout(r, 120));
    }
    document.getElementById('loading').classList.add('hidden');
    document.getElementById('menu').classList.remove('hidden');
  }

  start() {
    document.getElementById('menu').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    this.input.requestPointerLock();
    this.running = true;
    this.lastTime = performance.now();
    this.animate();
  }

  pause() {
    this.running = false;
    this.input.exitPointerLock();
    document.getElementById('menu').classList.remove('hidden');
    document.getElementById('hud').classList.add('hidden');
  }

  openSettings() {
    alert('Settings: Coming in v0.2\n- Sensitivity\n- Keybinds\n- Graphics\n- Audio');
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  animate() {
    if (!this.running) return;
    requestAnimationFrame(() => this.animate());

    this.deltaTime = this.clock.getDelta();
    const elapsed = this.clock.getElapsedTime();

    this.player.update(this.deltaTime, elapsed);
    this.weapons.update(this.deltaTime, elapsed);
    this.world.update(this.deltaTime, elapsed);
    this.ui.update(this.deltaTime, this.player);

    this.renderer.render(this.scene, this.camera);
  }
}

new Game();