<div align="center">

# 🎯 Toyblast Arena

**A fast-paced, stylized 3D cartoon First-Person Shooter (FPS) built directly for the web.**

[![Status](https://img.shields.io/badge/Status-In%20Active%20Development-orange?style=for-the-badge)]()
[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)]()
[![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=three.js&logoColor=white)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)]()
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)]()

> ⚠️ **Early Development Build (Alpha):** This game is currently under active development. Core combat, bot AI, and rendering systems are playable, while new game modes, visual refinements, and multiplayer features are actively being built.

[View Demo](#) · [Report Bug](https://github.com/Rayival/toyblast-arena/issues) · [Request Feature](https://github.com/Rayival/toyblast-arena/issues)

</div>

---

![Game Preview](./preview.png)

## 📖 About The Project

**Toyblast Arena** is a lightweight, browser-based 3D cartoon FPS designed to deliver responsive, high-framerate gunplay without requiring heavy downloads or external 3D asset packs. Every environment block, procedural surface texture, sound effect, and character animation is generated programmatically in real time using **Three.js** and the **Web Audio API**.

The project focuses on solving common web-game stiffness by implementing damped-spring weapon physics, dynamic FOV transitions, custom lighting shaders, and adaptive controls for both desktop and mobile browsers.

---

## ✨ Current Features (v0.1 - Alpha)

### 🎨 Stylized Visuals & Atmosphere
- **Custom Sky & Lighting:** Dynamic gradient sky shader paired with exponential distance fog (`FogExp2`), hemisphere bounce lighting, and soft directional shadows.
- **Procedural Textures:** Real-time HTML5 Canvas textures (`map`, `roughnessMap`, `bumpMap`) for arena floors, painted cover blocks, and architectural trims.
- **Post-Processing:** Subtle emissive bloom highlighting visor eyes, energy projectiles, and muzzle flashes.

### 🔫 Fluid "Game Feel" & Gunplay
- **Damped-Spring Weapon Physics:** Natural mouse-look sway, figure-eight movement bobbing, weighted jump-landing dip, and snappy recoil recovery.
- **Tactical Mechanics:** Sprint FOV easing, Aim Down Sights (ADS) zoom, crouching, magazine reload system, and optional camera shake feedback.

### 🤖 Tactical CPU Bot AI
- **4v4 Team Deathmatch (TDM):** Battle alongside 3 allied bots against 4 enemy bots with live scoreboard tracking, kill feed, radar minimap, and auto-respawn timers.
- **Scalable AI Difficulty:** Choose between **Easy**, **Medium**, and **Hard** bot profiles affecting reaction speed, target tracking, obstacle avoidance, and combat strafing.

### 📱 Cross-Platform Controls & Audio
- **Auto-Adaptive Input (Desktop & Mobile):** Full Pointer Lock + Keyboard/Mouse support on desktop, seamlessly switching to an ergonomic multi-touch virtual joystick HUD on touchscreen devices.
- **Zero-Asset Procedural Audio:** Synthesized blaster fire, hitmarkers, reload chimes, and background music loops powered natively by the **Web Audio API**.
- **Persistent Settings:** Custom mouse sensitivity, Y-axis inversion, crosshair color picker, FPS counter, and volume sliders saved automatically via `localStorage`.

---

## 🎮 Controls

### Desktop (Keyboard & Mouse)
| Input | Action |
| :--- | :--- |
| `W` `A` `S` `D` | Move Character |
| `Space` | Jump |
| `Shift` | Sprint |
| `C` | Crouch |
| `Mouse Move` | Aim Camera |
| `Left Click` | Fire Weapon |
| `Right Click` | Aim Down Sights (ADS Scope) |
| `R` | Reload Magazine |
| `T` *(Hold)* | Trigger Emote |
| `ESC` | Pause / Open Settings |

### Mobile / Touchscreen
- **Left Thumb Zone:** Virtual analog joystick (push fully forward to auto-sprint).
- **Right Thumb Zone:** Swipe anywhere to aim, plus dedicated touch buttons for **Fire**, **Scope**, **Jump**, **Crouch**, **Reload**, and **Emote**.

---

## 📂 Project Structure

```text
toyblast-arena/
├── src/
│   ├── audio/          # Procedural Web Audio API synthesizer & SFX engine
│   ├── components/     # React UI overlays (LobbyScreen, HUD, Radar, PauseModal, Settings)
│   ├── game/           # Core Three.js scene, physics loop, bot AI, and procedural materials
│   ├── types/          # TypeScript interfaces for game state, settings, and entities
│   ├── utils/          # Math helpers, spring damping functions, and storage utilities
│   ├── App.tsx         # Main application & state orchestrator
│   └── main.tsx        # Entry point
├── index.html
├── package.json
└── vite.config.ts