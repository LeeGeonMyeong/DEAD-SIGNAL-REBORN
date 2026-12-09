using UnityEngine;

namespace DeadSignal
{
    [RequireComponent(typeof(Rigidbody2D))]
    public sealed class PrototypePlayer : MonoBehaviour
    {
        [SerializeField, Min(0.1f)] private float baseMoveSpeed = 4f;
        [SerializeField, Min(0.1f)] private float attackRange = 1.3f;
        [SerializeField, Min(0.1f)] private float attackCooldown = 0.35f;
        [SerializeField, Min(1)] private int baseDamage = 1;

        private PlayerGrowth growth;
        private PlayerHealth health;
        private PrototypeBootstrap bootstrap;
        private Rigidbody2D body;
        private Vector2 moveInput;
        private Camera mainCamera;
        private float nextAttackTime;

        public void SetGrowth(PlayerGrowth playerGrowth) => growth = playerGrowth;
        public void SetHealth(PlayerHealth playerHealth) => health = playerHealth;
        public void SetBootstrap(PrototypeBootstrap owner) => bootstrap = owner;

        private void Awake()
        {
            body = GetComponent<Rigidbody2D>();
            body.gravityScale = 0f;
            body.freezeRotation = true;
            mainCamera = Camera.main;
            if (growth == null) growth = GetComponent<PlayerGrowth>();
            if (health == null) health = GetComponent<PlayerHealth>();
        }

        private void Update()
        {
            if (Time.timeScale <= 0f || (health != null && health.IsDead))
            {
                moveInput = Vector2.zero;
                return;
            }

            moveInput = new Vector2(Input.GetAxisRaw("Horizontal"), Input.GetAxisRaw("Vertical")).normalized;

            if (bootstrap != null)
            {
                if (Input.GetKeyDown(KeyCode.Q))
                    bootstrap.IssueHordeOrder(HordeOrder.Assault);
                else if (Input.GetKeyDown(KeyCode.E))
                    bootstrap.IssueHordeOrder(HordeOrder.Defend);
            }

            if (Input.GetMouseButtonDown(0) && Time.time >= nextAttackTime) AttackTowardMouse();
        }

        private void FixedUpdate()
        {
            if (Time.timeScale <= 0f || (health != null && health.IsDead))
            {
                body.linearVelocity = Vector2.zero;
                return;
            }

            float speed = baseMoveSpeed + (growth != null ? growth.MoveSpeedBonus : 0f);
            body.linearVelocity = moveInput * speed;
        }

        private void AttackTowardMouse()
        {
            if (mainCamera == null) return;
            Vector3 mouse = mainCamera.ScreenToWorldPoint(Input.mousePosition);
            Vector2 direction = ((Vector2)mouse - body.position).normalized;
            float effectiveRange = attackRange + (growth != null ? growth.AwarenessBonus * 0.15f : 0f);
            Vector2 center = body.position + direction * (effectiveRange * 0.5f);
            Collider2D[] hits = Physics2D.OverlapCircleAll(center, effectiveRange * 0.5f);
            int damage = baseDamage + Mathf.RoundToInt(growth != null ? growth.AttackBonus : 0f);

            foreach (Collider2D hit in hits)
            {
                HumanEnemy human = hit.GetComponent<HumanEnemy>();
                if (human != null)
                {
                    human.TakeDamage(damage, growth);
                    continue;
                }

                BossEnemy boss = hit.GetComponent<BossEnemy>();
                if (boss != null)
                    boss.TakeDamage(damage, growth != null ? growth.BossSupportBonus : 0);
            }

            nextAttackTime = Time.time + attackCooldown;
        }
    }
}