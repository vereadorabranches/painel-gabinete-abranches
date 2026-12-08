# Painel do Gabinete: Ver. Carlos Abranches

Dashboard com requerimentos, projetos de lei, pedidos LAI, ofícios e indicações de 2025 e 2026.

Esta versão publicada **não traz dados dentro do arquivo**. Os dados só aparecem depois que alguém conecta:
- **☁ Conectar Google Drive:** lê a planilha oficial, somente leitura, com login Google (OAuth 2.0).
- **📊 Conectar planilha Excel:** lê um `.xlsx` do próprio computador.

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `index.html` | O painel: gráficos, filtros e tabelas, sem dados embutidos |
| `config.js` | Client ID do Google, ID da planilha e endereço do backend. São identificadores públicos, **não são segredos** |
| `config.exemplo.js` | Modelo do `config.js`, com o campo novo `backendUrl` |
| `backend/Codigo.gs`, `backend/Camara.gs` e `backend/appsscript.json` | Backend em Google Apps Script: perfis de acesso, atualização semanal pela Câmara e links oficiais |
| `.gitignore` | Impede enviar planilhas, CSV, PDF ou Word para o repositório |

## Perfis de acesso

| | Administradora (crysmiguel1990@gmail.com) | Equipe |
|---|---|---|
| Entrar e sair com a própria conta Google | ✔ | ✔ |
| Gráficos, indicadores, filtros, tabelas, navegação, impressão e PDF | ✔ | ✔ |
| Status da conexão, última sincronização e atualização automática a cada 60 s | ✔ | ✔ |
| Atualizar agora (recarregar a planilha oficial) | ✔ | — |
| Trocar a fonte de dados (vale para todos) | ✔ | — |
| Conectar Google Drive direto e importar Excel do computador | ✔ | — |
| Acesso à planilha original no Drive | ✔ | — (não precisa) |

### Como a autorização funciona

```
Painel (GitHub Pages) ──login Google──► Backend Apps Script ──lê──► Planilha oficial (restrita à administradora)
                       ◄─dados tratados─  (confere login e perfil)
```

- **No servidor, a cada pedido:**
  - O backend confere o login Google (assinatura, Client ID e e-mail verificado).
  - Ele busca o perfil do e-mail na aba **Perfis**.
  - Ações de administração (`recarregar`, `fonte`) são **recusadas no servidor** para quem não é Administradora, mesmo que alguém tente chamá-las pelo console do navegador.
- **No navegador:**
  - Para a Equipe, os controles administrativos são **retirados da página**, não apenas escondidos.
  - Isso é só a parte visual; a proteção real está no servidor.
- **Planilha restrita:**
  - A equipe **não precisa ter acesso à planilha**: ela fica compartilhada só com a administradora.
  - O backend devolve apenas dados já tratados. Os textos dos requerimentos não saem do servidor, e números de CRA, CNS e CPF chegam como "[omitido]".
- **Acesso suspenso rápido:** ao mudar o perfil ou marcar **Ativo = NÃO** na aba Perfis, a mudança vale em até 2 minutos, inclusive para quem já está com o painel aberto.
- **Sessão:**
  - Dura até 6 horas.
  - Fica só na aba do navegador e acaba ao fechar a aba ou clicar em **Sair**.
  - **Sair** também encerra a sessão no servidor.
- **Excel do computador:**
  - Na interface, só aparece para a Administradora.
  - Mesmo que alguém o reativasse por conta própria, ele só mudaria a tela dessa pessoa, sem tocar na planilha oficial nem afetar os outros usuários.

## Adiamentos dos projetos (preenchimento manual)
- **Onde preencher:** na planilha oficial, aba **Projetos de Lei**, coluna **Adiamentos (nº)** (coluna R, em amarelo claro).
- **O que digitar:** a quantidade de adiamentos aprovados do projeto (0, 1, 2…). **Em branco** significa "não informado" e aparece como "—", nunca como zero.
- **Onde aparece:** na página *Proposituras, LAI e Ofícios*, tabela de projetos, coluna **Adiamentos**, com o resumo "Adiamentos registrados" acima dela. O número segue os filtros de situação, ano e busca.
- **Editar direto no painel:** na coluna **Adiamentos**, clique em **✎ editar**, digite o número e tecle Enter (ou ✓). Deixe em branco para apagar o valor do painel.
  - **Versão com login (GitHub Pages):** só a **Administradora** vê o botão, e o servidor recusa a edição feita por outro perfil. O valor fica num arquivo privado do servidor (`adiamentos-painel.json`, na pasta "Painel do Gabinete · dados privados"), vale para toda a equipe e **não altera a planilha oficial**. O valor aparece marcado "painel".
  - **Arquivo local (HTML aberto no computador):** quem abriu o arquivo pode editar, mas o valor fica salvo **só naquele navegador**. Para valer para todos, use a versão com login ou a coluna R da planilha.
  - **Prioridade:** valor editado no painel › coluna "Adiamentos (nº)" da planilha › número contado pela Câmara.

## Norma gerada (número da lei) editável no painel
- Na tabela de projetos, coluna **Situação / norma gerada**, clique em **✎ editar** e digite a norma (ex.: "Lei nº 11.400, de 10 de dezembro de 2026"). Enter salva; em branco volta à norma da planilha.
- Mesmas regras dos adiamentos: na versão com login só a **Administradora** edita (o servidor recusa os outros perfis); o valor fica em `normas-painel.json`, na pasta privada do servidor, vale para todos e **não altera a planilha oficial**. No arquivo local, fica só naquele navegador.

## Celular e tablet (Android e iOS)
- Abre no navegador do celular (Chrome, Safari, Samsung Internet). O layout de computador não muda.
- O celular é reconhecido pela largura da página **ou** pela tela de toque pequena, então funciona também com "Site para computador" ligado e em visualizadores de arquivo.
- **Conferir a versão:** no menu ☰, abaixo dos filtros, aparece "Versão do painel: …". Se aparecer uma versão antiga, abra o link com `?v=2` no fim (ex.: `.../painel-gabinete-abranches/?v=2`) ou limpe o cache do navegador.
- **Barra superior:** ☰ abre o menu lateral (páginas, planilha, login e filtros); **Filtros** vai direto para ano e área. Tocar em "Ano" ou "Áreas" no título também abre os filtros.
- **Barra inferior:** Visão Geral, Ano x Ano, Proposituras e Indicações.
- Tabelas de projetos, requerimentos, LAI e indicações viram **cartões**, com o nome de cada campo; a tabela "Mês a mês" rola de lado.
- Campos de busca com letra de 16 px (o iPhone não dá zoom ao tocar), botões com área de toque maior, respeito ao entalhe e à barra de gestos (iPhone e Android).
- **Atalho na tela inicial:** no iPhone, Safari › Compartilhar › "Adicionar à Tela de Início"; no Android, Chrome › ⋮ › "Adicionar à tela inicial". Abre como aplicativo, na cor do gabinete.

## Totais por período (Visão Geral)
- Quadro "Produção do gabinete", logo abaixo dos indicadores: **Projetos de Lei** (PL + PLC, com os aprovados), **todos os projetos** por tipo (PL, PLC, PDL, PR, PELO), **requerimentos** (todas as áreas), **indicações**, **ofícios enviados** e **pedidos LAI**.
- Botões de período: **2025 + 2026** (somados, com o número de cada ano), **2025** ou **2026**. Clique num quadro para abrir a lista correspondente.
- Inclui os registros novos trazidos pela sincronização com a Câmara.

## Lista de requerimentos (página Comparação Ano x Ano)
- Abaixo dos gráficos, **ano selecionado e ano anterior** (separados por ano): número do requerimento (link azul para a íntegra digital, em nova aba), processo, data de protocolo, **ementa**, área/subárea e situação.
- Busca (inclui a ementa), filtro de situação, "só o ano selecionado" e "mostrar mais" (100 por ano de cada vez). Segue o ano e o filtro de Área do menu.
- **LGPD:** nas ementas de Saúde, Educação e Assistência Social os nomes de munícipes viram iniciais (ex.: "M. J. S. G."), e números de CRA, CNS, CPF, RG e NIS aparecem como "[omitido]" em todas as áreas.
- **Cores:** amarelo de 1 a 2, laranja de 3 a 4 e vermelho a partir de 5.
- **Atualização:** o valor entra no painel na próxima sincronização da planilha (Drive, servidor ou Excel conectado).

## Atualização semanal pela Câmara Municipal e links da íntegra
Feita pelo arquivo `backend/Camara.gs`, sem nenhuma aba nova no painel.

- **Fontes:** APIs oficiais `/api/publico/proposicao/` e `/api/publico/parlamentar/`.
- **Escopo:** só proposições de Carlos Abranches, com autoria e coautoria. A busca usa o `autorID 4384`, o nome do autor, a varredura das siglas PL, PLC, PDL, PR e PELO, e a consulta individual dos IDs da planilha que não vierem nas outras buscas. O `id` da proposição é a chave única, então não há duplicidade.
- **O que atualiza no painel**, sem alterar a planilha:
  - situação e fase atual na Câmara (linha "Câmara: …" na tabela de projetos);
  - situação e atividade das indicações;
  - adiamentos confirmados (a coluna Adiamentos usa o número digitado pelo gabinete e, se estiver em branco, o contado na tramitação, marcado "Câmara");
  - requerimentos, indicações e projetos novos.
- **Links:** o número de cada registro com ID oficial (projetos, indicações, "REQ de origem" na lista da LAI e os novos trazidos pela sincronização) abre em nova aba, em azul, a **íntegra do processo digital**, pela função do gabinete:
  ```js
  const PLE_BASE = "https://camarasempapel.camarasjc.sp.gov.br";
  const linkProcessoDigital = id => `${PLE_BASE}/Sistema/Protocolo/Processo2/Digital.aspx?id=${encodeURIComponent(id)}`;
  ```
  - O `id` é o **ID oficial da proposição na API** (coluna "ID no Sistema"), não o número do processo nem o da proposição.
  - A homologação (teste **7a**) abre `Digital.aspx?id=<id>` em PL, PDL, PLC, PR, REQ e IND reais. Se só o `id` bastar, esse é o link de todos. Se o sistema exigir mais parâmetros, o teste 7a mostra quais (`arquivo` e `identificador`, que é `"<id>:P"` em hexadecimal UTF-16) e o painel passa a usar o endereço completo validado de cada processo; sem ele, mostra **"📁 íntegra pendente de validação"**.
  - A página resumida (`spl/processo.aspx`) e o PDF isolado **nunca** são usados como destino.
  - LAI (sistema da Prefeitura) e ofícios internos sem processo na Câmara mostram **"Processo digital indisponível"**.
- **Regras:**
  - Lotes com retomada automática.
  - Se a API falhar, **a última base válida é mantida**.
  - Backup da base anterior no Drive privado.
  - Registro de cada sincronização, dos erros, das mudanças, dos eventos de adiamento e dos links na planilha privada "Registro da sincronização com a Câmara".
- **Quando roda:** toda **segunda-feira, na faixa das 7h** (America/Sao_Paulo), depois da homologação. A administradora também pode rodar quando quiser pelo botão **⟳ Sincronizar Câmara Municipal**, na seção PLANILHA. O servidor recusa esse botão para a Equipe.

### O que atualiza sozinho e o botão "Atualizar"
| Dados | Como atualiza |
|---|---|
| Projetos (PL, PLC, PDL, PR, PELO), requerimentos e indicações | Automático **toda segunda-feira, 7h**, pela Câmara Municipal (situação, adiamentos, links e registros novos), depois da homologação |
| Planilha oficial (todas as abas, inclusive LAI e ofícios) | Lida ao vivo: o painel confere a cada 60 s e mostra o que a equipe digitou no Drive |
| LAI e ofícios | Não têm fonte pública na Câmara (LAI é do sistema da Prefeitura; ofícios são internos): atualizam quando alguém digita na planilha |

- **Administradora:** botão **⟳ Atualizar tudo** no topo. Relê a planilha na hora e inicia a sincronização com a Câmara em segundo plano (leva alguns minutos; o andamento aparece em PLANILHA).
- **Equipe:** botão **↻ Atualizar** no topo, que busca no servidor os dados mais recentes. O servidor recusa a sincronização com a Câmara pedida pela Equipe.
- A seção PLANILHA mostra "Atualização semanal: ativa · próxima: …" depois de rodar **aprovarHomologacao**.
- No arquivo HTML local não há atualização automática: ele mostra os dados do dia em que foi gerado.

### Testes passo a passo no Apps Script
1. Cole `Camara.gs` como **segundo arquivo** do projeto (＋ › Script › nome "Camara").
2. **Homologação:**
   - Selecione **homologarApiCamara** e clique em **Executar**. Na primeira vez, autorize o acesso.
   - Abra **Execuções** para acompanhar e, ao terminar, o link da planilha "Registro da sincronização com a Câmara" (aba **Homologação**). Ela traz:
     - a API respondendo;
     - Carlos Abranches na API de parlamentares e o `parlamentarID`;
     - o `autorID 4384`;
     - a paginação;
     - as siglas reais;
     - os IDs da planilha fora do filtro (coautorias);
     - o **teste 7a**: se `Digital.aspx?id=<id>` (só o id) abre a íntegra. Resultado "OK" ou "EXIGE PARÂMETROS ADICIONAIS", com o detalhe por processo;
     - o **teste dos links** no PL 536/2026 (id 457899) e em PL, PDL, PLC, PR, REQ e IND reais, com os **trechos do código-fonte** da página oficial onde aparecem `Digital.aspx` e `identificador`. O teste só dá OK quando abre a íntegra de pelo menos 1 PL, 1 REQ e 1 IND;
     - os termos de tramitação e os projetos com indícios de adiamento.
3. **Primeira sincronização:**
   - Selecione **sincronizarAgora** e clique em **Executar**. Ela continua sozinha em lotes de cerca de 5 minutos; acompanhe na aba **Sincronizações**.
   - Ao terminar, confira a aba **Links** (status de cada link) e a aba **Eventos de Adiamento**.
4. **Conferir no painel:**
   - Abra alguns links **📁 Acessar íntegra** e veja se a tela mostra o processo certo.
   - Compare a quantidade de adiamentos com a tramitação oficial.
5. **Ativar a rotina:** só então selecione **aprovarHomologacao** e clique em **Executar**. Isso instala a rotina de segunda-feira às 7h.
6. **Publicar:** em **Implantar › Gerenciar implantações › ✎ › Nova versão**, para o painel receber o botão e os dados novos.

## Instalar o backend (uma vez, com a conta crysmiguel1990@gmail.com)
1. **Criar o projeto:**
   - Acesse https://script.google.com e clique em **Novo projeto**. Dê o nome "Painel do Gabinete · backend".
   - Apague o conteúdo de `Código.gs` e cole o conteúdo de `backend/Codigo.gs`.
   - Crie um segundo arquivo de script chamado **Camara** (＋ › Script) e cole o conteúdo de `backend/Camara.gs`.
2. **Manifesto:**
   - Em **Configurações do projeto** (engrenagem), marque **Mostrar arquivo de manifesto "appsscript.json"**.
   - Volte ao editor e substitua o conteúdo de `appsscript.json` pelo de `backend/appsscript.json`.
3. **Client ID:** no topo de `Codigo.gs`, em `CONFIG.CLIENT_ID`, cole **o mesmo Client ID** que está no `config.js`.
4. **Configurar:**
   - Selecione a função **configurar** e clique em **Executar**.
   - Autorize o acesso. É o seu próprio script: em "app não verificado", clique em **Avançado › Acessar**.
   - O script cria a planilha **"Painel do Gabinete · Perfis de acesso"**, já com a administradora e os 4 e-mails da equipe, e lê a planilha oficial pela primeira vez.
5. **Publicar:**
   - Clique em **Implantar › Nova implantação**, tipo **App da Web**.
   - **Executar como:** Eu. **Quem pode acessar:** Qualquer pessoa. Quem entra é decidido pelo código, pelo login Google e pela aba Perfis.
   - Copie o endereço que termina em `/exec`.
6. **Ligar o painel ao backend:**
   - No `config.js` do repositório, acrescente `backendUrl: "https://script.google.com/macros/s/…/exec"`, como no `config.exemplo.js`.
   - **Não altere o Client ID nem o `driveFileId`.**
7. **Enviar ao GitHub:** envie o `index.html` novo e o `config.js` atualizado.
8. **Restringir a planilha:**
   - No Drive, deixe a planilha oficial compartilhada **só com a administradora**.
   - A equipe passa a ver os dados apenas pelo painel.
9. **Contas da equipe no Google Cloud:**
   - Em *Google Auth Platform › Público-alvo › Usuários de teste*, confirme que os e-mails da equipe estão na lista.
   - O e-mail `@uol.com.br` precisa ser uma **Conta Google** criada com esse endereço.

**Para atualizar o backend depois:** vá em **Implantar › Gerenciar implantações › ✎ › Versão: Nova versão**. O endereço `/exec` não muda.

**Para incluir ou remover pessoas:** edite a aba **Perfis**, com e-mail, perfil (Administradora ou Equipe) e Ativo (SIM ou NÃO). Não precisa mexer no código.

## Configuração no Google Cloud Console (já feita; referência)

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
