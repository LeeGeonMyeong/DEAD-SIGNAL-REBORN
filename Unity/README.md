# DEAD SIGNAL: REBORN — 2D prototype

Unity 6000.3.23f1 starter project for a compact 2D top-down action prototype.

## Core loop
1. Fight a small number of human enemies.
2. Defeated humans are infected, increasing the horde counter and the protagonist's infection growth.
3. Infection growth grants one of four kinds of mutation: Physical, Intelligence, Infection, or Senses.
4. Command the abstract horde to break the regional defense, then duel the district boss one-on-one.

## First playable target
- WASD movement and mouse-directed melee attack.
- Six human defenders pursue and attack; defeating each converts them into the abstract horde.
- Player health, infection growth, and four mutation branches with distinct effects.
- Q/E horde orders show regional breakthrough and defensive support without rendering a crowd.
- After all six defenders are converted and the defense line is breached, a boss enters a one-on-one duel with a visible attack wind-up.
- Victory and defeat states both offer a restart.

## Art assets

The prototype uses artwork from [DEAD-SIGNAL-REBORN](https://github.com/LeeGeonMyeong/DEAD-SIGNAL-REBORN). The title screen uses `cover.png`, the arena uses `infection.png`, and the playable character sprites are cropped from the top-down section of `asset-sheet.png`. Original source images are kept in `Assets/Game/Resources/DeadSignal/Prototype/Art/`.

## Unity setup and first run

1. Open this folder in Unity Hub with Unity 6000.3.23f1. It is separate from the MonsterAuction project.
2. Wait for the initial asset import and script compilation to finish.
3. Open `Assets/Game/Scenes/TestArena.unity`, already included in Build Settings, and press Play.
4. On the title screen, click **작전 시작**. Move with **WASD** or arrow keys, aim with the mouse, and click the left button to attack. Defeated humans convert into the horde; every three conversions open mutation selection.
5. After converting at least one human, press **Q** to order an assault and build regional breakthrough progress. Press **E** to order defense and reduce incoming damage.
6. Convert all six defenders and reach 100% regional breakthrough to bring out the district boss. Defeat the boss to clear this representative stage.
7. To make a standalone build, open **File > Build Profiles** (or Build Settings), confirm `TestArena` is enabled, and build for the desired platform.

The prototype uses Unity's legacy `Input` API (`Horizontal`, `Vertical`, and mouse button 0). If the project reports that legacy input is disabled, set **Edit > Project Settings > Player > Active Input Handling** to **Input Manager (Old)**, then restart the editor.
