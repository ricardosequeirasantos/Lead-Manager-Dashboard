import { useMemo } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useLeads } from "@/hooks/use-leads";
import { useComerciais } from "@/hooks/use-comerciais";
import { useLocation } from "wouter";
import { BarChart2, PieChart as PieIcon, TrendingUp, Building2 } from "lucide-react";
import { cn, getPotencialFromVolume } from "@/lib/utils";
import {
  ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell,
  PieChart, Pie, Legend,
  AreaChart, Area,
} from "recharts";

const COLORS = [
  "#6366f1", "#22d3ee", "#f59e0b", "#10b981", "#f43f5e",
  "#8b5cf6", "#0ea5e9", "#84cc16", "#fb923c", "#ec4899",
  "#14b8a6", "#a78bfa", "#fbbf24", "#34d399", "#60a5fa",
];

function SectionCard({ title, subtitle, icon: Icon, iconColor, children }: {
  title: string; subtitle: string; icon: React.ElementType; iconColor: string; children: React.ReactNode;
}) {
  return (
    <div className="bg-card rounded-2xl border border-border/50 shadow-sm overflow-hidden">
      <div className="flex items-center gap-3 px-6 py-5 border-b border-border/50 bg-muted/20">
        <div className={cn("p-2 rounded-xl", iconColor)}>
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-display font-semibold text-foreground">{title}</h2>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">{message}</div>
  );
}

const CustomTooltipBar = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-xl shadow-lg px-4 py-3 text-sm">
      <p className="font-semibold text-foreground mb-1">{label}</p>
      <p className="text-primary font-bold">{payload[0].value} lead{payload[0].value !== 1 ? "s" : ""}</p>
    </div>
  );
};

const CustomTooltipArea = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-xl shadow-lg px-4 py-3 text-sm">
      <p className="font-semibold text-foreground mb-1">{label}</p>
      <p className="text-primary font-bold">{payload[0].value} entrada{payload[0].value !== 1 ? "s" : ""}</p>
    </div>
  );
};

const MESES_PT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

export default function AnaliticaPage() {
  const [, setLocation] = useLocation();
  const { data: leads, isLoading } = useLeads();
  const { data: comerciais } = useComerciais();

  const activeLeads = useMemo(() => leads?.filter((l) => !l.arquivada) ?? [], [leads]);

  // 1. Por setor
  const setorData = useMemo(() => {
    const map: Record<string, number> = {};
    for (const l of activeLeads) {
      const setor = (l as any).setorAtividade?.trim() || "Não especificado";
      map[setor] = (map[setor] ?? 0) + 1;
    }
    return Object.entries(map)
      .map(([setor, count]) => ({ setor, count }))
      .sort((a, b) => b.count - a.count);
  }, [activeLeads]);

  // 2. Por comercial
  const comercialData = useMemo(() => {
    const map: Record<string, { count: number; id: number | null }> = {};
    for (const l of activeLeads) {
      const nome = l.comercialNome || "Não atribuído";
      if (!map[nome]) map[nome] = { count: 0, id: l.comercialId ?? null };
      map[nome].count++;
    }
    return Object.entries(map)
      .map(([nome, { count, id }]) => ({ nome, count, id }))
      .sort((a, b) => b.count - a.count);
  }, [activeLeads]);

  // 3. Por potencial (baseado em volume de negócios)
  const potencialData = useMemo(() => {
    let excelente = 0, bom = 0, baixo = 0, sem = 0;
    for (const l of activeLeads) {
      const pot = getPotencialFromVolume((l as any).volumeNegocios);
      if (pot === "excelente") excelente++;
      else if (pot === "bom") bom++;
      else if (pot === "baixo") baixo++;
      else sem++;
    }
    const result = [];
    if (excelente > 0) result.push({ name: "Excelente", value: excelente, color: "#10b981" });
    if (bom > 0) result.push({ name: "Bom Potencial", value: bom, color: "#3b82f6" });
    if (baixo > 0) result.push({ name: "Potencial Baixo", value: baixo, color: "#f59e0b" });
    if (sem > 0) result.push({ name: "Sem dados", value: sem, color: "#94a3b8" });
    return result;
  }, [activeLeads]);

  // 4. Entradas mensais (últimos 12 meses)
  const mensalData = useMemo(() => {
    const now = new Date();
    const months: { key: string; label: string; count: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      months.push({ key, label: `${MESES_PT[d.getMonth()]} ${d.getFullYear()}`, count: 0 });
    }
    for (const l of activeLeads) {
      if (!l.dataEntrada) continue;
      const d = new Date(l.dataEntrada);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const slot = months.find((m) => m.key === key);
      if (slot) slot.count++;
    }
    return months;
  }, [activeLeads]);

  // KPIs rápidos
  const totalAtivas = activeLeads.length;
  const totalExcelente = potencialData.find((p) => p.name === "Excelente")?.value ?? 0;
  const totalSetores = new Set(activeLeads.map((l) => (l as any).setorAtividade).filter(Boolean)).size;
  const totalComerciais = comerciais?.length ?? 0;

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64 text-muted-foreground">A carregar analítica...</div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="mb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <h1 className="text-3xl font-display font-bold text-foreground mb-2">Analítica</h1>
        <p className="text-muted-foreground">Visão analítica das leads ativas por setor, comercial, potencial e evolução mensal.</p>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8 animate-in fade-in slide-in-from-bottom-6 duration-700">
        {[
          { label: "Leads Ativas", value: totalAtivas, bg: "from-indigo-500 to-blue-500" },
          { label: "Potencial Excelente", value: totalExcelente, bg: "from-emerald-400 to-teal-500" },
          { label: "Setores Distintos", value: totalSetores, bg: "from-amber-400 to-orange-500" },
          { label: "Comerciais", value: totalComerciais, bg: "from-violet-500 to-purple-500" },
        ].map(({ label, value, bg }) => (
          <div key={label} className="bg-card rounded-2xl border border-border/50 shadow-sm p-5 relative overflow-hidden group hover:shadow-md transition-all">
            <div className={cn("absolute inset-0 bg-gradient-to-br opacity-5 group-hover:opacity-10 transition-opacity", bg)} />
            <p className="text-sm text-muted-foreground mb-1 relative">{label}</p>
            <p className="text-3xl font-display font-bold text-foreground relative">{value}</p>
          </div>
        ))}
      </div>

      {/* Top row: Setor + Comercial */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-100">

        {/* Empresas por Setor */}
        <SectionCard
          title="Empresas por Setor de Atividade"
          subtitle="Clique numa barra para ver as leads desse setor"
          icon={Building2}
          iconColor="bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400"
        >
          {setorData.length === 0 ? (
            <EmptyState message="Nenhum setor de atividade registado." />
          ) : (
            <ResponsiveContainer width="100%" height={Math.max(200, setorData.length * 44)}>
              <BarChart
                data={setorData}
                layout="vertical"
                margin={{ top: 0, right: 24, left: 0, bottom: 0 }}
                style={{ cursor: "pointer" }}
                onClick={(data) => {
                  if (data?.activePayload?.[0]?.payload?.setor) {
                    const setor = data.activePayload[0].payload.setor;
                    setLocation(`/leads?setor=${encodeURIComponent(setor)}`);
                  }
                }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                />
                <YAxis
                  type="category"
                  dataKey="setor"
                  width={140}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                />
                <Tooltip
                  content={<CustomTooltipBar />}
                  cursor={{ fill: "hsl(var(--muted))", opacity: 0.5 }}
                />
                <Bar dataKey="count" name="Leads" radius={[0, 6, 6, 0]} maxBarSize={28}>
                  {setorData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </SectionCard>

        {/* Por Comercial */}
        <SectionCard
          title="Leads por Comercial"
          subtitle="Clique numa barra para ver as leads desse comercial"
          icon={BarChart2}
          iconColor="bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400"
        >
          {comercialData.length === 0 ? (
            <EmptyState message="Nenhuma lead atribuída." />
          ) : (
            <ResponsiveContainer width="100%" height={Math.max(200, comercialData.length * 52)}>
              <BarChart
                data={comercialData}
                layout="vertical"
                margin={{ top: 0, right: 24, left: 0, bottom: 0 }}
                style={{ cursor: "pointer" }}
                onClick={(data) => {
                  const payload = data?.activePayload?.[0]?.payload;
                  if (!payload) return;
                  if (payload.id != null) {
                    setLocation(`/leads?comercialId=${payload.id}`);
                  } else {
                    setLocation(`/leads?comercialId=0`);
                  }
                }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                />
                <YAxis
                  type="category"
                  dataKey="nome"
                  width={130}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                />
                <Tooltip
                  content={<CustomTooltipBar />}
                  cursor={{ fill: "hsl(var(--muted))", opacity: 0.5 }}
                />
                <Bar dataKey="count" name="Leads" radius={[0, 6, 6, 0]} maxBarSize={28}>
                  {comercialData.map((_, i) => (
                    <Cell key={i} fill={COLORS[(i + 4) % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </SectionCard>
      </div>

      {/* Bottom row: Potencial + Entradas Mensais */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200">

        {/* Por Potencial */}
        <SectionCard
          title="Distribuição por Potencial"
          subtitle="Elevado (≥ 10 000€) vs Fraco (< 10 000€)"
          icon={PieIcon}
          iconColor="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
        >
          {potencialData.length === 0 ? (
            <EmptyState message="Nenhum dado de potencial." />
          ) : (
            <>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={potencialData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={3}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {potencialData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number, name: string) => [`${value} leads`, name]}
                    contentStyle={{ borderRadius: "12px", border: "1px solid hsl(var(--border))", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-col gap-2 mt-2">
                {potencialData.map((p) => (
                  <div key={p.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full shrink-0" style={{ background: p.color }} />
                      <span className="text-foreground/80">{p.name}</span>
                    </div>
                    <span className="font-semibold text-foreground">{p.value}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </SectionCard>

        {/* Entradas Mensais */}
        <div className="lg:col-span-2">
          <SectionCard
            title="Entradas Mensais"
            subtitle="Leads recebidas nos últimos 12 meses"
            icon={TrendingUp}
            iconColor="bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400"
          >
            {mensalData.every((m) => m.count === 0) ? (
              <EmptyState message="Sem entradas registadas nos últimos 12 meses." />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={mensalData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorMensal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                    dy={10}
                    interval={1}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  />
                  <Tooltip content={<CustomTooltipArea />} />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="Entradas"
                    stroke="#6366f1"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorMensal)"
                    dot={{ r: 4, fill: "#6366f1", strokeWidth: 0 }}
                    activeDot={{ r: 6 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </SectionCard>
        </div>
      </div>
    </AppLayout>
  );
}
