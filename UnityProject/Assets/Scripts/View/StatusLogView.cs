using UnityEngine;
using UnityEngine.UI;
using System.Collections.Generic;
using OSICEM.Model;

namespace OSICEM.View
{
    public class StatusLogView : MonoBehaviour
    {
        private List<AgentModel> students;

        // UI Element references mapping to CES Climate and 4 Engagements
        public Slider vitalityMeter;
        public Slider securityMeter;
        public Slider disciplineMeter;

        public void Initialize(List<AgentModel> students)
        {
            this.students = students;
        }

        public void Refresh()
        {
            if (students == null || students.Count == 0) return;

            float aggStress = 0f;
            float aggAgentic = 0f;
            float aggBehavioral = 0f;

            foreach(var s in students)
            {
                aggStress += s.l2.stress;
                aggAgentic += s.l3_l4.engagement.agentic;
                aggBehavioral += s.l3_l4.engagement.behavioral;
            }

            int count = students.Count;
            
            if (vitalityMeter != null) vitalityMeter.value = aggAgentic / count;
            if (securityMeter != null) securityMeter.value = Mathf.Max(0, 1.0f - (aggStress / count));
            if (disciplineMeter != null) disciplineMeter.value = aggBehavioral / count;
        }
    }
}
