using UnityEngine;
using OSICEM.Model;
using OSICEM.Controller;
using OSICEM.API;
using System.Collections.Generic;

namespace OSICEM.Controller
{
    /// <summary>
    /// CoreEngine initializes all modules, injects dependencies, and runs the simulation loop.
    /// </summary>
    public class CoreEngine : MonoBehaviour
    {
        public UIManager uiManager;
        public LLMBridge llmBridge;
        
        private SAOMEngine saomEngine;
        private ScenarioController scenarioController;
        private List<AgentModel> students;

        private float currentHour = 8.0f; // Starts at 8:00 AM
        
        void Start()
        {
            InitializeEngine();
        }

        void InitializeEngine()
        {
            students = new List<AgentModel>();
            // Generate mock students
            students.Add(new AgentModel("student_A", "Taro", SchoolType.Elementary, 5, new L1_Hardware(), new L2_Motivation()));
            
            saomEngine = new SAOMEngine(students);
            
            scenarioController = gameObject.AddComponent<ScenarioController>();
            scenarioController.Initialize(students, saomEngine, llmBridge, new List<string> { "Be kind", "Listen" });
            
            if (uiManager != null)
            {
                uiManager.Initialize(students, scenarioController, llmBridge);
            }
        }

        void Update()
        {
            // Emulate time passing roughly 
            currentHour += Time.deltaTime * 0.1f; 
            
            // Periodic logical evaluation (can be staggered in coroutine)
            if (Time.frameCount % 300 == 0) // Roughly every 5 seconds
            {
                saomEngine.CalculateNetworkDynamics();
                saomEngine.ApplyChronobiology(currentHour);
                scenarioController.CheckNetworkForBullyingSymptoms();
                
                if (uiManager != null) uiManager.RefreshUI();
            }
        }
    }
}
