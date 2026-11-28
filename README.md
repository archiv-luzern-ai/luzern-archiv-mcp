# Luzern Archiv MCP v0.3

Remote MCP server für den Digitalen Lesesaal des Staatsarchivs Luzern.

## Was ist neu?

Diese Version läuft als HTTPS-fähiger Webserver und verwendet **MCP Streamable HTTP**.
Der MCP-Endpunkt ist:

    /mcp

Gesundheitscheck:

    /health

## Lokal testen

Voraussetzung: Node.js 20+.

```bash
npm install
npm start
```

Danach sollte `http://localhost:3000/health` JSON liefern.

## Deployment

Der Server benötigt einen öffentlichen HTTPS-Host. Setze beim Hosting den Startbefehl:

```bash
npm start
```

und verwende die vom Host bereitgestellte Port-Variable `PORT`.

Der MCP-Endpunkt ist danach:

```text
https://DEINE-DOMAIN/mcp
```

## ChatGPT

In ChatGPT Web: Plugins → + → Benutzerdefinierten MCP-Server hinzufügen.
Als Verbindung die öffentliche HTTPS-MCP-URL eintragen:

```text
https://DEINE-DOMAIN/mcp
```

ChatGPT muss den Server erreichen können. Lokale `localhost`-URLs funktionieren nicht direkt.

## Enthaltene Tools

- `search_luzern_archive`
- `get_luzern_record`
- `luzern_record_url`

Der Server ist bewusst **read-only**: Er schreibt nichts ins Staatsarchiv.

## Hinweis

Die DLS-Suche ist eine öffentliche Web-Schnittstelle. Die Suchadapterlogik ist deshalb bewusst getrennt und kann angepasst werden, falls der DLS seine Suchparameter ändert.
