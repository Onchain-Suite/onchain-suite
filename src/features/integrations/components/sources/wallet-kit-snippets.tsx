"use client";

import Link from "next/link";

import { CopyButton } from "@/components/common/copy-button";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { SDK_INSTALL, WALLET_KITS } from "@/integrations/data/wallet-kits";

/** Publishable keys live with the in-app push channel. */
const KEYS_HREF = "/integrations?tab=channels&channel=push";

/**
 * "Works with your wallet kit" on the Our SDK card: the few lines that hand
 * the address a wallet kit with no user API (Reown, Web3Auth, Magic) gives
 * after connect to our SDK. Those kits are not sources of their own.
 */
export function WalletKitSnippets() {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Using Reown, Web3Auth or Magic? Our SDK captures the wallet when it
        connects in your app. Only the wallet comes through: emails and social
        logins stay with the kit.
      </p>
      <CodeBlock label="Install" code={SDK_INSTALL} />
      <Tabs defaultValue={WALLET_KITS[0]?.id}>
        <TabsList>
          {WALLET_KITS.map((kit) => (
            <TabsTrigger key={kit.id} value={kit.id}>
              {kit.name}
            </TabsTrigger>
          ))}
        </TabsList>
        {WALLET_KITS.map((kit) => (
          <TabsContent key={kit.id} value={kit.id}>
            <CodeBlock
              label={`After connect: ${kit.hook} gives the address`}
              code={kit.snippet}
            />
          </TabsContent>
        ))}
      </Tabs>
      <Button asChild size="sm" variant="outline" className="self-start">
        <Link href={KEYS_HREF}>Get a publishable key</Link>
      </Button>
    </div>
  );
}

interface CodeBlockProps {
  label: string;
  code: string;
}

function CodeBlock({ label, code }: CodeBlockProps) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-1.5">
        <span className="text-xs text-muted-foreground">{label}</span>
        <CopyButton value={code} label={`Copy ${label.toLowerCase()}`} />
      </div>
      <pre className="max-h-72 overflow-auto rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed text-foreground">
        {code}
      </pre>
    </div>
  );
}
