# DEAD SIGNAL: REBORN — 2D prototype

Unity 6000.3.23f1 starter project for a compact 2D side-scrolling action prototype.

## Story

A cure brought the infected back to human life after the first outbreak. The rebuilt cities fortified their walls, and survivors who had once been infected faced discrimination. The protagonist, once treated with the cure, becomes a zombie again and returns to the fortified city for revenge.

## Core loop
1. Fight a small number of human enemies.
2. Defeated humans are infected, increasing the horde counter and the protagonist's infection growth.
3. Infection growth grants one of four kinds of mutation: Physical, Intelligence, Infection, or Senses.
4. Convert the checkpoint guard to open the regional defense and face the district boss.

## First playable target
- Title, story, and region selection screens precede the existing character selection.
- One playable character and five prototype regions share the combat arena. The first region is open, and clearing each boss unlocks the next region. Progress is saved locally.
- Horizontal movement, jumping, landing, and a camera that follows the player across the room.
- Three-hit melee combo with a shoulder rush, arm sweep, and mutation slam. The slam launches the guard and briefly slows the action on impact.
- Once the guard lands, a bite effect adds the guard to the zombie reserve. Reserved zombies enter the boss fight and attack alongside the player.
- The checkpoint has three stages and ends in a boss fight. Victory and defeat both return to region selection.

## Art assets

The character select screen uses the new `MutatedBrawlerPortrait.png` over the existing cover. The checkpoint uses `ArenaBackground.png`, and the actors use the existing pixel sprites.

## Unity setup and first run

1. Open this folder in Unity Hub with Unity 6000.3.23f1. It is separate from the MonsterAuction project.
2. Wait for the initial asset import and script compilation to finish.
3. Open `Assets/Game/Scenes/TestArena.unity`, already included in Build Settings, and press Play.
4. Choose **게임 시작**, read the prologue, select an unlocked region, and enter with the brawler. Move with **A/D** or **Left/Right**, jump with **Space**, and attack in the direction you face with **J** or **left click**. Press the attack input in succession to reach the third hit.
5. Convert the guards, then defeat the boss to clear the region. Select **지역 선택으로** to see the next unlocked region.
6. For a standalone build, open **File > Build Profiles**, confirm `TestArena` is enabled, and build for the desired platform.

The project uses Unity's legacy Input Manager for the horizontal axis and buttons.
