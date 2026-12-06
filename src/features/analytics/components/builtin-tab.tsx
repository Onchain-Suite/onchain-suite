"use client";

import type { BuiltInDashboardId } from "../contracts";
import { BUILT_IN_LAYOUTS, type LayoutCard } from "../data/builtin-layouts";
import { AttributionWindowCard } from "./cards/attribution-window-card";
import { CampaignFunnelCard } from "./cards/campaign-funnel-card";
import { CohortGridCard } from "./cards/cohort-grid-card";
import { EfficiencyCard } from "./cards/efficiency-card";
import { KpiStrip } from "./cards/kpi-strip";
import { LifecycleCard } from "./cards/lifecycle-card";
import { NotMeasuredCard } from "./cards/not-measured-card";
import { PushDeliveryCard } from "./cards/push-delivery-card";
import { MetricCard } from "./metric-card";

interface CardProps {
  card: LayoutCard;
}

function Card({ card }: CardProps) {
  if (card.kind === "metric") {
    return (
      <MetricCard
        title={card.title}
        meta={card.meta}
        metric={card.metric}
        chart={card.chart}
        span={card.span}
        foot={card.foot}
      />
    );
  }
  if (card.kind === "missing") {
    return (
      <NotMeasuredCard
        title={card.title}
        meta={card.meta}
        shows={card.shows}
        needs={card.needs}
        span={card.span}
      />
    );
  }
  switch (card.card) {
    case "kpis":
      return <KpiStrip />;
    case "funnel":
      return <CampaignFunnelCard />;
    case "push":
      return <PushDeliveryCard />;
    case "efficiency":
      return <EfficiencyCard />;
    case "lifecycle":
      return <LifecycleCard />;
    case "cohorts":
      return <CohortGridCard />;
    case "attribution":
      return <AttributionWindowCard />;
  }
}

export interface BuiltInCardsProps {
  tab: BuiltInDashboardId;
}

/** A built-in tab's cards, in the reference layout. */
export function BuiltInCards({ tab }: BuiltInCardsProps) {
  return (
    <>
      {BUILT_IN_LAYOUTS[tab].map((card) => (
        <Card
          key={card.kind === "special" ? card.card : card.title}
          card={card}
        />
      ))}
    </>
  );
}
