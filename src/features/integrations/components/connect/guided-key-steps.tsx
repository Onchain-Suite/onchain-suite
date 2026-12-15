import {
  ArrowUpRight03Icon,
  CheckmarkSquare02Icon,
} from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { ConnectFacts } from "./connect-facts";
import { useConnectFacts } from "@/integrations/hooks/use-connect-facts";
import type { ConnectRecipe } from "@/integrations/types/connect-recipe";

export interface GuidedKeyStepsProps {
  recipe: ConnectRecipe;
}

/**
 * How to make the key, before the form that takes it: who should do it, a
 * link straight to the vendor's key page, the permissions to tick (read only),
 * and the steps in order. Static: no state, no effects.
 */
export function GuidedKeySteps({ recipe }: GuidedKeyStepsProps) {
  const { keyPage, permissions = [], steps = [] } = recipe;
  const factsMode = useConnectFacts();
  return (
    <div className="space-y-3 text-sm">
      {factsMode === "compact" ? (
        <ConnectFacts
          facts={[
            { label: "Who should connect", value: recipe.whoShouldConnect },
          ]}
        />
      ) : null}
      {factsMode === "full" ? (
        <dl className="grid gap-2">
          <div className="space-y-0.5">
            <dt className="text-xs font-medium text-foreground">
              Who should connect
            </dt>
            <dd className="text-muted-foreground">{recipe.whoShouldConnect}</dd>
          </div>
          <div className="space-y-0.5">
            <dt className="text-xs font-medium text-foreground">
              What we read
            </dt>
            <dd className="text-muted-foreground">
              {recipe.whatWeRead.join(", ")}. We never write to {recipe.name}.
            </dd>
          </div>
        </dl>
      ) : null}

      {steps.length > 0 ? (
        <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
          {steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      ) : null}

      {permissions.length > 0 ? (
        <div className="space-y-1">
          <p className="text-xs font-medium text-foreground">
            Permissions to grant
          </p>
          <ul aria-label="Permissions to grant" className="space-y-1">
            {permissions.map((p) => (
              <li
                key={p}
                className="flex items-start gap-1.5 text-muted-foreground"
              >
                <Icon
                  icon={CheckmarkSquare02Icon}
                  className="mt-0.5 size-4 shrink-0 text-success"
                />
                <span className="leading-5">{p}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {keyPage ? (
        <Button asChild size="sm" variant="outline">
          <a href={keyPage.url} target="_blank" rel="noopener noreferrer">
            <Icon icon={ArrowUpRight03Icon} className="mr-1.5 size-4" />
            {keyPage.label}
          </a>
        </Button>
      ) : null}
    </div>
  );
}
