import { StudentAgent } from './StudentAgent';

export interface SAOMEdge {
  from: string;
  to: string;
  weight: number; // -1.0 (enemy) to 1.0 (best friend)
}

/**
 * Stochastic Actor-Oriented Model Engine.
 * Manages the dynamic interpersonal networks (L5) and chronobiological effects.
 */
export class SAOMEngine {
  private students: Map<string, StudentAgent>;
  private edges: SAOMEdge[];

  // Constants for SAOM mechanics
  private readonly RECIPROCITY_RATE = 0.1;
  private readonly TRANSITIVITY_RATE = 0.05;
  private readonly HOMOPHILY_RATE = 0.02;
  private readonly CONTAGION_RATE = 0.08;

  constructor(students: StudentAgent[]) {
    this.students = new Map(students.map(s => [s.id, s]));
    this.edges = [];
  }

  public addEdge(fromId: string, toId: string, weight: number): void {
    this.edges.push({ from: fromId, to: toId, weight });
    const fromStudent = this.students.get(fromId);
    if (fromStudent) {
      fromStudent.l5_socialTies.set(toId, weight);
    }
  }

  /**
   * Retrieves current network edge weight
   */
  public getEdgeWeight(fromId: string, toId: string): number {
    const student = this.students.get(fromId);
    return student?.l5_socialTies.get(toId) || 0;
  }

  /**
   * Tick function to be called periodically (e.g., every simulated hour or day).
   * Updates network topology based on SAOM principles.
   */
  public calculateNetworkDynamics(): void {
    const newEdges = [...this.edges];

    for (let i = 0; i < newEdges.length; i++) {
      const edge = newEdges[i];

      // 1. Reciprocity (互恵性)
      // If A likes B, B's feeling towards A moves closer to A's feeling.
      const reciprocalEdge = this.edges.find(e => e.from === edge.to && e.to === edge.from);
      if (reciprocalEdge) {
        // Pull reciprocal feeling up/down slightly
        if (edge.weight > 0 && reciprocalEdge.weight < edge.weight) {
           reciprocalEdge.weight += this.RECIPROCITY_RATE;
        }
      }

      // 2. Transitive Closure (推移的閉鎖 - 派閥形成)
      // If A -> B and B -> C, then A -> C strengthens.
      const bToEdges = this.edges.filter(e => e.from === edge.to);
      for (const bToC of bToEdges) {
        if (bToC.to === edge.from) continue; // Skip circular
        
        let aToC = newEdges.find(e => e.from === edge.from && e.to === bToC.to);
        const transitivityDelta = edge.weight * bToC.weight * this.TRANSITIVITY_RATE;

        if (aToC) {
          aToC.weight = Math.max(-1.0, Math.min(1.0, aToC.weight + transitivityDelta));
        } else if (transitivityDelta > 0.1) {
          // Form a new tie if transitivity pressure is high enough
          this.addEdge(edge.from, bToC.to, transitivityDelta);
        }
      }

      // 3. Homophily (同類選好)
      // Nodes with similar traits are more likely to grow affinity
      const studentA = this.students.get(edge.from);
      const studentB = this.students.get(edge.to);
      if (studentA && studentB) {
        // Example threshold: if SES is very similar, they bond more easily over time
        const sesDiff = Math.abs(studentA.l1.sesLevel - studentB.l1.sesLevel);
        if (sesDiff < 0.2) {
          edge.weight = Math.min(1.0, edge.weight + this.HOMOPHILY_RATE);
        }
      }
    }

    // 4. Contagion (社会的伝染)
    // Stress spreads through strong positive edges
    for (const edge of this.edges) {
      if (edge.weight > 0.5) {
        const studentA = this.students.get(edge.from);
        const studentB = this.students.get(edge.to);
        
        if (studentA && studentB) {
          // If A is highly stressed, B gets stressed
          if(studentA.l2.stress > studentB.l2.stress + 0.2) {
             studentB.l2.stress += (studentA.l2.stress - studentB.l2.stress) * this.CONTAGION_RATE;
          }
        }
      }
    }
  }

  /**
   * Calculates the chrono-biological modifier based on the time of day.
   * Modifies sleepiness/fatigue. Employs a biphasic circadian model (sine wave).
   * @param currentHour 24-hour float (e.g., 14.5 for 14:30)
   */
  public applyChronobiology(currentHour: number): void {
    // Basic human circadian rhythm: dip around 14:00, peak alertness around 10:00.
    for (const student of this.students.values()) {
      // Base sleep deficit
      const sleepDeficit = Math.max(0, 8 - student.l1.baseSleepDuration); 

      // Sine wave modeling alertness. Peak at 10 (Hour 10 = +1), Trough at 14 (Hour 14 = -1)
      const circadianShift = Math.sin((currentHour - 10) * (Math.PI / 4)); // very rough approximation
      
      // Calculate active fatigue: sleep deficit amplifies the circadian dip.
      let currentSleepiness = sleepDeficit * 0.1;

      if (circadianShift > 0) {
        // It's the afternoon dip or night
        currentSleepiness += circadianShift * 0.2 * (1 + student.l1.sensorySensitivity);
      }

      // Decreases cognitive engagement temporarily
      student.l3_l4.engagement.cognitive = Math.max(0.0, student.l3_l4.engagement.cognitive - currentSleepiness);
    }
  }
}
