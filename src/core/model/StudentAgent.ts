/**
 * Represents the 5 levels (L1~L5) of a student based on OS-ICEM+ model.
 */

export type SchoolType = 'kindergarten' | 'elementary' | 'junior_high';

export interface L1_Hardware {
  sesLevel: number; // Socioeconomic Status (0.0 to 1.0)
  familyStructure: 'two_parents' | 'single_parent' | 'other';
  sensorySensitivity: number; // 0.0 to 1.0
  baseSleepDuration: number; // Average sleep hours
}

export interface L2_Motivation {
  stress: number; // 0.0 to 1.0
  resilience: number; // Resistance to stress and ability to bounce back (0.0 to 1.0)
  selfEfficacy: number; // Belief in own capabilities (0.0 to 1.0)
  maslowFulfillment: number; // Needs fulfillment level
}

export interface L3_L4_Learning {
  abaReinforcementHistory: {
    positiveReinforcement: number; // Accumulation of praises
    negativeReinforcement: number; // Avoidance learning
    punishmentAccumulation: number; // Trauma/scolding history
  };
  engagement: {
    behavioral: number;
    emotional: number;
    cognitive: number;
    agentic: number;
  };
}

export class StudentAgent {
  public id: string;
  public name: string;
  public schoolType: SchoolType;
  public grade: number;

  public l1: L1_Hardware;
  public l2: L2_Motivation;
  public l3_l4: L3_L4_Learning;

  // L5 Relation Network (Target ID -> Edge Weight -1.0 to 1.0)
  // Kept here for easy local access, but globally managed by SAOMEngine
  public l5_socialTies: Map<string, number>;

  // Differential equation parameters
  private readonly SELF_EFFICACY_DECAY_RATE = 0.05; // Base natural decay step

  constructor(
    id: string,
    name: string,
    schoolType: SchoolType,
    grade: number,
    l1: L1_Hardware,
    l2: L2_Motivation,
    l3_l4: L3_L4_Learning
  ) {
    this.id = id;
    this.name = name;
    this.schoolType = schoolType;
    this.grade = grade;
    this.l1 = l1;
    this.l2 = l2;
    this.l3_l4 = l3_l4;
    this.l5_socialTies = new Map();
  }

  /**
   * Updates self-efficacy utilizing a differential equation model.
   * Model: dS/dt = ResilienceCoef * Impact - DecayCoef * (S_current - S_base)
   * We approximate this discretely per simulation tick.
   * 
   * @param externalImpact The external stimulus (e.g., specific teacher praise or criticism). Positive or negative (-1.0 to 1.0).
   */
  public updateSelfEfficacy(externalImpact: number): void {
    const s_current = this.l2.selfEfficacy;
    const baseLine = 0.5; // Theoretical median baseline

    // In a school context, resilience mitigates negative impact, and amplifies ability to absorb positive.
    const effectiveImpact = externalImpact > 0 
      ? externalImpact * (0.5 + this.l2.resilience / 2) 
      : externalImpact * (1.5 - this.l2.resilience); // High resilience = less negative hit

    // Decay pulls the state back to baseline over time
    const decay = this.SELF_EFFICACY_DECAY_RATE * (s_current - baseLine);

    // Discrete update: S_{t+1} = S_t + dS
    const dS = effectiveImpact - decay;
    
    let nextS = s_current + dS;

    // Clamp between 0.0 and 1.0
    nextS = Math.max(0.0, Math.min(1.0, nextS));
    
    this.l2.selfEfficacy = nextS;
  }

  /**
   * Updates engagement metrics using ABA history parameters.
   */
  public updateEngagement(praise: boolean, magnitude: number = 0.1): void {
    if (praise) {
      this.l3_l4.abaReinforcementHistory.positiveReinforcement += magnitude;
      // Behavioral engagement goes up with positive reinforcement
      this.l3_l4.engagement.behavioral = Math.min(1.0, this.l3_l4.engagement.behavioral + magnitude * 0.5);
    } else {
      this.l3_l4.abaReinforcementHistory.punishmentAccumulation += magnitude;
      // Emotional engagement drops with punishment
      this.l3_l4.engagement.emotional = Math.max(0.0, this.l3_l4.engagement.emotional - magnitude);
    }
  }
}
