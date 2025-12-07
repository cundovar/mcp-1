#!/usr/bin/env node

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { z } from 'zod/v4';

import express from 'express';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { config } from 'dotenv';

import SymfonyClient from './symfonyClient.js';

// Charger .env
config();

// Charger le JSON des outils
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const toolsDefinition = JSON.parse(
  readFileSync(join(__dirname, 'tools', 'mcp-tools-definition.json'), 'utf-8')
);

// Initialiser le client Symfony
const symfonyClient = new SymfonyClient(
  process.env.SYMFONY_API_BASE_URL,
  process.env.SYMFONY_API_TOKEN
);

// Créer le serveur MCP
const server = new McpServer({
  name: toolsDefinition.name,
  version: toolsDefinition.version,
});

// Fonction pour convertir un JSON Schema en Zod Schema (récursive)
function convertJsonSchemaToZod(jsonSchema) {
  if (!jsonSchema || !jsonSchema.properties) {
    // Si pas de schéma, accepter n'importe quoi
    return z.any();
  }

  const shape = {};

  for (const [key, propSchema] of Object.entries(jsonSchema.properties)) {
    let zodType;

    switch (propSchema.type) {
      case 'string':
        zodType = z.string();
        // Gérer les enums
        if (propSchema.enum && propSchema.enum.length > 0) {
          zodType = z.enum(propSchema.enum);
        }
        break;
      case 'integer':
        zodType = z.number().int();
        break;
      case 'number':
        zodType = z.number();
        break;
      case 'boolean':
        zodType = z.boolean();
        break;
      case 'object':
        // Si l'objet a des propriétés définies, les convertir récursivement
        if (propSchema.properties) {
          zodType = convertJsonSchemaToZod(propSchema);
        } else {
          // Sinon, accepter n'importe quel objet
          zodType = z.record(z.any());
        }
        break;
      case 'array':
        zodType = z.array(z.any());
        break;
      default:
        zodType = z.any();
    }

    // Rendre optionnel si non requis
    const isRequired = jsonSchema.required && jsonSchema.required.includes(key);
    if (!isRequired) {
      zodType = zodType.optional();
    }

    shape[key] = zodType;
  }

  return z.object(shape);
}

// Outil de test simple pour vérifier la transmission des paramètres
server.registerTool(
  "test_params",
  {
    description: "Outil de test pour vérifier que les paramètres sont bien transmis",
    inputSchema: z.object({
      action: z.string(),
      message: z.string().optional()
    }),
  },
  async (args) => {
    console.error('[TEST_PARAMS] Args reçus:', JSON.stringify(args, null, 2));
    return {
      content: [{
        type: 'text',
        text: `TEST RÉUSSI! Action: ${args.action}, Message: ${args.message || 'aucun'}`
      }],
    };
  }
);

// Enregistrer les outils
for (const toolDef of toolsDefinition.tools) {
  // Enrichir la description avec les exemples
  let enrichedDescription = toolDef.description;

  if (toolDef.examples && toolDef.examples.length > 0) {
    enrichedDescription += '\n\nEXEMPLES D\'UTILISATION:\n';
    toolDef.examples.forEach((example, index) => {
      enrichedDescription += `\n${index + 1}. ${example.description}:\n`;
      enrichedDescription += `   Input: ${JSON.stringify(example.input)}\n`;
    });
  }

  // Utiliser la nouvelle API registerTool avec un schéma Zod converti depuis JSON Schema
  const zodSchema = convertJsonSchemaToZod(toolDef.inputSchema);

  server.registerTool(
    toolDef.name,
    {
      description: enrichedDescription,
      inputSchema: zodSchema,
    },
    async (args) => {
      try {
        // Log dans un fichier pour déboguer
        const fs = await import('fs');
        const logMsg = `[${new Date().toISOString()}] Tool: ${toolDef.name}\nArgs: ${JSON.stringify(args, null, 2)}\n\n`;
        fs.appendFileSync('/tmp/mcp-debug.log', logMsg);

        console.error(`[DEBUG] Tool: ${toolDef.name}`);
        console.error(`[DEBUG] Args type:`, typeof args);
        console.error(`[DEBUG] Args value:`, JSON.stringify(args, null, 2));
        console.error(`[DEBUG] Args keys:`, args ? Object.keys(args) : 'null/undefined');

        const result = await executeToolAction(toolDef.name, args);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      } catch (error) {
        const errorMessage = error.response?.data?.message || error.message;
        console.error(`[ERROR] Tool ${toolDef.name}:`, errorMessage);
        return {
          content: [{ type: 'text', text: JSON.stringify({ error: true, message: errorMessage }, null, 2) }],
          isError: true,
        };
      }
    }
  );
}

// Fonction pour exécuter les actions des outils
async function executeToolAction(name, args) {
  switch (name) {
    case 'get_structure':
      return await symfonyClient.getStructure({
        include_contents: args?.include_contents,
        category_id: args?.category_id,
      });

    case 'get_stats':
      return await symfonyClient.getStats();

    case 'manage_categories':
      return await handleManageCategories(args);

    case 'manage_menus':
      return await handleManageMenus(args);

    case 'manage_pages':
      return await handleManagePages(args);

    case 'manage_page_contents':
      return await handleManagePageContents(args);

    case 'manage_qcm':
      return await handleManageQcm(args);

    case 'search_content':
      return await symfonyClient.search(args.query, args.type, args.limit);

    case 'bulk_operations':
      return await handleBulkOperations(args);

    default:
      throw new Error(`Outil inconnu: ${name}`);
  }
}

// ============ HANDLERS ============

async function handleManageCategories(args) {
  // Logs détaillés pour déboguer
  console.error('=== DEBUG handleManageCategories ===');
  console.error('Type de args:', typeof args);
  console.error('Args est un objet?', args && typeof args === 'object');
  console.error('Args reçus (JSON):', JSON.stringify(args, null, 2));
  console.error('Clés de args:', args ? Object.keys(args) : 'null');
  console.error('args.action =', args?.action);
  console.error('args.data =', args?.data);
  console.error('=====================================');

  const { action, id, data } = args;

  switch (action) {
    case 'list':
      return await symfonyClient.listCategories();
    case 'read':
      if (!id) throw new Error('ID requis pour action "read"');
      return await symfonyClient.getCategory(id);
    case 'create':
      if (!data) throw new Error('Données requises pour action "create"');
      return await symfonyClient.createCategory(data);
    case 'update':
      if (!id) throw new Error('ID requis pour action "update"');
      if (!data) throw new Error('Données requises pour action "update"');
      return await symfonyClient.updateCategory(id, data);
    case 'delete':
      if (!id) throw new Error('ID requis pour action "delete"');
      return await symfonyClient.deleteCategory(id);
    default:
      throw new Error(`Action inconnue: ${action}`);
  }
}

async function handleManageMenus(args) {
  const { action, id, data, filters } = args;

  switch (action) {
    case 'list':
      return await symfonyClient.listMenus(filters);
    case 'read':
      if (!id) throw new Error('ID requis pour action "read"');
      return await symfonyClient.getMenu(id);
    case 'create':
      if (!data) throw new Error('Données requises pour action "create"');
      return await symfonyClient.createMenu(data);
    case 'update':
      if (!id) throw new Error('ID requis pour action "update"');
      if (!data) throw new Error('Données requises pour action "update"');
      return await symfonyClient.updateMenu(id, data);
    case 'delete':
      if (!id) throw new Error('ID requis pour action "delete"');
      return await symfonyClient.deleteMenu(id);
    default:
      throw new Error(`Action inconnue: ${action}`);
  }
}

async function handleManagePages(args) {
  const { action, id, data, filters } = args;

  switch (action) {
    case 'list':
      return await symfonyClient.listPages(filters);
    case 'read':
      if (!id) throw new Error('ID requis pour action "read"');
      return await symfonyClient.getPage(id);
    case 'create':
      if (!data) throw new Error('Données requises pour action "create"');
      return await symfonyClient.createPage(data);
    case 'update':
      if (!id) throw new Error('ID requis pour action "update"');
      if (!data) throw new Error('Données requises pour action "update"');
      return await symfonyClient.updatePage(id, data);
    case 'delete':
      if (!id) throw new Error('ID requis pour action "delete"');
      return await symfonyClient.deletePage(id);
    default:
      throw new Error(`Action inconnue: ${action}`);
  }
}

async function handleManagePageContents(args) {
  const { action, id, data, filters } = args;

  switch (action) {
    case 'list':
      return await symfonyClient.listPageContents(filters);
    case 'read':
      if (!id) throw new Error('ID requis pour action "read"');
      return await symfonyClient.getPageContent(id);
    case 'create':
      if (!data) throw new Error('Données requises pour action "create"');
      return await symfonyClient.createPageContent(data);
    case 'update':
      if (!id) throw new Error('ID requis pour action "update"');
      if (!data) throw new Error('Données requises pour action "update"');
      return await symfonyClient.updatePageContent(id, data);
    case 'delete':
      if (!id) throw new Error('ID requis pour action "delete"');
      return await symfonyClient.deletePageContent(id);
    default:
      throw new Error(`Action inconnue: ${action}`);
  }
}

async function handleManageQcm(args) {
  const { action, id, data, filters } = args;

  switch (action) {
    case 'list':
      return await symfonyClient.listQcm(filters);
    case 'read':
      if (!id) throw new Error('ID requis pour action "read"');
      return await symfonyClient.getQcm(id);
    case 'create':
      if (!data) throw new Error('Données requises pour action "create"');
      return await symfonyClient.createQcm(data);
    case 'update':
      if (!id) throw new Error('ID requis pour action "update"');
      if (!data) throw new Error('Données requises pour action "update"');
      return await symfonyClient.updateQcm(id, data);
    case 'delete':
      if (!id) throw new Error('ID requis pour action "delete"');
      return await symfonyClient.deleteQcm(id);
    default:
      throw new Error(`Action inconnue: ${action}`);
  }
}

async function handleBulkOperations(args) {
  const { operation, data } = args;

  switch (operation) {
    case 'create_course_structure':
      return await symfonyClient.createCourseStructure(data);
    case 'duplicate_category':
      throw new Error('Opération "duplicate_category" pas encore implémentée');
    case 'reorder_menus':
      throw new Error('Opération "reorder_menus" pas encore implémentée');
    default:
      throw new Error(`Opération inconnue: ${operation}`);
  }
}

// ============ DÉMARRAGE ============

const MODE = process.env.MCP_MODE || 'stdio'; // 'stdio' ou 'sse'
const PORT = process.env.MCP_PORT || 4100;

async function main() {
  if (MODE === 'sse') {
    // Mode SSE pour Docker
    const app = express();

    // Map pour stocker les transports actifs
    const transports = new Map();

    app.get('/sse', async (req, res) => {
      console.error('Nouvelle connexion SSE');
      const transport = new SSEServerTransport('/messages', res);
      transports.set(transport, res);

      res.on('close', () => {
        transports.delete(transport);
        console.error('Connexion SSE fermée');
      });

      await server.connect(transport);
    });

    app.post('/messages', express.json(), async (req, res) => {
      // Trouver le transport correspondant
      const transport = Array.from(transports.keys())[0];
      if (transport) {
        await transport.handlePostMessage(req, res);
      } else {
        res.status(400).json({ error: 'No active SSE connection' });
      }
    });

    app.get('/health', (req, res) => {
      res.json({ status: 'ok', mode: 'sse', name: toolsDefinition.name });
    });

    app.listen(PORT, '0.0.0.0', () => {
      console.error(`Serveur MCP "${toolsDefinition.name}" démarré en mode SSE sur le port ${PORT}`);
    });

  } else {
    // Mode stdio pour local
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error(`Serveur MCP "${toolsDefinition.name}" démarré en mode stdio`);
  }
}

main().catch((error) => {
  console.error('Erreur fatale:', error);
  process.exit(1);
});
