import { StudentAgent } from '../model/StudentAgent';
import { SAOMEngine } from '../model/SAOMEngine';
import { LLMBridge } from '../llm/LLMBridge';
import { LLMResponsePayload, StateDelta } from '../llm/types';

export type BullyingState = 'normal' | 'symptom_detected' | 'concealment_mode' | 'recovering';

export class SimulationController {
  private students: StudentAgent[];
  private saomEngine: SAOMEngine;
  private llmBridge: LLMBridge;
  private classRules: string[];

  // State Machine for bullying/classroom dynamics
  public currentBullyingState: BullyingState = 'normal';
  
  // Track accumulated teacher fatigue (burnout)
  public teacherFatigue: number = 0.0;

  constructor(students: StudentAgent[], saomEngine: SAOMEngine, llmBridge: LLMBridge, rules: string[]) {
    this.students = students;
    this.saomEngine = saomEngine;
    this.llmBridge = llmBridge;
    this.classRules = rules;
  }

  /**
   * Evaluates the teacher's action using the LLM. Checks for specific, positive
   * small goals based on ABA and class rules.
   */
  public async handleTeacherIntervention(actionText: string): Promise<LLMResponsePayload> {
    // Construct relevant system prompt with ABA guidelines and Current Rules
    const systemPrompt = `
You are the simulation evaluator. Assess the teacher's action based on ABA (Applied Behavior Analysis).
Criteria:
1. Is the action specific?
2. Is it phrased positively (e.g., "Do X" instead of "Don't do Y")?
3. Does it include a quantified/small goal?
4. Does it align with class rules: ${this.classRules.join(', ')}?

If it's a blaming or non-specific approach, increase stress and decrease resilience/engagement.
If it's an empathetic, brief, future-oriented meeting (SCm), increase security.
    `.trim();

    // Serialize partial state to reduce context window
    const stateSnippet = JSON.stringify({
      bullyingState: this.currentBullyingState,
      teacherFatigue: this.teacherFatigue,
      students: this.students.map(s => ({
        id: s.id, stress: s.l2.stress, selfEfficacy: s.l2.selfEfficacy,
      }))
    });

    // Get strictly formatted Deltas from LLM
    const response = await this.llmBridge.generateStateDeltas(systemPrompt, actionText, stateSnippet);

    // Apply the deltas returned by the model
    this.applyStateDeltas(response.state_deltas);

    // After applying, update state machine based on teacher's approach
    this.updateBullyingStateMachine(actionText);

    return response;
  }

  /**
   * Applies the LLM-generated deterministic state deltas directly to the Student Agents.
   */
  private applyStateDeltas(deltas: StateDelta[]) {
    deltas.forEach(delta => {
      if (delta.target_id === 'teacher') {
         if (delta.parameter === 'fatigue') this.teacherFatigue += delta.delta_value;
         return;
      }

      const student = this.students.find(s => s.id === delta.target_id);
      if (student) {
        switch(delta.parameter) {
          case 'selfEfficacy':
            student.updateSelfEfficacy(delta.delta_value);
            break;
          case 'stress':
            student.l2.stress = Math.max(0, Math.min(1.0, student.l2.stress + delta.delta_value));
            break;
          case 'engagement_behavioral':
            student.l3_l4.engagement.behavioral = Math.max(0, Math.min(1.0, student.l3_l4.engagement.behavioral + delta.delta_value));
            break;
          // Extend other parameters as needed...
        }
      }
    });
  }

  /**
   * Check SAOM network for structural signs of bullying (Isolation and Factions)
   */
  public checkNetworkForBullyingSymptoms(): void {
    if (this.currentBullyingState === 'normal') {
      let isIsolating = false;
      let hasFaction = false;

      // Simplistic check for demonstration
      for (const student of this.students) {
         let negativeEdges = 0;
         let positiveEdges = 0;
         
         student.l5_socialTies.forEach(weight => {
            if (weight < -0.5) negativeEdges++;
            if (weight > 0.5) positiveEdges++;
         });

         // Isolation: High negative incoming/outgoing and zero strong positive
         if (negativeEdges > 3 && positiveEdges === 0) {
            isIsolating = true;
         }
         // Faction definition (transitive clustering highly dense)
         if (positiveEdges > 5 && negativeEdges > 2) {
            hasFaction = true;
         }
      }

      if (isIsolating && hasFaction) {
        this.currentBullyingState = 'symptom_detected';
        console.warn('⚠️ [SAOM] Bullying symptoms detected: Isolation and Factions present.');
      }
    }
  }

  /**
   * Brief SCm State Machine: normal -> symptom -> (concealment | recovering) -> normal
   */
  private updateBullyingStateMachine(actionText: string): void {
    if (this.currentBullyingState === 'symptom_detected') {
      // Extremely simplified heuristic for demonstration.
      // In a real flow, the LLM reasoning payload could emit a specific "approach_type" enum.
      const isBlaming = actionText.includes('怒る') || actionText.includes('誰がやった') || actionText.includes('反省しなさい');
      const isSCm = actionText.includes('どうしたらいいか') || actionText.includes('約束') || actionText.includes('未来');

      if (isBlaming) {
        this.currentBullyingState = 'concealment_mode';
        console.log('🔄 State Transition: symptom_detected => concealment_mode (生徒が隠蔽を始めました)');
        // In concealment mode, overt negative markers disappear but stress spikes
        this.students.forEach(s => s.l2.stress += 0.2);
      } else if (isSCm) {
         this.currentBullyingState = 'recovering';
         console.log('🔄 State Transition: symptom_detected => recovering (関係性が健全化に向かっています)');
      }
    } else if (this.currentBullyingState === 'recovering') {
       // After some ticks or further positive reinforcement, return to normal
       this.currentBullyingState = 'normal';
    }
  }
}
