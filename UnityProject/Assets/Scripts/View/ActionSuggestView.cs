using UnityEngine;
using UnityEngine.UI;
using OSICEM.Controller;

namespace OSICEM.View
{
    public class ActionSuggestView : MonoBehaviour
    {
        private ScenarioController controller;

        public InputField customInputText;
        public Button executeButton;

        public void Initialize(ScenarioController controller)
        {
            this.controller = controller;
            if (executeButton != null)
            {
                executeButton.onClick.AddListener(OnExecuteAction);
            }
        }

        private async void OnExecuteAction()
        {
            string actTxt = customInputText != null ? customInputText.text : "";
            if (string.IsNullOrEmpty(actTxt)) return;

            // Optional: Block UI here
            var payload = await controller.HandleTeacherIntervention(actTxt);

            if (payload != null)
            {
                Debug.Log($"[ActionSuggestView] Applied Deltas: {payload.state_deltas.Count}");
                // UI will be refreshed by CoreEngine tick, or manually here
            }
        }

        public void OnHoverOption(string optionType)
        {
            // Trigger preview effects in MainView or StatusLogView
            Debug.Log($"Hover previewing: {optionType}");
        }
    }
}
