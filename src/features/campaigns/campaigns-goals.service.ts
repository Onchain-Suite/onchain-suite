import { isNoDataError, request } from "./campaigns-request";
import type {
  CampaignGoal,
  CampaignLiftResult,
  CreateGoalPayload,
  GoalMeasurement,
} from "./contracts";

export const campaignsGoalsService = {
  /** A campaign's conversion goals ([] for a new/empty campaign). */
  getGoals(campaignId: string, orgId?: string) {
    return request<CampaignGoal[]>(
      { method: "GET", url: `/campaigns/${campaignId}/goals` },
      orgId
    )
      .then((goals) => (Array.isArray(goals) ? goals : []))
      .catch((e) => {
        if (isNoDataError(e)) return [] as CampaignGoal[];
        throw e;
      });
  },

  createGoal(campaignId: string, body: CreateGoalPayload, orgId?: string) {
    return request<CampaignGoal>(
      { method: "POST", url: `/campaigns/${campaignId}/goals`, data: body },
      orgId
    );
  },

  updateGoal(
    campaignId: string,
    goalId: string,
    body: Partial<CreateGoalPayload>,
    orgId?: string
  ) {
    return request<CampaignGoal>(
      {
        method: "PUT",
        url: `/campaigns/${campaignId}/goals/${goalId}`,
        data: body,
      },
      orgId
    );
  },

  deleteGoal(campaignId: string, goalId: string, orgId?: string) {
    return request<{ deleted: boolean }>(
      { method: "DELETE", url: `/campaigns/${campaignId}/goals/${goalId}` },
      orgId
    );
  },

  /**
   * Set the campaign's single conversion goal: update the existing one in place
   * if there is one, otherwise create it. A `null` payload clears the goal (the
   * "No goal" choice). Keeps one goal per campaign, which is what the wizard
   * picker expresses.
   */
  async setGoal(
    campaignId: string,
    body: CreateGoalPayload | null,
    orgId?: string
  ) {
    const existing = await this.getGoals(campaignId, orgId);
    if (!body) {
      await Promise.all(
        existing.map((g) => this.deleteGoal(campaignId, g.id, orgId))
      );
      return null;
    }
    const [first, ...rest] = existing;
    // Collapse any accidental extras to a single goal.
    await Promise.all(
      rest.map((g) => this.deleteGoal(campaignId, g.id, orgId))
    );
    return first
      ? this.updateGoal(campaignId, first.id, body, orgId)
      : this.createGoal(campaignId, body, orgId);
  },

  measureGoal(campaignId: string, goalId: string, orgId?: string) {
    return request<GoalMeasurement>(
      {
        method: "GET",
        url: `/campaigns/${campaignId}/goals/${goalId}/measure`,
      },
      orgId
    );
  },

  /**
   * `GET /campaigns/{id}/lift` - the treated-vs-held conversion lift. Returns an
   * explicit no-goal / no-holdout state so the LiftRow can say why lift is
   * unavailable rather than rendering an empty result.
   */
  getCampaignLift(campaignId: string, orgId?: string) {
    return request<CampaignLiftResult>(
      { method: "GET", url: `/campaigns/${campaignId}/lift` },
      orgId
    );
  },
};
