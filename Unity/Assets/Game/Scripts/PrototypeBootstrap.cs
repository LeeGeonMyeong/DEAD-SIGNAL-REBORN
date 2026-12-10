using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace DeadSignal
{
    /// <summary>One-stage slice: hunt, infect, breach a district, and duel its boss.</summary>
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
        private readonly List<Transform> allies = new List<Transform>();
        private Coroutine hitStop;
        private Sprite arenaBackground;
        private Texture2D titleBackground;
        private bool titleScreen = true;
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
            hordeCommands = gameObject.AddComponent<HordeCommandSystem>();
            SetupCamera();
            placeholderSprite = MakeCircleSprite(24);
            playerSprite = LoadSprite("DeadSignal/Prototype/Art/Sprites/Player", 64f);
            guardSprite = LoadSprite("DeadSignal/Prototype/Art/Sprites/HumanGuard", 64f);
            allySprite = LoadSprite("DeadSignal/Prototype/Art/Sprites/AllyZombie", 64f);
            arenaBackground = LoadSprite("DeadSignal/Prototype/ArenaBackground", 100f);
            titleBackground = Resources.Load<Texture2D>("DeadSignal/Prototype/Art/cover");
            characterPortrait = Resources.Load<Texture2D>("DeadSignal/Prototype/Art/MutatedBrawlerPortrait");
            if (characterPortrait == null)
                characterPortrait = Resources.Load<Texture2D>("DeadSignal/Prototype/Art/character");

            if (arenaBackground != null) CreateImageBackdrop(arenaBackground);
            else CreateBlock("Ground", Vector2.zero, new Vector2(20f, 12f), new Color(0.08f, 0.11f, 0.14f), -2);
            GameObject ground = new GameObject("Checkpoint floor");
            ground.transform.position = new Vector2(0f, FloorY - 0.5f);
            BoxCollider2D floorCollider = ground.AddComponent<BoxCollider2D>();
            floorCollider.size = new Vector2(20f, 1f);
            stageFloor = floorCollider;
            CreatePlayer();
            CreateGuard();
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
            GameObject player = CreateActor("Protagonist", GroundPosition(-5.8f),
                new Color(0.78f, 0.19f, 0.22f), 2, playerSprite);
            CapsuleCollider2D capsule = player.AddComponent<CapsuleCollider2D>();
            capsule.size = new Vector2(0.62f, ActorFeetOffset * 2f / player.transform.localScale.y);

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
            controller.SetStage(stageFloor, StageBounds);
            growth.MutationReady += _ => pendingMutations++;
        }

        private void CreateGuard()
        {
            humansRemaining = 1;
            GameObject guard = CreateActor("Checkpoint Guard", GroundPosition(0.8f),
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

        public void OnHumanDefeated(HumanEnemy enemy)
        {
            if (gameEnded) return;
            GameObject ally = CreateActor("Infected ally", GroundPosition(enemy.transform.position.x),
                new Color(0.4f, 0.75f, 0.44f), 1, allySprite);
            allies.Add(ally.transform);
            humansRemaining = Mathf.Max(0, humansRemaining - 1);
            hordeCommands.AdvanceOnInfection(humansRemaining == 0);
        }

        private void LateUpdate()
        {
            if (titleScreen || gameEnded || playerHealth == null) return;

            float halfWidth = arenaCamera.orthographicSize * arenaCamera.aspect;
            float travel = Mathf.Max(0f, 10f - halfWidth);
            float cameraX = Mathf.Clamp(playerHealth.transform.position.x, -travel, travel);
            arenaCamera.transform.position = new Vector3(cameraX, FloorY + 1.8f, -10f);

            for (int i = 0; i < allies.Count; i++)
            {
                Transform ally = allies[i];
                float targetX = i == 0 ? playerHealth.transform.position.x : allies[i - 1].position.x;
                float offset = targetX - ally.position.x;
                if (Mathf.Abs(offset) <= 0.85f) continue;
                float destination = targetX - Mathf.Sign(offset) * 0.85f;
                ally.position = GroundPosition(Mathf.MoveTowards(ally.position.x, destination, 3.7f * Time.deltaTime));
            }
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
                $"감염 아군 {allies.Count}");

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
            else
                objective = "경비병을 쓰러뜨려 감염시키세요";
            GUI.Label(new Rect(12f, barTop + 6f, Screen.width - 105f, rowHeight), objective);
            GUI.Label(new Rect(Screen.width - 83f, barTop + 6f, 80f, rowHeight), "Tab 상세");

            if (Input.GetKey(KeyCode.Tab) && !gameEnded && pendingMutations == 0)
            {
                float width = Mathf.Min(365f, Screen.width - 24f);
                GUILayout.BeginArea(new Rect(12f, 12f, width, 126f), GUI.skin.box);
                GUILayout.Label("폐쇄 검문소");
                GUILayout.Label("A/D 또는 ←/→ 이동 · Space 점프");
                GUILayout.Label("J 또는 왼쪽 클릭 · 어깨 돌진 → 휘두르기 → 변이 강타");
                GUILayout.Label($"영향력 {growth.ArmyInfluence:0} · 성장 {growth.Growth}/{growth.GrowthRequired} · 변이 {growth.MutationLevel}");
                GUILayout.EndArea();
            }

            GUI.color = previousColor;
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

            if (GUI.Button(new Rect(35f, 567f, 290f, 48f), "선택하고 폐쇄 검문소 입장"))
            {
                titleScreen = false;
                arenaCamera.rect = new Rect(0f, HudHeightFraction, 1f, 1f - HudHeightFraction);
                Time.timeScale = 1f;
            }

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