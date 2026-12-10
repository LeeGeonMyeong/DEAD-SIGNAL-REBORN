using UnityEngine;

namespace DeadSignal
{
    [RequireComponent(typeof(Rigidbody2D), typeof(CapsuleCollider2D))]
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
        private float moveInput;
        private float facing = 1f;
        private CapsuleCollider2D capsule;
        private SpriteRenderer spriteRenderer;
        private Collider2D floor;
        private float bufferedJumpUntil = float.NegativeInfinity;
        private float nextAttackTime;
        private float comboExpiresAt;
        private int comboStep;
        private float bufferedAttackUntil = float.NegativeInfinity;
        private float lungeSpeed;
        private float lungeEndsAt;
        private Vector2 horizontalBounds;

        public void SetGrowth(PlayerGrowth playerGrowth) => growth = playerGrowth;
        public void SetHealth(PlayerHealth playerHealth) => health = playerHealth;
        public void SetBootstrap(PrototypeBootstrap owner) => bootstrap = owner;

        public void SetStage(Collider2D stageFloor, Vector2 bounds)
        {
            floor = stageFloor;
            horizontalBounds = bounds;
        }

        private void Awake()
        {
            body = GetComponent<Rigidbody2D>();
            body.gravityScale = 3.5f;
            body.interpolation = RigidbodyInterpolation2D.Interpolate;
            body.freezeRotation = true;
            capsule = GetComponent<CapsuleCollider2D>();
            spriteRenderer = GetComponent<SpriteRenderer>();
            if (growth == null) growth = GetComponent<PlayerGrowth>();
            if (health == null) health = GetComponent<PlayerHealth>();
        }

        private void Update()
        {
            if (Time.timeScale <= 0f || (health != null && health.IsDead))
            {
                moveInput = 0f;
                return;
            }

            moveInput = Input.GetAxisRaw("Horizontal");
            if (Mathf.Abs(moveInput) > 0.01f && Time.time >= lungeEndsAt)
            {
                facing = Mathf.Sign(moveInput);
                if (spriteRenderer != null) spriteRenderer.flipX = facing < 0f;
            }

            if (Input.GetKeyDown(KeyCode.Space))
                bufferedJumpUntil = Time.time + 0.12f;

            if (Input.GetMouseButtonDown(0) || Input.GetKeyDown(KeyCode.J))
                bufferedAttackUntil = Time.time + 0.15f;

            if (Time.time >= nextAttackTime && Time.time <= bufferedAttackUntil)
            {
                bufferedAttackUntil = float.NegativeInfinity;
                AttackForward();
            }
        }

        private void FixedUpdate()
        {
            if (Time.timeScale <= 0f || (health != null && health.IsDead))
            {
                body.linearVelocity = Vector2.zero;
                return;
            }

            float speed = baseMoveSpeed + (growth != null ? growth.MoveSpeedBonus : 0f);
            float horizontalSpeed = Time.time < lungeEndsAt ? lungeSpeed : moveInput * speed;
            float x = body.position.x;
            float nextX = Mathf.Clamp(x + horizontalSpeed * Time.fixedDeltaTime, horizontalBounds.x, horizontalBounds.y);
            float verticalSpeed = body.linearVelocity.y;
            if (Time.time <= bufferedJumpUntil && floor != null && capsule.IsTouching(floor) && verticalSpeed <= 0.1f)
            {
                verticalSpeed = 9.5f;
                bufferedJumpUntil = float.NegativeInfinity;
            }

            body.linearVelocity = new Vector2((nextX - x) / Time.fixedDeltaTime, verticalSpeed);
        }

        private void AttackForward()
        {
            Vector2 direction = new Vector2(facing, 0f);

            comboStep = Time.time <= comboExpiresAt ? comboStep % 3 + 1 : 1;
            bool finisher = comboStep == 3;
            float recovery = attackCooldown * (finisher ? 1.4f : 1f);
            nextAttackTime = Time.time + recovery;
            comboExpiresAt = nextAttackTime + 0.45f;

            if (comboStep == 1)
            {
                lungeSpeed = facing * 6f;
                lungeEndsAt = Time.time + 0.10f;
            }

            Vector2 origin = body.position;
            float range = attackRange + (growth != null ? growth.AwarenessBonus * 0.15f : 0f);
            float radius = range * (comboStep == 1 ? 0.5f : finisher ? 0.85f : 0.7f);
            Vector2 center = origin + direction * range * 0.55f;
            Collider2D[] hits = Physics2D.OverlapCircleAll(center, radius);
            int damage = baseDamage + Mathf.RoundToInt(growth != null ? growth.AttackBonus : 0f);
            if (finisher) damage *= 2;
            bool connected = false;

            foreach (Collider2D hit in hits)
            {
                Vector2 offset = (Vector2)hit.transform.position - origin;
                if (offset.x * facing < 0f || Mathf.Abs(offset.y) > 0.75f)
                    continue;

                if (hit.TryGetComponent(out HumanEnemy human))
                {
                    connected |= human.TakeDamage(damage, growth, comboStep, center, direction);
                }
                else if (hit.TryGetComponent(out BossEnemy boss))
                {
                    boss.TakeDamage(damage, growth != null ? growth.BossDamageBonus : 0);
                    connected = true;
                }
            }

            if (comboStep == 1 && connected)
                lungeEndsAt = Time.time + 0.03f;

            Vector2 effectCenter = center;
            if (finisher && floor != null && capsule.IsTouching(floor))
                effectCenter.y = floor.bounds.max.y + 0.08f;
            StartCoroutine(PrototypeCombatVfx.Attack(origin, effectCenter, direction, radius, comboStep, connected));
            if (finisher && connected) bootstrap?.PlayHitStop();
        }
    }
}
