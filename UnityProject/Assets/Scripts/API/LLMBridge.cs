using UnityEngine;
using UnityEngine.Networking;
using System.Threading.Tasks;
using System.Collections.Generic;
using System;

// Note: Requires Newtonsoft.Json or unity JsonUtility wrapper for actual parsing.
// Using standard serializable structures for JsonUtility as an example.

namespace OSICEM.API
{
    [Serializable]
    public class StateDelta
    {
        public string target_id;
        public string parameter;
        public float delta_value;
        public string reason;
    }

    [Serializable]
    public class LLMResponsePayload
    {
        public string reasoning_trace;
        public string dialogue_response;
        public List<StateDelta> state_deltas;
    }

    [Serializable]
    public class LLMEngineConfig
    {
        public string mode = "cloud";
        public string geminiApiKey;
        public string localEndpoint = "http://localhost:11434/api/generate";
        public string modelName = "gemini-2.5-flash";
    }

    public class LLMBridge : MonoBehaviour
    {
        public LLMEngineConfig config;

        public void UpdateConfig(LLMEngineConfig newConfig)
        {
            this.config = newConfig;
        }

        public async Task<LLMResponsePayload> GenerateStateDeltas(string systemPrompt, string userAction, string jsonState)
        {
            string fullPrompt = $"{systemPrompt}\n\nState:\n{jsonState}\n\nAction:\n{userAction}";
            
            string rawJson = "";
            if (config.mode == "cloud")
            {
                rawJson = await CallGeminiAPI(fullPrompt);
            }
            else
            {
                rawJson = await CallLocalLLM(fullPrompt);
            }

            // Cleanup markdown
            rawJson = rawJson.Replace("```json", "").Replace("```", "").Trim();
            
            // Unity's JsonUtility doesn't natively parse top level arrays well for dynamic schemas without a wrapper
            // Assuming the schema format maps cleanly:
            return JsonUtility.FromJson<LLMResponsePayload>(rawJson);
        }

        private async Task<string> CallGeminiAPI(string prompt)
        {
            string url = $"https://generativelanguage.googleapis.com/v1beta/models/{config.modelName}:generateContent?key={config.geminiApiKey}";
            
            string jsonBody = $"{{\"contents\":[{{\"parts\":[{{\"text\":\"{prompt.Replace("\"", "\\\"").Replace("\n", "\\n")}\"}}]}}]}}";
            
            using (UnityWebRequest www = new UnityWebRequest(url, "POST"))
            {
                byte[] bodyRaw = System.Text.Encoding.UTF8.GetBytes(jsonBody);
                www.uploadHandler = new UploadHandlerRaw(bodyRaw);
                www.downloadHandler = new DownloadHandlerBuffer();
                www.SetRequestHeader("Content-Type", "application/json");

                var operation = www.SendWebRequest();
                while (!operation.isDone) await Task.Yield();

                if (www.result != UnityWebRequest.Result.Success)
                {
                    Debug.LogError("Gemini API Error: " + www.error);
                    return "{}";
                }
                
                // Parsing out standard Gemini text response is needed here in full impl
                return www.downloadHandler.text; 
            }
        }

        private async Task<string> CallLocalLLM(string prompt)
        {
            // Similar fetch logic for Ollama POST
            await Task.Yield();
            return "{\"reasoning_trace\":\"...\", \"dialogue_response\":\"...\", \"state_deltas\":[]}";
        }
    }
}
