import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod/v4';

const server = new McpServer({
  name: "test-server",
  version: "1.0.0",
});

// Test simple avec schéma
server.registerTool(
  "test_tool",
  {
    description: "Outil de test pour vérifier la transmission des paramètres",
    inputSchema: z.object({
      action: z.string(),
      data: z.record(z.any()).optional()
    }),
  },
  async (args) => {
    console.error('[TEST] Args reçus:', JSON.stringify(args, null, 2));
    return {
      content: [{
        type: 'text',
        text: `SUCCESS - Action: ${args.action}, Data: ${JSON.stringify(args.data)}`
      }],
    };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error('Serveur de test MCP démarré en mode stdio');
