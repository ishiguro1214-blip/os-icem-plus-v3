import { LLMEngineConfig } from '../llm/types';

export type AIPersonaRole = 
  | 'principal' 
  | 'vice_principal' 
  | 'veteran_teacher' 
  | 'colleague' 
  | 'school_nurse' 
  | 'school_counselor';

export interface AnnualPlan {
  month: number; // 4 to 12, 1 to 3
  focusArea: string;
  recommendedSST_SGE: string;
}

export class SupportModules {
  private config: LLMEngineConfig;
  private readonly BURNOUT_THRESHOLD = 0.7; // 70% fatigue triggers penalty

  constructor(config: LLMEngineConfig) {
    this.config = config;
  }

  /**
   * Helper to perform raw text generation calls to configured LLM
   */
  private async askLLM(prompt: string): Promise<string> {
    if (this.config.mode === 'cloud') {
      if (!this.config.geminiApiKey) throw new Error('Missing Gemini API Key');
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.config.modelName}:generateContent?key=${this.config.geminiApiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      });
      const data = await res.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else {
      const endpoint = this.config.localEndpoint || 'http://localhost:11434/api/generate';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: this.config.modelName, prompt, stream: false })
      });
      const data = await res.json();
      return data.response || '';
    }
  }

  /**
   * 1. AI Persona Consultation Module
   * @param role The selected persona
   * @param userQuery The teacher's problem or question
   * @param teacherFatigue Current simulation fatigue level (0.0 to 1.0)
   */
  public async consultAIPersona(role: AIPersonaRole, userQuery: string, teacherFatigue: number): Promise<string> {
    const rolePrompts: Record<AIPersonaRole, string> = {
      principal: 'あなたは学校長です。法的・組織的な観点から、大局的で威厳と温かみのある助言を行ってください。',
      vice_principal: 'あなたは教頭です。実務的で、保護者対応や危機管理の観点から具体的な手順をアドバイスしてください。',
      veteran_teacher: 'あなたは学年主任のベテラン教員です。長年の経験とカンに基づき、生徒指導の実践的で熱血なアドバイスをしてください。',
      colleague: 'あなたは同年代の同僚教員です。フラットな目線で共感しつつ、一緒に解決策を考えるスタンスで応答してください。',
      school_nurse: 'あなたは養護教諭です。生徒の心身の健康、睡眠状況、家庭環境などのハードウェアレベル(L1)に寄り添った医学的・心理的な助言を行ってください。',
      school_counselor: 'あなたはスクールカウンセラー(臨床心理士)です。認知行動療法や応用行動分析学の観点から、専門的かつ非言語的なメッセージの分析を含めて助言してください。'
    };

    let penaltyInstruction = '';
    // Burnout Penalty: If the teacher is too exhausted, the AI's advice might become harder to process,
    // overly generic, or it explicitly points out the teacher's exhaustion.
    if (teacherFatigue > this.BURNOUT_THRESHOLD) {
      penaltyInstruction = `
[システム制約: 視野狭窄ペナルティ]
現在、相談者（教員）の疲労度が閾値を超えておりバーンアウト寸前です。
回答は、問題解決の具体策よりも先に「先生自身の休息の必要性」を強く指摘し、
正常な判断力が失われている（視野が狭くなっている）ことに気付かせる内容を優先してください。`;
    }

    const prompt = `
役割設定: ${rolePrompts[role]}
${penaltyInstruction}

教員からの相談内容:
「${userQuery}」

あなたの回答を記述してください:
    `.trim();

    return this.askLLM(prompt);
  }

  /**
   * 2. Annual Plan Generation Module
   * Translates the class goal and student age into a specific SGE/SST roadmap.
   * @param schoolType e.g., 'kindergarten', 'elementary', 'junior_high'
   * @param classGoal The teacher's wishes (e.g., "思いやりのあるクラスにしたい")
   */
  public async generateAnnualPlan(schoolType: string, classGoal: string): Promise<AnnualPlan[]> {
    const prompt = `
あなたは教育心理学と構成的エンカウンター（SGE）、ソーシャルスキルトレーニング（SST）の専門家です。
以下の条件に基づいて、4月から翌年3月までの1年間の学級経営プラン（月ごとの重点課題と実施すべきSGE/SSTエクササイズ）を
JSONの配列形式で出力してください。

条件:
- 対象発達段階: ${schoolType} (タックマンモデルの形成期〜混乱期〜規範期への移行を考慮すること。ギャングエイジや思春期特有の課題も想定)
- 学級の目標（願い）: 「${classGoal}」

必ず以下のJSON配列フォーマットに厳密に従って出力してください。Markdownのバッククォートなどは含めないでください。
[
  {
    "month": 4,
    "focusArea": "形成期：他者を知る・安心感の醸成",
    "recommendedSST_SGE": "名前覚えゲーム、他己紹介"
  },
  ...
]
    `.trim();

    try {
      let rawJson = await this.askLLM(prompt);
      rawJson = rawJson.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      
      const parsed = JSON.parse(rawJson) as AnnualPlan[];
      return parsed;
    } catch (e) {
      console.error('Failed to parse annual plan JSON:', e);
      return [];
    }
  }
}
