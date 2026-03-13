import { AppLayout } from "@/components/layout/AppLayout";
import { useDashboardStats, useLeads, useDashboardConversao } from "@/hooks/use-leads";
import { Users, TrendingUp, AlertCircle, Ban, ArrowRight, BarChart3, CheckCircle2, Target } from "lucide-react";
import { getLeadStatusColor, getStatusLabel, formatDate, cn } from "@/lib/utils";
import { Link, useLocation } from "wouter";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const { data: stats, isLoading: statsLoading } = useDashboardStats();
  const { data: recentLeads, isLoading: leadsLoading } = useLeads();
  const { data: conversao, isLoading: conversaoLoading } = useDashboardConversao();

  const StatCard = ({ title, value, icon: Icon, colorClass, trend }: any) => (
    <div className="bg-card rounded-2xl p-6 border border-border/50 shadow-sm hover:shadow-md transition-all duration-300 relative overflow-hidden group">
      <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${colorClass} opacity-5 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110 duration-500`} />
      <div className="flex justify-between items-start mb-4 relative z-10">
        <div className="p-3 rounded-xl bg-muted/50 border border-border/50 group-hover:scale-105 transition-transform">
          <Icon className="w-6 h-6 text-foreground/70" />
        </div>
        {trend && (
          <span className="text-xs font-medium px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full flex items-center gap-1 border border-emerald-100">
            <TrendingUp className="w-3 h-3" /> {trend}
          </span>
        )}
      </div>
      <div className="relative z-10">
        <h3 className="text-sm font-medium text-muted-foreground mb-1">{title}</h3>
        <p className="text-3xl font-display font-bold text-foreground">
          {statsLoading ? "..." : value}
        </p>
      </div>
    </div>
  );

  const chartData = [
    { name: 'Seg', leads: 4 },
    { name: 'Ter', leads: 7 },
    { name: 'Qua', leads: 5 },
    { name: 'Qui', leads: 12 },
    { name: 'Sex', leads: 8 },
    { name: 'Sáb', leads: 3 },
    { name: 'Dom', leads: 6 },
  ];

  return (
    <AppLayout>
      <div className="mb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <h1 className="text-3xl font-display font-bold text-foreground mb-2">Visão Geral</h1>
        <p className="text-muted-foreground">Acompanhe o desempenho das leads e equipa comercial.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8 animate-in fade-in slide-in-from-bottom-6 duration-700">
        <StatCard title="Total de Leads" value={stats?.total || 0} icon={Users} colorClass="from-blue-500 to-indigo-500" trend="+12%" />
        <StatCard title="Potencial" value={stats?.potencial || 0} icon={TrendingUp} colorClass="from-emerald-400 to-teal-500" />
        <StatCard title="Convertidas" value={stats?.convertidas || 0} icon={CheckCircle2} colorClass="from-green-500 to-emerald-600" />
        <StatCard title="Sem Contacto (+5d)" value={stats?.semContacto5Dias || 0} icon={AlertCircle} colorClass="from-red-400 to-rose-500" />
        <StatCard title="Perdidas" value={stats?.perdidas || 0} icon={Ban} colorClass="from-slate-400 to-gray-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        {/* Recent Leads Table */}
        <div className="lg:col-span-2 bg-card rounded-2xl border border-border/50 shadow-sm flex flex-col animate-in fade-in slide-in-from-bottom-8 duration-700 delay-100">
          <div className="p-6 border-b border-border/50 flex justify-between items-center bg-muted/20 rounded-t-2xl">
            <div>
              <h2 className="text-lg font-display font-semibold text-foreground">Leads Recentes</h2>
              <p className="text-sm text-muted-foreground">Clique numa lead para editar.</p>
            </div>
            <Link href="/leads" className="text-sm font-medium text-primary hover:text-primary/80 flex items-center gap-1 transition-colors">
              Ver todas <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/30 text-muted-foreground uppercase text-xs tracking-wider">
                <tr>
                  <th className="px-6 py-4 font-medium">Nome / Empresa</th>
                  <th className="px-6 py-4 font-medium">Comercial</th>
                  <th className="px-6 py-4 font-medium">Estado</th>
                  <th className="px-6 py-4 font-medium">Entrada</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {leadsLoading ? (
                  <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">A carregar leads...</td></tr>
                ) : recentLeads?.length === 0 ? (
                  <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">Nenhuma lead encontrada.</td></tr>
                ) : (
                  recentLeads?.slice(0, 5).map((lead) => (
                    <tr
                      key={lead.id}
                      onClick={() => setLocation(`/leads/${lead.id}`)}
                      className="hover:bg-primary/5 transition-colors cursor-pointer group border-l-4 border-l-transparent hover:border-l-primary"
                    >
                      <td className="px-6 py-4">
                        <div className="font-medium text-foreground group-hover:text-primary transition-colors">{lead.nome}</div>
                        <div className="text-xs text-muted-foreground">{lead.empresa || '—'}</div>
                      </td>
                      <td className="px-6 py-4 text-foreground/80">
                        {lead.comercialNome || <span className="text-muted-foreground italic">Não atribuído</span>}
                      </td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          "px-2.5 py-1 rounded-full text-xs font-medium border shadow-sm",
                          getLeadStatusColor(lead.status, lead.diasSemContacto)
                        )}>
                          {lead.diasSemContacto && lead.diasSemContacto > 5 && lead.status !== "convertida" ? 'Atenção (+5 dias)' : getStatusLabel(lead.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {formatDate(lead.dataEntrada)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Chart Widget */}
        <div className="bg-card rounded-2xl border border-border/50 shadow-sm p-6 flex flex-col animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-display font-semibold text-foreground">Fluxo Semanal</h2>
              <p className="text-sm text-muted-foreground">Entrada de leads nos últimos 7 dias</p>
            </div>
            <div className="p-2 bg-primary/10 text-primary rounded-lg">
              <BarChart3 className="w-5 h-5" />
            </div>
          </div>

          <div className="flex-1 min-h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorLeads" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  itemStyle={{ color: 'hsl(var(--foreground))', fontWeight: 500 }}
                />
                <Area type="monotone" dataKey="leads" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorLeads)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Conversion Rate Section */}
      <div className="bg-card rounded-2xl border border-border/50 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-700 delay-300">
        <div className="p-6 border-b border-border/50 flex items-center justify-between bg-muted/20 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-display font-semibold text-foreground">Taxa de Conversão por Comercial</h2>
              <p className="text-sm text-muted-foreground">Leads convertidas (fechadas com sucesso) por cada comercial.</p>
            </div>
          </div>
        </div>

        <div className="p-6">
          {conversaoLoading ? (
            <div className="text-center py-8 text-muted-foreground">A carregar dados de conversão...</div>
          ) : !conversao || conversao.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">Nenhum dado de conversão disponível.</div>
          ) : (
            <div className="space-y-4">
              {[...conversao].sort((a, b) => b.taxaConversao - a.taxaConversao).map((c) => (
                <div key={c.comercialId} className="flex items-center gap-4">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary/20 to-blue-500/20 text-primary flex items-center justify-center font-display font-bold text-sm border border-primary/10 shrink-0">
                    {c.comercialNome.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-medium text-foreground text-sm">{c.comercialNome}</span>
                      <div className="flex items-center gap-3 text-sm">
                        <span className="text-muted-foreground">{c.totalConvertidas}/{c.totalAtribuidas} leads</span>
                        <span className={cn(
                          "font-bold px-2.5 py-0.5 rounded-full text-xs border",
                          c.taxaConversao >= 50 ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                          c.taxaConversao >= 25 ? "bg-amber-50 text-amber-700 border-amber-200" :
                          "bg-red-50 text-red-600 border-red-200"
                        )}>
                          {c.taxaConversao}%
                        </span>
                      </div>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-700",
                          c.taxaConversao >= 50 ? "bg-emerald-500" :
                          c.taxaConversao >= 25 ? "bg-amber-500" :
                          "bg-red-400"
                        )}
                        style={{ width: `${Math.max(c.taxaConversao, 2)}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
