import { LLMEngineConfig, LLMResponsePayload } from './types';
import schemaData from './Schema.json';

/**
 * LLMBridge: Abstract communication layer to decouple Game Engine (Frontend) from LLMs (Backend).
 * Handles switching between Local LLM (sensitive data) and Cloud LLM (Gemini API for speed).
 * Enforces JSON Schema structured output responses.
 */
export class LLMBridge {
  private config: LLMEngineConfig;

  constructor(initialConfig: LLMEngineConfig) {
    this.config = initialConfig;
  }

  /**
   * Dynamically update configuration from the UI
   */
  public updateConfig(newConfig: Partial<LLMEngineConfig>): void {
    this.config = { ...this.config, ...newConfig };
    console.log(`[LLMBridge] Configuration updated. Mode: ${this.config.mode}, Model: ${this.config.modelName}`);
  }

  /**
   * Get the current configuration for UI binding
   */
  public getConfig(): LLMEngineConfig {
    return this.config;
  }

  /**
   * Sends a prompt and current game state to the selected LLM and returns the deterministic state deltas.
   * @param systemPrompt The 2-layer RAG context, active principles, and behavior instructions.
   * @param userAction The specific input/action from the teacher.
   * @param currentStateJson Serialized snapshot of the relevant game state to inform the model.
   * @returns Ensurely parsed LLMResponsePayload
   */
  public async generateStateDeltas(
    systemPrompt: string,
    userAction: string,
    currentStateJson: string
  ): Promise<LLMResponsePayload> {
    const fullPrompt = `
System Knowledge:
${systemPrompt}

Current Classroom State:
${currentStateJson}

Teacher Action:
${userAction}

Output MUST strictly follow this JSON schema. Do not include markdown formatting like \`\`\`json:
${JSON.stringify(schemaData, null, 2)}
    `.trim();

    try {
      let rawJsonContent = '';

      if (this.config.mode === 'cloud') {
        rawJsonContent = await this.callGeminiAPI(fullPrompt);
      } else {
        rawJsonContent = await this.callLocalLLM(fullPrompt);
      }

      // Clean markdown formatting if present
      rawJsonContent = rawJsonContent.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

      const parsedPayload = JSON.parse(rawJsonContent) as LLMResponsePayload;
      
      this.validatePayload(parsedPayload);

      return parsedPayload;
    } catch (error) {
      console.error('[LLMBridge] Generation Error:', error);
      throw new Error('Failed to generate valid state deltas from LLM.');
    }
  }

  /**
   * Call Google Gemini API
   */
  private async callGeminiAPI(prompt: string): Promise<string> {
    if (!this.config.geminiApiKey) {
      throw new Error('Gemini API key is not configured.');
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.config.modelName}:generateContent?key=${this.config.geminiApiKey}`;
    
    // Utilizing response_mime_type to force JSON if model supports it (Gemini 1.5 Pro/Flash and 2.5 Flash)
    const payload = {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        response_mime_type: "application/json",
      }
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Gemini API Error: ${response.status} - ${errorData}`);
    }

    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
  }

  /**
   * Call Local LLM (e.g., Ollama)
   */
  private async callLocalLLM(prompt: string): Promise<string> {
    const endpoint = this.config.localEndpoint || 'http://localhost:11434/api/generate';

    const payload = {
      model: this.config.modelName || 'llama3',
      prompt: prompt,
      stream: false,
      format: 'json' // Instructs Ollama to output JSON
    };

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`Local LLM Error: ${response.status}`);
    }

    const data = await response.json();
    return data.response;
  }

  /**
   * Basic runtime validation to ensure required fields exist in the parsed payload
   */
  private validatePayload(payload: LLMResponsePayload): void {
    if (typeof payload.reasoning_trace !== 'string') throw new Error('Missing reasoning_trace string');
    if (typeof payload.dialogue_response !== 'string') throw new Error('Missing dialogue_response string');
    if (!Array.isArray(payload.state_deltas)) throw new Error('Missing state_deltas array');
    
    for (const delta of payload.state_deltas) {
      if (!delta.target_id) throw new Error('state_delta missing target_id');
      if (!delta.parameter) throw new Error('state_delta missing parameter');
      if (typeof delta.delta_value !== 'number') throw new Error('state_delta missing delta_value number');
      if (!delta.reason) throw new Error('state_delta missing reason');
    }
  }
}
