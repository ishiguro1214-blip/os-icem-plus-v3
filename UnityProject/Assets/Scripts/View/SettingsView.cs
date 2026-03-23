using UnityEngine;
using UnityEngine.UI;
using OSICEM.API;

namespace OSICEM.View
{
    public class SettingsView : MonoBehaviour
    {
        private LLMBridge llmBridge;

        public InputField geminiApiInput;
        public InputField localEndpointInput;
        public Dropdown modeDropdown; // 0 = cloud, 1 = local
        public Button saveButton;

        public void Initialize(LLMBridge bridge)
        {
            llmBridge = bridge;
            
            if (saveButton != null)
            {
                saveButton.onClick.AddListener(SaveConfiguration);
            }
        }

        private void SaveConfiguration()
        {
            var config = llmBridge.config;
            if (modeDropdown != null) config.mode = modeDropdown.value == 0 ? "cloud" : "local";
            if (geminiApiInput != null) config.geminiApiKey = geminiApiInput.text;
            if (localEndpointInput != null) config.localEndpoint = localEndpointInput.text;

            llmBridge.UpdateConfig(config);
            Debug.Log("[SettingsView] Configuration updated.");
        }
    }
}
