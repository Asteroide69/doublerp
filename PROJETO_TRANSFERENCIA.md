# Guia de Transferência e Documentação - Double ERP Nexus Pro

Este documento contém todas as informações críticas necessárias para replicar ou transferir este projeto para uma nova conta no AI Studio, incluindo configurações de banco de dados, credenciais e visão geral do sistema.

## 1. Visão Geral do Sistema
O **Double ERP** é um sistema de gestão completo desenvolvido em React (Vite) + Express (Node.js) com PostgreSQL.

### Módulos Principais:
- **Dashboard Nexus:** Visão geral de vendas, estoque baixo e aniversariantes do dia.
- **Vendas (PDV):** Registro de vendas com múltiplos métodos de pagamento, integração com maquininhas e baixa automática de estoque.
- **Estoque:** Cadastro de produtos por categoria, histórico de movimentações e controle de custos.
- **Financeiro:** Gestão de despesas (Pendente/Pago), DRE Anual, fluxo de caixa e gestão de taxas de maquininhas.
- **Clientes:** Cadastro detalhado de clientes e histórico.
- **PC Builds:** Montagem de orçamentos e listas de peças para setups personalizados.
- **Gestão de Equipe:** Sistema de permissões (RBAC) para diferentes níveis de acesso.

---

## 2. Configurações de Banco de Dados (PostgreSQL)

O sistema utiliza PostgreSQL rodando via Docker.

### Credenciais de Acesso:
- **Host:** `db` (interno ao docker) ou `localhost` (se acessado via túnel do AI Studio)
- **Porta:** `5432`
- **Banco de Dados (DB Name):** `double_erp`
- **Usuário:** `postgres`
- **Senha:** `double_password`

### Acesso via pgAdmin:
- **Interface Web:** Porta `5052`
- **Login:** `admin@admin.com`
- **Senha pgAdmin:** `admin`

---

## 3. Credenciais do Aplicativo

### Login Administrativo (Padrão):
- **Usuário:** `admin`
- **Senha:** `admin123`
*Nota: Este usuário é criado automaticamente na primeira execução do servidor (Seed Data).*

---

## 4. Estrutura de Arquivos Importante
Arquivos que você deve garantir que sejam copiados ou verificados:
- `server.ts`: Toda a lógica de API e esquema do banco de dados (SQL).
- `src/App.tsx`: Toda a interface frontend.
- `docker-compose.yml`: Definição dos serviços de infraestrutura (App, DB, pgAdmin).
- `package.json`: Dependências do projeto.

---

## 5. Esquema do Banco de Dados (Tabelas)
O sistema gerencia as seguintes tabelas automaticamente:
- `usuarios`: Autenticação e Permissões.
- `categorias`: Categorias de produtos.
- `produtos`: Itens em estoque.
- `vendas`: Cabeçalho das vendas.
- `itens_venda`: Produtos vinculados a cada venda.
- `venda_pagamentos`: Detalhamento de formas de pagamento e taxas.
- `clientes`: Dados dos consumidores.
- `despesas`: Contas a pagar e histórico financeiro.
- `maquininhas`: Configuração de taxas de cartões.
- `caixa`: Saldo físico do estabelecimento.
- `montagens_pc`: Projetos de montagem.
- `logs_auditoria`: Rastreio de ações críticas.

---

## 6. Instruções para Nova Instalação
1. Copie todo o código para o novo ambiente do AI Studio.
2. Certifique-se de que a variável de ambiente `GEMINI_API_KEY` esteja configurada.
3. Execute o servidor. O sistema irá inicializar o banco de dados automaticamente caso ele esteja vazio.
4. Para restaurar dados do pgAdmin, utilize as credenciais na Seção 2.

---
**Documentação gerada em:** 07 de Maio de 2026
**Versão do ERP:** v4.0 Nexus Pro
