using System.Collections;
using UnityEngine;

namespace DeadSignal
{
    /// <summary>Human defender that pursues and attacks the player until infected.</summary>
    public sealed class HumanEnemy : MonoBehaviour
    {
        [SerializeField, Min(1)] private int health = 3;
        [SerializeField, Min(0.1f)] private float moveSpeed = 1.15f;
        [SerializeField, Min(0.2f)] private float attackRange = 0.9f;
        [SerializeField, Min(1)] private int attackDamage = 5;
        [SerializeField, Min(0.2f)] private float attackCooldown = 1.25f;

        private Transform player;
        private PlayerHealth playerHealth;
        private PlayerGrowth growth;
        private PrototypeBootstrap owner;
        private float nextAttackTime;
        private bool defeated;
        private float staggerUntil;
        private Vector2 reactionTarget;
        private float reactionHeight;
        private float reactionStartedAt;
        private Vector2 reactionStart;

        public void Initialize(Transform target, PlayerHealth targetHealth, PlayerGrowth playerGrowth, PrototypeBootstrap bootstrap)
        {
            player = target;
            playerHealth = targetHealth;
            growth = playerGrowth;
            owner = bootstrap;
        }

        private void Update()
        {
            if (Time.time < staggerUntil || defeated || player == null || playerHealth == null || playerHealth.IsDead) return;

            float distance = Vector2.Distance(transform.position, player.position);
            if (distance > attackRange)
            {
                Vector3 position = transform.position;
                if (Mathf.Abs(position.x - player.position.x) > attackRange * 0.75f)
                    position.x = Mathf.MoveTowards(position.x, player.position.x, moveSpeed * Time.deltaTime);
                transform.position = position;
                return;
            }

            if (Time.time >= nextAttackTime)
            {
                playerHealth.TakeDamage(attackDamage);
                nextAttackTime = Time.time + attackCooldown;
            }
        }

        public bool TakeDamage(int amount, PlayerGrowth playerGrowth, int comboStep,
            Vector2 impactCenter, Vector2 direction)
        {
            if (defeated || amount <= 0) return false;
            health -= amount;
            defeated = health <= 0;
            reactionStart = transform.position;
            reactionTarget = comboStep == 3 ? reactionStart + direction * 0.65f :
                comboStep == 2 ? Vector2.MoveTowards(reactionStart, new Vector2(impactCenter.x, reactionStart.y), 0.45f) : reactionStart;
            reactionTarget = owner != null ? owner.ClampToFloor(reactionTarget) : reactionTarget;
            reactionHeight = comboStep == 3 ? 0.55f : 0f;
            reactionStartedAt = Time.time;
            staggerUntil = Time.time + (comboStep == 3 ? 0.28f : 0.14f);

            StopAllCoroutines();
            StartCoroutine(PlayReaction(playerGrowth != null ? playerGrowth : growth));
            return true;
        }

        private IEnumerator PlayReaction(PlayerGrowth playerGrowth)
        {
            SpriteRenderer sprite = GetComponent<SpriteRenderer>();
            Vector3 standingSize = transform.localScale;
            while (Time.time < staggerUntil)
            {
                float progress = Mathf.InverseLerp(reactionStartedAt, staggerUntil, Time.time);
                transform.position = Vector2.Lerp(reactionStart, reactionTarget, progress) +
                    Vector2.up * (Mathf.Sin(progress * Mathf.PI) * reactionHeight);
                yield return null;
            }

            transform.position = reactionTarget;
            if (!defeated) yield break;

            GetComponent<Collider2D>().enabled = false;
            if (sprite != null)
            {
                transform.localScale = new Vector3(standingSize.x, standingSize.y * 0.35f, 1f);
                transform.position = reactionTarget + Vector2.down * 0.3f;
            }
            yield return PrototypeCombatVfx.Bite(reactionTarget);
            playerGrowth?.ConvertHuman();
            owner?.OnHumanDefeated(this);
            Destroy(gameObject);
        }
    }
}
