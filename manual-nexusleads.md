# Manual de Utilizador — NexusLeads
**Gestão de Leads Comerciais**
Versão 1.0 · Anturio

---

## Índice

1. [Introdução](#1-introdução)
2. [Acesso ao Sistema](#2-acesso-ao-sistema)
3. [Dashboard](#3-dashboard)
4. [Leads](#4-leads)
   - 4.1 [Lista de Leads](#41-lista-de-leads)
   - 4.2 [Criar uma Nova Lead](#42-criar-uma-nova-lead)
   - 4.3 [Importar Lead por Email (Typeform)](#43-importar-lead-por-email-typeform)
   - 4.4 [Editar uma Lead](#44-editar-uma-lead)
   - 4.5 [Arquivar uma Lead](#45-arquivar-uma-lead)
   - 4.6 [Enviar Notificação ao Comercial](#46-enviar-notificação-ao-comercial)
   - 4.7 [Consultar Racius](#47-consultar-racius)
5. [Leads Arquivadas](#5-leads-arquivadas)
6. [Comerciais](#6-comerciais)
7. [Utilizadores (Administradores)](#7-utilizadores-administradores)
8. [Perfis de Acesso](#8-perfis-de-acesso)
9. [Estados das Leads](#9-estados-das-leads)
10. [Indicador de Potencial](#10-indicador-de-potencial)
11. [Resolução de Problemas](#11-resolução-de-problemas)

---

## 1. Introdução

O **NexusLeads** é uma plataforma de gestão de leads comerciais desenvolvida para a Anturio. Permite acompanhar todo o ciclo de vida de um potencial cliente — desde a receção do primeiro contacto até à conversão ou perda — com controlo de datas, atribuição de comerciais e análise de desempenho.

### Funcionalidades principais

- Criação e edição de leads com múltiplos campos
- Importação automática de dados a partir de emails/Typeform
- Atribuição de leads a comerciais
- Acompanhamento de datas (entrada, último contacto, dias sem contacto)
- Dashboard com indicadores de desempenho
- Indicador de potencial baseado na gama máxima
- Integração com Racius (consulta de empresas por NIF)
- Controlo de acessos por perfil (Administrador / Visualizador)

---

## 2. Acesso ao Sistema

### Iniciar sessão

Ao abrir a aplicação, é apresentada a página de login.

1. Introduza o seu **Email**
2. Introduza a sua **Password**
3. Clique em **Entrar**

Se as credenciais estiverem corretas, será redirecionado para o Dashboard.

### Credenciais de administrador padrão

| Campo | Valor |
|-------|-------|
| Email | ricardo.sequeira@anturio.com |
| Password | anturio2024 |

> ⚠️ Recomenda-se alterar a password após o primeiro acesso.

### Terminar sessão

No canto superior direito da barra lateral, clique no ícone de **Sair** junto ao seu nome.

---

## 3. Dashboard

O Dashboard é a página inicial após o login e apresenta uma visão geral do estado atual das leads.

### Indicadores principais (KPIs)

| Indicador | O que significa |
|-----------|----------------|
| **Total de Leads** | Número total de leads ativas no sistema |
| **Potencial Elevado** | Leads com gama máxima ≥ 10.000€ |
| **Convertidas** | Leads com estado "Convertida" |
| **Sem Contacto (+5 dias)** | Leads sem registo de contacto há mais de 5 dias |
| **Perdidas** | Leads com estado "Perdida" |

### Gráfico — Entradas da Semana

Mostra o número de leads recebidas nos últimos 7 dias sob a forma de um gráfico de área. Permite perceber rapidamente a cadência de entrada de novos potenciais clientes.

### Tabela — Leads Recentes

Lista das 5 leads mais recentes com o nome do contacto, comercial atribuído, estado atual e data de entrada.

### Taxas de Conversão por Comercial

Tabela que mostra, para cada comercial:
- Número total de leads atribuídas
- Número de leads convertidas
- Taxa de conversão em percentagem

---

## 4. Leads

### 4.1 Lista de Leads

Aceda ao menu **Leads** na barra lateral para ver todas as leads ativas.

#### Colunas da tabela

| Coluna | Descrição |
|--------|-----------|
| **Contacto** | Nome, email e telefone do potencial cliente |
| **Empresa / Setor** | Nome da empresa e setor de atividade |
| **Potencial** | Elevado ✅ ou Fraco ⚠️ (baseado na gama máxima) |
| **Estado** | Estado atual da lead com cor correspondente |
| **Comercial** | Comercial responsável pela lead |
| **Entrada** | Data em que a lead entrou no sistema |
| **Últ. Contacto** | Data do último contacto registado e dias decorridos |
| **Ações** | Botões para editar, arquivar ou eliminar |

#### Filtros disponíveis

- **Pesquisa global** — barra no topo da página, filtra por nome, empresa ou email
- **Filtro por estado** — botões no topo da lista (Todas, Nova, Atribuída, Contactada, Potencial, Perdida)
- **Filtro por comercial** — menu suspenso para ver apenas as leads de um comercial específico

#### Alertas visuais

- Linha **amarela/laranja**: lead sem contacto há mais de 5 dias
- Linha **vermelha**: lead com estado "Perdida"

### 4.2 Criar uma Nova Lead

1. Clique no botão **+ Nova Lead** (canto superior direito da lista de leads)
2. Preencha os campos do formulário (ver tabela abaixo)
3. Clique em **Guardar Lead**

#### Campos do formulário

| Campo | Obrigatório | Descrição |
|-------|-------------|-----------|
| **Nome** | Sim | Nome completo do contacto |
| **Email** | Não | Endereço de email do contacto |
| **Telefone** | Não | Número de telefone |
| **Empresa** | Não | Nome da empresa |
| **NIF** | Não | Número de Identificação Fiscal (validação automática) |
| **Setor de Atividade** | Não | Setor de negócio da empresa |
| **Gama Máxima** | Não | Valor máximo estimado do negócio (ex: 15.000€) |
| **Descrição** | Não | Notas adicionais sobre a lead |
| **Estado** | Sim | Estado atual (Nova, Atribuída, Contactada, etc.) |
| **Origem** | Não | Como chegou a lead (Typeform, Email, etc.) |
| **Comercial** | Não | Comercial responsável |
| **Data de Entrada** | Sim | Preenchida automaticamente com a data atual |
| **Último Contacto** | Não | Data do contacto mais recente |

### 4.3 Importar Lead por Email (Typeform)

Esta funcionalidade permite criar uma lead automaticamente a partir do conteúdo de um email recebido via Typeform ou outro formulário.

#### Como usar

1. Na página de criação/edição de lead, clique em **Importar por Email**
2. Cole o texto completo do email recebido na caixa de texto
3. Clique em **Analisar**
4. A aplicação detecta automaticamente os campos e apresenta uma pré-visualização
5. Reveja os dados encontrados
6. Clique em **Aplicar** para preencher o formulário

#### Campos reconhecidos automaticamente

O sistema reconhece os seguintes campos com base em padrões de texto:

- Nome / Name
- Email
- Telefone / Phone
- Empresa / Company
- NIF
- Setor de atividade / Sector
- Gama máxima / Budget

> **Dica:** Funciona melhor com emails gerados pelo Typeform, mas também reconhece formatos de email comuns.

### 4.4 Editar uma Lead

1. Na lista de leads, clique em qualquer linha para abrir a lead
   — ou clique no ícone de **lápis** (✏️) na coluna de ações
2. Altere os campos pretendidos
3. Clique em **Guardar Lead**

### 4.5 Arquivar uma Lead

Arquivar remove a lead da lista principal sem a eliminar permanentemente. Use esta opção para leads perdidas ou inativas.

1. Na lista de leads, clique no ícone de **arquivo** na coluna de ações
2. Confirme a ação
3. A lead passa para a secção **Arquivadas**

> As leads arquivadas podem ser **restauradas** a qualquer momento.

### 4.6 Enviar Notificação ao Comercial

Dentro de uma lead, pode gerar um email pré-formatado para enviar ao comercial atribuído.

1. Abra a lead
2. Clique em **Notificar Comercial**
3. O seu cliente de email abre automaticamente com o assunto e corpo já preenchidos com os dados da lead
4. Reveja e envie

### 4.7 Consultar Racius

O Racius é uma plataforma portuguesa de consulta de informação empresarial. A aplicação permite aceder diretamente ao Racius com base no NIF ou nome da empresa.

1. Abra a lead que tem o NIF ou empresa preenchidos
2. Clique no botão **Racius**
3. O browser abre uma nova aba com a pesquisa correspondente

---

## 5. Leads Arquivadas

Aceda ao menu **Arquivadas** na barra lateral.

Esta secção apresenta todas as leads que foram arquivadas. A tabela tem as mesmas colunas da lista principal.

### Restaurar uma lead arquivada

1. Na lista de arquivadas, clique no ícone de **restauro** na coluna de ações
2. A lead volta para a lista principal com o estado original

### Eliminar permanentemente

1. Clique no ícone de **lixo** (🗑️) na coluna de ações
2. Confirme a eliminação

> ⚠️ A eliminação é permanente e irreversível.

---

## 6. Comerciais

Aceda ao menu **Comerciais** na barra lateral.

Esta secção permite gerir a equipa comercial. Cada comercial pode ser atribuído a leads.

### Ver comerciais

A página mostra todos os comerciais em formato de grelha, com:
- Nome
- Número de leads atribuídas

### Adicionar um comercial

1. Clique em **+ Novo Comercial**
2. Introduza o nome
3. Clique em **Guardar**

### Editar um comercial

1. Clique no ícone de **lápis** no cartão do comercial
2. Altere o nome
3. Clique em **Guardar**

### Eliminar um comercial

1. Clique no ícone de **lixo** no cartão do comercial
2. Confirme a eliminação

> ⚠️ Só disponível para administradores. Eliminar um comercial não elimina as leads associadas.

---

## 7. Utilizadores (Administradores)

Aceda ao menu **Utilizadores** na barra lateral. *Esta secção só é visível para administradores.*

### Criar um utilizador

1. Clique em **+ Novo Utilizador**
2. Preencha:
   - **Nome**
   - **Email**
   - **Password**
   - **Perfil** (Administrador ou Visualizador)
3. Clique em **Criar**

### Alterar perfil de um utilizador

1. Na lista de utilizadores, clique no ícone de **edição**
2. Altere o perfil entre Administrador e Visualizador
3. Guarde

### Eliminar um utilizador

1. Clique no ícone de **lixo** junto ao utilizador
2. Confirme a eliminação

> Não é possível eliminar a sua própria conta.

---

## 8. Perfis de Acesso

O sistema tem dois perfis de acesso:

| Funcionalidade | Administrador | Visualizador |
|----------------|:---:|:---:|
| Ver leads | ✅ | ✅ |
| Criar leads | ✅ | ❌ |
| Editar leads | ✅ | ❌ |
| Arquivar leads | ✅ | ❌ |
| Eliminar leads | ✅ | ❌ |
| Ver comerciais | ✅ | ✅ |
| Gerir comerciais | ✅ | ❌ |
| Ver utilizadores | ✅ | ❌ |
| Criar/editar utilizadores | ✅ | ❌ |
| Ver dashboard | ✅ | ✅ |
| Ver arquivadas | ✅ | ✅ |

---

## 9. Estados das Leads

As leads passam por diferentes estados ao longo do processo comercial:

| Estado | Cor | Significado |
|--------|-----|-------------|
| **Nova** | Azul | Lead recém-recebida, ainda não atribuída |
| **Atribuída** | Roxo | Atribuída a um comercial, aguarda primeiro contacto |
| **Contactada** | Amarelo | Primeiro contacto feito, em acompanhamento |
| **Potencial** | Verde | Com interesse confirmado, em negociação |
| **Convertida** | Verde escuro | Negócio fechado com sucesso |
| **Perdida** | Vermelho | Sem interesse ou sem resposta definitiva |

### Alerta de sem contacto

Quando uma lead está há **mais de 5 dias** sem registo de contacto, a linha fica destacada a **amarelo/laranja** como alerta visual.

---

## 10. Indicador de Potencial

O campo **Gama Máxima** representa o valor máximo estimado do negócio. Com base neste valor, o sistema calcula automaticamente o potencial da lead:

| Valor da Gama Máxima | Potencial | Visual |
|----------------------|-----------|--------|
| ≥ 10.000€ | Elevado | Badge verde ✅ |
| < 10.000€ | Fraco | Badge laranja ⚠️ |
| Não preenchido | — | Traço |

Este indicador aparece:
- Na **lista de leads** (coluna Potencial)
- No **formulário da lead** (calculado em tempo real)
- No **dashboard** (KPI de Potencial Elevado)

---

## 11. Resolução de Problemas

### Não consigo fazer login
- Verifique se o email e a password estão corretos
- As letras maiúsculas/minúsculas são relevantes na password
- Contacte o administrador para repor a password

### Não vejo o botão "Nova Lead"
- O seu perfil é **Visualizador** — não tem permissão para criar leads
- Contacte o administrador para alterar o seu perfil

### A importação de email não preencheu todos os campos
- Certifique-se de que colou o email completo, incluindo as respostas ao formulário
- Campos em formato muito diferente do esperado podem não ser reconhecidos
- Pode preencher os campos restantes manualmente após a importação

### O botão Racius não aparece
- O botão Racius só aparece quando a lead tem **NIF** ou **Empresa** preenchidos

### Uma lead desapareceu da lista
- Pode ter sido **arquivada** — verifique a secção Arquivadas
- Se foi eliminada, não é possível recuperar

---

*Manual elaborado para uso interno · Anturio · 2026*
