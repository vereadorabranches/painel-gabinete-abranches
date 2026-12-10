# Painel do Gabinete: Ver. Carlos Abranches

Dashboard com requerimentos, projetos de lei, pedidos LAI, ofícios e indicações de 2025 e 2026.

Esta versão publicada **não traz dados dentro do arquivo**. Os dados só aparecem depois que alguém conecta:
- **☁ Conectar Google Drive:** lê a planilha oficial, somente leitura, com login Google (OAuth 2.0).
- **📊 Conectar planilha Excel:** lê um `.xlsx` do próprio computador.

## Arquivos
- `backend/CadastroAutomatico.gs`: cadastro automático pelo nº do processo ou ID (arquivo independente no Apps Script).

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

## Lista de requerimentos (página Requerimentos)
- Menu lateral, nesta ordem: Visão Geral · Comparação Ano x Ano · Requerimentos · Indicações · Proposituras, LAI e Ofícios (no celular, a barra inferior segue a mesma ordem).
- **Ano selecionado e ano anterior** (separados por ano): número do requerimento (link azul para a íntegra digital, em nova aba), processo, data de protocolo, **ementa**, área/subárea e situação.
- Busca (inclui a ementa), filtro de situação, "só o ano selecionado" e "mostrar mais" (100 por ano de cada vez). Segue o ano e o filtro de Área do menu.
- **LGPD:** nas ementas de Saúde, Educação e Assistência Social os nomes de munícipes viram iniciais (ex.: "M. J. S. G."), e números de CRA, CNS, CPF, RG e NIS aparecem como "[omitido]" em todas as áreas.
- **Cores:** amarelo de 1 a 2, laranja de 3 a 4 e vermelho a partir de 5.
- **Atualização:** o valor entra no painel na próxima sincronização da planilha (Drive, servidor ou Excel conectado).

## (Desligado no momento) Atualização semanal pela Câmara Municipal · links da íntegra continuam ativos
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

## Cadastro automático de documentos (CadastroAutomatico.gs)

Digite só o **nº do processo** (ex.: `22700/2026`) ou o **ID oficial** (ex.: `462612`) e o documento inteiro é cadastrado na planilha oficial.

**Onde cadastrar:**
- **Na planilha:** linha 3 de qualquer aba de cadastro (Indicações, 2025, 2026… e Projetos de Lei).
  - `B3`: processo ou ID. Vários de uma vez, separados por vírgula.
  - `C3`: caixa **Cadastrar documento**.
  - `D3`: mensagem de confirmação ou erro. A nota da célula traz o detalhe de cada item.
  - Os cabeçalhos continuam na linha 4.
- **No painel (versão com login, só a administradora):** PLANILHA › **➕ Cadastrar documento**.

**O que acontece:**
1. A API oficial da Câmara é consultada: por ID (`?proposicaoID=`) ou por processo (`?processo=&ano=`). Se a API não responder pelo processo, a página pública `consulta-producao.aspx` é usada só para descobrir o ID, e os dados vêm da API.
2. Confere a autoria ou coautoria de **Carlos Abranches**; documentos de outros vereadores são recusados.
3. Identifica o tipo e grava na aba certa:
   - Indicação → **Indicações**, no topo, com o próximo Nº, em ordem decrescente;
   - Requerimento → aba do ano (2026, 2027…), no fim, com o próximo Nº;
   - PL, PLC, PDL, PR, PELO, emendas, subemendas, substitutivos e moções → **Projetos de Lei**, com o tipo próprio de cada um (emenda não conta como projeto de lei).
4. Preenche processo, protocolo, ano, data, **ementa integral** (sem resumo ou alteração, com quebra de texto e altura da linha ajustada), situação, atividade e setor atuais e ID.
   - Tema, área e subárea só com **categorias que já existem** na aba Listas ou na própria coluna; se não houver correspondência, a célula fica em branco para classificar à mão.
   - O bairro é sugerido quando aparece na ementa.
5. A linha nova recebe a formatação, as listas, as fórmulas e as cores da tabela, e o total, os filtros e os gráficos são atualizados (mesma rotina da numeração automática).
6. **ID já cadastrado:** nenhuma linha nova. Só os dados oficiais são atualizados. Adiamentos, normas, observações, respostas, classificações e a situação "VOTAÇÃO EM PLENÁRIO" ficam como estão.
7. **Falha na consulta:** nada é gravado e a mensagem explica o motivo. O que falhou volta para o campo, para tentar de novo.
8. O painel mostra o documento na próxima leitura (até 60 s): listas, totais, gráficos, links da íntegra (pelo ID) e pautas.

**Se o Google não conseguir acessar a Câmara**, use o atalho **📌 Cadastrar pelo navegador**, no painel, em PLANILHA › Cadastrar documento:
1. Arraste o atalho para a barra de favoritos.
2. Abra `camarasempapel.camarasjc.sp.gov.br` e clique no atalho.
3. Digite os processos ou IDs.

O atalho lê os dados oficiais pelo seu navegador, no próprio site da Câmara, e os entrega ao painel pelo endereço, sem passar por outro servidor. A administradora confirma, e o servidor confere a autoria e grava. O teste `testarConexaoCamara` mostra se o caminho pelo Google funciona: o navegador conseguir não garante que o Google consiga.

**Instalação:** no Apps Script, crie o arquivo **CadastroAutomatico** e cole `CadastroAutomatico.gs`. Substitua **Codigo.gs** e **Camara.gs**. Rode **`instalarCadastroAutomatico`**: ele cria o campo na linha 3 das abas (só onde a linha 3 estiver vazia) e mostra o teste de conexão. Faça uma nova versão em **Implantar**. A importação periódica da Câmara continua desligada.

## Pauta semanal de votação

A pauta é lida **só da coluna "Situação"** que já existe: nas abas anuais de requerimentos (2025, 2026 e as próximas) e na aba Projetos de Lei. A planilha não ganha abas, colunas nem campos.

- **Como marcar:** escreva na Situação `VOTAÇÃO EM PLENÁRIO 15/12/2026`. Maiúsculas, acentos, espaços extras e quebra de linha não importam.
  - Sem data, ou com data inválida (ex.: 31/02), o documento aparece em **"Data da sessão não informada"**. Nenhuma data é inventada.
  - A data da sessão nunca se confunde com a data de protocolo ou de apresentação.
- **Visão Geral › Pauta semanal de votação:**
  - dois quadros, Requerimentos e Projetos, com o dia da semana, a data e a quantidade da semana atual (segunda a domingo, horário de Brasília);
  - botões para a semana anterior e a próxima;
  - com o clique, abre a lista já filtrada pela sessão;
  - semana sem documentos mostra "Nenhuma proposição pautada".
- **Requerimentos › Situação: "Para votação"** (logo após "Em tramitação"):
  - título "Requerimentos para votação em plenário";
  - filtros: data da votação (semana atual, próxima, anterior, todas, data específica, sem data), ano e pesquisa, mais o filtro de Área do menu;
  - agrupado por sessão, em ordem cronológica;
  - colunas REQ, Ementa, Área, Situação e Processo, com link da íntegra.
- **Proposituras › "Para votação"** (ordem: Só aprovados, Todas, Em tramitação, Para votação, Rejeitados, Retirados/arquivados):
  - "Projetos para votação em plenário", agrupados por sessão;
  - quantidade por tipo (PL, PLC, PDL, PR, PELO, emendas e outros, sem misturar);
  - links da íntegra e coluna Adiamentos mantidos.
- **Etiqueta dourada:** "VOTAÇÃO EM PLENÁRIO — 15/12/2026".
- **Gráficos e totais:** os pautados continuam em "Em andamento" (requerimentos) ou "Em tramitação" (projetos), sem contagem dupla.
- **Depois da sessão:** troque a Situação (Aprovado, Rejeitado, Adiado, Retirado…). O documento sai da pauta ativa na próxima leitura (até 60 s). Uma nova data leva o documento para a nova sessão. Os adiamentos nunca são somados automaticamente.
- **Histórico (versão com login):** a cada leitura, o servidor registra entradas, mudanças de data e saídas da pauta (ID, tipo, número, sessão, situação anterior e posterior, resultado e data). Ficam nos arquivos privados `pauta-historico.json` e `pauta-estado.json` da pasta privada do backend. Ao escolher uma sessão ou semana, o painel mostra também os documentos que estiveram nela e já saíram da pauta, separados dos que ainda aguardam votação.

## Cadastro manual e numeração automática (em uso)

O cadastro dos documentos legislativos é **manual, toda sexta-feira**, na planilha Google oficial. A importação pela API da Câmara está **desligada** (`CAMARA_ATIVA: false` em `Codigo.gs`): nada é consultado nem gravado pela API, e nenhuma homologação é exigida.

**Numeração automática (coluna Nº)**, por gatilhos instaláveis do Apps Script:
- `onEdit`: quando uma linha de cadastro recebe dados e o Nº está vazio, o Nº é preenchido com o próximo número da aba. Funciona digitando ou colando várias linhas de uma vez (cada uma recebe um número único).
- **Indicações**, com os novos no topo: a linha de cima recebe o maior número (1638, 1639, 1640…).
- **Demais abas com coluna Nº** (2025, 2026, Projetos de Lei, LAI, Ofícios): cada uma tem a sua própria sequência.
- **Regras:**
  - números existentes nunca mudam;
  - linhas vazias e títulos não recebem número;
  - a sequência não reinicia na virada do ano;
  - um número excluído não é reaproveitado (o contador fica guardado no Apps Script);
  - uma trava impede números repetidos quando duas pessoas gravam ao mesmo tempo.
- `onChange`: ao inserir ou excluir linhas, a tabela é ajustada:
  - a linha nova recebe a formatação e as listas suspensas da tabela, e as fórmulas por linha;
  - as cores alternadas são realinhadas e o filtro é estendido;
  - a formatação condicional volta a cobrir a tabela inteira;
  - a fórmula de total conta desde a linha 5, sem limite de fim;
  - as fórmulas das abas Painel, Comparação Ano a Ano, Proposituras e LAI, Tabelas do Painel e Base Painel voltam a começar na linha 5. O Google desloca essas referências quando se insere uma linha no topo. Com isso, gráficos, indicadores e a comparação anual incluem o registro novo.

**Instalação (uma vez, no editor do Apps Script, com a conta que é Editora da planilha):**
1. Substitua **Codigo.gs**, **Camara.gs** e **appsscript.json** pelos deste pacote. Em `Codigo.gs`, preencha `CLIENT_ID`. `FILE_ID` já aponta para a planilha Google oficial.
2. Escolha `instalarNumeracaoAutomatica` e clique em **Executar**. Autorize na 1ª vez (inclui "gerenciar gatilhos"). O resultado mostra, por aba, o último número, o próximo, a ordem e os registros que estejam sem Nº. Isso também desliga qualquer rotina antiga da API da Câmara.
3. Opcional: `numerarRegistrosSemNumero` dá número aos registros antigos que estejam sem Nº, sem mudar nenhum número existente.
4. Faça uma nova versão em **Implantar › Gerenciar implantações**.
5. `desinstalarNumeracaoAutomatica` remove os gatilhos, se precisar.

**Painel:** qualquer documento cadastrado ou alterado aparece na próxima conferência (a cada 60 s). Para a administradora, **↻ Atualizar agora** força a nova leitura. A Equipe só consulta.

**Acesso (LGPD):** a planilha deve ficar **Restrita**. A administradora é a única **Editora**, e a Equipe, se usar o modo Google Drive direto, fica como **Leitora**. Com o Apps Script (`backendUrl` no `config.js`), a Equipe não precisa de acesso à planilha.

## (Desligado no momento) Integração da planilha oficial com a API da Câmara (gravação automática)

A API passa a **gravar na planilha oficial** as abas **2025**, **2026**, **Projetos de Lei** e **Indicações**. O painel mostra os novos registros na próxima leitura (até 60 s).

**Por que Google Planilhas:** o Apps Script não consegue alterar um arquivo .xlsx. A fonte passa a ser a planilha Google do gabinete (`ID_DA_PLANILHA_GOOGLE`), e o .xlsx original ((ID_DO_XLSX)) fica intocado, como backup. A troca só acontece depois da validação.

**O que é gravado** (chave única: coluna "ID no Sistema"; sem ID, usa a identificação, como "REQ 148 / 2025", e preenche o ID):

| Aba | Atualizado pela Câmara | Preenchido só se vazio | Classificação inicial (só em registros novos) | Nunca alterado |
|---|---|---|---|---|
| Indicações | Indicação, Ementa, Situação, Atividade Atual, Setor Atual | Processo, Protocolo, Ano, Data, ID | Tema, Bairro | Observações (e Tema/Bairro já classificados) |
| 2025 / 2026 (só linhas REQ) | Situação no Sistema, Atividade Atual, Setor Atual, Coautores | Processo, Protocolo, Sigla, Nº REQ, Data, Ementa, ID | Área, Subárea, Situação | Desdobramentos, respostas, ofícios, LAI, votação, observações… |
| Projetos de Lei | Tramitação (sistema), Coautores | Identificação, Tipo, Sigla, Ano, Processo, Protocolo, Data, Ementa, Autor, ID | Tema ("A classificar"), Situação | Tema, Situação, Norma gerada, Observações, **Adiamentos (nº)** |

- **Novas indicações** entram no **topo**, e a coluna Nº é renumerada em ordem decrescente: a do topo tem o maior número e a última é 1. As próximas recebem 1637, 1638…
- **Requerimentos e projetos novos** entram no fim da tabela, com o próximo Nº. O filtro da aba é estendido.
- **Nunca alterados:** linhas LAI dentro das abas 2025/2026, abas LAI, Ofícios, Painel, Tabelas do Painel e Base Painel.
- Só entra proposição de **Carlos Abranches**, como autor ou coautor. Duplicidades são evitadas pelo ID.
- **Trava de segurança:** se, de uma vez, mais de 5% das linhas de "Indicação" ou "Ementa" fossem mudar (sinal de formato diferente na API), a coluna não é gravada e o aviso vai para a aba **Erros** do registro.
- Toda alteração fica na aba **Histórico de Atualizações** (antes → depois).
- **Backup:** cópia da planilha antes da aprovação e a cada conferência semanal (as 4 últimas), na pasta privada.
- **API fora do ar:** nada é gravado e a última base válida é mantida.

**Rotinas** (gatilhos do Apps Script, que rodam no servidor do Google mesmo com o computador desligado):

| Rotina | Quando | O que faz |
|---|---|---|
| `buscarNovasProposicoes` | a cada 30 min | Paginação completa do ano atual (e do anterior, em janeiro): inclui o que é novo |
| `atualizacaoDiaria` | todo dia, 6h | Situações e tramitações de tudo (2025 em diante), com coautorias |
| `atualizacaoSemanal` | domingo, 5h | Conferência completa: inclui os links da íntegra, os adiamentos e o backup |
| Botão **⟳ Atualizar tudo** | quando a administradora quiser | Novas proposições na hora, mais a conferência completa |

### Instalação passo a passo (Apps Script)
1. **Feche o acesso por link (LGPD):** na planilha Google e no .xlsx, em Compartilhar › Acesso geral, troque "Qualquer pessoa com o link" por **"Restrito"**. Enquanto estiver aberta, a validação dá FALHA e a gravação não é ativada.
2. **Dê acesso de edição a quem roda o Apps Script:** a planilha Google é de vereadorabranches@gmail.com. Crie o Apps Script nessa mesma conta (mais simples) ou compartilhe a planilha como **Editor** com a conta que vai criá-lo.
3. Em script.google.com, abra (ou crie) o projeto e substitua **Codigo.gs** e **Camara.gs** pelos deste pacote. Em Configurações do projeto, marque "Mostrar arquivo appsscript.json" e cole o deste pacote. Em `Codigo.gs`, preencha `CLIENT_ID`.
4. Rode, nesta ordem, escolhendo a função no menu do editor e clicando em **Executar** (na 1ª vez, autorize o acesso):
   1. `configurar` (só se nunca rodou);
   2. `converterPlanilhaParaGoogle`: usa a planilha Google do gabinete, sem criar outra, e valida abas, cabeçalhos, fórmulas com erro, filtros, permissões e se o Apps Script pode editar. O resultado sai na aba **Homologação** da planilha "Painel do Gabinete · Registro da sincronização com a Câmara";
   3. `copiarPermissoesParaGoogle`: dá na planilha Google o mesmo acesso individual do .xlsx, sem enviar e-mail e sem o link público;
   4. `prepararPlanilhaOficial`: corrige a contagem e a numeração das Indicações e cria a coluna manual "Adiamentos (nº)" em Projetos de Lei, se faltar;
   5. `homologarApiCamara`: testa a API e os links da íntegra (testes 7 e 7a);
   6. `aprovarHomologacao` e depois `aprovarPlanilhaGoogle`: a planilha Google vira a fonte;
   7. `instalarAtualizacaoAutomatica`: cria as três rotinas;
   8. `sincronizarAgora`: primeira sincronização completa. Leva alguns minutos e continua sozinha a cada minuto até terminar.
5. **Implantar › Gerenciar implantações › Nova versão.**
6. No GitHub, edite o `config.js` **só depois do item 4.6**: troque `driveFileId` pelo ID da planilha Google (o trecho entre `/d/` e `/edit` no endereço dela) e acrescente `backendUrl` com o endereço `/exec`.
7. **Conferência:** na planilha Google, veja as linhas novas e a aba **Histórico de Atualizações** do registro. No painel, o status mostra "Atualização automática: ativa · planilha atualizada em …".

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
