using UnityEngine;
using UnityEngine.Networking;
using System.Threading.Tasks;
using System.Collections.Generic;
using OSICEM.API;
using System;

namespace OSICEM.Controller
{
    public enum AIPersonaRole
    {
        Principal, VicePrincipal, VeteranTeacher, Colleague, SchoolNurse, SchoolCounselor
    }

    [Serializable]
    public class AnnualPlanItem
    {
        public int month;
        public string focusArea;
        public string recommendedSST_SGE;
    }

    // Helper wrapper for parsing JSON arrays
    public static class JsonHelper
    {
        public static T[] FromJson<T>(string json)
        {
            string newJson = "{ \"array\": " + json + "}";
            Wrapper<T> wrapper = JsonUtility.FromJson<Wrapper<T>>(newJson);
            return wrapper.array;
        }

        [Serializable]
        private class Wrapper<T>
        {
            public T[] array;
        }
    }

    public class SupportModules : MonoBehaviour
    {
        private LLMBridge llmBridge;
        private const float BURNOUT_THRESHOLD = 0.7f;

        public void Initialize(LLMBridge bridge)
        {
            this.llmBridge = bridge;
        }

        private async Task<string> AskLLM(string prompt)
        {
            // Re-using the logic from LLMBridge without state deltas logic
            string url = $"https://generativelanguage.googleapis.com/v1beta/models/{llmBridge.config.modelName}:generateContent?key={llmBridge.config.geminiApiKey}";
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
                    Debug.LogError("API Error: " + www.error);
                    return "";
                }
                return www.downloadHandler.text; // Note: In production, parse {"candidates":[{"content":{"parts":[{"text":"..."}]}}]}
            }
        }

        public async Task<string> ConsultAIPersona(AIPersonaRole role, string userQuery, float teacherFatigue)
        {
            string rolePrompt = role switch
            {
                AIPersonaRole.Principal => "あなたは学校長です。法的・組織的な観点から助言を行ってください。",
                AIPersonaRole.VeteranTeacher => "あなたはベテラン学年主任です。実践的で熱血なアドバイスをしてください。",
                AIPersonaRole.SchoolCounselor => "あなたはスクールカウンセラーです。ABAに基づく専門的な助言をしてください。",
                _ => "あなたは同僚です。共感的なアドバイスをしてください。"
            };

            string penalty = teacherFatigue > BURNOUT_THRESHOLD ? "\n[警告] 相談者はバーンアウト寸前です。問題解決より休息を促してください。" : "";
            
            string fullPrompt = $"役割: {rolePrompt}{penalty}\n\n相談内容: {userQuery}\n\n回答:";
            return await AskLLM(fullPrompt);
        }

        public async Task<AnnualPlanItem[]> GenerateAnnualPlan(string schoolType, string classGoal, string region, string rules)
        {
            string prompt = $@"
あなたはSST/SGEの専門家です。以下の設定に基づく1年間の学級経営プラン(SST/SGE)と、考えられるトラブル予測5選をJSONの配列で出力してください。
学校種: {schoolType}
地域属性: {region}
目標: {classGoal}
学級ルール: {rules}

フォーマット例:
[{{""month"":4, ""focusArea"":""形成期: 他者を知る"", ""recommendedSST_SGE"":""他己紹介""}}]
";
            try
            {
                string rawJson = await AskLLM(prompt);
                
                // Demo cleanup
                int startIndex = rawJson.IndexOf('[');
                int endIndex = rawJson.LastIndexOf(']');
                if (startIndex >= 0 && endIndex > startIndex)
                {
                    rawJson = rawJson.Substring(startIndex, endIndex - startIndex + 1);
                    return JsonHelper.FromJson<AnnualPlanItem>(rawJson);
                }
            }
            catch (Exception e)
            {
                Debug.LogError("Failed to parse Annual Plan JSON: " + e.Message);
            }
            return new AnnualPlanItem[0];
        }
    }
}
