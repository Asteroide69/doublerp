# Guia de Implementação e Manutenção - Double ERP Nexus Pro

Este guia atualizado contém as instruções para implementar, atualizar e manter o **Double ERP** no seu ambiente de produção (TrueNAS/Docker).

## 🚀 1. Atualização do Sistema
Sempre que desejar atualizar o sistema com as novas funcionalidades (Gestão de Equipe, Fluxo de Caixa, PDV Nexus):

1. **Via GitHub (Recomendado):**
   ```bash
   cd /seu/diretorio/double_erp
   git pull origin main
   docker-compose up -d --build
   ```

2. **Via ZIP:**
   - Exclua os arquivos antigos (exceto a pasta `pgdata` se estiver usando PGlite, ou mantenha seu banco externo).
   - Extraia os novos arquivos.
   - Rode: `docker-compose up -d --build`

## 🛠️ 2. Variáveis de Ambiente (.env)
Certifique-se de que seu arquivo `.env` reflita as configurações atuais do ecossistema:

```env
# Banco de Dados PostgreSQL Interno (Docker)
PG_HOST=db
PG_PORT=5432
PG_DB=double_erp
PG_USER=postgres
PG_PASSWORD=double_password

# Configurações do pgAdmin
PGADMIN_DEFAULT_EMAIL=admin@admin.com
PGADMIN_DEFAULT_PASSWORD=admin

# Chave da IA (Obrigatória para funções inteligentes)
GEMINI_API_KEY=SUA_CHAVE_AQUI
```

## 🔐 3. Acesso ao Sistema
Após o deploy, utilize as credenciais padrão de primeiro acesso:

- **ERP (Interface):**
  - **Usuário:** `admin`
  - **Senha:** `admin123`

- **pgAdmin (Banco de Dados):**
  - **URL:** `http://IP_DO_SERVIDOR:5052`
  - **E-mail:** `admin@admin.com`
  - **Senha:** `admin`
  - **Servidor no pgAdmin:** Host `db`, Usuário `postgres`, Senha `double_password`.

## 🐳 4. Comandos de Manutenção Úteis
Documentação rápida para operação via SSH:

- **Ver Logs em Tempo Real:**
  ```bash
  docker logs -f erp-web
  ```

- **Reiniciar Serviços:**
  ```bash
  docker-compose restart
  ```

- **Limpar Containers e Iniciar do Zero (Sem perder dados do DB):**
  ```bash
  docker-compose down
  docker-compose up -d
  ```

## 🗄️ 5. Sincronização e Backup
O sistema reconstrói o esquema do banco de dados automaticamente ao iniciar (`server.ts`). Caso precise migrar dados manuais:
1. Acesse o **pgAdmin**.
2. Utilize a Ferramenta de Consulta (Query Tool).
3. Cole os comandos SQL necessários.

---
**Versão Atual:** v4.0 Nexus Pro (Full Stack React/Express)
**Data da Última Atualização:** Maio 2026
