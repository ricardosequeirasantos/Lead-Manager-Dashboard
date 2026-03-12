import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useComerciais, useCreateComercial, useDeleteComercial } from "@/hooks/use-comerciais";
import { UserCircle, Trash2, Plus, Users, Mail, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const comercialSchema = z.object({
  nome: z.string().min(2, "Nome é obrigatório"),
  email: z.string().email("Email inválido"),
});

export default function ComerciaisList() {
  const { data: comerciais, isLoading } = useComerciais();
  const createMutation = useCreateComercial();
  const deleteMutation = useDeleteComercial();
  
  const [isModalOpen, setIsModalOpen] = useState(false);

  const form = useForm<z.infer<typeof comercialSchema>>({
    resolver: zodResolver(comercialSchema),
    defaultValues: { nome: "", email: "" }
  });

  const onSubmit = async (data: z.infer<typeof comercialSchema>) => {
    try {
      await createMutation.mutateAsync({ data });
      setIsModalOpen(false);
      form.reset();
    } catch (e) {
      console.error("Erro ao criar comercial", e);
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Tem a certeza que deseja remover este comercial? As leads associadas perderão a atribuição.")) {
      deleteMutation.mutate({ id });
    }
  };

  return (
    <AppLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground mb-1">Equipa Comercial</h1>
          <p className="text-muted-foreground">Gira os membros da equipa e as suas atribuições.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-medium bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 transition-all duration-200"
        >
          <Plus className="w-5 h-5" />
          Adicionar Comercial
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-8 duration-700">
        {isLoading ? (
          <div className="col-span-full p-12 text-center text-muted-foreground">A carregar equipa...</div>
        ) : comerciais?.length === 0 ? (
          <div className="col-span-full bg-card border border-border/50 rounded-2xl p-12 text-center">
            <Users className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="text-xl font-display font-semibold mb-2">Sem comerciais</h3>
            <p className="text-muted-foreground">Adicione membros à equipa para lhes atribuir leads.</p>
          </div>
        ) : (
          comerciais?.map((comercial) => (
            <div key={comercial.id} className="bg-card rounded-2xl border border-border/50 p-6 shadow-sm hover:shadow-md transition-all group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-bl-full -mr-4 -mt-4" />
              
              <div className="flex items-start justify-between mb-4 relative z-10">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary/20 to-blue-500/20 text-primary flex items-center justify-center font-display font-bold text-xl border border-primary/10">
                  {comercial.nome.charAt(0)}
                </div>
                <button 
                  onClick={() => handleDelete(comercial.id)}
                  className="p-2 text-muted-foreground hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                  title="Remover Comercial"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="relative z-10">
                <h3 className="text-lg font-display font-bold text-foreground">{comercial.nome}</h3>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1 mb-4">
                  <Mail className="w-3.5 h-3.5" />
                  {comercial.email}
                </div>
                
                <div className="bg-muted/50 rounded-xl p-3 flex justify-between items-center border border-border/30">
                  <span className="text-sm font-medium text-foreground/80">Leads Atribuídas</span>
                  <span className="px-2.5 py-1 bg-background rounded-lg font-bold text-primary border border-border/50 shadow-sm">
                    {comercial.totalLeads}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal / Dialog for New Comercial */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card w-full max-w-md rounded-2xl shadow-2xl border border-border/50 overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-border/50 flex items-center justify-between bg-muted/20">
              <h3 className="text-lg font-display font-bold">Novo Comercial</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-muted rounded-full transition-colors">
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>
            
            <form onSubmit={form.handleSubmit(onSubmit)} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground/80">Nome Completo</label>
                <input 
                  {...form.register("nome")}
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none"
                  placeholder="Ex: Ana Costa"
                />
                {form.formState.errors.nome && <span className="text-xs text-destructive">{form.formState.errors.nome.message}</span>}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground/80">Endereço de Email</label>
                <input 
                  {...form.register("email")}
                  className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none"
                  placeholder="ana.costa@empresa.com"
                />
                {form.formState.errors.email && <span className="text-xs text-destructive">{form.formState.errors.email.message}</span>}
              </div>

              <div className="pt-4 flex gap-3">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-3 rounded-xl font-medium bg-muted hover:bg-muted/80 text-foreground transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={createMutation.isPending}
                  className="flex-1 px-4 py-3 rounded-xl font-semibold bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all"
                >
                  {createMutation.isPending ? "A guardar..." : "Adicionar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
