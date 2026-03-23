using UnityEngine;
using OSICEM.Model;
using System.Collections.Generic;

namespace OSICEM.Controller
{
    [System.Serializable]
    public class SAOMEdge
    {
        public string from;
        public string to;
        public float weight;
    }

    public class SAOMEngine
    {
        private Dictionary<string, AgentModel> students;
        private List<SAOMEdge> edges;

        private const float RECIPROCITY_RATE = 0.1f;
        private const float TRANSITIVITY_RATE = 0.05f;
        private const float HOMOPHILY_RATE = 0.02f;
        private const float CONTAGION_RATE = 0.08f;

        public SAOMEngine(List<AgentModel> initialStudents)
        {
            students = new Dictionary<string, AgentModel>();
            edges = new List<SAOMEdge>();
            
            foreach (var s in initialStudents)
            {
                students[s.id] = s;
            }
        }

        public void AddEdge(string fromId, string toId, float weight)
        {
            edges.Add(new SAOMEdge { from = fromId, to = toId, weight = weight });
            if (students.ContainsKey(fromId))
            {
                students[fromId].l5_socialTies[toId] = weight;
            }
        }

        public void CalculateNetworkDynamics()
        {
            List<SAOMEdge> newEdges = new List<SAOMEdge>(edges);

            foreach (var edge in newEdges)
            {
                // 1. Reciprocity
                var reciprocal = edges.Find(e => e.from == edge.to && e.to == edge.from);
                if (reciprocal != null && edge.weight > 0 && reciprocal.weight < edge.weight)
                {
                    reciprocal.weight += RECIPROCITY_RATE;
                }

                // 2. Transitive Closure
                var bToEdges = edges.FindAll(e => e.from == edge.to);
                foreach (var bToC in bToEdges)
                {
                    if (bToC.to == edge.from) continue;
                    
                    var aToC = edges.Find(e => e.from == edge.from && e.to == bToC.to);
                    float transDelta = edge.weight * bToC.weight * TRANSITIVITY_RATE;

                    if (aToC != null)
                    {
                        aToC.weight = Mathf.Clamp(aToC.weight + transDelta, -1.0f, 1.0f);
                    }
                    else if (transDelta > 0.1f)
                    {
                        AddEdge(edge.from, bToC.to, transDelta);
                    }
                }

                // 3. Homophily
                if (students.TryGetValue(edge.from, out var studentA) && students.TryGetValue(edge.to, out var studentB))
                {
                    float sesDiff = Mathf.Abs(studentA.l1.sesLevel - studentB.l1.sesLevel);
                    if (sesDiff < 0.2f)
                    {
                        edge.weight = Mathf.Min(1.0f, edge.weight + HOMOPHILY_RATE);
                    }
                }
            }

            // 4. Social Contagion (社会的伝染) and Physical Proximity (座席の近さ)
            foreach (var edge in edges)
            {
                if (students.TryGetValue(edge.from, out var sA) && students.TryGetValue(edge.to, out var sB))
                {
                    // Compute physical distance
                    float distance = Vector2.Distance(sA.mapPosition, sB.mapPosition);
                    // Closer seats = higher contagion multiplier (max multiplier e.g., 2.0 at distance 0, 0.5 at far distance)
                    float proximityMultiplier = Mathf.Clamp(100f / (distance + 1f), 0.5f, 2.0f);

                    if (edge.weight > 0.5f)
                    {
                        if (sA.l2.stress > sB.l2.stress + 0.2f)
                        {
                            sB.l2.stress += (sA.l2.stress - sB.l2.stress) * CONTAGION_RATE * proximityMultiplier;
                        }
                    }
                    
                    // Also, if they are seated very close but have strong hostility, stress increases for both
                    if (edge.weight < -0.5f && distance < 50f)
                    {
                        sA.l2.stress += 0.01f;
                        sB.l2.stress += 0.01f;
                    }
                }
            }
        }

        public void ApplyChronobiology(float currentHour)
        {
            foreach (var student in students.Values)
            {
                float sleepDeficit = Mathf.Max(0, 8 - student.l1.baseSleepDuration);
                float circadianShift = Mathf.Sin((currentHour - 10) * (Mathf.PI / 4));
                
                float currentSleepiness = sleepDeficit * 0.1f;
                if (circadianShift > 0)
                {
                    currentSleepiness += circadianShift * 0.2f * (1 + student.l1.sensorySensitivity);
                }

                student.l3_l4.engagement.cognitive = Mathf.Max(0.0f, student.l3_l4.engagement.cognitive - currentSleepiness);
            }
        }
    }
}
