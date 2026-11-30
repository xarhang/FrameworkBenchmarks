import { BareJS, type Context } from "barejs";

const PLAIN_INIT: ResponseInit = {
  headers: {
    "content-type": "text/plain; charset=utf-8",
    server: "BareJS"
  }
};

const JSON_INIT: ResponseInit = {
  headers: {
    server: "BareJS"
  }
};

const HTML_INIT: ResponseInit = {
  headers: {
    "content-type": "text/html; charset=utf-8",
    server: "BareJS"
  }
};

function parseQueriesCount(raw?: string): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return 1;
  if (n > 500) return 500;
  return n | 0;
}

const app = new BareJS();

app.get("/plaintext", () => new Response("Hello, World!", PLAIN_INIT));

// Per TechEmpower requirement xiv, JSON serialization occurs per request.
app.get("/json", () => Response.json({ message: "Hello, World!" }, JSON_INIT));

if (process.env.DATABASE === "postgres") {
  const db = await import("./postgres");

  app.get("/db", async () => {
    const world = await db.findWorld(db.rand());
    return Response.json(world, JSON_INIT);
  });

  app.get("/queries", async (ctx: Context) => {
    const count = parseQueriesCount(ctx.getQuery("queries"));
    const tasks = new Array(count);
    for (let i = 0; i < count; i++) {
      tasks[i] = db.findWorld(db.rand());
    }
    const worlds = await Promise.all(tasks);
    return Response.json(worlds, JSON_INIT);
  });

  app.get("/updates", async (ctx: Context) => {
    const count = parseQueriesCount(ctx.getQuery("queries"));
    const tasks = new Array(count);
    for (let i = 0; i < count; i++) {
      tasks[i] = db.findAndMutateWorld(db.rand());
    }
    const worlds = await Promise.all(tasks);
    await db.bulkUpdateWorlds(worlds);
    return Response.json(worlds, JSON_INIT);
  });

  app.get("/fortunes", async () => {
    const fortunes = await db.getFortunes();
    fortunes.push({
      id: 0,
      message: "Additional fortune added at request time."
    });
    fortunes.sort((a, b) => (a.message < b.message ? -1 : a.message > b.message ? 1 : 0));

    let rows = "";
    for (let i = 0; i < fortunes.length; i++) {
      const f = fortunes[i]!;
      rows += `<tr><td>${f.id}</td><td>${Bun.escapeHTML(f.message)}</td></tr>`;
    }

    return new Response(
      `<!DOCTYPE html><html><head><title>Fortunes</title></head><body><table><tr><th>id</th><th>message</th></tr>${rows}</table></body></html>`,
      HTML_INIT
    );
  });
}

app.listen(8080, "0.0.0.0", true);
