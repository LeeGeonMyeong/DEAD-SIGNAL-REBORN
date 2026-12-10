using UnityEngine;

namespace DeadSignal
{
    public enum HordeOrder
    {
        Defend,
        Assault
    }

    /// <summary>Represents the unseen horde through orders and regional pressure.</summary>
    public sealed class HordeCommandSystem : MonoBehaviour
    {
        private PlayerGrowth growth;
        private PrototypeBootstrap owner;

        public HordeOrder CurrentOrder { get; private set; } = HordeOrder.Defend;
        public float RegionProgress { get; private set; }
        public bool RegionBreached { get; private set; }

        public void Bind(PlayerGrowth playerGrowth, PrototypeBootstrap bootstrap)
        {
            growth = playerGrowth;
            owner = bootstrap;
        }

        private void Update()
        {
            if (RegionBreached || CurrentOrder != HordeOrder.Assault || growth == null || growth.ArmyCount <= 0)
                return;

            float commandPower = growth.ArmyInfluence + growth.CommandLevel * 2f;
            AdvanceProgress((1f + commandPower * 0.7f) * Time.deltaTime);
        }

        public void ResetStageProgress()
        {
            RegionProgress = 0f;
            RegionBreached = false;
        }

        public void AdvanceOnInfection(bool allHumansConverted)
        {
            if (RegionBreached) return;
            AdvanceProgress(allHumansConverted ? 100f : 15f);
        }

        private void AdvanceProgress(float amount)
        {
            RegionProgress = Mathf.Min(100f, RegionProgress + amount);
            if (RegionProgress < 100f) return;

            RegionBreached = true;
            owner?.OnRegionBreached();
        }

        public void IssueOrder(HordeOrder order)
        {
            if (growth == null || growth.ArmyCount <= 0) return;
            CurrentOrder = order;
        }

        public int ApplyDamageReduction(int incomingDamage)
        {
            if (CurrentOrder != HordeOrder.Defend || growth == null || growth.ArmyCount <= 0)
                return incomingDamage;

            float damageMultiplier = Mathf.Clamp(0.75f - growth.CommandLevel * 0.05f, 0.45f, 0.75f);
            return Mathf.Max(1, Mathf.CeilToInt(incomingDamage * damageMultiplier));
        }

        public string OrderLabel
        {
            get
            {
                if (growth == null || growth.ArmyCount <= 0) return "명령 대기 — 감염 군단 없음";
                return CurrentOrder == HordeOrder.Assault ? "공세 — 방어선 압박 중" : "방어 — 피격 피해 감소";
            }
        }
    }
}