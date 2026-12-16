import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import {
  WORDPRESS_GENERAL_TIPS,
  WORDPRESS_PLUGINS,
} from "@/integrations/data/wordpress-plugins";

/**
 * Where to paste the URL and key in each form plugin, one tab each, from
 * API.md's plugin setup. Static: renders the same for every workspace.
 */
export function WordPressPluginGuide() {
  return (
    <section
      aria-label="Set up your form plugin"
      className="flex flex-col gap-2"
    >
      <div>
        <h3 className="text-sm font-medium text-foreground">
          Set up your form plugin
        </h3>
        <p className="text-xs text-muted-foreground">
          Nothing of ours is installed in WordPress: your form plugin posts each
          submission to the URL above, with the key.
        </p>
      </div>
      <Tabs defaultValue={WORDPRESS_PLUGINS[0].id}>
        <TabsList className="h-auto w-full flex-wrap justify-start">
          {WORDPRESS_PLUGINS.map((p) => (
            <TabsTrigger key={p.id} value={p.id} className="flex-none text-xs">
              {p.name}
            </TabsTrigger>
          ))}
        </TabsList>
        {WORDPRESS_PLUGINS.map((p) => (
          <TabsContent
            key={p.id}
            value={p.id}
            className="flex flex-col gap-2 rounded-xl border border-line-subtle bg-card p-3"
          >
            <p className="text-xs text-muted-foreground">Needs: {p.requires}</p>
            <ol className="list-decimal space-y-1 pl-5 text-sm text-foreground">
              {p.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            {p.caveats.length > 0 ? (
              <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                {p.caveats.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            ) : null}
          </TabsContent>
        ))}
      </Tabs>
      <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
        {WORDPRESS_GENERAL_TIPS.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </section>
  );
}
