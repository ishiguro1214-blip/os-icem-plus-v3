using UnityEngine;
using UnityEngine.UI;
using OSICEM.Controller;

namespace OSICEM.View
{
    public class ClassSetupView : MonoBehaviour
    {
        public InputField teacherNameInput;
        public InputField classGoalInput;
        public InputField classRulesInput; // Comma separated
        public Dropdown regionDropdown; // High SES, Diverse, Low SES
        public Dropdown schoolTypeDropdown; // Kindergarten, Elementary, Junior High

        public Button generateClassButton;
        public Text statusText;

        private SupportModules supportModules;
        private CoreEngine coreEngine;

        public void Initialize(SupportModules support, CoreEngine engine)
        {
            this.supportModules = support;
            this.coreEngine = engine;

            if (generateClassButton != null)
                generateClassButton.onClick.AddListener(OnGenerateClicked);
        }

        private async void OnGenerateClicked()
        {
            if (statusText) statusText.text = "Generating Annual Plan and Trouble Predictions...";
            
            string goal = classGoalInput ? classGoalInput.text : "思いやりのあるクラス";
            string rules = classRulesInput ? classRulesInput.text : "挨拶をする,時間を守る";
            string type = schoolTypeDropdown ? schoolTypeDropdown.options[schoolTypeDropdown.value].text : "Elementary";
            string region = regionDropdown ? regionDropdown.options[regionDropdown.value].text : "Average";

            // Trigger AI to generate annual plan and trouble predictions
            var plan = await supportModules.GenerateAnnualPlan(type, goal, region, rules);
            
            if (plan != null && plan.Length > 0)
            {
                if (statusText) statusText.text = "Generation Complete! Classes initialized.";
                Debug.Log($"Generated {plan.Length} months format.");
                // Inform CoreEngine to start simulation
            }
            else
            {
                if (statusText) statusText.text = "Failed to generate class data. Check LLM config.";
            }
        }
    }
}
