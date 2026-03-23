using UnityEngine;
using UnityEngine.UI;
using System.Collections.Generic;
using OSICEM.Model;
using OSICEM.Controller;
using OSICEM.API;

namespace OSICEM.View
{
    /// <summary>
    /// UIManager delegates UI responsibilities to the 4 main sub-views.
    /// Acts as the Facade to the presentation layer in MVC.
    /// </summary>
    public class UIManager : MonoBehaviour
    {
        public MainView mainView;
        public StatusLogView statusLogView;
        public ActionSuggestView actionSuggestView;
        public SettingsView settingsView;

        public void Initialize(List<AgentModel> students, ScenarioController controller, LLMBridge bridge)
        {
            if (mainView != null) mainView.Initialize(students);
            if (statusLogView != null) statusLogView.Initialize(students);
            if (actionSuggestView != null) actionSuggestView.Initialize(controller);
            if (settingsView != null) settingsView.Initialize(bridge);
        }

        public void RefreshUI()
        {
            if (mainView != null) mainView.Refresh();
            if (statusLogView != null) statusLogView.Refresh();
        }
    }
}
