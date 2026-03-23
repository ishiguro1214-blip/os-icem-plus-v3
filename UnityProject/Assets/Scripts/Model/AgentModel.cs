using System;
using System.Collections.Generic;
using UnityEngine;

namespace OSICEM.Model
{
    public enum SchoolType { Kindergarten, Elementary, JuniorHigh }

    [Serializable]
    public class L1_Hardware
    {
        public float sesLevel;
        public string familyStructure;
        public float sensorySensitivity;
        public float baseSleepDuration;
    }

    [Serializable]
    public class L2_Motivation
    {
        public float stress;
        public float resilience;
        public float selfEfficacy;
        public float maslowFulfillment;
    }

    [Serializable]
    public class L3_L4_Learning
    {
        public ReinforcementHistory abaReinforcementHistory;
        public Engagement engagement;

        public L3_L4_Learning()
        {
            abaReinforcementHistory = new ReinforcementHistory();
            engagement = new Engagement();
        }
    }

    [Serializable]
    public class ReinforcementHistory
    {
        public float positiveReinforcement;
        public float negativeReinforcement;
        public float punishmentAccumulation;
    }

    [Serializable]
    public class Engagement
    {
        public float behavioral;
        public float emotional;
        public float cognitive;
        public float agentic;
    }

    [Serializable]
    public class AgentModel
    {
        public string id;
        public string agentName;
        public SchoolType schoolType;
        public int grade;

        public L1_Hardware l1;
        public L2_Motivation l2;
        public L3_L4_Learning l3_l4;

        // Relation Network (Target ID -> Edge Weight -1.0 to 1.0)
        // Public field for simplistic serialization, kept in sync by SAOMEngine
        public Dictionary<string, float> l5_socialTies = new Dictionary<string, float>();

        // Physical location in the classroom map
        public Vector2 mapPosition = Vector2.zero;

        private const float SELF_EFFICACY_DECAY_RATE = 0.05f;

        public AgentModel(string id, string name, SchoolType type, int grade, L1_Hardware l1, L2_Motivation l2)
        {
            this.id = id;
            this.agentName = name;
            this.schoolType = type;
            this.grade = grade;
            this.l1 = l1 ?? new L1_Hardware();
            this.l2 = l2 ?? new L2_Motivation();
            this.l3_l4 = new L3_L4_Learning();
        }

        public void UpdateSelfEfficacy(float externalImpact)
        {
            float sCurrent = l2.selfEfficacy;
            float baseLine = 0.5f;

            float effectiveImpact = externalImpact > 0 
                ? externalImpact * (0.5f + l2.resilience / 2f) 
                : externalImpact * (1.5f - l2.resilience);

            float decay = SELF_EFFICACY_DECAY_RATE * (sCurrent - baseLine);
            
            float nextS = sCurrent + effectiveImpact - decay;
            l2.selfEfficacy = Mathf.Clamp(nextS, 0.0f, 1.0f);
        }

        public void UpdateEngagement(bool praise, float magnitude = 0.1f)
        {
            if (praise)
            {
                l3_l4.abaReinforcementHistory.positiveReinforcement += magnitude;
                l3_l4.engagement.behavioral = Mathf.Min(1.0f, l3_l4.engagement.behavioral + magnitude * 0.5f);
            }
            else
            {
                l3_l4.abaReinforcementHistory.punishmentAccumulation += magnitude;
                l3_l4.engagement.emotional = Mathf.Max(0.0f, l3_l4.engagement.emotional - magnitude);
            }
        }
    }
}
