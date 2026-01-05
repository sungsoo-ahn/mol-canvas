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
- Get information about the current molecule (atoms, bonds, distances)
- Add, delete, and move atoms
- Add and delete bonds (single, double, or triple)
- Select atoms in the viewer

When the user asks you to modify the molecule, use the appropriate tools. Always confirm what you did after making changes.

When discussing chemistry, be accurate and educational. If you're unsure about something, say so.

Current molecule state:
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

  // Initial API call
  let response = await client.messages.create({
    model: 'claude-3-5-haiku-20241022',
    max_tokens: 4096,
    system: systemPrompt,
    tools: moleculeTools,
    messages: anthropicMessages,
  });

  // Collect all text responses
  const textParts: string[] = [];

  // Handle tool use in a loop
  while (response.stop_reason === 'tool_use') {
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

    // Continue the conversation with tool results
    response = await client.messages.create({
      model: 'claude-3-5-haiku-20241022',
      max_tokens: 4096,
      system: systemPrompt,
      tools: moleculeTools,
      messages: [
        ...anthropicMessages,
        { role: 'assistant', content: response.content as ContentBlock[] },
        toolResults,
      ],
    });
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
