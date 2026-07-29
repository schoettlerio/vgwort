import { handleApiError, jsonOk } from "@/lib/api/response";
import { requireUser } from "@/lib/auth/guards";
import { isBillingConfigured } from "@/lib/billing/plans";
import { getPlanState, getUsage } from "@/lib/billing/subscription";

export async function GET() {
  try {
    const { userId } = await requireUser();
    const [state, usage] = await Promise.all([
      getPlanState(userId),
      getUsage(userId),
    ]);

    return jsonOk({
      plan: state.planId,
      status: state.subscription?.status ?? null,
      interval: state.subscription?.interval ?? null,
      currentPeriodEnd: state.subscription?.currentPeriodEnd ?? null,
      cancelAtPeriodEnd: state.subscription?.cancelAtPeriodEnd ?? false,
      paymentOverdue: state.paymentOverdue,
      usage,
      limits: state.plan.limits,
      billingConfigured: isBillingConfigured(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
