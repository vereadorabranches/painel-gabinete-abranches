# Painel do Gabinete: Ver. Carlos Abranches

Dashboard com requerimentos, projetos de lei, pedidos LAI, ofícios e indicações de 2025 e 2026.

Esta versão publicada **não traz dados dentro do arquivo**. Os dados só aparecem depois que alguém conecta:
- **☁ Conectar Google Drive:** lê a planilha oficial, somente leitura, com login Google (OAuth 2.0).
- **📊 Conectar planilha Excel:** lê um `.xlsx` do próprio computador.

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `index.html` | O painel: gráficos, filtros e tabelas, sem dados embutidos |
| `config.js` | Client ID do Google e ID da planilha. São identificadores públicos, **não são segredos** |
| `.gitignore` | Impede enviar planilhas, CSV, PDF ou Word para o repositório |

## Configuração no Google Cloud Console (uma vez)

1. Acesse https://console.cloud.google.com e crie um projeto, por exemplo **Painel Gabinete Abranches**.
2. Em **APIs e serviços › Biblioteca**, ative a **Google Drive API**.
3. Em **Google Auth Platform**, configure a tela de consentimento:
   - **Branding:** nome do app, e-mail de suporte e e-mail de contato do desenvolvedor.
   - **Público-alvo:**
     - **Externo** para contas Gmail. **Interno** se o gabinete usar Google Workspace; nesse caso não há limite de usuários nem aviso de app não verificado.
     - Deixe em **Em teste** e adicione em **Usuários de teste** os e-mails da equipe (até 100).
   - **Acesso a dados:** adicione o escopo `https://www.googleapis.com/auth/drive.readonly`. É um escopo restrito: publicar o app para todos exigiria a verificação do Google. Em modo de teste não precisa, mas aparece o aviso "O Google não verificou este app"; clique em **Continuar**.
4. Em **Credenciais › Criar credenciais › ID do cliente OAuth**:
   - Tipo: **Aplicativo da Web**.
   - **Origens JavaScript autorizadas:**
     - `https://vereadorabranches.github.io`, sem barra e sem caminho no final;
     - `http://localhost:8000`, para testes.
   - **URIs de redirecionamento:** deixe vazio.
   - Copie o **ID do cliente** (termina em `.apps.googleusercontent.com`) e cole em `config.js`, no campo `googleClientId`.
   - **Não use nem publique o "client secret".** O painel não precisa dele.

## Planilha no Google Drive
- Mantenha o compartilhamento **Restrito** e adicione só as contas da equipe, como **Leitor**.
- O painel aceita o arquivo como `.xlsx` ou convertido em Planilha Google.
- A planilha precisa ter as abas `2025`, `2026` (com a coluna **Subárea**), `Projetos de Lei`, `LAI`, `Ofícios` e `Indicações`.
- Para trocar a planilha, mude `driveFileId` em `config.js`. É o trecho entre `/d/` e `/edit` no link.

## Publicar no GitHub Pages
1. Envie `index.html`, `config.js`, `README.md` e `.gitignore` para o repositório.
2. Em **Settings › Pages**, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`.
3. O endereço fica `https://vereadorabranches.github.io/painel-gabinete-abranches/`.
4. Na conta gratuita, o Pages exige repositório **público**. Isso só expõe o código: os dados vêm do Drive após o login.

## Testar no computador
Na pasta do repositório, rode `python -m http.server 8000` e abra `http://localhost:8000`. Abrir o arquivo com dois cliques (`file://`) não permite o login do Google.

## Segurança e LGPD
- **Somente leitura:** escopo `drive.readonly`. O painel só faz leituras (GET) e nunca altera a planilha.
- **Login no navegador:** fluxo de token do Google Identity Services. O token vale cerca de 1 hora e fica só na memória. Quando expira, o painel avisa e basta clicar em **Atualizar agora**.
- **Atualização:** a cada 60 segundos o painel confere se a planilha mudou e só baixa de novo quando há alteração. O botão **Atualizar agora** força a leitura.
- **Desconectar:** revoga o acesso do painel à conta Google e apaga os dados da tela.
- **Dados pessoais:**
  - Os textos dos requerimentos são descartados na leitura e nunca aparecem no painel.
  - Números de CRA, CNS, CPF, RG e NIS viram "[omitido]".
  - Nomes de pacientes e alunos viram iniciais.
- **Nada fica guardado:** os dados lidos do Drive ou de um Excel na versão publicada não são salvos no navegador.
