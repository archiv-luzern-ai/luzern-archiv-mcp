import express from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

const app = express();
app.use(express.json({ limit: "1mb" }));

const BASE = process.env.DLS_BASE || "https://dls.staatsarchiv.lu.ch";
const SEARCH_PATH = process.env.SEARCH_PATH || "/search/";
const PORT = Number(process.env.PORT || 3000);

function makeServer() {
  const server = new McpServer({
    name: "luzern-archiv-mcp",
    version: "0.3.0"
  });

  server.registerTool(
    "search_luzern_archive",
    {
      title: "Staatsarchiv Luzern durchsuchen",
      description: "Durchsucht die öffentliche Suche des Digitalen Lesesaals des Staatsarchivs Luzern.",
      inputSchema: {
        query: z.string().min(1).describe("Suchbegriff"),
        page: z.number().int().min(1).optional().describe("Seite, Standard 1"),
        page_size: z.number().int().min(1).max(100).optional().describe("Anzahl Treffer, Standard 20")
      }
    },
    async ({ query, page = 1, page_size = 20 }) => {
      const url = new URL(SEARCH_PATH, BASE);
      url.searchParams.set("advanced_query", "false");
      url.searchParams.set("advanced_search", "false");
      url.searchParams.set("page", String(page));
      url.searchParams.set("page_size", String(page_size));
      url.searchParams.set("query", query);
      url.searchParams.set("show_filters", "false");

      const r = await fetch(url);
      if (!r.ok) throw new Error(`DLS search failed: ${r.status}`);
      const html = await r.text();

      const ids = [...html.matchAll(/\/records\/(\d+)/g)].map(m => m[1]);
      const unique = [...new Set(ids)];

      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            query,
            page,
            page_size,
            search_url: url.toString(),
            record_ids: unique
          }, null, 2)
        }]
      };
    }
  );

  server.registerTool(
    "get_luzern_record",
    {
      title: "Luzerner Archivdatensatz abrufen",
      description: "Ruft den öffentlichen Export eines DLS-Datensatzes ab.",
      inputSchema: {
        record_id: z.string().regex(/^\d+$/).describe("DLS-Datensatz-ID")
      }
    },
    async ({ record_id }) => {
      const url = `${BASE}/api/records/${record_id}/export/`;
      const r = await fetch(url);
      if (!r.ok) throw new Error(`DLS export failed: ${r.status}`);
      const text = await r.text();
      return {
        content: [{
          type: "text",
          text: text.slice(0, 50000)
        }]
      };
    }
  );

  server.registerTool(
    "luzern_record_url",
    {
      title: "Link zu Luzerner Archivdatensatz",
      description: "Erzeugt die öffentliche URL eines DLS-Datensatzes.",
      inputSchema: {
        record_id: z.string().regex(/^\d+$/)
      }
    },
    async ({ record_id }) => ({
      content: [{
        type: "text",
        text: `${BASE}/records/${record_id}`
      }]
    })
  );

  return server;
}

// Stateless Streamable HTTP: each POST is handled by a fresh MCP server/transport.
// This is simple and suitable for a read-only archive search connector.
app.post("/mcp", async (req, res) => {
  const server = makeServer();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true
  });
  res.on("close", () => transport.close());
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
});

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "luzern-archiv-mcp", version: "0.3.0" });
});

app.listen(PORT, () => {
  console.log(`Luzern Archiv MCP listening on port ${PORT}`);
});
