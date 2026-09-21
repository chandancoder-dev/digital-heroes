import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

import { supabase } from "../../lib/supabase";

function ReportsAnalytics() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [analytics, setAnalytics] = useState({
    totalUsers: 0,
    activeSubscribers: 0,
    monthlySubscribers: 0,
    yearlySubscribers: 0,
    totalPrizePool: 0,
    totalWinners: 0,
    pendingPayouts: 0,
    paidPayouts: 0,
    totalPaidAmount: 0,
    totalPendingAmount: 0,
    totalPayoutRecords: 0,
  });

  const [drawStats, setDrawStats] = useState([]);
  const [subscriptionChart, setSubscriptionChart] = useState([]);
  const [payoutChart, setPayoutChart] = useState([]);

  const loadAnalytics = async () => {
    setLoading(true);
    setError("");

    const [
      profilesResult,
      subscriptionsResult,
      drawsResult,
      winnersResult,
      payoutsResult,
      charitiesResult,
    ] = await Promise.all([
      supabase.from("profiles").select("id"),

      supabase
        .from("subscriptions")
        .select("id, user_id, plan_type, status, amount"),

      supabase
        .from("draws")
        .select(
          "id, draw_month, status, prize_pool, active_subscriber_count, jackpot_rollover",
        )
        .order("draw_month", {
          ascending: false,
        }),

      supabase
        .from("winners")
        .select("id, match_type, prize_amount, verification_status"),

      supabase.from("payouts").select("id, amount, status, paid_at"),

      supabase.from("charities").select("id, name, is_active, is_featured"),
    ]);

    if (profilesResult.error) {
      console.error("Profiles analytics error:", profilesResult.error.message);
    }

    if (subscriptionsResult.error) {
      console.error(
        "Subscriptions analytics error:",
        subscriptionsResult.error.message,
      );
    }

    if (drawsResult.error) {
      console.error("Draw analytics error:", drawsResult.error.message);
    }

    if (winnersResult.error) {
      console.error("Winner analytics error:", winnersResult.error.message);
    }

    if (payoutsResult.error) {
      console.error("Payout analytics error:", payoutsResult.error.message);
    }

    if (charitiesResult.error) {
      console.error("Charity analytics error:", charitiesResult.error.message);
    }

    const profiles = profilesResult.data || [];

    const subscriptions = subscriptionsResult.data || [];

    const draws = drawsResult.data || [];

    const winners = winnersResult.data || [];

    const payouts = payoutsResult.data || [];

    const activeSubscriptions = subscriptions.filter(
      (subscription) => subscription.status === "active",
    );

    const monthlySubscribers = activeSubscriptions.filter(
      (subscription) => subscription.plan_type === "monthly",
    ).length;

    const yearlySubscribers = activeSubscriptions.filter(
      (subscription) => subscription.plan_type === "yearly",
    ).length;

    const totalPrizePool = draws.reduce(
      (total, draw) => total + Number(draw.prize_pool || 0),
      0,
    );

    const pendingPayoutRecords = payouts.filter(
      (payout) => payout.status !== "paid",
    );

    const paidPayoutRecords = payouts.filter(
      (payout) => payout.status === "paid",
    );

    const totalPaidAmount = paidPayoutRecords.reduce(
      (total, payout) => total + Number(payout.amount || 0),
      0,
    );

    const totalPendingAmount = pendingPayoutRecords.reduce(
      (total, payout) => total + Number(payout.amount || 0),
      0,
    );

    setAnalytics({
      totalUsers: profiles.length,

      activeSubscribers: activeSubscriptions.length,

      monthlySubscribers,

      yearlySubscribers,

      totalPrizePool,

      totalWinners: winners.length,

      pendingPayouts: pendingPayoutRecords.length,

      paidPayouts: paidPayoutRecords.length,

      totalPaidAmount,

      totalPendingAmount,

      totalPayoutRecords: payouts.length,
    });

    setSubscriptionChart([
      {
        name: "Monthly",
        value: monthlySubscribers,
      },
      {
        name: "Yearly",
        value: yearlySubscribers,
      },
    ]);

    setPayoutChart([
      {
        name: "Paid",
        value: paidPayoutRecords.length,
      },
      {
        name: "Pending",
        value: pendingPayoutRecords.length,
      },
    ]);

    const formattedDrawStats = draws.map((draw) => ({
      month: new Date(draw.draw_month).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      }),

      prizePool: Number(draw.prize_pool || 0),

      subscribers: Number(draw.active_subscriber_count || 0),

      rollover: Number(draw.jackpot_rollover || 0),

      status: draw.status,
    }));

    setDrawStats(formattedDrawStats.reverse());

    setLoading(false);
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  if (loading) {
    return (
      <section className="admin-section">
        <div className="admin-section-header">
          <div>
            <span className="dashboard-eyebrow">REPORTS & ANALYTICS</span>

            <h2>Analytics</h2>
          </div>
        </div>

        <p>Loading analytics...</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="admin-section">
        <div className="admin-section-header">
          <div>
            <span className="dashboard-eyebrow">REPORTS & ANALYTICS</span>

            <h2>Analytics</h2>
          </div>
        </div>

        <p className="winner-proof-error">{error}</p>
      </section>
    );
  }

  return (
    <section className="admin-section">
      <div className="admin-section-header">
        <div>
          <span className="dashboard-eyebrow">REPORTS & ANALYTICS</span>

          <h2>Platform Analytics</h2>
        </div>

        <button
          type="button"
          className="admin-action-button"
          onClick={loadAnalytics}
        >
          Refresh Analytics
        </button>
      </div>

      {/* STATISTICS */}

      <div className="analytics-stat-grid">
        <div className="analytics-stat-card">
          <span>TOTAL USERS</span>

          <strong>{analytics.totalUsers}</strong>
        </div>

        <div className="analytics-stat-card">
          <span>ACTIVE SUBSCRIBERS</span>

          <strong>{analytics.activeSubscribers}</strong>
        </div>

        <div className="analytics-stat-card">
          <span>MONTHLY PLANS</span>

          <strong>{analytics.monthlySubscribers}</strong>
        </div>

        <div className="analytics-stat-card">
          <span>YEARLY PLANS</span>

          <strong>{analytics.yearlySubscribers}</strong>
        </div>

        <div className="analytics-stat-card">
          <span>TOTAL PRIZE POOL</span>

          <strong>₹{analytics.totalPrizePool.toLocaleString()}</strong>
        </div>

        <div className="analytics-stat-card">
          <span>TOTAL WINNERS</span>

          <strong>{analytics.totalWinners}</strong>
        </div>

        <div className="analytics-stat-card">
          <span>PAID PAYOUTS</span>

          <strong>{analytics.paidPayouts}</strong>
        </div>

        <div className="analytics-stat-card">
          <span>PENDING PAYOUTS</span>

          <strong>{analytics.pendingPayouts}</strong>
        </div>

        <div className="analytics-stat-card">
          <span>TOTAL PAID AMOUNT</span>

          <strong>₹{analytics.totalPaidAmount.toLocaleString()}</strong>
        </div>

        <div className="analytics-stat-card">
          <span>PENDING PAYOUT AMOUNT</span>

          <strong>₹{analytics.totalPendingAmount.toLocaleString()}</strong>
        </div>
      </div>

      {/* PIE CHARTS */}

      <div className="analytics-chart-grid">
        <div className="analytics-chart-card">
          <div className="analytics-chart-header">
            <div>
              <span className="dashboard-eyebrow">SUBSCRIPTIONS</span>

              <h3>Active Plan Distribution</h3>
            </div>
          </div>

          <div className="analytics-chart">
            {analytics.activeSubscribers === 0 ? (
              <div className="analytics-empty">
                No active subscriptions yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={subscriptionChart}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    innerRadius={55}
                    paddingAngle={3}
                  >
                    {subscriptionChart.map((entry, index) => (
                      <Cell
                        key={`subscription-${index}`}
                        fill={index === 0 ? "#2563eb" : "#60a5fa"}
                      />
                    ))}
                  </Pie>

                  <Tooltip />

                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="analytics-chart-card">
          <div className="analytics-chart-header">
            <div>
              <span className="dashboard-eyebrow">PAYOUTS</span>

              <h3>Payout Status</h3>
            </div>
          </div>

          <div className="analytics-chart">
            {analytics.totalPayoutRecords === 0 ? (
              <div className="analytics-empty">No payouts recorded yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={payoutChart}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    innerRadius={55}
                    paddingAngle={3}
                  >
                    {payoutChart.map((entry, index) => (
                      <Cell
                        key={`payout-${index}`}
                        fill={index === 0 ? "#16a34a" : "#f59e0b"}
                      />
                    ))}
                  </Pie>

                  <Tooltip />

                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* DRAW PERFORMANCE */}

      <div className="analytics-chart-card analytics-full-width">
        <div className="analytics-chart-header">
          <div>
            <span className="dashboard-eyebrow">DRAW PERFORMANCE</span>

            <h3>Prize Pool & Active Subscribers</h3>
          </div>
        </div>

        {drawStats.length === 0 ? (
          <div className="analytics-empty">No draw data available.</div>
        ) : (
          <div className="analytics-chart">
            <ResponsiveContainer width="100%" height={330}>
              <BarChart
                data={drawStats}
                margin={{
                  top: 20,
                  right: 20,
                  left: 10,
                  bottom: 20,
                }}
              >
                <CartesianGrid strokeDasharray="3 3" />

                <XAxis dataKey="month" />

                <YAxis />

                <Tooltip />

                <Legend />

                <Bar
                  dataKey="prizePool"
                  name="Prize Pool"
                  fill="#2563eb"
                  radius={[6, 6, 0, 0]}
                />

                <Bar
                  dataKey="subscribers"
                  name="Active Subscribers"
                  fill="#60a5fa"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* SUMMARY */}

      <div className="analytics-summary-grid">
        <div className="analytics-summary-card">
          <span>DRAW HISTORY</span>

          <strong>{drawStats.length}</strong>

          <p>Total draws recorded</p>
        </div>

        <div className="analytics-summary-card">
          <span>CHARITY PROGRAM</span>

          <strong>Active charities</strong>

          <p>
            Charity status and featured settings are managed from the admin
            panel.
          </p>
        </div>

        <div className="analytics-summary-card">
          <span>PAYOUT LIABILITY</span>

          <strong>₹{analytics.totalPendingAmount.toLocaleString()}</strong>

          <p>Current amount represented by unpaid payout records.</p>
        </div>
      </div>
    </section>
  );
}

export default ReportsAnalytics;
