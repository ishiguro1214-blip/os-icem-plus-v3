using UnityEngine;
using System.Collections.Generic;
using OSICEM.Model;

namespace OSICEM.View
{
    public class MainView : MonoBehaviour
    {
        private List<AgentModel> students;
        
        public GameObject studentPrefab; // Drag and drop prefab
        public Transform classroomMapContainer;

        public void Initialize(List<AgentModel> students)
        {
            this.students = students;
            DrawClassroom();
        }

        public void Refresh()
        {
            DrawSociogram();
            UpdateStudentAvatars();
        }

        private void DrawClassroom()
        {
            // Logic to instantiate student avatars and arrange them on UI
            // Assuming initial positions are set here:
            foreach(var s in students)
            {
                s.mapPosition = new Vector2(Random.Range(0, 100), Random.Range(0, 100)); // Default grid pos
            }
            Debug.Log("[MainView] Classroom maps initialized.");
        }

        // Called by Draggable UI component (Event System) on drop
        public void OnStudentDragged(string studentId, Vector2 newUIPosition)
        {
            var student = students.Find(s => s.id == studentId);
            if (student != null)
            {
                student.mapPosition = newUIPosition;
                Debug.Log($"[MainView] {student.agentName} moved to {newUIPosition}. Proximity SAOM will recalculate on next tick.");
                // Optionally mark dirty so SAOMEngine recalculates sooner
            }
        }

        private void DrawSociogram()
        {
            // Logic using LineRenderer or UI Vectors to draw affinity/hostility edges from L5 network
        }

        private void UpdateStudentAvatars()
        {
            // Toggle fatigue/sleepiness warnings or stress indicators
        }
    }
}
