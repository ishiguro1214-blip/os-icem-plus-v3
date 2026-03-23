using UnityEngine;
using System.Collections.Generic;
using OSICEM.Model;
using OSICEM.API;
using System.Threading.Tasks;

namespace OSICEM.Controller
{
    public enum BullyingState { Normal, SymptomDetected, ConcealmentMode, Recovering }

    [System.Serializable]
    public class InterventionLog
    {
        public string timestamp;
        public string teacherAction;
        public string reasoningTrace;
        public string deltaSummary;
    }

    public class ScenarioController : MonoBehaviour
    {
        public BullyingState currentState = BullyingState.Normal;
        public float teacherFatigue = 0.0f;
        
        private List<AgentModel> students;
        private List<AgentModel> initialStudentsCache; // Added for comparison
        private SAOMEngine saomEngine;
        private LLMBridge llmBridge;
        private List<string> classRules;
        private List<InterventionLog> logHistory = new List<InterventionLog>();

        public void Initialize(List<AgentModel> students, SAOMEngine saomEngine, LLMBridge bridge, List<string> rules)
        {
            this.students = students;
            // Deep copy snippet for simplistic caching (requires proper serialization in real impl)
            this.initialStudentsCache = new List<AgentModel>();
            foreach(var s in students) initialStudentsCache.Add(new AgentModel(s.id, s.agentName, s.schoolType, s.grade, null, null));
            
            this.saomEngine = saomEngine;
            this.llmBridge = bridge;
            this.classRules = rules;
        }

        public async Task<LLMResponsePayload> HandleTeacherIntervention(string actionText)
        {
            string systemPrompt = $@"
Evaluate action based on ABA.
Criteria: 1. Specific 2. Positive 3. Small goal 
4. CRITICAL RULES: The teacher's action MUST align with these Class Rules: {string.Join(", ", classRules)}.
If the teacher's action contradicts these rules, log 'Rule Violation' in reasoning_trace and strongly INCREASE student 'stress' (Cognitive Dissonance) while decreasing 'engagement_behavioral'.
Generate State Deltas JSON.";

            string stateSnippet = $"{{\"bullyingState\":\"{currentState}\", \"fatigue\":{teacherFatigue}}}";
            
            LLMResponsePayload response = await llmBridge.GenerateStateDeltas(systemPrompt, actionText, stateSnippet);
            
            if (response != null && response.state_deltas != null)
            {
                ApplyStateDeltas(response.state_deltas);
                UpdateBullyingStateMachine(actionText);
                
                // Record to log history
                logHistory.Add(new InterventionLog {
                    timestamp = System.DateTime.Now.ToString("HH:mm:ss"),
                    teacherAction = actionText,
                    reasoningTrace = response.reasoning_trace,
                    deltaSummary = $"{response.state_deltas.Count} deltas applied."
                });
            }
            return response;
        }

        public void ExecuteDebriefingExport()
        {
            SimulationReportExporter.ExportReport(initialStudentsCache, students, logHistory);
        }

        private void ApplyStateDeltas(List<StateDelta> deltas)
        {
            foreach (var delta in deltas)
            {
                if (delta.target_id == "teacher")
                {
                    if (delta.parameter == "fatigue") teacherFatigue += delta.delta_value;
                    continue;
                }

                var student = students.Find(s => s.id == delta.target_id);
                if (student != null)
                {
                    if (delta.parameter == "selfEfficacy") student.UpdateSelfEfficacy(delta.delta_value);
                    else if (delta.parameter == "stress") student.l2.stress = Mathf.Clamp01(student.l2.stress + delta.delta_value);
                }
            }
        }

        public void CheckNetworkForBullyingSymptoms()
        {
            if (currentState == BullyingState.Normal)
            {
                // Simplistic isolation/faction check
                bool isIsolating = false;
                bool hasFaction = false;
                
                foreach (var student in students)
                {
                    int neg = 0, pos = 0;
                    foreach(var w in student.l5_socialTies.Values)
                    {
                        if (w < -0.5f) neg++;
                        if (w > 0.5f) pos++;
                    }
                    if (neg > 3 && pos == 0) isIsolating = true;
                    if (pos > 5 && neg > 2) hasFaction = true;
                }

                if (isIsolating && hasFaction)
                {
                    currentState = BullyingState.SymptomDetected;
                    Debug.LogWarning("[SAOM] Bullying symptoms detected: Isolation and Factions present.");
                }
            }
        }

        private void UpdateBullyingStateMachine(string actionText)
        {
            if (currentState == BullyingState.SymptomDetected)
            {
                bool isBlaming = actionText.Contains("怒る") || actionText.Contains("誰がやった");
                bool isSCm = actionText.Contains("どうしたらいいか") || actionText.Contains("未来");

                if (isBlaming)
                {
                    currentState = BullyingState.ConcealmentMode;
                    Debug.Log("State Transition: Concealment Mode");
                }
                else if (isSCm)
                {
                    currentState = BullyingState.Recovering;
                    Debug.Log("State Transition: Recovering");
                }
            }
        }
    }
}
