# CRUD de Produtos em Nuvem — AWS EC2 + Supabase

Projeto 3 — Desenvolvimento de Software em Nuvem.

```
Navegador ──HTTP:80──▶ VM Front (AWS EC2, Nginx, HTML/CSS/JS)
    │
    └──HTTP:3000──▶ VM Back (AWS EC2, Node.js/Express, API REST) ──SSL──▶ Supabase (PostgreSQL)
```

- **Banco**: Supabase. O back end conecta no Postgres do Supabase pela connection string (`DATABASE_URL`).
- **VMs**: 2 instâncias **AWS EC2**, uma só com o back end e outra só com o front end.

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `database/schema.sql` | Cria a tabela `products` (id, created_at, name, description, price) + dados de exemplo |
| `backend/` | API REST Node.js (Express + pg) |
| `frontend/` | Front end HTML + CSS + JavaScript puro |
| `deploy/backend-setup.sh` | Script de configuração da VM do back end |
| `deploy/frontend-setup.sh` | Script de configuração da VM do front end |

## Rotas da API

| Método | Rota | Ação |
|---|---|---|
| GET | `/products` | Lista todos os produtos |
| GET | `/products/:id` | Consulta 1 produto pelo ID (404 se não existir) |
| POST | `/products` | Cadastra (`{ "name", "description", "price" }`) |
| PUT | `/products/:id` | Altera um produto |
| DELETE | `/products/:id` | Remove um produto |

## Melhorias exigidas (3,0 pts)

- **Campo descrição** (1,0): no cadastro e na edição; salvo na coluna `description`.
- **Botão update** (1,0): "Editar" abre um modal; "Salvar alterações" chama `PUT /products/:id`.
- **Tela de consulta por ID** (0,5): aba "Consultar por ID" chama `GET /products/:id`.
- **Visual melhorado** (0,5): cards, modal, toasts, filtro por nome, status da API, preço em R$, responsivo.
  A lista atualiza sem recarregar a página.

---

# Passo a passo

## 1. Banco no Supabase

1. Acesse https://supabase.com e entre (pode usar a conta do GitHub).
2. **New project**: nome `produtos`, defina uma **Database Password** e anote, região **East US (North Virginia)**
   (a mesma região das VMs deixa tudo mais rápido). Espere o projeto ficar pronto (~2 min).
3. No menu lateral, abra **SQL Editor > New query**, cole todo o `database/schema.sql` e clique em **Run**.
4. Em **Table Editor**, confira a tabela `products` com 4 linhas.
5. Clique no botão **Connect** no topo, aba **Connection String**, e em **Method** escolha **Session pooler**.
   Copie a string. Ela tem este formato:
   `postgresql://postgres.abcdefghij:[YOUR-PASSWORD]@aws-0-us-east-1.pooler.supabase.com:5432/postgres`
6. Troque `[YOUR-PASSWORD]` (incluindo os colchetes) pela senha do passo 2.

> Use o **Session pooler**, não a "Direct connection". A direct é só IPv6 e a VM EC2 padrão não
> consegue conectar nela.
>
> Se a senha tiver caracteres especiais (`@ # / ? % &`), troque-os na string: `@` vira `%40`,
> `#` vira `%23`. O mais fácil é criar uma senha só com letras e números
> (**Project Settings > Database > Reset database password**).
>
> Essa string contém a senha do banco. Ela vai **somente** no script da VM do back end, nunca no
> GitHub nem no front end.

## 2. Código no GitHub

Crie um repositório **público** no GitHub (ex.: `crud-produtos-nuvem`) e, nesta pasta, rode:

```powershell
git init
```
```powershell
git add .
```
```powershell
git commit -m "CRUD de produtos"
```
```powershell
git branch -M main
```
```powershell
git remote add origin https://github.com/SEU_USUARIO/crud-produtos-nuvem.git
```
```powershell
git push -u origin main
```

O `.gitignore` já impede que `.env` e `node_modules` sejam enviados.

## 3. VM do Back End (AWS EC2)

1. Console AWS (https://console.aws.amazon.com), região **us-east-1 (N. Virginia)**, depois **EC2 > Launch instance**.
   - Name: `backend-produtos`
   - AMI: **Ubuntu Server 24.04 LTS**
   - Instance type: `t2.micro` ou `t3.micro` (free tier)
   - Key pair: **Create new key pair** com tipo RSA e formato `.pem`. Guarde o arquivo, ele serve para o SSH.
2. **Network settings > Edit**, depois **Create security group** com nome `sg-backend`. Regras de entrada:
   - SSH — TCP 22 — My IP
   - Custom TCP — TCP **3000** — Anywhere (0.0.0.0/0)
3. **Advanced details > User data**: abra `deploy/backend-setup.sh`, preencha `REPO_URL` e
   `DATABASE_URL` (mantendo as aspas simples), copie o arquivo inteiro e cole no campo.
4. Clique em **Launch instance**. Espere uns 3 minutos, até o Status check mostrar **2/2 checks passed**.
5. Selecione a instância e copie o **Public IPv4 address**. Teste no navegador:
   - `http://IP_BACKEND:3000/` deve mostrar `{"status":"ok",...}`
   - `http://IP_BACKEND:3000/products` deve mostrar a lista em JSON
   - `http://IP_BACKEND:3000/products/1` deve mostrar um produto

> Recomendado: em **EC2 > Elastic IPs > Allocate Elastic IP address**, clique em **Associate** e escolha
> a VM do back. Sem isso, o IP muda se a VM for parada e ligada de novo, e o front para de achar a API.

## 4. VM do Front End (AWS EC2)

1. **Launch instance** de novo:
   - Name: `frontend-produtos`, Ubuntu 24.04, `t2.micro`/`t3.micro`, a mesma key pair.
2. Crie o security group `sg-frontend`:
   - SSH — TCP 22 — My IP
   - HTTP — TCP **80** — Anywhere (0.0.0.0/0)
3. **User data**: cole `deploy/frontend-setup.sh` com `REPO_URL` e
   `BACKEND_URL="http://IP_BACKEND:3000"` preenchidos, usando o IP (ou Elastic IP) do passo 3.
4. Clique em **Launch** e espere uns 2 minutos. Depois abra `http://IP_FRONTEND` no navegador.
   O selo no canto deve mostrar **"API online"**.
   Use `http://`, não `https://`. Com `https://` o navegador bloqueia a chamada ao back end.

## 5. Roteiro da demonstração

1. Mostrar no console EC2 as 2 instâncias (back e front separados) e mostrar a tabela no Supabase (**Table Editor**).
2. Abrir `http://IP_BACKEND:3000/products` para mostrar a API respondendo.
3. Abrir `http://IP_FRONTEND`:
   - Cadastrar um produto **com descrição** e mostrar a linha nova no Supabase.
   - Clicar em **Editar**, mudar nome, preço e descrição, salvar, e mostrar a alteração no Supabase.
   - Na aba **Consultar por ID**, buscar o ID do produto criado. Depois buscar um ID que não existe e mostrar a mensagem de erro.
   - **Excluir** um produto e mostrar que ele sai da lista e do Supabase.

No Table Editor, clique em **Refresh** para ver as mudanças.

---

## Rodar localmente (opcional)

```powershell
cd backend; copy .env.example .env; notepad .env
```
```powershell
npm install; npm start
```

Depois abra `frontend/index.html` no navegador (o `config.js` aponta para `http://localhost:3000`).

## Acessar a VM por SSH (se precisar)

```powershell
ssh -i C:\caminho\minha-chave.pem ubuntu@IP_DA_VM
```

## Problemas comuns

| Sintoma | Causa / solução |
|---|---|
| Front mostra "API offline" | IP errado em `/var/www/html/config.js`, porta 3000 fechada no `sg-backend`, ou back end caído |
| `http://IP_BACKEND:3000` não abre | Na VM: `sudo journalctl -u products-api -n 50`. Confira `/opt/app/backend/.env` |
| User data não rodou | Na VM: `sudo cat /var/log/cloud-init-output.log`. Dá para rodar na mão: `sudo bash backend-setup.sh` |
| "Erro no banco de dados" | `DATABASE_URL` errada (senha, `[YOUR-PASSWORD]` não trocado) ou tabela não criada (rode o `schema.sql`) |
| `ENETUNREACH` / timeout no log | Usou a "Direct connection". Troque pela string do **Session pooler** |
| Projeto Supabase pausado | Projetos gratuitos pausam após 7 dias sem uso. Clique em **Restore** no painel antes da apresentação |
| IP mudou após reiniciar | Use Elastic IP, ou atualize `BACKEND_URL` em `/var/www/html/config.js` na VM do front |

Atualizar o código depois de um `git push`:

```bash
# VM back end
cd /opt/app && sudo -u ubuntu git pull && cd backend && sudo -u ubuntu npm install --omit=dev && sudo systemctl restart products-api
```
```bash
# VM front end (preserva o config.js)
cd /opt/app && sudo git pull && sudo cp /var/www/html/config.js /tmp/ && sudo cp -r frontend/* /var/www/html/ && sudo cp /tmp/config.js /var/www/html/
```

## Evitar cobrança

Depois de apresentar, faça **EC2 > Instances > Terminate** nas 2 VMs e **Release** no Elastic IP.
Um Elastic IP parado, sem estar associado a nada, é cobrado.
