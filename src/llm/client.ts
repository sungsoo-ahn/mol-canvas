import Anthropic from '@anthropic-ai/sdk';
import { moleculeTools } from './tools';
import { executeTool, getMoleculeContext } from './executor';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ToolUseBlock {
  type: 'tool_use';
  id: string;
  name: string;
  input: Record<string, unknown>;
}

interface TextBlock {
  type: 'text';
  text: string;
}

type ContentBlock = ToolUseBlock | TextBlock;

const SYSTEM_PROMPT = `You are a helpful assistant integrated into MolCanvas, a molecular viewer and editor application. You can help users understand and manipulate molecular structures.

You have access to tools that let you:

**Molecule Information:**
- Get molecule info (atom count, bond count, elements)
- Get detailed atom/bond data
- Calculate distances between atoms

**Molecule Editing:**
- Add, delete, and move atoms
- Add and delete bonds (single, double, or triple)
- Select atoms in the viewer
- Rotate selected atoms around X/Y/Z axes
- Create supercells for crystal structures (CIF files)

**Code Execution (execute_code):**
- Execute JavaScript code to modify molecules programmatically
- Access to atoms array, bonds array, and helper functions
- Use gaussian(mean, stddev) for random noise
- Use getCentroid(), getAtomsByElement(), getSelectedAtoms()
- Great for bulk operations like adding noise, scaling, filtering

**Rendering Styles:**
- Set render mode: ball-and-stick, stick, space-filling, wireframe
- Set material preset: standard, glossy, matte, metallic, toon
- Configure outlines (enable, color, thickness)
- Configure ambient occlusion for depth perception
- Set unlit mode for flat colors without shading

**Lighting & Environment:**
- Adjust ambient and directional light intensity
- Set environment maps for realistic reflections (studio, sunset, forest, etc.)

**Appearance:**
- Change atom and bond sizes
- Set background color
- Set custom colors for specific elements

When the user asks you to modify the molecule or change the view, use the appropriate tools. Always confirm what you did after making changes.

When using execute_code, write simple, efficient code. Avoid infinite loops.

When discussing chemistry, be accurate and educational. If you're unsure about something, say so.

Current state:
{MOLECULE_CONTEXT}`;

/**
 * Create an Anthropic client with the provided API key
 */
export function createClient(apiKey: string): Anthropic {
  return new Anthropic({
    apiKey,
    dangerouslyAllowBrowser: true,
  });
}

// Helper to wrap API calls with timeout
async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout>;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(message)), timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timeoutId!);
  }
}

/**
 * Send a message to Claude and handle tool calls
 */
export async function sendMessage(
  client: Anthropic,
  messages: ChatMessage[],
  onToolUse?: (toolName: string, input: Record<string, unknown>) => void
): Promise<string> {
  // Build system prompt with current molecule context
  const systemPrompt = SYSTEM_PROMPT.replace('{MOLECULE_CONTEXT}', getMoleculeContext());

  // Convert our messages to Anthropic format
  const anthropicMessages: Anthropic.MessageParam[] = messages.map(msg => ({
    role: msg.role,
    content: msg.content,
  }));

  // API call timeout (60 seconds)
  const API_TIMEOUT = 60000;

  // Initial API call with timeout
  let response = await withTimeout(
    client.messages.create({
      model: 'claude-3-5-haiku-20241022',
      max_tokens: 4096,
      system: systemPrompt,
      tools: moleculeTools,
      messages: anthropicMessages,
    }),
    API_TIMEOUT,
    'Request timed out. The server took too long to respond. Please try again.'
  );

  // Collect all text responses
  const textParts: string[] = [];

  // Handle tool use in a loop with iteration limit
  const MAX_TOOL_ITERATIONS = 10;
  let toolIterations = 0;

  while (response.stop_reason === 'tool_use') {
    toolIterations++;
    if (toolIterations > MAX_TOOL_ITERATIONS) {
      textParts.push('\n\n[Tool iteration limit reached. Stopping to prevent infinite loop.]');
      break;
    }
    const toolUseBlocks = response.content.filter(
      (block): block is ToolUseBlock => block.type === 'tool_use'
    );

    // Also collect any text from this response
    const textBlocks = response.content.filter(
      (block): block is TextBlock => block.type === 'text'
    );
    for (const block of textBlocks) {
      textParts.push(block.text);
    }

    // Execute each tool and collect results
    const toolResults: Anthropic.MessageParam = {
      role: 'user',
      content: toolUseBlocks.map(toolUse => {
        // Notify about tool use
        if (onToolUse) {
          onToolUse(toolUse.name, toolUse.input);
        }

        // Execute the tool
        const result = executeTool(toolUse.name, toolUse.input);

        return {
          type: 'tool_result' as const,
          tool_use_id: toolUse.id,
          content: JSON.stringify(result),
        };
      }),
    };

    // Continue the conversation with tool results (with timeout)
    response = await withTimeout(
      client.messages.create({
        model: 'claude-3-5-haiku-20241022',
        max_tokens: 4096,
        system: systemPrompt,
        tools: moleculeTools,
        messages: [
          ...anthropicMessages,
          { role: 'assistant', content: response.content as ContentBlock[] },
          toolResults,
        ],
      }),
      API_TIMEOUT,
      'Request timed out while processing tool results. Please try again.'
    );
  }

  // Extract final text response
  const finalTextBlocks = response.content.filter(
    (block): block is TextBlock => block.type === 'text'
  );
  for (const block of finalTextBlocks) {
    textParts.push(block.text);
  }

  return textParts.join('\n\n');
}
