using UnityEngine;
using UnityEngine.SceneManagement;

namespace DeadSignal
{
    /// <summary>One-stage slice: hunt, infect, command the horde, breach a district, duel its boss.</summary>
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
        private Sprite civilianSprite;
        private Sprite arenaBackground;
        private Texture2D titleBackground;
        private bool titleScreen = true;
        private const float HudHeightFraction = 0.18f;
        private Camera arenaCamera;

        private void Start()
        {
            Time.timeScale = 0f;
            hordeCommands = gameObject.AddComponent<HordeCommandSystem>();
            SetupCamera();
            placeholderSprite = MakeCircleSprite(24);
            playerSprite = LoadSprite("DeadSignal/Prototype/Art/Sprites/Player", 82f);
            guardSprite = LoadSprite("DeadSignal/Prototype/Art/Sprites/HumanGuard", 82f);
            civilianSprite = LoadSprite("DeadSignal/Prototype/Art/Sprites/Civilian", 82f);
            arenaBackground = LoadSprite("DeadSignal/Prototype/ArenaBackground", 100f);
            titleBackground = Resources.Load<Texture2D>("DeadSignal/Prototype/Art/cover");
            if (arenaBackground != null) CreateImageBackdrop(arenaBackground);
            else CreateBlock("Ground", Vector2.zero, new Vector2(20f, 12f), new Color(0.08f, 0.11f, 0.14f), -2);
            CreatePlayer();
            CreateHumans();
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
            camera.orthographicSize = 6f;
            camera.transform.position = new Vector3(0f, 0f, -10f);
            camera.backgroundColor = new Color(0.04f, 0.06f, 0.08f);
        }

        private void CreatePlayer()
        {
            GameObject player = CreateActor("Protagonist", Vector2.zero, new Color(0.78f, 0.19f, 0.22f), 2, playerSprite);
            Rigidbody2D body = player.AddComponent<Rigidbody2D>();
            body.gravityScale = 0f;
            body.freezeRotation = true;

            growth = player.AddComponent<PlayerGrowth>();
            playerHealth = player.AddComponent<PlayerHealth>();
            playerHealth.BindGrowth(growth);
            hordeCommands.Bind(growth, this);
            playerHealth.BindHordeCommands(hordeCommands);
            playerHealth.Died += () => EndRun(false, "주인공이 쓰러졌습니다.");

            PrototypePlayer controller = player.AddComponent<PrototypePlayer>();
            controller.SetGrowth(growth);
            controller.SetHealth(playerHealth);
            controller.SetBootstrap(this);
            growth.MutationReady += _ => pendingMutations++;
        }

        private void CreateHumans()
        {
            Vector2[] positions =
            {
                new Vector2(3f, 1.6f), new Vector2(4.8f, -1.2f),
                new Vector2(-3.5f, 2f), new Vector2(-4.4f, -1.5f),
                new Vector2(0f, 4f), new Vector2(0f, -4f)
            };
            humansRemaining = positions.Length;

            for (int i = 0; i < positions.Length; i++)
            {
                Sprite humanSprite = (i % 3 == 0) ? civilianSprite : guardSprite;
                GameObject human = CreateActor("Human Defender " + (i + 1), positions[i], new Color(0.55f, 0.62f, 0.68f), 1, humanSprite);
                human.AddComponent<CircleCollider2D>().radius = 0.42f;
                HumanEnemy enemy = human.AddComponent<HumanEnemy>();
                enemy.Initialize(playerHealth.transform, playerHealth, growth, this);
            }
        }

        private void CreateBoss()
        {
            if (bossStarted) return;
            bossStarted = true;
            GameObject bossObject = CreateActor("District Boss", new Vector2(0f, 4.1f), new Color(0.62f, 0.12f, 0.15f), 3, guardSprite);
            bossObject.transform.localScale = Vector3.one * 1.25f;
            bossObject.AddComponent<CircleCollider2D>().radius = 0.5f;
            boss = bossObject.AddComponent<BossEnemy>();
            boss.Initialize(playerHealth.transform, playerHealth, growth, this);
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

        private static void CreateImageBackdrop(Sprite sprite)
        {
            GameObject backdrop = new GameObject("Ground");
            SpriteRenderer renderer = backdrop.AddComponent<SpriteRenderer>();
            renderer.sprite = sprite;
            renderer.sortingOrder = -2;

            Vector3 size = sprite.bounds.size;
            float scale = Mathf.Max(20f / size.x, 12f / size.y);
            backdrop.transform.localScale = new Vector3(scale, scale, 1f);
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

        public void IssueHordeOrder(HordeOrder order)
        {
            if (gameEnded || hordeCommands == null) return;
            hordeCommands.IssueOrder(order);
            if (humansRemaining == 0) hordeCommands.AdvanceOnInfection(true);
        }

        public void OnHumanDefeated(HumanEnemy enemy)
        {
            if (gameEnded) return;
            humansRemaining = Mathf.Max(0, humansRemaining - 1);
            hordeCommands?.AdvanceOnInfection(humansRemaining == 0);
            TryStartBoss();
        }

        public void OnRegionBreached()
        {
            TryStartBoss();
        }

        private void TryStartBoss()
        {
            if (humansRemaining == 0 && hordeCommands != null && hordeCommands.RegionBreached)
                CreateBoss();
        }

        public void OnBossDefeated()
        {
            EndRun(true, "제1격리도시 방어선을 돌파했습니다. 남부 사령부로 향하는 진격로가 열렸습니다!");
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
            if (titleScreen)
            {
                DrawTitleScreen();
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
                $"군단 {growth.ArmyCount} · {(hordeCommands.CurrentOrder == HordeOrder.Assault ? "공세" : "방어")}");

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
                objective = boss.IsTelegraphing ? "보스 공격 예고!" : $"보스 체력 {boss.CurrentHealth}/{boss.MaxHealth}";
            else if (humansRemaining == 0)
                objective = "Q로 방어선 돌파";
            else if (hordeCommands.CurrentOrder == HordeOrder.Assault && !hordeCommands.RegionBreached)
                objective = "인간 감염 시 돌파도 +15%p";
            else
                objective = "인간 감염 · Q 공세 · E 방어";
            GUI.Label(new Rect(12f, barTop + 6f, Screen.width - 105f, rowHeight), objective);
            GUI.Label(new Rect(Screen.width - 83f, barTop + 6f, 80f, rowHeight), "Tab 상세");

            if (Input.GetKey(KeyCode.Tab) && !gameEnded && pendingMutations == 0)
            {
                float width = Mathf.Min(365f, Screen.width - 24f);
                GUILayout.BeginArea(new Rect(12f, 12f, width, 126f), GUI.skin.box);
                GUILayout.Label("제1격리도시 외곽 · 1/10");
                GUILayout.Label("WASD 이동 · 마우스 조준 · 왼쪽 클릭 공격");
                GUILayout.Label("Q 공세 · E 방어");
                GUILayout.Label($"영향력 {growth.ArmyInfluence:0} · 성장 {growth.Growth}/{growth.GrowthRequired} · 변이 {growth.MutationLevel}");
                GUILayout.EndArea();
            }

            GUI.color = previousColor;
        }

        private void DrawTitleScreen()
        {
            Rect screen = new Rect(0f, 0f, Screen.width, Screen.height);
            if (titleBackground != null) GUI.DrawTexture(screen, titleBackground, ScaleMode.ScaleAndCrop, true);
            GUI.color = new Color(0f, 0f, 0f, 0.48f);
            GUI.DrawTexture(screen, Texture2D.whiteTexture);
            GUI.color = Color.white;

            float left = Screen.width * 0.5f - 190f;
            float top = Screen.height * 0.72f;
            GUI.Label(new Rect(left, top, 380f, 32f), "적의 끝, 군단의 시작.");
            if (GUI.Button(new Rect(left + 65f, top + 44f, 250f, 56f), "작전 시작"))
            {
                titleScreen = false;
                arenaCamera.rect = new Rect(0f, HudHeightFraction, 1f, 1f - HudHeightFraction);
                Time.timeScale = 1f;
            }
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
            GUI.Box(new Rect(left, top, 420f, 190f), victory ? "지역 돌파 성공" : "군단 전멸");
            GUI.Label(new Rect(left + 26f, top + 48f, 370f, 54f), endMessage);
            if (GUI.Button(new Rect(left + 120f, top + 118f, 180f, 42f), "다시 시작"))
            {
                Time.timeScale = 1f;
                SceneManager.LoadScene(SceneManager.GetActiveScene().buildIndex);
            }
        }
    }
}