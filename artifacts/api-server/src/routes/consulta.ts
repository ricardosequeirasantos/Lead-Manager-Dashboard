import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { leadsTable, comerciaisTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

router.get("/consulta/:token", async (req, res) => {
  try {
    const { token } = req.params;

    const comercial = await db
      .select({
        id: comerciaisTable.id,
        nome: comerciaisTable.nome,
        email: comerciaisTable.email,
      })
      .from(comerciaisTable)
      .where(eq(comerciaisTable.tokenConsulta, token))
      .limit(1);

    if (comercial.length === 0) {
      return res.status(404).json({ error: "Link de consulta inválido." });
    }

    const c = comercial[0];

    const leads = await db
      .select({
        id: leadsTable.id,
        nome: leadsTable.nome,
        email: leadsTable.email,
        telefone: leadsTable.telefone,
        empresa: leadsTable.empresa,
        nif: leadsTable.nif,
        gamaMax: leadsTable.gamaMax,
        setorAtividade: leadsTable.setorAtividade,
        volumeNegocios: leadsTable.volumeNegocios,
        numTrabalhadores: leadsTable.numTrabalhadores,
        processarSalarios: leadsTable.processarSalarios,
        contabilidadeInterna: leadsTable.contabilidadeInterna,
        numUtilizadores: leadsTable.numUtilizadores,
        pontosVenda: leadsTable.pontosVenda,
        descricao: leadsTable.descricao,
        status: leadsTable.status,
        origem: leadsTable.origem,
        dataEntrada: leadsTable.dataEntrada,
        dataEnvioComercial: leadsTable.dataEnvioComercial,
        dataUltimoContacto: leadsTable.dataUltimoContacto,
      })
      .from(leadsTable)
      .where(and(eq(leadsTable.comercialId, c.id), eq(leadsTable.arquivada, false)))
      .orderBy(leadsTable.dataEntrada);

    return res.json({ comercial: c, leads });
  } catch (err) {
    console.error("Erro consulta:", err);
    return res.status(500).json({ error: "Erro interno." });
  }
});

export default router;
