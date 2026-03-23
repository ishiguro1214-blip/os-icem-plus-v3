/**
 * Represents a deterministic state change to be applied to the game engine
 */
export interface StateDelta {
  /** ID of the target entity (e.g., 'student_01', 'environment', 'teacher') */
  target_id: string;
  /** The specific state parameter to update (e.g., 'engagement', 'stress', 'resilience', 'peer_affinity') */
  parameter: string;
  /** The numerical change to apply (positive or negative) */
  delta_value: number;
  /** Brief explanation of why this specific parameter changed */
  reason: string;
}

/**
 * Strict LLM output format enforcing Decoupled MVC architecture
 */
export interface LLMResponsePayload {
  /** Evaluation of the teacher's action based on ABA/psychology */
  reasoning_trace: string;
  /** Verbal/non-verbal response of the student or classroom atmosphere */
  dialogue_response: string;
  /** Deterministic list of parameter updates to apply */
  state_deltas: StateDelta[];
}

/**
 * Configuration for the LLM Bridge engine
 */
export interface LLMEngineConfig {
  /**
   * Defines whether to use local LLM (Ollama) or Cloud LLM (Gemini API)
   */
  mode: 'local' | 'cloud';
  /**
   * Gemini API Key (inputted from UI)
   */
  geminiApiKey?: string;
  /**
   * Local LLM endpoint URL (e.g., http://localhost:11434/api/generate)
   */
  localEndpoint?: string;
  /**
   * The model name to use (e.g., 'gemini-2.5-flash', 'llama3')
   */
  modelName: string;
}
