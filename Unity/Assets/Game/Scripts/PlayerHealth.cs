using UnityEngine;

namespace DeadSignal
{
    public sealed class PlayerHealth : MonoBehaviour
    {
        [SerializeField, Min(1)] private int baseMaxHealth = 100;
        [SerializeField, Min(0)] private float damageInvulnerability = 0.35f;

        private PlayerGrowth growth;
        private HordeCommandSystem hordeCommands;
        private float nextDamageTime;
        private bool isDead;
        private int knownMaxHealth;

        public int CurrentHealth { get; private set; }
        public int MaxHealth => baseMaxHealth + (growth != null ? Mathf.RoundToInt(growth.MaxHealthBonus) : 0);
        public bool IsDead => isDead;
        public event System.Action Died;
        public event System.Action Changed;

        private void Awake()
        {
            CurrentHealth = baseMaxHealth;
            knownMaxHealth = baseMaxHealth;
        }

        public void BindGrowth(PlayerGrowth playerGrowth)
        {
            if (growth != null) growth.Changed -= RefreshMaxHealth;
            growth = playerGrowth;
            knownMaxHealth = MaxHealth;
            if (growth != null) growth.Changed += RefreshMaxHealth;
            RefreshMaxHealth();
        }

        public void BindHordeCommands(HordeCommandSystem commands)
        {
            hordeCommands = commands;
        }

        private void RefreshMaxHealth()
        {
            int updatedMax = MaxHealth;
            int increase = updatedMax - knownMaxHealth;
            if (increase > 0) CurrentHealth = Mathf.Min(updatedMax, CurrentHealth + increase);
            knownMaxHealth = updatedMax;
            CurrentHealth = Mathf.Clamp(CurrentHealth, 0, updatedMax);
            Changed?.Invoke();
        }

        public void TakeDamage(int amount)
        {
            if (isDead || amount <= 0 || Time.time < nextDamageTime) return;

            if (hordeCommands != null)
                amount = hordeCommands.ApplyDamageReduction(amount);

            nextDamageTime = Time.time + damageInvulnerability;
            CurrentHealth = Mathf.Max(0, CurrentHealth - amount);
            Changed?.Invoke();
            if (CurrentHealth > 0) return;

            isDead = true;
            Died?.Invoke();
        }
    }
}