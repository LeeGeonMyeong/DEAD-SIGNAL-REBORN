using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace DeadSignal
{
    /// <summary>Runs the campaign menus and the selected prototype region.</summary>
    public sealed class PrototypeBootstrap : MonoBehaviour
    {
        private PlayerGrowth growth;
        private PlayerHealth playerHealth;
        private HordeCommandSystem hordeCommands;
        private BossEnemy boss;
        private int humansRemaining;
        private int pendingMutations;
        private bool bossStarted;
        private bool gameEnded;
        private bool victory;
        private string endMessage;
        private Sprite placeholderSprite;
        private Sprite playerSprite;
        private Sprite guardSprite;
        private Sprite allySprite;
        private readonly List<(SpriteRenderer Sprite, float NextAttack)> bossAllies =
            new List<(SpriteRenderer Sprite, float NextAttack)>();
        private Coroutine hitStop;
        private Sprite arenaBackground;
        private Texture2D titleBackground;
        private enum ScreenState { Title, Story, Regions, Character, Combat }

        private const string ProgressKey = "DeadSignal.Campaign.ClearedRegions";
        private static readonly (string Name, Color Tint, float[] GuardPositions)[] Regions =
        {
            ("폐쇄 검문소", Color.white, new[] { 0.8f }),
            ("격리 수용소", new Color(0.71f, 0.86f, 0.95f), new[] { 0.8f, 5.2f }),
            ("폐쇄 의료 구역", new Color(0.76f, 0.94f, 0.79f), new[] { -0.5f, 5.8f }),
            ("도시 방어선", new Color(0.96f, 0.76f, 0.66f), new[] { 1.8f, 6.4f }),
            ("남부 사령부", new Color(0.83f, 0.71f, 0.94f), new[] { -1.2f, 3.8f, 7.1f })
        };

        private static readonly (string Name, Color Tint, float[] GuardPositions, float BackdropOffset)[] CheckpointStages =
        {
            ("외곽 진입로", new Color(0.68f, 0.79f, 0.93f), new[] { 1.2f }, 5f),
            ("검문소 앞 방어선", new Color(0.93f, 0.76f, 0.66f), new[] { -0.6f, 5.1f }, -4f),
            ("검문소 정문", Color.white, new float[0], 0f)
        };

        private const int CheckpointRegion = 0;
        private const float PlayerStartX = -5.8f;
        private static bool returnToRegions;
        private int checkpointStage;
        private SpriteRenderer backdrop;
        private bool IsCheckpoint => selectedRegion == CheckpointRegion;
        private bool HasNextCheckpointStage => IsCheckpoint && checkpointStage + 1 < CheckpointStages.Length;
        private string LocationName => IsCheckpoint
            ? $"{checkpointStage + 1}/{CheckpointStages.Length} · {CheckpointStages[checkpointStage].Name}"
            : Regions[selectedRegion].Name;
        private ScreenState screenState;
        private int clearedRegions;
        private int selectedRegion;
        private Texture2D characterPortrait;
        private Collider2D stageFloor;
        private static readonly Vector2 StageBounds = new Vector2(-8.6f, 8.6f);
        private const float FloorY = -2.45f;
        private const float ActorFeetOffset = 0.55f;
        private const float HudHeightFraction = 0.18f;
        private Camera arenaCamera;

        private void Start()
        {
            Time.timeScale = 0f;
            SetupCamera();
            screenState = returnToRegions ? ScreenState.Regions : ScreenState.Title;
            returnToRegions = false;
            clearedRegions = Mathf.Clamp(PlayerPrefs.GetInt(ProgressKey, 0), 0, Regions.Length);
            titleBackground = Resources.Load<Texture2D>("DeadSignal/Prototype/Art/cover");
            characterPortrait = Resources.Load<Texture2D>("DeadSignal/Prototype/Art/MutatedBrawlerPortrait");
            if (characterPortrait == null)
                characterPortrait = Resources.Load<Texture2D>("DeadSignal/Prototype/Art/character");
        }

        private void BeginCombat()
        {
            screenState = ScreenState.Combat;
            hordeCommands = gameObject.AddComponent<HordeCommandSystem>();
            arenaCamera.rect = new Rect(0f, HudHeightFraction, 1f, 1f - HudHeightFraction);
            placeholderSprite = MakeCircleSprite(24);
            playerSprite = LoadSprite("DeadSignal/Prototype/Art/Sprites/Player", 64f);
            guardSprite = LoadSprite("DeadSignal/Prototype/Art/Sprites/HumanGuard", 64f);
            allySprite = LoadSprite("DeadSignal/Prototype/Art/Sprites/AllyZombie", 64f);
            arenaBackground = LoadSprite("DeadSignal/Prototype/ArenaBackground", 100f);
            if (arenaBackground != null) backdrop = CreateImageBackdrop(arenaBackground);
            else CreateBlock("Ground", Vector2.zero, new Vector2(20f, 12f), new Color(0.08f, 0.11f, 0.14f), -2);
            GameObject ground = new GameObject("Checkpoint floor");
            ground.transform.position = new Vector2(0f, FloorY - 0.5f);
            BoxCollider2D floorCollider = ground.AddComponent<BoxCollider2D>();
            floorCollider.size = new Vector2(20f, 1f);
            stageFloor = floorCollider;
            CreatePlayer();
            LoadStage();
        }

        private void LoadStage()
        {
            var checkpoint = CheckpointStages[checkpointStage];
            if (backdrop != null)
            {
                backdrop.color = IsCheckpoint ? checkpoint.Tint : Regions[selectedRegion].Tint;
                float shift = IsCheckpoint ? checkpoint.BackdropOffset : 0f;
                Vector3 size = backdrop.sprite.bounds.size;
                float scale = Mathf.Max((20f + 2f * Mathf.Abs(shift)) / size.x, 12f / size.y);
                backdrop.transform.position = new Vector3(shift, 0f, 0f);
                backdrop.transform.localScale = Vector3.one * scale;
            }

            float[] guardPositions = IsCheckpoint ? checkpoint.GuardPositions : Regions[selectedRegion].GuardPositions;
            humansRemaining = guardPositions.Length;
            foreach (float position in guardPositions)
                CreateGuard(position);
            if (humansRemaining == 0)
                hordeCommands.AdvanceOnInfection(true);
            Time.timeScale = 1f;
        }

        private void AdvanceCheckpoint()
        {
            checkpointStage++;
            gameEnded = false;
            victory = false;

            Rigidbody2D playerBody = playerHealth.GetComponent<Rigidbody2D>();
            playerBody.position = GroundPosition(PlayerStartX);
            playerBody.linearVelocity = Vector2.zero;

            hordeCommands.ResetStageProgress();
            LoadStage();
        }

        private void OnDisable()
        {
            Time.timeScale = 1f;
        }

        private void SetupCamera()
        {
            Camera camera = Camera.main;
            if (camera == null)
            {
                GameObject cameraObject = new GameObject("Main Camera");
                camera = cameraObject.AddComponent<Camera>();
                cameraObject.tag = "MainCamera";
            }
            arenaCamera = camera;
            camera.rect = new Rect(0f, 0f, 1f, 1f);
            camera.orthographic = true;
            camera.orthographicSize = 3.4f;
            camera.transform.position = new Vector3(0f, 0f, -10f);
            camera.backgroundColor = new Color(0.04f, 0.06f, 0.08f);
        }

        private void CreatePlayer()
        {
            GameObject player = CreateActor("Protagonist", GroundPosition(PlayerStartX),
                new Color(0.78f, 0.19f, 0.22f), 2, playerSprite);
            CapsuleCollider2D capsule = player.AddComponent<CapsuleCollider2D>();
            capsule.size = new Vector2(0.62f, ActorFeetOffset * 2f / player.transform.localScale.y);

            growth = player.AddComponent<PlayerGrowth>();
            playerHealth = player.AddComponent<PlayerHealth>();
            playerHealth.BindGrowth(growth);
            hordeCommands.Bind(growth, this);
            playerHealth.Died += () => EndRun(false, "주인공이 쓰러졌습니다.");

            PrototypePlayer controller = player.AddComponent<PrototypePlayer>();
            controller.SetGrowth(growth);
            controller.SetHealth(playerHealth);
            controller.SetBootstrap(this);
            controller.SetStage(stageFloor, StageBounds);
            growth.MutationReady += _ => pendingMutations++;
        }

        private void CreateGuard(float x)
        {
            GameObject guard = CreateActor("Checkpoint Guard", GroundPosition(x),
                new Color(0.55f, 0.62f, 0.68f), 1, guardSprite);
            CircleCollider2D hurtbox = guard.AddComponent<CircleCollider2D>();
            hurtbox.isTrigger = true;
            hurtbox.radius = 0.42f;
            HumanEnemy enemy = guard.AddComponent<HumanEnemy>();
            enemy.Initialize(playerHealth.transform, playerHealth, growth, this);
        }

        private static Vector2 GroundPosition(float x) => new Vector2(x, FloorY + ActorFeetOffset);

        private void CreateBoss()
        {
            if (bossStarted) return;
            bossStarted = true;
            GameObject bossObject = CreateActor("District Boss", GroundPosition(6.8f) + Vector2.up * 0.25f, new Color(0.62f, 0.12f, 0.15f), 3, guardSprite);
            bossObject.transform.localScale = Vector3.one * 1.25f;
            CircleCollider2D hurtbox = bossObject.AddComponent<CircleCollider2D>();
            hurtbox.isTrigger = true;
            hurtbox.radius = 0.5f;
            boss = bossObject.AddComponent<BossEnemy>();
            boss.Initialize(playerHealth.transform, playerHealth, growth, this);
            playerHealth.BindHordeCommands(hordeCommands);
            DeployBossAllies();
        }

        private void DeployBossAllies()
        {
            for (int i = 0; i < growth.ArmyCount; i++)
            {
                float spawnX = PlayerStartX - i * 0.8f;
                GameObject ally = CreateActor("Horde attacker", GroundPosition(spawnX),
                    new Color(0.4f, 0.75f, 0.44f), 2, allySprite);
                bossAllies.Add((ally.GetComponent<SpriteRenderer>(), Time.time + 0.3f * i));
            }
        }

        private GameObject CreateActor(string actorName, Vector2 position, Color color, int sortingOrder, Sprite actorSprite = null)
        {
            GameObject actor = new GameObject(actorName);
            actor.transform.position = position;
            actor.transform.localScale = Vector3.one * 0.85f;
            SpriteRenderer renderer = actor.AddComponent<SpriteRenderer>();
            renderer.sprite = actorSprite != null ? actorSprite : placeholderSprite;
            renderer.color = actorSprite != null ? Color.white : color;
            renderer.sortingOrder = sortingOrder;
            return actor;
        }

        private void CreateBlock(string objectName, Vector2 position, Vector2 size, Color color, int sortingOrder)
        {
            GameObject block = new GameObject(objectName);
            block.transform.position = position;
            block.transform.localScale = new Vector3(size.x, size.y, 1f);
            SpriteRenderer renderer = block.AddComponent<SpriteRenderer>();
            renderer.sprite = MakeSquareSprite();
            renderer.color = color;
            renderer.sortingOrder = sortingOrder;
        }

        private static Sprite LoadSprite(string resourcePath, float pixelsPerUnit)
        {
            Texture2D texture = Resources.Load<Texture2D>(resourcePath);
            if (texture == null) return null;

            Rect rect = new Rect(0f, 0f, texture.width, texture.height);
            return Sprite.Create(texture, rect, new Vector2(0.5f, 0.5f), pixelsPerUnit, 0, SpriteMeshType.FullRect);
        }

        private static SpriteRenderer CreateImageBackdrop(Sprite sprite)
        {
            GameObject background = new GameObject("Stage background");
            SpriteRenderer renderer = background.AddComponent<SpriteRenderer>();
            renderer.sprite = sprite;
            renderer.sortingOrder = -2;
            return renderer;
        }

        private static Sprite MakeCircleSprite(int resolution)
        {
            Texture2D texture = new Texture2D(resolution, resolution, TextureFormat.RGBA32, false);
            texture.filterMode = FilterMode.Point;
            Vector2 center = new Vector2((resolution - 1) * 0.5f, (resolution - 1) * 0.5f);
            float radius = resolution * 0.46f;
            for (int y = 0; y < resolution; y++)
            for (int x = 0; x < resolution; x++)
            {
                bool inside = Vector2.Distance(new Vector2(x, y), center) <= radius;
                texture.SetPixel(x, y, inside ? Color.white : Color.clear);
            }
            texture.Apply();
            return Sprite.Create(texture, new Rect(0, 0, resolution, resolution), new Vector2(0.5f, 0.5f), resolution);
        }

        private static Sprite MakeSquareSprite()
        {
            Texture2D texture = Texture2D.whiteTexture;
            return Sprite.Create(texture, new Rect(0, 0, texture.width, texture.height), new Vector2(0.5f, 0.5f), 1f);
        }

        public Vector2 ClampToFloor(Vector2 position)
        {
            return GroundPosition(Mathf.Clamp(position.x, StageBounds.x, StageBounds.y));
        }

        public void PlayHitStop()
        {
            if (hitStop == null && Time.timeScale == 1f)
                hitStop = StartCoroutine(BriefHitStop());
        }

        private IEnumerator BriefHitStop()
        {
            const float slowedScale = 0.05f;
            Time.timeScale = slowedScale;
            yield return new WaitForSecondsRealtime(0.075f);
            if (Time.timeScale == slowedScale) Time.timeScale = 1f;
            hitStop = null;
        }

        public void OnHumanDefeated()
        {
            if (gameEnded) return;
            humansRemaining = Mathf.Max(0, humansRemaining - 1);
            hordeCommands.AdvanceOnInfection(humansRemaining == 0);
        }

        private void LateUpdate()
        {
            if (screenState != ScreenState.Combat || gameEnded || playerHealth == null) return;

            float halfWidth = arenaCamera.orthographicSize * arenaCamera.aspect;
            float travel = Mathf.Max(0f, 10f - halfWidth);
            float cameraX = Mathf.Clamp(playerHealth.transform.position.x, -travel, travel);
            arenaCamera.transform.position = new Vector3(cameraX, FloorY + 1.8f, -10f);

            if (boss != null && Time.timeScale > 0f && pendingMutations == 0)
                UpdateBossAllies();
        }

        private void UpdateBossAllies()
        {
            const float strikeRange = 1.35f;
            const float strikeInterval = 2.5f;
            Vector2 target = boss.transform.position;
            for (int i = 0; i < bossAllies.Count && !gameEnded; i++)
            {
                var ally = bossAllies[i];
                float x = ally.Sprite.transform.position.x;
                float side = i % 2 == 0 ? -1f : 1f;
                float spacing = 0.7f + (i / 2) * 0.3f;
                float destination = Mathf.Clamp(target.x + side * spacing, StageBounds.x, StageBounds.y);
                float nextX = Mathf.MoveTowards(x, destination, 4.2f * Time.deltaTime);
                Vector2 position = GroundPosition(nextX) + Vector2.up * (i % 2 == 0 ? 0f : 0.12f);
                ally.Sprite.transform.position = position;
                ally.Sprite.flipX = target.x < nextX;

                if (Vector2.Distance(position, target) > strikeRange || Time.time < ally.NextAttack)
                    continue;

                Vector2 direction = ally.Sprite.flipX ? Vector2.left : Vector2.right;
                PrototypeCombatVfx.Attack(position, Vector2.Lerp(position, target, 0.68f), direction, 0.58f, 1);
                boss.TakeDamage(1, 0);
                bossAllies[i] = (ally.Sprite, Time.time + strikeInterval + i * 0.14f);
            }
        }

        public void OnRegionBreached()
        {
            if (gameEnded || humansRemaining != 0) return;

            if (HasNextCheckpointStage)
            {
                EndRun(true, $"{CheckpointStages[checkpointStage].Name} 클리어!");
                return;
            }

            CreateBoss();
        }

        public void OnBossDefeated()
        {
            if (gameEnded || HasNextCheckpointStage) return;

            string message = $"{Regions[selectedRegion].Name} 클리어!";
            if (selectedRegion == clearedRegions)
            {
                clearedRegions++;
                PlayerPrefs.SetInt(ProgressKey, clearedRegions);
                PlayerPrefs.Save();
                message += clearedRegions < Regions.Length
                    ? $"\n{Regions[clearedRegions].Name} 지역이 열렸습니다."
                    : "\n모든 지역을 클리어했습니다.";
            }

            EndRun(true, message);
        }

        private void EndRun(bool didWin, string message)
        {
            if (gameEnded) return;
            gameEnded = true;
            victory = didWin;
            endMessage = message;
            Time.timeScale = 0f;
        }

        private void OnGUI()
        {
            switch (screenState)
            {
                case ScreenState.Title:
                    DrawTitle();
                    return;
                case ScreenState.Story:
                    DrawStory();
                    return;
                case ScreenState.Regions:
                    DrawRegions();
                    return;
                case ScreenState.Character:
                    DrawCharacterSelect();
                    return;
            }

            DrawCombatHud();

            if (pendingMutations > 0 && !gameEnded)
            {
                Time.timeScale = 0f;
                DrawMutationMenu();
            }

            if (gameEnded)
                DrawEndScreen();
        }

        private void DrawCombatHud()
        {
            float hudTop = Screen.height * (1f - HudHeightFraction);
            float hudHeight = Screen.height - hudTop;
            float rowHeight = Mathf.Min(22f, hudHeight / 3f);
            float columnWidth = (Screen.width - 32f) / 3f;
            float rowTop = hudTop + 5f;
            Color previousColor = GUI.color;
            GUI.color = new Color(0.06f, 0.08f, 0.11f);
            GUI.DrawTexture(new Rect(0f, hudTop, Screen.width, hudHeight), Texture2D.whiteTexture);
            GUI.color = Color.white;

            float progress = hordeCommands.RegionProgress;
            GUI.Label(new Rect(12f, rowTop, columnWidth, rowHeight),
                $"체력 {playerHealth.CurrentHealth}/{playerHealth.MaxHealth}");
            GUI.Label(new Rect(12f + columnWidth, rowTop, columnWidth, rowHeight),
                $"돌파 {progress:0}% · 인간 {humansRemaining}");
            GUI.Label(new Rect(12f + columnWidth * 2f, rowTop, columnWidth, rowHeight),
                bossStarted ? $"참전 좀비 {bossAllies.Count}" : $"대기 중인 좀비 {growth.ArmyCount}");

            float barTop = rowTop + rowHeight;
            Rect progressBar = new Rect(12f + columnWidth, barTop, columnWidth - 8f, 5f);
            GUI.color = new Color(0.22f, 0.24f, 0.28f);
            GUI.DrawTexture(progressBar, Texture2D.whiteTexture);
            GUI.color = new Color(0.85f, 0.24f, 0.29f);
            progressBar.width *= progress / 100f;
            GUI.DrawTexture(progressBar, Texture2D.whiteTexture);
            GUI.color = Color.white;

            string objective;
            if (boss != null)
                objective = boss.IsTelegraphing ? $"{LocationName} · 보스 공격 예고!" : $"{LocationName} · 보스 체력 {boss.CurrentHealth}/{boss.MaxHealth}";
            else
                objective = $"{LocationName} · 경비병 감염";
            GUI.Label(new Rect(12f, barTop + 6f, Screen.width - 105f, rowHeight), objective);
            GUI.Label(new Rect(Screen.width - 83f, barTop + 6f, 80f, rowHeight), "Tab 상세");

            if (Input.GetKey(KeyCode.Tab) && !gameEnded && pendingMutations == 0)
            {
                float width = Mathf.Min(365f, Screen.width - 24f);
                GUILayout.BeginArea(new Rect(12f, 12f, width, 126f), GUI.skin.box);
                GUILayout.Label(LocationName);
                GUILayout.Label("A/D 또는 ←/→ 이동 · Space 점프");
                GUILayout.Label("J 또는 왼쪽 클릭 · 어깨 돌진 → 휘두르기 → 변이 강타");
                GUILayout.Label($"영향력 {growth.ArmyInfluence:0} · 성장 {growth.Growth}/{growth.GrowthRequired} · 변이 {growth.MutationLevel}");
                GUILayout.EndArea();
            }

            GUI.color = previousColor;
        }

        private void DrawTitle()
        {
            Matrix4x4 previous = BeginMenu(0.27f);
            GUI.Label(new Rect(24f, 80f, 592f, 90f), "DEAD SIGNAL: REBORN", MenuLabel(39, true));
            GUI.Label(new Rect(24f, 164f, 592f, 42f), "적의 끝, 군단의 시작.", MenuLabel(20));
            if (GUI.Button(new Rect(200f, 432f, 240f, 55f), "게임 시작"))
                screenState = ScreenState.Story;
            GUI.matrix = previous;
        }

        private void DrawStory()
        {
            Matrix4x4 previous = BeginMenu(0.79f);
            GUI.Label(new Rect(40f, 44f, 560f, 52f), "프롤로그", MenuLabel(31, true));
            string story = "첫 감염 사태 이후, 치료제가 개발되면서 감염자들은 인간으로 돌아왔다. "
                + "사람들은 무너진 도시를 다시 세우고 높은 방어벽을 둘렀다. 그러나 한때 감염됐던 사람들은 차별과 배척을 받았다.\n\n"
                + "치료를 받았던 주인공의 몸에 다시 감염이 시작된다. 한쪽 팔이 변이한 그는 복수를 위해 자신을 내몰았던 요새 도시로 돌아간다. "
                + "그는 자신을 막아선 적을 쓰러뜨리고 감염시켜, 자신의 군단으로 일으켜 세운다.";
            GUIStyle body = MenuLabel(23);
            body.alignment = TextAnchor.UpperLeft;
            body.wordWrap = true;
            GUI.Label(new Rect(74f, 138f, 492f, 330f), story, body);
            if (GUI.Button(new Rect(74f, 500f, 116f, 44f), "뒤로"))
                screenState = ScreenState.Title;
            if (GUI.Button(new Rect(330f, 500f, 236f, 44f), "지역 선택"))
                screenState = ScreenState.Regions;
            GUI.matrix = previous;
        }

        private void DrawRegions()
        {
            Matrix4x4 previous = BeginMenu(0.82f);
            GUI.Label(new Rect(48f, 34f, 544f, 55f), "지역 선택", MenuLabel(31, true));
            for (int i = 0; i < Regions.Length; i++)
            {
                bool cleared = i < clearedRegions;
                bool unlocked = i <= clearedRegions;
                string status = cleared ? "클리어" : unlocked ? "입장 가능" : "잠김";
                float y = 104f + i * 74f;
                bool wasEnabled = GUI.enabled;
                GUI.enabled = wasEnabled && unlocked;
                if (GUI.Button(new Rect(86f, y, 468f, 58f), $"{i + 1}. {Regions[i].Name}    ·    {status}"))
                {
                    selectedRegion = i;
                    screenState = ScreenState.Character;
                }
                GUI.enabled = wasEnabled;
            }

            if (GUI.Button(new Rect(86f, 494f, 116f, 44f), "뒤로"))
                screenState = ScreenState.Story;
            GUI.matrix = previous;
        }

        private Matrix4x4 BeginMenu(float shade)
        {
            Rect screen = new Rect(0f, 0f, Screen.width, Screen.height);
            if (titleBackground != null) GUI.DrawTexture(screen, titleBackground, ScaleMode.ScaleAndCrop);
            GUI.color = new Color(0.02f, 0.03f, 0.05f, shade);
            GUI.DrawTexture(screen, Texture2D.whiteTexture);
            GUI.color = Color.white;

            Matrix4x4 previous = GUI.matrix;
            float scale = Mathf.Min(Screen.width / 680f, Screen.height / 600f);
            GUI.matrix = Matrix4x4.TRS(new Vector3((Screen.width - 640f * scale) * 0.5f,
                (Screen.height - 560f * scale) * 0.5f, 0f), Quaternion.identity, Vector3.one * scale);
            return previous;
        }

        private static GUIStyle MenuLabel(int size, bool bold = false)
        {
            return new GUIStyle(GUI.skin.label)
            {
                alignment = TextAnchor.MiddleCenter,
                fontSize = size,
                fontStyle = bold ? FontStyle.Bold : FontStyle.Normal
            };
        }

        private void DrawCharacterSelect()
        {
            Rect screen = new Rect(0f, 0f, Screen.width, Screen.height);
            if (titleBackground != null) GUI.DrawTexture(screen, titleBackground, ScaleMode.ScaleAndCrop, true);
            GUI.color = new Color(0.02f, 0.03f, 0.05f, 0.78f);
            GUI.DrawTexture(screen, Texture2D.whiteTexture);

            float scale = Mathf.Min(Screen.height / 700f, Screen.width / 410f);
            Matrix4x4 previousMatrix = GUI.matrix;
            GUI.matrix = Matrix4x4.TRS(new Vector3((Screen.width - 360f * scale) * 0.5f,
                (Screen.height - 640f * scale) * 0.5f, 0f), Quaternion.identity, Vector3.one * scale);

            GUI.color = Color.white;
            GUIStyle heading = new GUIStyle(GUI.skin.label)
            {
                alignment = TextAnchor.MiddleCenter,
                fontSize = 26,
                fontStyle = FontStyle.Bold
            };
            GUI.Label(new Rect(0f, 0f, 360f, 40f), "DEAD SIGNAL: REBORN", heading);
            heading.fontSize = 17;
            GUI.Label(new Rect(0f, 42f, 360f, 38f), "캐릭터 선택", heading);

            Rect card = new Rect(35f, 92f, 290f, 456f);
            GUI.color = new Color(0.76f, 0.22f, 0.31f);
            GUI.DrawTexture(card, Texture2D.whiteTexture);
            GUI.color = Color.white;
            if (characterPortrait != null)
                GUI.DrawTexture(new Rect(37f, 94f, 286f, 452f), characterPortrait, ScaleMode.ScaleAndCrop);

            GUI.color = new Color(0.04f, 0.04f, 0.07f, 0.92f);
            GUI.DrawTexture(new Rect(37f, 464f, 286f, 82f), Texture2D.whiteTexture);
            GUI.color = Color.white;
            heading.fontSize = 24;
            GUI.Label(new Rect(37f, 471f, 286f, 37f), "변이 돌격수", heading);
            heading.fontSize = 15;
            GUI.Label(new Rect(37f, 508f, 286f, 30f), "맨손 콤보 · 한쪽 팔 변이", heading);

            if (GUI.Button(new Rect(35f, 567f, 65f, 48f), "뒤로"))
                screenState = ScreenState.Regions;
            if (GUI.Button(new Rect(108f, 567f, 217f, 48f), $"{Regions[selectedRegion].Name} 입장"))
                BeginCombat();

            GUI.matrix = previousMatrix;
        }

        private void DrawMutationMenu()
        {
            float left = Screen.width * 0.5f - 215f;
            float top = Screen.height * 0.5f - 190f;
            GUI.Box(new Rect(left, top, 430f, 380f), "감염 변이 선택");
            GUI.Label(new Rect(left + 22f, top + 36f, 390f, 24f), "인간을 감염시켜 얻은 변이를 선택하세요.");
            DrawMutationButton("육체 강화   공격 +1 · 최대 체력 +10 · 이동 속도 증가", MutationBranch.Physical, 0, left, top);
            DrawMutationButton("지능 강화   군단 영향력과 보스전 지원 증가", MutationBranch.Intelligence, 1, left, top);
            DrawMutationButton("감염 강화   다음 인간 감염 시 성장량 증가", MutationBranch.Infection, 2, left, top);
            DrawMutationButton("감각 강화   공격 사거리와 보스 예고 시간 증가", MutationBranch.Senses, 3, left, top);
        }

        private void DrawMutationButton(string label, MutationBranch branch, int row, float left, float top)
        {
            float y = top + 76f + row * 66f;
            if (!GUI.Button(new Rect(left + 24f, y, 382f, 52f), label)) return;
            growth.ApplyMutation(branch);
            pendingMutations--;
            if (pendingMutations <= 0) Time.timeScale = 1f;
        }

        private void DrawEndScreen()
        {
            float left = Screen.width * 0.5f - 210f;
            float top = Screen.height * 0.5f - 95f;
            bool nextStage = victory && HasNextCheckpointStage;
            string result = nextStage ? "스테이지 클리어" : victory ? "지역 돌파 성공" : "군단 전멸";
            GUI.Box(new Rect(left, top, 420f, 190f), result);
            GUI.Label(new Rect(left + 26f, top + 48f, 370f, 54f), endMessage);
            string action = nextStage ? "다음 스테이지" : "지역 선택으로";
            if (GUI.Button(new Rect(left + 120f, top + 118f, 180f, 42f), action))
            {
                if (nextStage)
                {
                    AdvanceCheckpoint();
                    return;
                }

                returnToRegions = true;
                SceneManager.LoadScene(SceneManager.GetActiveScene().buildIndex);
            }
        }
    }
}