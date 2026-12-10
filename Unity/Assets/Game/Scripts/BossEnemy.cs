using UnityEngine;

namespace DeadSignal
{
    /// <summary>One-on-one district boss with a visible wind-up before each strike.</summary>
    public sealed class BossEnemy : MonoBehaviour
    {
        [SerializeField, Min(1)] private int maxHealth = 20;
        [SerializeField, Min(0.1f)] private float moveSpeed = 1.5f;
        [SerializeField, Min(0.2f)] private float attackRange = 1.35f;
        [SerializeField, Min(1)] private int attackDamage = 18;
        [SerializeField, Min(0.2f)] private float attackCooldown = 1.35f;
        [SerializeField, Min(0.2f)] private float windupDuration = 0.75f;

        private Transform player;
        private PlayerHealth playerHealth;
        private PlayerGrowth growth;
        private PrototypeBootstrap owner;
        private SpriteRenderer spriteRenderer;
        private Color baseColor;
        private float nextAttackTime;
        private float windupEndsAt;
        private bool defeated;

        public int CurrentHealth { get; private set; }
        public int MaxHealth => maxHealth;
        public bool IsTelegraphing { get; private set; }
        public float WindupRemaining => Mathf.Max(0f, windupEndsAt - Time.time);

        private void Awake()
        {
            CurrentHealth = maxHealth;
            spriteRenderer = GetComponent<SpriteRenderer>();
            if (spriteRenderer != null) baseColor = spriteRenderer.color;
        }

        public void Initialize(Transform target, PlayerHealth targetHealth, PlayerGrowth playerGrowth, PrototypeBootstrap bootstrap)
        {
            player = target;
            playerHealth = targetHealth;
            growth = playerGrowth;
            owner = bootstrap;
        }

        private void Update()
        {
            if (defeated || player == null || playerHealth == null || playerHealth.IsDead) return;

            float distance = Vector2.Distance(transform.position, player.position);
            if (distance > attackRange)
            {
                IsTelegraphing = false;
                SetWarningColor(false);
                Vector3 position = transform.position;
                if (Mathf.Abs(position.x - player.position.x) > attackRange * 0.75f)
                    position.x = Mathf.MoveTowards(position.x, player.position.x, moveSpeed * Time.deltaTime);
                transform.position = position;
                return;
            }

            if (!IsTelegraphing && Time.time >= nextAttackTime)
            {
                IsTelegraphing = true;
                windupEndsAt = Time.time + windupDuration + (growth != null ? growth.AwarenessBonus * 0.12f : 0f);
                SetWarningColor(true);
                return;
            }

            if (IsTelegraphing && Time.time >= windupEndsAt)
            {
                IsTelegraphing = false;
                SetWarningColor(false);
                if (Vector2.Distance(transform.position, player.position) <= attackRange + 0.2f)
                    playerHealth.TakeDamage(attackDamage);
                nextAttackTime = Time.time + attackCooldown;
            }
        }

        private void SetWarningColor(bool warning)
        {
            if (spriteRenderer != null)
                spriteRenderer.color = warning ? new Color(1f, 0.72f, 0.18f) : baseColor;
        }

        public void TakeDamage(int amount, int supportBonus)
        {
            if (defeated || amount <= 0) return;
            CurrentHealth = Mathf.Max(0, CurrentHealth - amount - Mathf.Max(0, supportBonus));
            if (CurrentHealth > 0) return;

            defeated = true;
            owner?.OnBossDefeated();
            Destroy(gameObject);
        }
    }
}