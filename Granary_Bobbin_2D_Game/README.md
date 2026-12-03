# Granary Bobbin – 2D Adventure Game

![Granary Bobbin Gameplay Preview](screenshots/game-preview.png)

## 1. Project Title
**Granary Bobbin – 2D Adventure Game**

## 2. Game Introduction
**Granary Bobbin** is a vibrant, cartoon-style 2D browser adventure game built purely with HTML5, CSS3, and Vanilla JavaScript. Players step into the boots of **Bobbin**, a nimble granary keeper armed with a trusty straw hat and sweeping broom. Across **5 progressive rounds and 20 handcrafted phases**, Bobbin must weave past wooden crates, barrels, stone blocks, floor traps, patrolling rats, diving crows, intelligent stalkers, and the mighty final boss **King Weevil** to collect golden grains and escape each granary chamber before time runs out.

## 3. Project Objectives
- Deliver a complete, immediately playable 2D HTML5 Canvas game with zero external frameworks or build tools.
- Provide a structured **5-round, 20-phase** progression curve from Beginner to Expert.
- Implement responsive controls for both desktop keyboards and mobile touchscreens.
- Maintain clean, modular, beginner-friendly JavaScript architecture with Local Storage persistence.

## 4. Technologies Used
- **HTML5**: Semantic UI structure and `<canvas>` 2D game surface (`800×520` logical resolution).
- **CSS3**: Cartoon-inspired harvest styling, responsive Flexbox/Grid layouts, animations, and mobile touch controls.
- **JavaScript (ES6)**: Modular object-oriented game loop, physics/collision resolution, enemy AI, particle system, and Web Audio API sound synthesis.
- **Local Storage API**: Saves unlocked phases, per-phase star ratings, best scores, all-time high score, and audio mute preference.
- **Static Assets**: Custom cartoon SVG sprites (`assets/images/`) and synthesized WAV sound effects (`assets/sounds/`).

## 5. Folder Structure
```text
Granary_Bobbin_2D_Game/
│
├── index.html               # Main HTML5 game shell, HUD, and menu screens
├── README.md                # Complete project documentation
│
├── css/
│   └── style.css            # Cartoon styling, responsive layout, and touch D-pad
│
├── js/
│   ├── storage.js           # Local Storage save/load manager
│   ├── controls.js          # Keyboard (WASD/Arrows/Shortcuts) & Touch input controller
│   ├── player.js            # Bobbin character movement, collisions, lives & Broom Sweep
│   ├── enemies.js           # Rats, Crows, Stalkers, Moving Saw Traps, and King Weevil Boss
│   ├── levels.js            # All 5 Rounds and 20 Phase maps & enemy definitions
│   └── game.js              # Main game loop, Canvas renderer, audio engine & UI flow
│
├── assets/
│   ├── images/              # Cartoon SVG sprites (Bobbin, grains, enemies, boss, door)
│   └── sounds/              # WAV sound effects & music assets
│
└── screenshots/
    └── game-preview.png     # Live gameplay preview screenshot
```

## 6. Game Features
- **5 Rounds & 20 Playable Phases** with increasing challenge, unique layouts, and clear objectives.
- **Smooth Movement & Collision**: Axis-separated circle-vs-AABB collision allows Bobbin to glide cleanly around crates, barrels, and stone walls.
- **Special Action (Broom Sweep)**: Press `Space` to unleash a swirling flour-sweep shockwave that stuns regular enemies for 2.6 seconds and damages the Final Boss.
- **Health & Scoring System**: 3 lives (hearts) per phase, countdown timer, time bonus, life bonus, and star ratings (1–3 stars).
- **Rich Obstacles & Hazards**: Wooden crates, barrels, stone blocks, static floor spike traps, moving saw traps, and locked barn doors requiring Golden Keys.
- **Cartoon Audio & Mute Toggle**: Synthesized sound effects and cheerful background music with persistent mute toggle (`M`).
- **Local Storage Persistence**: Automatically saves unlocked phases and highest score across browser sessions.
- **Complete UI Flow**: Start Menu, Round & Phase Selection screen, Controls & Guide, Pause menu, Level Complete screen, Game Over screen, and Phase 20 Grand Victory screen.
- **Cross-Platform Controls**: Desktop keyboard + auto-adapting on-screen touch D-pad and Sweep button for mobile devices.

## 7. Description of All 5 Rounds and 20 Phases

### Round 1 – Beginner (Phases 1–4)
- **Phase 1 – First Harvest**: Collect 5 golden grains in an open granary and reach the unlocked exit.
- **Phase 2 – Barrel Hop**: Navigate around simple wooden crates, barrels, stones, and static traps.
- **Phase 3 – Barn Intruder**: Collect grains while avoiding your first patrolling granary rat.
- **Phase 4 – Beat the Clock**: Race through obstacles and reach the exit before the strict 32-second timer expires.

### Round 2 – Easy (Phases 5–8)
- **Phase 5 – Tenfold Yield**: Gather 10 golden grains across partitioned granary bays.
- **Phase 6 – Patrol Watch**: Evade multiple patrolling rats and a bouncing barn crow.
- **Phase 7 – Timber Maze**: Cross dense wooden crate and barrel corridors guarded by rats and floor traps.
- **Phase 8 – Key to the Loft**: Collect all grains and find the **Golden Key** to unlock the sealed exit door.

### Round 3 – Medium (Phases 9–12)
- **Phase 9 – Silo Labyrinth**: Navigate winding maze corridors to collect 9 grains and reach the exit.
- **Phase 10 – Pest Swarm**: Dodge four crossing enemies (rats and crows) across central chambers.
- **Phase 11 – Whirling Blades**: Time your movement carefully across three fast-moving saw blade traps.
- **Phase 12 – Grand Harvest**: Complete a 12-grain collection challenge amid moving traps and patrolling pests.

### Round 4 – Hard (Phases 13–16)
- **Phase 13 – Twin Chambers**: Navigate a multi-chamber granary with floor traps, moving hazards, and a Golden Key.
- **Phase 14 – Swift Pests**: Outmaneuver high-speed rats and crows using timing and Broom Sweep stuns.
- **Phase 15 – Secret Stash**: Explore hidden corner alcoves to collect all 6 grains **and** all 4 hidden bonus star grains.
- **Phase 16 – Gauntlet Dash**: Complete a fast-paced 48-second timed obstacle gauntlet packed with moving traps.

### Round 5 – Expert (Phases 17–20)
- **Phase 17 – Master Labyrinth**: Traverse an intricate granary maze patrolled by moving traps, rats, and crows.
- **Phase 18 – Smart Stalkers**: Evade three intelligent stalker enemies that actively hunt Bobbin on sight.
- **Phase 19 – Final Trial**: Complete the demanding 14-grain final collection trial against stalkers, crows, and saws.
- **Phase 20 – King Weevil's Vault**: Confront the **Final Boss (King Weevil)**! Dodge his telegraphed charges and shockwave projectiles, hit him **5 times** with `Space` (Broom Sweep), collect all 8 grains, and escape through the Grand Exit!

## 8. Keyboard & Touch Controls
| Input | Action |
| --- | --- |
| `Arrow Keys` or `W A S D` | Move Bobbin (Up, Down, Left, Right) |
| `Spacebar` | Broom Sweep (stuns regular enemies, damages King Weevil) |
| `P` | Pause / Resume game |
| `R` | Restart current phase |
| `M` | Mute / Unmute sound effects & music |
| **Touch D-Pad & Sweep Button** | Automatically enabled on mobile/touchscreens (or toggle via Menu) |

## 9. Installation Instructions
1. Download **`Granary_Bobbin_2D_Game.zip`**.
2. Right-click the ZIP file and choose **Extract All...** (Windows) or double-click / run `unzip Granary_Bobbin_2D_Game.zip` (macOS/Linux).
3. Ensure the extracted folder `Granary_Bobbin_2D_Game/` contains `index.html`, `css/`, `js/`, `assets/`, and `screenshots/`.

## 10. How to Run the Game in VS Code
### Option A: Using VS Code Live Server (Recommended)
1. Open **Visual Studio Code**.
2. Click **File → Open Folder...** and select `Granary_Bobbin_2D_Game/`.
3. Install the **Live Server** extension (by Ritwick Dey) if not already installed.
4. Open `index.html` and click **Go Live** in the bottom-right status bar (or right-click `index.html` → **Open with Live Server**).
5. The game launches automatically in your default browser.

### Option B: Direct Browser Launch
- Double-click `index.html` inside `Granary_Bobbin_2D_Game/` to open it directly in **Google Chrome**, **Microsoft Edge**, or **Mozilla Firefox** (no server required).

## 11. How to Play the Game
1. Click **Play Game** on the Start Menu (or choose **Select Round & Phase** to jump to any unlocked level).
2. Move Bobbin with `WASD` or `Arrow Keys` to collect all required **Golden Grains**.
3. Collect **Bonus Star Grains** for +250 extra points, and pick up **Golden Keys** whenever a phase has a locked key door.
4. Use `Space` to sweep nearby enemies—regular enemies get dizzy and stunned for 2.6 seconds, giving you safe passage!
5. Watch the timer and your **3 Hearts**. Once the Exit Door glows green, walk into it to clear the phase and unlock the next challenge!

## 12. Future Enhancements
- Additional playable characters and unlockable hat/broom cosmetics.
- Procedural endless granary survival mode after beating Phase 20.
- Local two-player co-op mode on shared keyboard.
- Custom level editor allowing players to design and export their own 20×13 granary phases.
