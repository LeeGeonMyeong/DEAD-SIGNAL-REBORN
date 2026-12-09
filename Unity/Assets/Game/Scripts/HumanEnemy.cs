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
                transform.position = Vector2.MoveTowards(transform.position, player.position, moveSpeed * Time.deltaTime);
                return;
            }

            if (Time.time >= nextAttackTime)
            {
                playerHealth.TakeDamage(attackDamage);
                nextAttackTime = Time.time + attackCooldown;
            }
        }

        public void TakeDamage(int amount, PlayerGrowth playerGrowth)
        {
            if (defeated || amount <= 0) return;
            health -= amount;
            if (health > 0) return;

            defeated = true;
            (playerGrowth != null ? playerGrowth : growth)?.ConvertHuman();
            owner?.OnHumanDefeated(this);
            Destroy(gameObject);
        }
    }
}