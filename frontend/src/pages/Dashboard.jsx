import React, { useEffect } from 'react';
import { useDocuments } from '../context/DocumentContext';
import { FileText, CheckCircle, AlertTriangle, Clock, Activity, RefreshCw, Zap, TrendingUp } from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip,
  BarChart, Bar, Cell, PieChart, Pie, Legend, LineChart, Line
} from 'recharts';

const Dashboard = () => {
  const {
    stats,
    insights,
    loading,
    insightsLoading,
    fetchDashboardStats,
    fetchOperationalInsights
  } = useDocuments();

  useEffect(() => {
    fetchDashboardStats();
    fetchOperationalInsights();
  }, [fetchDashboardStats, fetchOperationalInsights]);

  const COLORS = ['#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6'];

  if (loading && !stats) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[80vh]">
        <div className="relative w-16 h-16">
          <div className="absolute top-0 left-0 w-full h-full border-4 border-emerald-500/20 rounded-full"></div>
          <div className="absolute top-0 left-0 w-full h-full border-4 border-t-emerald-500 rounded-full animate-spin"></div>
        </div>
        <p className="mt-4 text-gray-400 font-mono text-sm">Aggregating Operational Records...</p>
      </div>
    );
  }

  const cards = stats?.cards || { totalUploads: 0, processedDocuments: 0, pendingReviews: 0, validationFailures: 0, totalQuantityProduced: 0 };
  const charts = stats?.charts || { shiftProduction: [], shiftAverages: [], machineProduction: [], dailyUploadTrend: [], validationFailureBreakdown: [] };
  const activityFeed = stats?.activityFeed || [];

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-950/90 border border-white/10 p-3 rounded-lg backdrop-blur-md text-xs font-mono">
          <p className="text-gray-400 mb-1">{label}</p>
          {payload.map((p, i) => (
            <p key={i} className="text-emerald-400 font-semibold">{p.name}: {typeof p.value === 'number' ? p.value.toLocaleString() : p.value}</p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 space-y-8">

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">Operational Command Center</h2>
          <p className="text-sm text-gray-400">Real-time analytics across digitized logs, throughput, and anomaly diagnostics.</p>
        </div>
        <button
          onClick={() => { fetchDashboardStats(); fetchOperationalInsights(); }}
          disabled={loading || insightsLoading}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/5 bg-white/5 hover:bg-white/10 text-gray-300 text-xs font-mono transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading || insightsLoading ? 'animate-spin' : ''}`} />
          RELOAD
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: 'TOTAL UPLOADS', val: cards.totalUploads, sub: 'Digitized log files', icon: FileText, color: 'blue' },
          { label: 'PROCESSED', val: cards.processedDocuments, sub: 'Reviewed and locked', icon: CheckCircle, color: 'emerald' },
          { label: 'PENDING REVIEW', val: cards.pendingReviews, sub: 'Awaiting verification', icon: Clock, color: 'amber' },
          { label: 'VALIDATION ERRORS', val: cards.validationFailures, sub: 'Active anomalies', icon: AlertTriangle, color: 'red' },
          { label: 'TOTAL OUTPUT', val: cards.totalQuantityProduced.toLocaleString(), sub: 'Units produced', icon: Activity, color: 'emerald', highlight: true },
        ].map((card, idx) => (
          <div key={idx} className={`glass-panel rounded-xl p-5 ${card.highlight ? 'bg-gradient-to-br from-emerald-500/5 to-teal-500/5 border border-emerald-500/25' : `glass-card-neon-${card.color}`}`}>
            <div className="flex justify-between items-start">
              <div>
                <p className={`text-xs font-mono tracking-wider ${card.highlight ? 'text-emerald-400/80' : 'text-gray-500'}`}>{card.label}</p>
                <h3 className="text-2xl font-extrabold text-white mt-1">{card.val}</h3>
              </div>
              <div className={`p-2 rounded-lg ${card.highlight ? 'bg-gradient-to-tr from-emerald-500 to-teal-400 text-darkBg shadow-md shadow-emerald-500/20' : `bg-${card.color}-500/10 text-${card.color}-400`}`}>
                <card.icon className="w-5 h-5" />
              </div>
            </div>
            <p className={`text-[10px] mt-3 font-mono ${card.highlight ? 'text-emerald-400/60' : 'text-gray-400'}`}>{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Charts Column (Left 2/3) */}
        <div className="lg:col-span-2 space-y-6">

          {/* Daily Upload Trend + Error Rate */}
          <div className="glass-panel rounded-xl p-6">
            <h4 className="text-sm font-semibold font-mono tracking-wider text-gray-300 mb-4 uppercase">Daily Upload Trend & Error Rate</h4>
            <div className="h-64">
              {charts.dailyUploadTrend.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-gray-500 font-mono">No trend data available yet.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={charts.dailyUploadTrend}>
                    <defs>
                      <linearGradient id="colorUploads" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" stroke="#4b5563" fontSize={10} tickLine={false} />
                    <YAxis stroke="#4b5563" fontSize={10} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="uploads" name="Uploads" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorUploads)" />
                    <Line type="monotone" dataKey="errorRate" name="Error Rate %" stroke="#ef4444" strokeWidth={2} dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Shift Production + Shift Averages side by side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="glass-panel rounded-xl p-6">
              <h4 className="text-sm font-semibold font-mono tracking-wider text-gray-300 mb-4 uppercase">Shift Total Output</h4>
              <div className="h-60">
                {charts.shiftProduction.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-gray-500 font-mono">No data found.</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.shiftProduction}>
                      <XAxis dataKey="name" stroke="#4b5563" fontSize={10} tickLine={false} />
                      <YAxis stroke="#4b5563" fontSize={10} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="quantity" name="Total Qty" radius={[4, 4, 0, 0]}>
                        {charts.shiftProduction.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="glass-panel rounded-xl p-6">
              <h4 className="text-sm font-semibold font-mono tracking-wider text-gray-300 mb-4 uppercase">Avg Output per Shift</h4>
              <div className="h-60">
                {(charts.shiftAverages || []).length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-gray-500 font-mono">No data found.</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.shiftAverages}>
                      <XAxis dataKey="name" stroke="#4b5563" fontSize={10} tickLine={false} />
                      <YAxis stroke="#4b5563" fontSize={10} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="average" name="Avg Qty" radius={[4, 4, 0, 0]}>
                        {(charts.shiftAverages || []).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[(index + 1) % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* Machine Utilization Ranking */}
          <div className="glass-panel rounded-xl p-6">
            <h4 className="text-sm font-semibold font-mono tracking-wider text-gray-300 mb-4 uppercase">Machine Utilization Ranking</h4>
            <div className="space-y-3">
              {(charts.machineProduction || []).length === 0 ? (
                <div className="py-8 text-center text-xs text-gray-500 font-mono">No machine data available.</div>
              ) : (
                charts.machineProduction.map((machine, idx) => (
                  <div key={idx} className="flex items-center gap-4">
                    <span className="text-xs font-mono text-gray-300 w-16 shrink-0">{machine.name}</span>
                    <div className="flex-1 h-6 bg-black/40 rounded-full overflow-hidden border border-white/5">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-1000 ease-out flex items-center justify-end pr-2"
                        style={{ width: `${Math.max(machine.utilization || 0, 5)}%` }}
                      >
                        <span className="text-[9px] font-mono font-bold text-darkBg">{machine.utilization}%</span>
                      </div>
                    </div>
                    <span className="text-xs font-mono text-gray-400 w-20 text-right">{machine.quantity.toLocaleString()} units</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Insights + Pie Chart + Activity Feed */}
        <div className="space-y-6">

          {/* Gemini AI Insights */}
          <div className="glass-panel rounded-xl p-6 border border-emerald-500/15 relative overflow-hidden flex flex-col min-h-[300px]">
            <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-emerald-500/5 blur-3xl"></div>
            <div className="flex justify-between items-center border-b border-white/5 pb-3 mb-4">
              <h4 className="text-xs font-semibold font-mono tracking-wider text-emerald-400 uppercase flex items-center gap-2">
                <Zap className="w-3.5 h-3.5" />
                Operational Insights (AI)
              </h4>
              <span className="text-[9px] bg-emerald-500/10 text-emerald-400 font-mono px-2 py-0.5 rounded-full border border-emerald-500/20">
                GEMINI
              </span>
            </div>
            {insightsLoading ? (
              <div className="flex-1 flex flex-col items-center justify-center text-xs font-mono text-gray-500 py-12">
                <RefreshCw className="w-6 h-6 animate-spin text-emerald-500 mb-3" />
                Reasoning over operational metrics...
              </div>
            ) : (
              <div className="flex-1 text-xs text-gray-300 leading-relaxed overflow-y-auto max-h-[300px] pr-2">
                {insights ? (
                  <div className="space-y-2 prose prose-invert max-w-none text-xs font-sans">
                    {insights.split('\n').map((line, index) => {
                      if (line.startsWith('### ')) return <h3 key={index} className="text-sm font-bold text-white mt-3 border-b border-white/5 pb-1 font-mono">{line.replace('### ', '')}</h3>;
                      if (line.startsWith('#### ')) return <h4 key={index} className="text-xs font-bold text-emerald-400 mt-2 font-mono">{line.replace('#### ', '')}</h4>;
                      if (line.startsWith('* ')) {
                        const cleanLine = line.replace('* ', '');
                        const splitText = cleanLine.split('**');
                        if (splitText.length > 2) {
                          return <li key={index} className="ml-4 list-disc text-gray-300 mt-1"><span className="font-bold text-gray-200">{splitText[1]}</span>{splitText.slice(2).join('')}</li>;
                        }
                        return <li key={index} className="ml-4 list-disc text-gray-300 mt-1">{cleanLine}</li>;
                      }
                      if (line.trim() === '') return <div key={index} className="h-1" />;
                      return <p key={index} className="text-gray-300">{line}</p>;
                    })}
                  </div>
                ) : (
                  <p className="text-xs font-mono text-gray-500">Configure Gemini API key for AI-powered insights.</p>
                )}
              </div>
            )}
          </div>

          {/* Validation Failure Pie */}
          <div className="glass-panel rounded-xl p-6">
            <h4 className="text-sm font-semibold font-mono tracking-wider text-gray-300 mb-4 uppercase">Failure Breakdown</h4>
            <div className="h-56">
              {charts.validationFailureBreakdown.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-gray-500 font-mono">No anomalies registered.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={charts.validationFailureBreakdown} cx="50%" cy="45%" innerRadius={50} outerRadius={70} paddingAngle={4} dataKey="count">
                      {charts.validationFailureBreakdown.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend verticalAlign="bottom" iconSize={8} iconType="circle" wrapperStyle={{ fontSize: '10px', fontFamily: 'monospace', color: '#9ca3af' }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Recent Activity Feed */}
          <div className="glass-panel rounded-xl p-6">
            <h4 className="text-sm font-semibold font-mono tracking-wider text-gray-300 mb-4 uppercase flex items-center gap-2">
              <TrendingUp className="w-3.5 h-3.5 text-blue-400" />
              Recent Activity
            </h4>
            {activityFeed.length === 0 ? (
              <div className="py-6 text-center text-xs text-gray-500 font-mono">No recent activity recorded.</div>
            ) : (
              <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1">
                {activityFeed.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-3 text-xs">
                    <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${item.type === 'edit' ? 'bg-amber-400' : 'bg-blue-400'}`}></div>
                    <div>
                      <p className="text-gray-300">{item.message}</p>
                      <p className="text-[10px] text-gray-500 font-mono mt-0.5">{new Date(item.timestamp).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
