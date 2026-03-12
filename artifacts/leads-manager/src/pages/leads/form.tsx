import { useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useCreateLead, useUpdateLead, useLead } from "@/hooks/use-leads";
import { useComerciais } from "@/hooks/use-comerciais";
import { useRoute, useLocation, Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Save, Building2, User, Mail, Phone, Clock, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

// Schema validation mapping directly to our API expectations
const leadSchema = z.object({
  nome: z.string().min(2, "Nome é obrigatório"),
  email: z.string().email("Email inválido"),
  telefone: z.string().optional().nullable(),
  empresa: z.string().optional().nullable(),
  descricao: z.string().optional().nullable(),
  status: z.enum(["nova", "atribuida", "contactada", "potencial", "perdida"]).default("nova"),
  comercialId: z.coerce.number().optional().nullable(),
  dataEnvioComercial: z.string().optional().nullable(),
  dataUltimoContacto: z.string().optional().nullable(),
});

type LeadFormValues = z.infer<typeof leadSchema>;

export default function LeadForm() {
  const [, setLocation] = useLocation();
  const [match, params] = useRoute("/leads/:id");
  const isEdit = match && params?.id !== "nova";
  const leadId = isEdit ? Number(params?.id) : null;

  const { data: leadData, isLoading: leadLoading } = useLead(leadId as number);
  const { data: comerciais } = useComerciais();
  
  const createMutation = useCreateLead();
  const updateMutation = useUpdateLead();

  const form = useForm<LeadFormValues>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      nome: "",
      email: "",
      telefone: "",
      empresa: "",
      descricao: "",
      status: "nova",
      comercialId: null,
      dataEnvioComercial: "",
      dataUltimoContacto: "",
    }
  });

  useEffect(() => {
    if (isEdit && leadData) {
      form.reset({
        nome: leadData.nome,
        email: leadData.email,
        telefone: leadData.telefone || "",
        empresa: leadData.empresa || "",
        descricao: leadData.descricao || "",
        status: leadData.status,
        comercialId: leadData.comercialId || null,
        dataEnvioComercial: leadData.dataEnvioComercial ? new Date(leadData.dataEnvioComercial).toISOString().slice(0, 16) : "",
        dataUltimoContacto: leadData.dataUltimoContacto ? new Date(leadData.dataUltimoContacto).toISOString().slice(0, 16) : "",
      });
    }
  }, [isEdit, leadData, form]);

  const onSubmit = async (data: LeadFormValues) => {
    try {
      // Clean up empty strings to null for optional fields to match strict API contracts
      const cleanData = {
        ...data,
        telefone: data.telefone || null,
        empresa: data.empresa || null,
        descricao: data.descricao || null,
        dataEnvioComercial: data.dataEnvioComercial ? new Date(data.dataEnvioComercial).toISOString() : null,
        dataUltimoContacto: data.dataUltimoContacto ? new Date(data.dataUltimoContacto).toISOString() : null,
      };

      if (isEdit && leadId) {
        await updateMutation.mutateAsync({ id: leadId, data: cleanData });
      } else {
        await createMutation.mutateAsync({ data: cleanData });
      }
      setLocation("/leads");
    } catch (error) {
      console.error("Erro ao guardar:", error);
      alert("Ocorreu um erro ao guardar a lead.");
    }
  };

  const InputWrapper = ({ label, error, children, icon: Icon }: any) => (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-semibold text-foreground/80 flex items-center gap-2">
        {Icon && <Icon className="w-4 h-4 text-muted-foreground" />}
        {label}
      </label>
      {children}
      {error && <span className="text-xs text-destructive mt-1 font-medium">{error.message}</span>}
    </div>
  );

  const isPending = createMutation.isPending || updateMutation.isPending;

  if (isEdit && leadLoading) {
    return <AppLayout><div className="p-8 text-center">A carregar...</div></AppLayout>;
  }

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-8 animate-in fade-in slide-in-from-left-4 duration-500">
          <Link href="/leads" className="p-2 bg-card border border-border rounded-xl hover:bg-muted transition-colors">
            <ArrowLeft className="w-5 h-5 text-muted-foreground" />
          </Link>
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">
              {isEdit ? "Editar Lead" : "Nova Lead"}
            </h1>
            <p className="text-muted-foreground">Preencha os detalhes do contacto comercial.</p>
          </div>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-700">
          <div className="bg-card rounded-2xl border border-border/50 shadow-lg p-6 md:p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
              
              <div className="md:col-span-2 pb-4 border-b border-border/50 mb-2">
                <h3 className="text-lg font-display font-semibold text-foreground flex items-center gap-2">
                  <User className="w-5 h-5 text-primary" /> Informação Principal
                </h3>
              </div>

              <InputWrapper label="Nome do Contacto *" error={form.formState.errors.nome}>
                <input 
                  {...form.register("nome")}
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground placeholder:text-muted-foreground"
                  placeholder="Ex: João Silva"
                />
              </InputWrapper>

              <InputWrapper label="Email *" error={form.formState.errors.email} icon={Mail}>
                <input 
                  {...form.register("email")}
                  type="email"
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground placeholder:text-muted-foreground"
                  placeholder="joao.silva@empresa.com"
                />
              </InputWrapper>

              <InputWrapper label="Telefone" error={form.formState.errors.telefone} icon={Phone}>
                <input 
                  {...form.register("telefone")}
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground placeholder:text-muted-foreground"
                  placeholder="+351 900 000 000"
                />
              </InputWrapper>

              <InputWrapper label="Empresa" error={form.formState.errors.empresa} icon={Building2}>
                <input 
                  {...form.register("empresa")}
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground placeholder:text-muted-foreground"
                  placeholder="Nome da Empresa Lda."
                />
              </InputWrapper>

              <div className="md:col-span-2 pt-6 pb-4 border-b border-border/50 mb-2 mt-4">
                <h3 className="text-lg font-display font-semibold text-foreground flex items-center gap-2">
                  <Clock className="w-5 h-5 text-primary" /> Estado e Atribuição
                </h3>
              </div>

              <InputWrapper label="Estado da Lead" error={form.formState.errors.status}>
                <select 
                  {...form.register("status")}
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground font-medium"
                >
                  <option value="nova">Nova</option>
                  <option value="atribuida">Atribuída</option>
                  <option value="contactada">Contactada</option>
                  <option value="potencial">Potencial</option>
                  <option value="perdida">Perdida</option>
                </select>
              </InputWrapper>

              <InputWrapper label="Comercial Atribuído" error={form.formState.errors.comercialId}>
                <select 
                  {...form.register("comercialId")}
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground"
                >
                  <option value="">Não atribuído</option>
                  {comerciais?.map(c => (
                    <option key={c.id} value={c.id}>{c.nome}</option>
                  ))}
                </select>
              </InputWrapper>

              <InputWrapper label="Data de Envio para Comercial" error={form.formState.errors.dataEnvioComercial}>
                <input 
                  {...form.register("dataEnvioComercial")}
                  type="datetime-local"
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground"
                />
              </InputWrapper>

              <InputWrapper label="Data do Último Contacto" error={form.formState.errors.dataUltimoContacto}>
                <input 
                  {...form.register("dataUltimoContacto")}
                  type="datetime-local"
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground"
                />
              </InputWrapper>

              <div className="md:col-span-2">
                <InputWrapper label="Notas / Descrição" error={form.formState.errors.descricao} icon={FileText}>
                  <textarea 
                    {...form.register("descricao")}
                    rows={4}
                    className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground placeholder:text-muted-foreground resize-none"
                    placeholder="Adicione detalhes importantes sobre as necessidades da lead..."
                  />
                </InputWrapper>
              </div>

            </div>
          </div>

          <div className="flex items-center justify-end gap-4 pt-4">
            <Link 
              href="/leads"
              className="px-6 py-3 rounded-xl font-medium text-foreground hover:bg-muted transition-colors"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={isPending}
              className={cn(
                "px-8 py-3 rounded-xl font-semibold flex items-center gap-2 transition-all duration-200",
                "bg-gradient-to-r from-primary to-primary/90 text-primary-foreground shadow-lg shadow-primary/25",
                "hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5",
                "disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              )}
            >
              {isPending ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Save className="w-5 h-5" />
              )}
              {isEdit ? "Guardar Alterações" : "Criar Lead"}
            </button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
