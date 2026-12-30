/** Cloudflare calls this every minute (see "triggers" in wrangler.jsonc): it keeps the API import moving with nobody on the site.
 * It goes through the app itself, so the movie catalogue is not packed into the server a second time. */
type App = {
  fetch(r: Request): Response | Promise<Response>;
  hooks?: {
    hook(name: "cloudflare:scheduled", run: () => Promise<void>): void;
  };
};
export default (app: App) => {
  app.hooks?.hook("cloudflare:scheduled", async () => {
    await app.fetch(new Request("https://studio.local/api/public/studio/tick", { method: "POST" }));
  });
};
