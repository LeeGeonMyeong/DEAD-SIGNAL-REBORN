using UnityEngine;

namespace DeadSignal
{
    public enum MutationBranch
    {
        Physical,
        Intelligence,
        Infection,
        Senses
    }

    /// <summary>Human conversions directly feed the four mutation branches.</summary>
    public sealed class PlayerGrowth : MonoBehaviour
    {
        [Header("Growth")]
        [SerializeField, Min(1)] private int growthPerConversion = 1;
        [SerializeField, Min(1)] private int growthRequired = 3;

        [Header("Physical")]
        [SerializeField, Min(0)] private float attackBonus;
        [SerializeField, Min(0)] private float maxHealthBonus;
        [SerializeField, Min(0)] private float moveSpeedBonus;

        [Header("Intelligence")]
        [SerializeField, Min(0)] private int commandLevel;

        [Header("Infection")]
        [SerializeField, Min(0)] private int infectionBonus;

        [Header("Senses")]
        [SerializeField, Min(0)] private float awarenessBonus;

        public int Growth { get; private set; }
        public int MutationLevel { get; private set; }
        public int ArmyCount { get; private set; }
        public int GrowthRequired => growthRequired;
        public float AttackBonus => attackBonus;
        public float MaxHealthBonus => maxHealthBonus;
        public float MoveSpeedBonus => moveSpeedBonus;
        public int CommandLevel => commandLevel;
        public float ArmyInfluence => ArmyCount * (1f + commandLevel * 0.15f);
        public int BossSupportBonus => commandLevel + Mathf.FloorToInt(ArmyCount / 5f);
        public int InfectionBonus => infectionBonus;
        public float AwarenessBonus => awarenessBonus;

        public event System.Action Changed;
        public event System.Action<int> MutationReady;

        public void ConvertHuman()
        {
            ArmyCount++;
            Growth += growthPerConversion + infectionBonus;
            while (Growth >= growthRequired)
            {
                Growth -= growthRequired;
                MutationLevel++;
                MutationReady?.Invoke(MutationLevel);
            }
            Changed?.Invoke();
        }

        public void ApplyMutation(MutationBranch branch)
        {
            switch (branch)
            {
                case MutationBranch.Physical:
                    attackBonus += 1f;
                    maxHealthBonus += 10f;
                    moveSpeedBonus += 0.15f;
                    break;
                case MutationBranch.Intelligence:
                    commandLevel++;
                    break;
                case MutationBranch.Infection:
                    infectionBonus++;
                    break;
                case MutationBranch.Senses:
                    awarenessBonus += 1f;
                    break;
            }
            Changed?.Invoke();
        }
    }
}