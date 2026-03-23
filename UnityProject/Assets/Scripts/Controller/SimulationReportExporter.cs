using UnityEngine;
using System.IO;
using System.Text;
using System.Collections.Generic;
using OSICEM.Model;

namespace OSICEM.Controller
{
    public class SimulationReportExporter
    {
        public static void ExportReport(
            List<AgentModel> initialStudents, 
            List<AgentModel> finalStudents, 
            List<InterventionLog> actionLogs, 
            string filename = "SimulationReport.txt")
        {
            try
            {
                string path = Path.Combine(Application.persistentDataPath, filename);
                StringBuilder sb = new StringBuilder();

                sb.AppendLine("==================================================");
                sb.AppendLine(" OS-ICEM+ 仮想学級シミュレーター 因果推論デブリーフィングレポート ");
                sb.AppendLine($" 出力日時: {System.DateTime.Now}");
                sb.AppendLine("==================================================\n");

                sb.AppendLine("【1. 全体気候の変化（初期 vs 最終）】");
                float initStress = 0, finalStress = 0;
                float initSelfEff = 0, finalSelfEff = 0;

                for (int i = 0; i < initialStudents.Count; i++)
                {
                    initStress += initialStudents[i].l2.stress;
                    initSelfEff += initialStudents[i].l2.selfEfficacy;
                    finalStress += finalStudents[i].l2.stress;
                    finalSelfEff += finalStudents[i].l2.selfEfficacy;
                }

                int count = Mathf.Max(1, initialStudents.Count);
                sb.AppendLine($"平均ストレス量:   {(initStress/count):P1} -> {(finalStress/count):P1}");
                sb.AppendLine($"平均自己効力感:   {(initSelfEff/count):P1} -> {(finalSelfEff/count):P1}\n");

                sb.AppendLine("【2. 介入の時系列ログと因果推論】");
                foreach (var log in actionLogs)
                {
                    sb.AppendLine($"[{log.timestamp}] アクション: {log.teacherAction}");
                    sb.AppendLine($"  => 【AI評価・内部推論】: {log.reasoningTrace}");
                    sb.AppendLine($"  => 【状態変化(Deltas)】: {log.deltaSummary}\n");
                }

                sb.AppendLine("【3. サマリーと振り返り】");
                if (finalStress > initStress)
                {
                    sb.AppendLine("⚠️ 最終的なクラスのストレスレベルが悪化しています。");
                    sb.AppendLine("独自の学級ルールと相反する言葉かけや、非難的（犯行究明）アプローチが多用されなかったか、ログのAI推論を確認してください。");
                }
                else
                {
                    sb.AppendLine("✅ クラス全体の心理的安全性・自己効力感が向上（または維持）されています。解決志向の介入が有効に機能したと考えられます。");
                }

                File.WriteAllText(path, sb.ToString(), Encoding.UTF8);
                Debug.Log($"[Report] 因果推論レポートを出力しました: {path}");
            }
            catch (System.Exception e)
            {
                Debug.LogError($"[Report] レポート出力に失敗しました: {e.Message}");
            }
        }
    }
}
