# Alerta Fogo

## Descrição
Aplicativo desenvolvido para alertar para os usuários sobre incêndios iminentes que acontecem dentro de uma cidade (Campinas).

## Tecnologias Utilizadas
- HTML5, CSS3, JavaScript
- Servidor: Node.js + Express
- Banco de Dados e fotos: Supabase (Postgres + Storage)
- Caso Necessário será utilizado uma linguagem de Mobile (Ex: Swift/ React)

## Estrutura do Projeto
Explicação da estrutura de pastas e arquivos do projeto:
- api/ - Contém scripts de backend para manipulação do banco de dados.
- json/ - Servidor Node (rotas, upload de fotos e acesso ao Supabase).
- Docs - Documentos sobre a PaginaWeb/Aplicativo AlertaFogo
- AlertaFogo - Contém as Fotos utilizadas na pagina do Site
- js - Contém arquivos JavaScript para funcionalidades do frontend.
- css - Contém arquivos CSS para estilização do frontend.
- html - Contém arquivos HTML para as páginas do site.

## Protótipo
Link para o protótipo no Figma: https://www.figma.com/design/HrHzpJbnl8Zfj18xfcN5tD/Sem-t%C3%ADtulo?node-id=0-1&t=r6co2pmuehQL5kAJ-1

## Integrantes
- Arthur Henrique Silva Gerotto - HTML (Riscos Proximos), JS (Riscos Proximos), css (Geral)
- Matheus Balbine Simões - HTML( Riscos Proximos), css( Geral)
- Raquel Rubio de Souza - API (Geral), Pesquisa de Mercado (Geral)
- Sophia Batista Joriatti - HTML( Informar Foco), css( Informar Foco), Banco de Dados ( Informar Foco)
- Júlia Tiemi Muramoto - HTML (Pagina Desenvolvedores, Orientações), css (Pagina Desenvolvedores, Orientações)

## Status do Projeto
Em desenvolvimento.
- Primeira versão estimada para: [04/12/2026]


# Guia do banco de dados

Passo a passo para rodar o servidor, enviar relatos, ver os dados e excluir itens.
Os comandos são para o **cmd do Windows**.

---

## 1. Visão geral

O formulário "Informar foco" envia os dados para um servidor Node, que grava no **Supabase** (banco de dados e armazenamento de fotos na nuvem). Todo o grupo, em computadores diferentes, grava e vê os mesmos dados.

```
Navegador (Informar_Foco.html)
        │  fetch POST /api/relatos
        ▼
server.js  ──►  db.js  ──►  Supabase
                              ├── tabelas: relatos e focos
                              └── Storage (bucket "fotos"): fotos enviadas
```

> O computador que roda o servidor precisa de **internet** para salvar e carregar os relatos.

### Relato e foco

O banco tem duas tabelas principais:

| Tabela | O que é |
|---|---|
| `relatos` | Cada envio do formulário: tipo, descrição, endereço escrito, latitude, longitude, foto e data. |
| `focos` | O conjunto de relatos sobre o mesmo incêndio. Guarda a posição, o endereço e as datas do primeiro e do último relato. |

O número de alertas de um foco é a **quantidade de relatos** dele. Dois relatos no mesmo local formam **um foco com 2 alertas**.

### Regra de agrupamento

Um relato novo entra num foco já existente quando:

- está a até **100 metros** da posição do foco; e
- o último relato daquele foco chegou há no máximo **24 horas**.

Caso contrário, nasce um foco novo. O tipo de ocorrência (Vegetação, Fumaça, Outro) não influencia.

Para mudar esses valores, edite as duas constantes no topo do `db.js`:

```js
const RAIO_FOCO_M = 100;
const JANELA_HORAS = 24;
```

---

## 2. Arquivos e pastas

A pasta do servidor (`json`) deve ficar **ao lado** das pastas do site:

```
Projeto_App-Site_Alerta_Fogo\
├── css\
├── fonts\
├── html\
├── Icons\
├── js\
└── json\                  ← o backend fica aqui
    ├── server.js          servidor (rotas e upload de fotos)
    ├── db.js              Supabase, agrupamento em focos e exclusão
    ├── gerenciar.js       comandos para listar e apagar
    ├── schema.sql         cria as tabelas no Supabase (rodar uma vez)
    ├── .env.example       modelo das variáveis (vai para o GitHub)
    ├── .env               suas chaves (só no seu computador, NÃO vai para o GitHub)
    └── package.json
```

Só as pastas `html`, `css`, `js`, `Icons` e `fonts` ficam públicas no navegador. O `.env` e o `server.js` **não** são expostos. Se o site usar outra pasta (por exemplo `img`), acrescente o nome dela em `PASTAS_PUBLICAS`, no topo do `server.js`.

---

## 3. Configuração do Supabase (uma vez só, por quem cria o projeto)

1. Crie uma conta em [supabase.com](https://supabase.com), uma **organização** (plano Free) e um **projeto** chamado `alerta-fogo` (região South America, se possível). Anote a senha do banco.
2. No menu do projeto, abra **SQL Editor > New query**, cole o conteúdo de `json/schema.sql` e clique em **Run**. Isso cria as tabelas `focos` e `relatos` e o bucket `fotos` (público).
3. Confira em **Table Editor** (tabelas) e **Storage** (bucket `fotos`, como **Public**).
4. Em **Project Settings > API**, copie a **Project URL** (`https://xxxx.supabase.co`, sem `/rest/v1` no final) e a chave **service_role** (ou *Secret key*, em **API Keys**). Elas vão no `.env` de cada integrante.
5. Para o grupo ver o painel: **Organization Settings > Team > Invite**, com o papel *Developer*. Quem só vai rodar o site **não** precisa de convite, basta o `.env`.

---

## 4. Instalar e iniciar (cada integrante)

Você precisa do **Node.js 22 ou mais novo** (confira com `node --version`) e dos dois valores do Supabase (`SUPABASE_URL` e `SUPABASE_SERVICE_KEY`), que o grupo passa por **mensagem privada**.

**4.1. Baixar o código atualizado**

```
git pull
```

**4.2. Entrar na pasta do servidor**

```
cd caminho\do\projeto\json
```

> Erro `ENOENT ... package.json`? Você está na pasta errada. O comando precisa rodar **dentro** da pasta que tem o `package.json`.

**4.3. Instalar as dependências (só na primeira vez e quando o `package.json` mudar)**

```
npm install
```

**4.4. Criar o `.env`**

```
copy .env.example .env
```

Abra o `.env` no Bloco de Notas e preencha, sem aspas, sem espaços e sem barra no final da URL:

```
SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
SUPABASE_SERVICE_KEY=cole-aqui-a-chave
SUPABASE_BUCKET=fotos
PORT=3000
```

O `.env` está no `.gitignore` e **nunca** deve ir para o GitHub: a chave `service_role` dá acesso total ao banco.

**4.5. Iniciar o servidor**

```
npm start
```

O esperado é aparecer `Rodando em http://localhost:3000`. Deixe esse terminal aberto. Para parar, use `Ctrl+C`.

**4.6. Conferir a conexão com o banco**

Abra `http://localhost:3000/api/focos`. Se aparecer `[]`, está funcionando e o banco só está vazio.

**4.7. Abrir a página**

```
http://localhost:3000/html/Informar_Foco.html
```

Abra sempre por esse endereço. Se abrir o arquivo direto ou pelo Live Server, o envio do formulário não funciona.

---

## 5. Enviar um relato

1. Marque o local de uma destas formas:
   - clique no mapa (ou arraste o pino);
   - clique no lápis, digite um endereço e clique em **Buscar**;
   - clique em **Meu local** (GPS).
2. Escolha o tipo de ocorrência e escreva a descrição (até 500 caracteres).
3. Se quiser, adicione uma foto (JPG, PNG ou WEBP, até 10 MB).
4. Clique em **Enviar relato**.

O servidor responde com o resultado do agrupamento:

```json
{ "ok": true, "id": 7, "foco_id": 4, "novo_foco": false, "total_alertas": 2 }
```

- `novo_foco: true` — o relato abriu um foco novo.
- `novo_foco: false` — o relato foi somado a um foco que já existia perto dali. `total_alertas` mostra quantos alertas o foco tem agora.

### Testar sem a página (opcional)

```
curl.exe -X POST http://localhost:3000/api/relatos -F "tipo=vegetacao" -F "descricao=teste" -F "latitude=-22.9" -F "longitude=-47.06" -F "origem_local=mapa"
```

No PowerShell use `curl.exe`, não `curl`.

---

## 6. Ver os dados

### No navegador

| Endereço | O que mostra |
|---|---|
| `http://localhost:3000/api/focos` | Focos, cada um com `total_alertas` e a lista de `relatos`. |
| `http://localhost:3000/api/focos/1` | Um foco só (troque o 1 pelo id). |
| `http://localhost:3000/api/focos?lat=-22.9&lng=-47.06&raio_km=10` | Só os focos próximos, do mais perto ao mais longe (campo `distancia_km`). |
| `http://localhost:3000/api/relatos` | Lista simples de relatos, sem agrupar. Cada um traz o `foco_id`. |

Cada relato traz `local_nome` (o endereço escrito) e `foto_url`. O `foto_url` é o endereço completo da foto no Supabase (`https://...supabase.co/storage/v1/object/public/fotos/foco-4/relato-7.png`), então dá para abrir direto no navegador ou usar num `<img src>`. Relatos sem foto vêm com `foto_url` nulo.

### No terminal

```
node gerenciar.js listar
```

Mostra uma tabela com os focos (id, total de alertas, local, primeiro e último relato) e outra com os relatos (id, foco, tipo, descrição, se tem foto e a data).

### No painel do Supabase

Em **Table Editor**, as tabelas `focos` e `relatos` aparecem como planilha (a coluna `foto_arquivo` guarda só o nome da foto). As imagens ficam em **Storage > fotos**, numa pasta por foco (`foco-<id>`), com o nome `relato-<id>`. Precisa de convite para o projeto (veja a seção 3).

---

## 7. Excluir itens

Rode no cmd, **dentro da pasta `json`**, com o `.env` preenchido. Pode ser com o servidor ligado.

| Comando | O que faz |
|---|---|
| `node gerenciar.js listar` | Mostra os ids para você escolher o que apagar. |
| `node gerenciar.js apagar-relato 5` | Apaga o relato 5 e a foto dele. |
| `node gerenciar.js apagar-foco 2` | Apaga o foco 2 com **todos** os relatos e fotos dele. |
| `node gerenciar.js apagar-descricao "teste"` | Apaga todos os relatos com exatamente essa descrição (não diferencia maiúsculas). |
| `node gerenciar.js apagar-tudo` | Apaga tudo (relatos, focos e fotos). Pede que você digite `SIM`. Os ids **não** voltam para 1. |

O que acontece ao apagar:

- Se o foco ainda tiver outros relatos, ele continua e o número de alertas diminui.
- Se o foco ficar **sem nenhum relato**, ele também é apagado.
- As fotos saem do Storage junto com os relatos. Não precisa apagá-las na mão.
- Cada comando mostra o resultado, por exemplo: `Apagados: 2 relato(s), 1 foco(s) e 1 foto(s).`

Apagar pelo painel do Supabase **não** remove a foto do Storage nem o foco que ficar vazio; por isso prefira o `gerenciar.js`.

**Não há como desfazer.** Para guardar uma cópia antes de apagar, abra a tabela no **Table Editor** e exporte em CSV.

---

## 8. Endereço escrito no formulário

O arquivo `trecho-endereco.js` tem quatro blocos de JavaScript para colar no `<script>` do `Informar_Foco.html`. Eles escrevem o local por extenso (por exemplo `Rua Exemplo, 123, Jardim Ipê, Campinas - SP`) quando você clica no mapa, busca um endereço ou usa o GPS. O texto aparece no formulário e é salvo na coluna `local_nome`. As instruções de onde colar cada bloco estão no topo do arquivo.

O endereço vem do OpenStreetMap e é aproximado. Em áreas rurais pode vir só com cidade e estado. As coordenadas são sempre guardadas.

### Mensagem de sucesso mostrando o agrupamento (opcional)

No `fetch` de envio, depois de `const json = await resp.json();`, troque a mensagem de sucesso por:

```js
mostrar(json.novo_foco
  ? 'Relato enviado. Obrigado por avisar! Em caso de perigo, ligue 193.'
  : `Seu relato foi somado a um foco já informado aqui perto (agora são ${json.total_alertas} alertas).`, 'success');
```

---

## 9. Mostrar o site para outras pessoas (opcional)

O banco já é compartilhado pelo Supabase. Para outras pessoas **abrirem o site** sem instalar nada, uma pessoa roda o servidor e abre um túnel público (grátis):

```
winget install Cloudflare.cloudflared
cloudflared tunnel --url http://localhost:3000
```

O terminal mostra um link `https://....trycloudflare.com`. O site só fica no ar enquanto o computador dessa pessoa estiver ligado, com internet, com o `npm start` e o túnel abertos. O link muda a cada vez que o túnel é reiniciado e é público: não divulgue em lugares abertos.

---

## 10. Problemas comuns

| Sintoma | O que fazer |
|---|---|
| `npm error ENOENT ... package.json` | Entre na pasta `json` antes de rodar `npm install`. |
| `Cannot find module 'express'` (ou `@supabase/supabase-js`, `dotenv`) | Rode `npm install` dentro da pasta `json`. |
| `Faltam SUPABASE_URL e/ou SUPABASE_SERVICE_KEY...` | O `.env` não está na pasta `json` ou tem o nome errado (por exemplo `.env.txt`). Confira com `dir /a .env`. |
| `Erro ao buscar focos` ou `Erro ao salvar o relato` | Veja a mensagem no terminal do `npm start`. Confira a URL e a chave no `.env` e se o `schema.sql` foi executado. |
| `permission denied for table` | No SQL Editor: `grant all on table focos, relatos to service_role;` e `grant usage, select on all sequences in schema public to service_role;` |
| A foto não abre | No Supabase, em **Storage**, o bucket `fotos` precisa estar como **Public**. |
| O site parou de salvar depois de alguns dias | O plano gratuito do Supabase pausa projetos sem uso. Abra o painel e clique em restaurar. |
| Sem internet | O envio dá erro e nada é gravado. Os relatos já salvos continuam no Supabase. |
| `Cannot GET /css/...` | A pasta `json` não está ao lado de `css`, ou a pasta não está em `PASTAS_PUBLICAS`. Ao iniciar, o servidor avisa no terminal qual pasta não achou. |
| Página sem estilo | Abra por `http://localhost:3000/html/...`. Confira o Bootstrap (extensão bloqueando CDN?) e recarregue com Ctrl+Shift+R. |
| Mapa embaralhado | Falta o `leaflet.css` no `<head>`: `https://unpkg.com/leaflet@1.9.4/dist/leaflet.css`. |
| Cores e bordas sumiram | As variáveis do `:root` do `Informar_Foco.css` precisam ter os nomes que as regras usam (`--borda`, `--fundo`, `--faixa`, `--destaque`, `--destaque-claro`, `--verde`). |
| Erro ao enviar o formulário | Aperte F12, aba **Console**, e olhe também o terminal do servidor. |
| `EADDRINUSE` (porta 3000 em uso) | Feche o outro servidor, ou rode `set PORT=3001` e depois `npm start`. Abra a página na porta 3001. |
| Lentidão ou erros estranhos no `npm install` | O OneDrive sincroniza a `node_modules`. Pause a sincronização ao instalar, ou mova o projeto para fora do OneDrive (por exemplo `C:\projetos`). |
| Nome da rua não aparece | Confira os quatro blocos do `trecho-endereco.js` e o Console (F12). O serviço gratuito do OpenStreetMap às vezes demora ou recusa muitas buscas seguidas. |

---

## 11. Antes de apresentar ou subir para o GitHub

- Rode `node gerenciar.js apagar-tudo` para remover relatos e fotos de teste.
- O `.gitignore` deve excluir `.env` e `node_modules/`. Confira com `git status` que nenhum deles aparece para envio.
- Se a chave `service_role` vazar, gere outra em **Project Settings > API Keys** e atualize o `.env` de todos.
- Abra o painel do Supabase antes de apresentar, para garantir que o projeto não está pausado, e teste a internet do local.
- Este conceito é uma demonstração: o envio **não** chega aos bombeiros. Em caso de emergência real, a orientação continua sendo ligar para o **193**.
