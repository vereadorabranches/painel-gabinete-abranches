/* =====================================================================
   Painel do Gabinete Carlos Abranches · Atualização semanal pela Câmara Municipal
   APIs oficiais: /api/publico/proposicao/ e /api/publico/parlamentar/ (Câmara Sem Papel)
   ---------------------------------------------------------------------
   - Atualiza requerimentos, indicações e projetos (PL, PLC, PDL, PR) de Carlos Abranches,
     com autoria e coautoria: situação, tramitação, adiamentos confirmados e links oficiais.
   - Não grava nada na planilha oficial: os lançamentos administrativos ficam intactos.
     O painel combina a planilha com estes dados (o que foi digitado pelo gabinete prevalece).
   - Lotes com retomada automática; base atual + backup da última base válida (Drive privado).
   - Links da íntegra digital: só entram no painel depois de VALIDADOS no site oficial.
   - A rotina semanal só é instalada depois da homologação (aprovarHomologacao).
   ===================================================================== */

const CAMARA = {
  BASE: "https://camarasempapel.camarasjc.sp.gov.br",
  URL: "https://camarasempapel.camarasjc.sp.gov.br/api/publico/proposicao/",
  URL_PARLAMENTAR: "https://camarasempapel.camarasjc.sp.gov.br/api/publico/parlamentar/",
  AUTOR_ID: 4384, AUTOR_NOME: "Carlos Abranches", AUTOR_RX: /abranches/i,
  ANO_INICIAL: 2025, QTD: 100, PAUSA_MS: 600, TENTATIVAS: 4, ESPERAS_MS: [2000, 6000, 15000],
  LOTE_MS: 270000, MAX_PAGINAS: 400,
  SIGLAS_PROJETO: ["PL", "PLC", "PDL", "PR", "PELO"],     // varredura por sigla para achar coautorias
  SIGLAS_PAINEL: ["PL", "PLC", "PDL", "PR", "PELO", "REQ", "IND"],
  AMOSTRA_LINKS: 5                                          // links validados por sigla em REQ/IND a cada semana
};

/* ---------- Planilha privada de registro (não é aba do painel) e arquivos ---------- */
let _MON = null;
function monSS() {
  if (_MON) return _MON;
  const P = PropertiesService.getScriptProperties(); let id = P.getProperty("MON_ID"), ss;
  if (id) ss = SpreadsheetApp.openById(id);
  else { ss = SpreadsheetApp.create("Painel do Gabinete · Registro da sincronização com a Câmara"); P.setProperty("MON_ID", ss.getId()); }
  const ABAS = {
    "Sincronizações": ["ID", "Início", "Fim", "Origem", "Status", "Proposições", "Projetos", "Novos", "Alterados", "Erros", "Mensagem"],
    "Histórico de Atualizações": ["Sincronização", "Data", "Proposição ID", "Identificação", "Mudança", "Antes", "Depois"],
    "Eventos de Adiamento": ["Proposição ID", "Identificação", "Tramitação ID", "Data", "Tipo do evento", "Resultado", "Autor do pedido", "Prazo", "Sessão", "Texto original", "Documento", "Fonte", "Regra"],
    "Links": ["Proposição ID", "Identificação", "Íntegra digital (Digital.aspx)", "Origem do endereço", "Documento original", "Status do link", "Validado em"],
    "Termos Encontrados": ["Texto (fase · ação · complemento)", "Ocorrências", "Classificação automática", "Exemplo", "Atualizado em"],
    "Regras": ["Ordem", "Tipo do evento", "Expressão (sem acentos, minúsculas)", "Conta como adiamento confirmado?", "Ativa"],
    "Erros": ["Data", "Sincronização", "Etapa", "Endereço", "Mensagem", "Tentativa"],
    "Homologação": ["Teste", "Resultado", "Detalhes"]
  };
  Object.keys(ABAS).forEach(nome => {
    if (ss.getSheetByName(nome)) return;
    const sh = ss.insertSheet(nome);
    sh.getRange(1, 1, 1, ABAS[nome].length).setValues([ABAS[nome]]).setFontWeight("bold").setBackground("#0E2A47").setFontColor("#FFFFFF");
    sh.setFrozenRows(1);
    if (nome === "Regras") sh.getRange(2, 1, REGRAS_PADRAO.length, 5).setValues(REGRAS_PADRAO.map((r, i) => [i + 1, r[0], r[1], r[2] ? "SIM" : "NÃO", "SIM"]));
  });
  const s1 = ss.getSheetByName("Sheet1") || ss.getSheetByName("Página1"); if (s1 && ss.getSheets().length > 1) ss.deleteSheet(s1);
  _MON = ss; return ss;
}
function pastaPrivada() {
  const P = PropertiesService.getScriptProperties(), id = P.getProperty("PASTA_ID");
  if (id) return DriveApp.getFolderById(id);
  const f = DriveApp.createFolder("Painel do Gabinete · dados privados (não compartilhar)"); P.setProperty("PASTA_ID", f.getId()); return f;
}
function arquivo(nome) {
  const P = PropertiesService.getScriptProperties(), k = "ARQ_" + nome, id = P.getProperty(k);
  if (id) { try { return DriveApp.getFileById(id); } catch (e) {} }
  const f = pastaPrivada().createFile(nome, "null", "application/json"); P.setProperty(k, f.getId()); return f;
}
const lerJson = nome => { const t = arquivo(nome).getBlob().getDataAsString(); return t ? JSON.parse(t) : null; };
const gravarJson = (nome, obj) => arquivo(nome).setContent(JSON.stringify(obj));
function anexar(aba, linhas) {
  if (!linhas.length) return;
  const sh = monSS().getSheetByName(aba);
  sh.getRange(sh.getLastRow() + 1, 1, linhas.length, linhas[0].length).setValues(linhas);
}
function limparAba(aba, ncol) { const sh = monSS().getSheetByName(aba); if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, ncol).clearContent(); }

/* ---------- Chamada às APIs com novas tentativas ---------- */
function apiGet(base, params, ctx) {
  const q = Object.keys(params).filter(k => params[k] !== undefined && params[k] !== "").map(k => k + "=" + encodeURIComponent(params[k])).join("&");
  const url = base + "?" + q; let ultimo = "";
  for (let t = 1; t <= CAMARA.TENTATIVAS; t++) {
    try {
      const r = UrlFetchApp.fetch(url, { method: "get", muteHttpExceptions: true, headers: { Accept: "application/json" } });
      const c = r.getResponseCode();
      if (c === 200) { const j = JSON.parse(r.getContentText()); Utilities.sleep(CAMARA.PAUSA_MS); return j; }
      ultimo = "HTTP " + c; if (c >= 400 && c < 500 && c !== 429) break;
    } catch (e) { ultimo = String(e.message || e); }
    if (ctx) anexar("Erros", [[new Date(), ctx.sync || "", ctx.etapa || "", url, ultimo, t]]);
    if (t < CAMARA.TENTATIVAS) Utilities.sleep(CAMARA.ESPERAS_MS[Math.min(t - 1, CAMARA.ESPERAS_MS.length - 1)]);
  }
  throw new Error("API indisponível (" + ultimo + ")");
}
function apiCamara(params, ctx) { const j = apiGet(CAMARA.URL, params, ctx); if (!Array.isArray(j.Data)) throw new Error("resposta sem a lista Data"); return j; }

/* ---------- Normalização ---------- */
const semAcento = t => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const listaValida = (a, campo) => (Array.isArray(a) ? a : []).filter(x => x && x[campo] != null && x[campo] !== "");
function dataIso(t) { const m = String(t || "").match(/(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2}))?/); return m ? `${m[3]}-${m[2]}-${m[1]}` + (m[4] ? ` ${m[4]}:${m[5]}` : "") : ""; }
function somarDias(iso, n) { const d = new Date(iso.slice(0, 10) + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function nomes(v) {
  if (!v) return [];
  if (typeof v === "string") return v.split(/[,;]/).map(s => s.trim()).filter(Boolean);
  if (Array.isArray(v)) return v.map(x => typeof x === "string" ? x : (x && (x.nomeRazao || x.nome || x.autor || x.label)) || "").filter(Boolean);
  return [v.nomeRazao || v.nome || ""].filter(Boolean);
}
function normalizar(x) {
  const autor = (x.AutorRequerenteDados && x.AutorRequerenteDados.nomeRazao) || "";
  const coautores = nomes(x.CoAutores), assinantes = nomes(x.Assinantes);
  const tram = listaValida(x.Tramitacoes, "id").map(t => ({ id: t.id, fase: t.fase || "", setor: t.setor || "", acao: String(t.acao || "").replace(/#$/, ""),
    complemento: t.complemento || "", data: dataIso(t.dataAcaoSaida || t.dataRecebimento || t.data || t.dataAssinatura), arquivo: t.arquivo || "", estagio: t.estagio || "" }));
  tram.sort((a, b) => (a.data || "").localeCompare(b.data || "") || a.id - b.id);
  const anexosTram = (Array.isArray(x.TramitacaoAnexo) ? x.TramitacaoAnexo : []).filter(a => a && (a.descricao || a.arquivo || a.tipo))
    .map(a => ({ tipo: a.tipo || "", numero: a.numero || "", data: dataIso(a.data), descricao: a.descricao || "", arquivo: a.arquivo || "", estagio: a.estagio || "" }));
  const anexos = listaValida(x.ProcessoAnexos, "url").map(a => ({ data: dataIso(a.data), descricao: a.descricao || a.arquivoNome || "", url: a.url || a.arquivo }));
  const ult = tram[tram.length - 1] || {};
  return { id: x.id, processo: x.processo, numero: x.numero, ano: Number(x.ano), sigla: x.sigla, tipo: x.tipo, tipoId: x.tipoId,
    ementa: x.assunto || "", data: dataIso(x.data), protocolo: x.protocolo, situacao: x.situacao || "", autor, coautores, assinantes,
    participacao: CAMARA.AUTOR_RX.test(autor) ? "autor" : coautores.concat(assinantes).some(n => CAMARA.AUTOR_RX.test(n)) ? "coautor" : "não identificada",
    documento: x.arquivo || "", principal: (x.ProcessoPrincipal && x.ProcessoPrincipal.id) || "",
    acessorios: listaValida(x.ProcessoAcessorias, "id").map(a => ({ id: a.id, label: a.label || "" })), anexos, anexosTram,
    tramitacoes: tram, faseAtual: ult.fase || "", ultimaMov: ult.data || "",
    historico: tram.length ? "consultado" : "indisponível",
    completo: tram.length > 0 && (tram.some(t => /protocol/i.test(t.fase + " " + t.acao)) || (!!dataIso(x.data) && !!tram[0].data && tram[0].data.slice(0, 10) <= somarDias(dataIso(x.data), 3))) };
}

/* ---------- Adiamentos (só "Adiamento aprovado" conta) ---------- */
const REGRAS_PADRAO = [
  ["Adiamento rejeitado", "(adiamento|adiar).{0,80}(rejeitad|indeferid|nao aprovad|negad|prejudicad)|(rejeitad|indeferid)[oa]?.{0,60}(pedido|requerimento) de adiamento", false],
  ["Adiamento aprovado", "(adiamento|adiar).{0,80}(aprovad|deferid|concedid|acolhid)|(aprovad|deferid)[oa]?.{0,60}(pedido|requerimento) de adiamento|\\badiad[oa]\\b", true],
  ["Pedido de adiamento", "(pedido|requerimento|solicitacao) de adiamento|adiamento d[ae] (discussao|votacao)|adiamento por", false],
  ["Pedido de vista", "\\bvistas?\\b", false],
  ["Retirada de pauta", "retirad[oa]s? (de|da) pauta|retirada de pauta", false]
];
function regras() {
  try {
    const l = monSS().getSheetByName("Regras").getDataRange().getValues().slice(1).filter(r => r[1] && r[2] && String(r[4]).toUpperCase() !== "NÃO").sort((a, b) => a[0] - b[0]);
    if (l.length) return l.map(r => ({ tipo: String(r[1]), rx: new RegExp(String(r[2])), conta: String(r[3]).toUpperCase() === "SIM", id: "R" + r[0] }));
  } catch (e) {}
  return REGRAS_PADRAO.map((r, i) => ({ tipo: r[0], rx: new RegExp(r[1]), conta: r[2], id: "R" + (i + 1) }));
}
function classificar(p, R) {
  R = R || regras(); const ev = [], vistos = {};
  const fontes = p.tramitacoes.map(t => ({ fonte: "Tramitacoes", tramId: t.id, data: t.data, doc: t.arquivo, texto: [t.fase, t.acao, t.complemento, t.estagio].filter(Boolean).join(" · ") }))
    .concat(p.anexosTram.map(a => ({ fonte: "TramitacaoAnexo", tramId: "", data: a.data, doc: a.arquivo, texto: [a.tipo, a.numero, a.descricao, a.estagio].filter(Boolean).join(" · ") })))
    .concat(p.anexos.map(a => ({ fonte: "ProcessoAnexos", tramId: "", data: a.data, doc: a.url, texto: a.descricao || "" })));
  fontes.forEach(f => {
    const r = R.find(r => r.rx.test(semAcento(f.texto))); if (!r) return;
    const k = p.id + "|" + r.tipo + "|" + (f.data || "").slice(0, 10);
    if (vistos[k]) { if (!vistos[k].documento && f.doc) vistos[k].documento = f.doc; if (!vistos[k].tramitacaoId) vistos[k].tramitacaoId = f.tramId; return; }   // sem duplicar
    const prazo = (f.texto.match(/por\s+(\d+|uma|duas|tres|três)\s+(sess(?:ões|oes|ão|ao)|dias|semanas)/i) || [])[0] || "";
    const autor = (f.texto.match(/(?:Ver\.|Vereador[a]?)\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ][\wÀ-ÿ.]*(?:\s+(?:d[aeo]s?\s+)?[A-ZÁÉÍÓÚÂÊÔÃÕÇ][\wÀ-ÿ.]*){0,3}/) || [])[0] || "";
    const sessao = (f.texto.match(/\d+[ªa]?\s*sess[ãa]o\s*(?:ordin[áa]ria|extraordin[áa]ria)?/i) || [])[0] || "";
    vistos[k] = { proposicaoId: p.id, tramitacaoId: f.tramId, data: f.data || "", tipo: r.tipo, conta: r.conta, autorPedido: autor, prazo, sessao,
      texto: f.texto, documento: f.doc || "", fonte: f.fonte, regra: r.id,
      resultado: r.tipo === "Adiamento aprovado" ? "Aprovado" : r.tipo === "Adiamento rejeitado" ? "Rejeitado" : r.tipo === "Pedido de adiamento" ? "Não confirmado" : "" };
    ev.push(vistos[k]);
  });
  return ev.sort((a, b) => (a.data || "").localeCompare(b.data || ""));
}
function resumoAdiamentos(p, ev) {
  if (p.historico !== "consultado") return { confirmados: null, pedidos: null, status: "Histórico indisponível" };
  const n = ev.filter(e => e.tipo === "Adiamento aprovado").length;
  const pedidos = ev.filter(e => /adiamento/i.test(e.tipo) && e.tipo !== "Adiamento aprovado").length + n;
  if (!n && !p.completo) return { confirmados: null, pedidos, status: "Histórico parcial" };     // não afirma zero
  return { confirmados: n, pedidos, status: n ? n + " confirmado(s)" : "Nenhum adiamento confirmado" };
}

/* ---------- Links oficiais ---------- */
const hexUtf16 = t => String(t).split("").map(c => { const h = c.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0"); return h.slice(2) + h.slice(0, 2); }).join("");
function linkProcesso(id) { return /^\d+$/.test(String(id || "")) ? CAMARA.BASE + "/spl/processo.aspx?id=" + id : ""; }
/* Padrão observado na tela oficial (PL 592/2026, id 455131): Digital.aspx?id=…&arquivo=<caminho do PDF>&identificador=<hex UTF-16 de "id:P">.
   Só é usado depois de confirmado na homologação (o modo fica guardado em LINK_MODO). */
/* Função do gabinete: íntegra digital só pelo id oficial da proposição */
const linkProcessoDigital = id => CAMARA.BASE + "/Sistema/Protocolo/Processo2/Digital.aspx?id=" + encodeURIComponent(id);
function linkIntegra(p, modo) {
  modo = modo || JSON.parse(PropertiesService.getScriptProperties().getProperty("LINK_MODO") || "null");
  if (modo && modo.tipo === "somenteId") return /^\d+$/.test(String(p.id)) ? linkProcessoDigital(p.id) : "";
  if (!modo || !p.documento || !/^\d+$/.test(String(p.id))) return "";
  const arq = String(p.documento).replace(/^https?:\/\/[^/]+\//, "");
  let u = CAMARA.BASE + "/Sistema/Protocolo/Processo2/Digital.aspx?id=" + p.id + "&arquivo=" + encodeURI(arq) + "&identificador=" + hexUtf16(p.id + ":" + (modo.sufixo || "P"));
  if (modo.tipo === "tipoId" && p.tipoId) u += "&tipoId=" + encodeURIComponent(p.tipoId);
  return u;
}
function abreIntegra(url, p) {
  try {
    const r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
    const t = semAcento(r.getContentText() || "");
    const ok = r.getResponseCode() === 200 && /integra do processo|pecas do processo/.test(t) &&
      (t.indexOf(String(p.processo) + "/" + p.ano) >= 0 || t.indexOf(String(p.numero) + "/" + p.ano) >= 0);
    return { ok, http: r.getResponseCode() };
  } catch (e) { return { ok: false, erro: String(e.message || e) }; }
}
/* Investiga o código-fonte da página oficial do processo: href, onclick, window.open e scripts que montam
   o endereço Digital.aspx e o parâmetro identificador. A página resumida é usada só para essa leitura, nunca como destino. */
function linkDaPagina(p, guardarTrechos) {
  try {
    const r = UrlFetchApp.fetch(linkProcesso(p.id), { muteHttpExceptions: true, followRedirects: true });
    const html = r.getContentText() || "", achados = [], trechos = [];
    const ent = t => t.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\\u0026/g, "&").replace(/\\\//g, "/");
    const rx = /Digital\.aspx\?[^"'\s<>)]+/gi; let m;
    while ((m = rx.exec(html))) { let u = ent(m[0]); u = CAMARA.BASE + "/Sistema/Protocolo/Processo2/" + u; achados.push(u);
      if (guardarTrechos && trechos.length < 6) trechos.push(html.slice(Math.max(0, m.index - 250), m.index + 350)); }
    if (guardarTrechos) { const ri = /identificador/gi; let k; while ((k = ri.exec(html)) && trechos.length < 10) trechos.push(html.slice(Math.max(0, k.index - 300), k.index + 300)); }
    const url = achados.find(u => /identificador=/.test(u) && new RegExp("[?&]id=" + p.id + "(&|$)").test(u)) || "";
    return { http: r.getResponseCode(), url, encontrados: achados.slice(0, 5), trechosCodigoFonte: trechos };
  } catch (e) { return { erro: String(e.message || e), url: "" }; }
}

/* ---------- Temas e bairros das indicações novas (mesmas regras da planilha) ---------- */
const TEMAS_IND = [["Árvores (poda, plantio, remoção)", /poda|árvore|arvore|arbóre|arbore|plantio|berço|berco|supressão|supressao|destoca|toco/i],
  ["Pavimentação e tapa-buraco", /tapa|buraco|paviment|asf[aá]lt|recape|cascalh/i], ["Trânsito e sinalização", /sinaliza|faixa|lombada|redutor|semáforo|semaforo|placa|trânsito|transito|estacionamento|rotatória|rotatoria|mão única|mao unica|ciclovia|retorno|velocidade/i],
  ["Limpeza, capina e roçada", /capina|roçada|rocada|limpeza|entulho|mato\b|lixo|varri|descarte/i], ["Iluminação pública", /ilumina|lâmpada|lampada|poste|luminária/i],
  ["Calçadas e acessibilidade", /calçada|calcada|passeio|acessib|rampa/i], ["Drenagem e bueiros", /bueiro|boca de lobo|drenagem|galeria|sarjeta|alagamento|jardim de chuva/i],
  ["Praças, esporte e lazer", /praça|praca|parque|área verde|area verde|playground|academia|quadra|poliesportivo|bebedouro|banco/i],
  ["Transporte público", /ônibus|onibus|linha \d|ponto de ônibus|abrigo/i], ["Saúde", /saúde|saude|hospital|\bUBS\b|\bCAPS\b|\bUPA\b|gestant|médic|medic/i], ["Fiscalização", /fiscaliza|sossego|abandon|irregular/i]];
const temaInd = t => (TEMAS_IND.find(x => x[1].test(t)) || ["Outros"])[0];
const bairroInd = t => { const m = String(t || "").match(/(?:[Bb][Aa][Ii][Rr][Rr][Oo])\s+(?:d[oa]s?\s+)?([A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9][^,.;()]+?)(?=\s*[,.;(]|\s+em\s|\s+na\s|\s+no\s|$)/); return m ? m[1].trim() : (/\b(no|do) Centro\b/.test(t || "") ? "Centro" : ""); };

/* ---------- Sincronização em lotes ---------- */
function idsDaPlanilha() {
  try { const D = montarDados(false).D; return [].concat(D.req, D.pl, D.ind).map(x => x.sid).filter(Boolean); } catch (e) { return []; }
}
function sincronizarCamara(origem) {
  origem = typeof origem === "string" ? origem : "semanal";
  const P = PropertiesService.getScriptProperties(), lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return { ok: false, mensagem: "Sincronização já em execução." };
  try {
    const atual = JSON.parse(P.getProperty("SYNC_ESTADO") || "null");
    if (atual && Date.now() - atual.inicioMs < 6 * 3600e3) return { ok: false, mensagem: "Sincronização em andamento (" + atual.feitas + " de " + atual.tarefas.length + " etapas)." };
    const anoAtual = Number(Utilities.formatDate(new Date(), "America/Sao_Paulo", "yyyy")), tarefas = [];
    for (let a = CAMARA.ANO_INICIAL; a <= anoAtual; a++) {
      tarefas.push({ t: "autorID", ano: a, pag: 1 }, { t: "autorNome", ano: a, pag: 1 });
      CAMARA.SIGLAS_PROJETO.forEach(s => tarefas.push({ t: "sigla", ano: a, sigla: s, pag: 1 }));
    }
    tarefas.push({ t: "planilha" }, { t: "links" }, { t: "finalizar" });
    const id = "S" + Utilities.formatDate(new Date(), "America/Sao_Paulo", "yyyyMMdd-HHmmss") + "-" + Utilities.getUuid().slice(0, 4);
    P.setProperty("SYNC_ESTADO", JSON.stringify({ id, origem, inicio: new Date().toISOString(), inicioMs: Date.now(), tarefas, feitas: 0, falhas: [], fontes: {} }));
    gravarJson("camara-staging.json", {});
    anexar("Sincronizações", [[id, new Date(), "", origem, "em andamento", "", "", "", "", "", ""]]);
  } finally { lock.releaseLock(); }
  if (origem === "manual") { ScriptApp.newTrigger("continuarSincronizacao").timeBased().after(30 * 1000).create(); return { ok: true, mensagem: "Sincronização com a Câmara iniciada. Ela roda no servidor, mesmo com o painel fechado." }; }
  return continuarSincronizacao();
}
function continuarSincronizacao() {
  const P = PropertiesService.getScriptProperties(), lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return { ok: false, mensagem: "Outro lote está em execução." };
  const t0 = Date.now();
  try {
    ScriptApp.getProjectTriggers().filter(g => g.getHandlerFunction() === "continuarSincronizacao").forEach(g => ScriptApp.deleteTrigger(g));
    const E = JSON.parse(P.getProperty("SYNC_ESTADO") || "null"); if (!E) return { ok: true, mensagem: "Nada em andamento." };
    const S = lerJson("camara-staging.json") || {}, ctx = { sync: E.id }, salvar = () => { gravarJson("camara-staging.json", S); P.setProperty("SYNC_ESTADO", JSON.stringify(E)); };
    while (E.feitas < E.tarefas.length && Date.now() - t0 < CAMARA.LOTE_MS) {
      const tk = E.tarefas[E.feitas]; ctx.etapa = JSON.stringify(tk);
      if (tk.t === "finalizar") { salvar(); return finalizarSincronizacao(E, S); }
      try {
        if (tk.t === "planilha") {                // IDs da planilha que não vieram nas consultas: um a um
          if (!tk.lista) { tk.lista = idsDaPlanilha().filter(i => !S[i]); tk.pos = 0; }
          tk.lista.slice(tk.pos, tk.pos + 20).forEach(i => {
            try { const x = (apiCamara({ proposicaoID: i, pag: 1, qtd: 1 }, ctx).Data || []).find(y => String(y.id) === String(i));
                  if (x) { S[x.id] = normalizar(x); S[x.id].fonte = "planilha"; } else E.falhas.push("ID " + i + " da planilha não retornado pela API"); }
            catch (e) { E.falhas.push("ID " + i + ": " + e.message); }
          });
          tk.pos += 20; if (tk.pos < tk.lista.length) { salvar(); continue; }
        } else if (tk.t === "links") {            // valida a íntegra: todos os projetos + amostra de REQ e IND
          const modo = JSON.parse(P.getProperty("LINK_MODO") || "null");
          if (!tk.lista) { const ids = Object.keys(S), amostra = {};
            tk.lista = ids.filter(i => CAMARA.SIGLAS_PROJETO.indexOf(S[i].sigla) >= 0)
              .concat(ids.filter(i => CAMARA.SIGLAS_PROJETO.indexOf(S[i].sigla) < 0 && (amostra[S[i].sigla] = (amostra[S[i].sigla] || 0) + 1) <= CAMARA.AMOSTRA_LINKS));
            tk.pos = 0; E.linksAmostra = {}; }
          tk.lista.slice(tk.pos, tk.pos + 10).forEach(i => {
            const p = S[i], soId = modo && modo.tipo === "somenteId";
            const pag = soId ? { url: linkProcessoDigital(p.id) } : linkDaPagina(p);          // função do gabinete quando o id basta
            let u = pag.url, v = u ? abreIntegra(u, p) : { ok: false }, origem = soId ? "linkProcessoDigital (somente id)" : "página oficial";
            if (!v.ok && modo) { u = linkIntegra(p, modo); v = u ? abreIntegra(u, p) : { ok: false }; origem = "padrão homologado"; }
            p.link = { integra: v.ok ? u : "", status: v.ok ? "validado" : "pendente de validação", origem: v.ok ? origem : "", validadoEm: new Date().toISOString() };
            if (CAMARA.SIGLAS_PROJETO.indexOf(p.sigla) < 0) { const a = E.linksAmostra[p.sigla] = E.linksAmostra[p.sigla] || { ok: 0, n: 0 }; a.n++; if (v.ok) a.ok++; }
          });
          tk.pos += 10; if (tk.pos < tk.lista.length) { salvar(); continue; }
        } else {
          const prm = { ano: tk.ano, pag: tk.pag, qtd: CAMARA.QTD };
          if (tk.t === "autorID") prm.autorID = CAMARA.AUTOR_ID;
          if (tk.t === "autorNome") prm.autor = CAMARA.AUTOR_NOME;
          if (tk.t === "sigla") prm.sigla = tk.sigla;
          const j = apiCamara(prm, ctx);
          j.Data.forEach(x => {
            const n = normalizar(x);
            if (tk.t !== "autorID" && n.participacao === "não identificada") return;     // varreduras: só o que tiver Abranches
            if (!S[x.id]) { S[x.id] = n; S[x.id].fonte = tk.t; } else if (S[x.id].fonte.indexOf(tk.t) < 0) S[x.id].fonte += "+" + tk.t;
            E.fontes[tk.t] = (E.fontes[tk.t] || 0) + 1;
          });
          const prox = Number(j.Paginacao && j.Paginacao.proxima || 0);
          if (prox > tk.pag && j.Data.length && tk.pag < CAMARA.MAX_PAGINAS) E.tarefas.splice(E.feitas + 1, 0, Object.assign({}, tk, { pag: prox }));
        }
      } catch (e) { E.falhas.push(ctx.etapa + ": " + e.message); if (tk.t === "autorID") E.incompleta = true; }
      E.feitas++; if (E.feitas % 5 === 0) salvar();
    }
    salvar();
    if (E.feitas < E.tarefas.length) ScriptApp.newTrigger("continuarSincronizacao").timeBased().after(60 * 1000).create();
    return { ok: true, mensagem: "Lote concluído: " + E.feitas + " de " + E.tarefas.length + " etapas. Retomada automática em 1 minuto." };
  } finally { lock.releaseLock(); }
}
function finalizarSincronizacao(E, S) {
  const P = PropertiesService.getScriptProperties(), anterior = lerJson("camara-base.json");
  const ids = Object.keys(S), nAnt = anterior ? Object.keys(anterior.proposicoes || {}).length : 0;
  let status = "sucesso", msg = "", mud = [];
  if (E.incompleta) { status = "falha"; msg = "A consulta principal (autorID) não foi concluída. Base anterior preservada."; }
  else if (!ids.length) { status = "falha"; msg = "A API não retornou proposições. Base anterior preservada."; }
  else if (nAnt && ids.length < nAnt * 0.5) { status = "falha"; msg = "Retorno muito menor que a base anterior (" + ids.length + " de " + nAnt + "). Base anterior preservada."; }
  if (status === "sucesso") {
    const R = regras(), evs = [], links = [], termos = {}, A = (anterior && anterior.proposicoes) || {};
    ids.forEach(i => {
      const p = S[i]; p.consultadoEm = new Date().toISOString();
      if (!p.link && A[i] && A[i].link && A[i].link.integra && A[i].documento === p.documento) p.link = A[i].link;   // mantém link validado antes
      const am = (E.linksAmostra || {})[p.sigla], modo = JSON.parse(P.getProperty("LINK_MODO") || "null");
      if (!p.link && modo && am && am.n > 0 && am.ok === am.n && p.documento)        // REQ/IND: padrão confirmado na amostra desta semana
        p.link = { integra: linkIntegra(p, modo), status: "padrão validado (amostra)", origem: "padrão homologado", validadoEm: new Date().toISOString() };
      if (!p.link) p.link = { integra: "", status: "pendente de validação", validadoEm: "" };
      p.eventos = classificar(p, R); p.adiamentos = resumoAdiamentos(p, p.eventos);
      p.eventos.forEach(e => evs.push([p.id, p.sigla + " " + p.numero + "/" + p.ano, e.tramitacaoId, e.data, e.tipo, e.resultado, e.autorPedido, e.prazo, e.sessao, e.texto, e.documento, e.fonte, e.regra]));
      if (p.link) links.push([p.id, p.sigla + " " + p.numero + "/" + p.ano, p.link.integra, p.link.origem || "", p.documento, p.link.status, p.link.validadoEm ? new Date(p.link.validadoEm) : ""]);
      p.tramitacoes.forEach(t => { const k = [t.fase, t.acao, t.complemento].filter(Boolean).join(" · ").slice(0, 300); if (k) { termos[k] = termos[k] || { n: 0, ex: p.sigla + " " + p.numero + "/" + p.ano }; termos[k].n++; } });
    });
    mud = compararBases(anterior, S, E.id);
    if (anterior) gravarJson("camara-base-anterior.json", anterior);            // backup da última base válida
    gravarJson("camara-base.json", { geradoEm: new Date().toISOString(), sync: E.id, proposicoes: S, linksAmostra: E.linksAmostra || {} });
    P.setProperty("ULTIMA_SYNC_OK", new Date().toISOString());
    anexar("Histórico de Atualizações", mud);
    limparAba("Eventos de Adiamento", 13); anexar("Eventos de Adiamento", evs);
    limparAba("Links", 7); anexar("Links", links);
    limparAba("Termos Encontrados", 5);
    anexar("Termos Encontrados", Object.keys(termos).sort((a, b) => termos[b].n - termos[a].n).map(k => { const r = R.find(r => r.rx.test(semAcento(k))); return [k, termos[k].n, r ? r.tipo : "—", termos[k].ex, new Date()]; }));
    montarPacoteCamara();
  }
  const sh = monSS().getSheetByName("Sincronizações"), lin = sh.getDataRange().getValues().findIndex(l => l[0] === E.id) + 1;
  const proj = ids.filter(i => CAMARA.SIGLAS_PROJETO.indexOf(S[i].sigla) >= 0).length;
  const linha = [E.id, new Date(E.inicio), new Date(), E.origem, status, ids.length, proj, mud.filter(m => m[4] === "Novo processo").length, new Set(mud.map(m => m[2])).size, E.falhas.length,
    (msg || "") + (E.falhas.length ? " Falhas: " + E.falhas.slice(0, 5).join(" | ") : "")];
  if (lin > 0) sh.getRange(lin, 1, 1, linha.length).setValues([linha]); else anexar("Sincronizações", [linha]);
  P.deleteProperty("SYNC_ESTADO");
  return { ok: status === "sucesso", status, mensagem: msg || ("Sincronização concluída: " + ids.length + " proposições, " + proj + " projetos."), sync: E.id };
}
function compararBases(ant, S, syncId) {
  const linhas = [], agora = new Date(), A = (ant && ant.proposicoes) || {}, idt = p => p.sigla + " " + p.numero + "/" + p.ano;
  if (!ant) return [[syncId, agora, "", "", "Base inicial", "", Object.keys(S).length + " proposições"]];
  Object.keys(S).forEach(i => {
    const n = S[i], o = A[i];
    if (!o) { linhas.push([syncId, agora, n.id, idt(n), "Novo processo", "", n.situacao + " · " + n.faseAtual]); return; }
    if (o.situacao !== n.situacao) linhas.push([syncId, agora, n.id, idt(n), n.situacao === "Arquivado" ? "Arquivamento" : "Alteração de situação", o.situacao, n.situacao]);
    const tA = new Set((o.tramitacoes || []).map(t => t.id));
    n.tramitacoes.filter(t => !tA.has(t.id)).forEach(t => { const tx = semAcento([t.fase, t.acao, t.complemento].join(" "));
      linhas.push([syncId, agora, n.id, idt(n), /adia/.test(tx) ? "Adiamento / pedido de adiamento" : /pauta/.test(tx) ? "Alteração de pauta" : "Nova tramitação", "", [t.data, t.fase, t.acao].filter(Boolean).join(" · ")]); });
  });
  return linhas;
}

/* ---------- Pacote que o painel recebe (sem textos de requerimentos) ---------- */
function montarPacoteCamara() {
  const base = lerJson("camara-base.json"); if (!base) return null;
  const P = PropertiesService.getScriptProperties(), conhecidos = new Set(idsDaPlanilha().map(String));
  const porId = {}, novos = { req: [], ind: [], pl: [] }, S = base.proposicoes;
  Object.keys(S).forEach(i => {
    const p = S[i]; if (CAMARA.SIGLAS_PAINEL.indexOf(p.sigla) < 0) return;
    const projeto = CAMARA.SIGLAS_PROJETO.indexOf(p.sigla) >= 0, ad = p.adiamentos || {};
    porId[i] = { sg: p.sigla, n: p.numero, a: p.ano, st: p.situacao, fs: p.faseAtual, um: p.ultimaMov,
      ad: projeto ? ad.confirmados : undefined, adst: projeto ? ad.status : undefined, ped: projeto ? ad.pedidos : undefined,
      ig: p.link && /^validado|^padrão validado/.test(p.link.status) && /\/Sistema\/Protocolo\/Processo2\/Digital\.aspx\?id=\d+/.test(p.link.integra) ? p.link.integra : "",
      igst: p.link ? p.link.status : "pendente de validação", igd: p.link ? p.link.validadoEm : "", doc: projeto ? p.documento : "" };
    if (conhecidos.has(String(i))) return;
    const m = p.data ? Number(p.data.slice(5, 7)) : 0, dt = p.data ? p.data.slice(8, 10) + "/" + p.data.slice(5, 7) + "/" + p.data.slice(0, 4) : "";
    if (p.sigla === "REQ") novos.req.push({ a: p.ano, m, n: "REQ " + p.numero + " / " + p.ano, proc: p.processo ? p.processo + " / " + p.ano : "", dt,
      em: typeof Planilha !== "undefined" ? Planilha.mask(Planilha.anon(p.ementa || "", "Saúde")) : "", ar: "A classificar", sb: "A classificar", st: p.situacao === "Arquivado" ? "Arquivado" : p.situacao === "Tramitando" ? "Em tramitação" : "Sem registro", rv: "", vc: null, vf: null, sid: p.id, cam: 1 });
    else if (p.sigla === "IND") novos.ind.push({ a: p.ano, m, ind: "IND " + p.numero + " / " + p.ano, proc: p.processo + " / " + p.ano, dt, em: p.ementa, tm: temaInd(p.ementa), br: bairroInd(p.ementa), st: p.situacao, at: p.faseAtual, sid: p.id, cam: 1 });
    else if (projeto) novos.pl.push({ a: p.ano, st: p.situacao === "Tramitando" ? (/vota|discuss/i.test(p.faseAtual) && !/inclus[aã]o em pauta/i.test(p.faseAtual) ? "Em discussão e votação" : /pauta/i.test(p.faseAtual) ? "Aguardando inclusão em pauta" : "Aguardando parecer do relator") : "Arquivado (outros motivos)",
      tm: "Outros", sg: p.sigla, id: p.sigla + " " + p.numero + "/" + p.ano, proc: p.processo + " / " + p.ano, dt, em: p.ementa, nm: "", ad: null, sid: p.id, cam: 1 });
  });
  const io = JSON.parse(P.getProperty("LINK_ID_ONLY") || "null");
  const pac = { gerado: new Date().toISOString(), ultimaSyncOk: P.getProperty("ULTIMA_SYNC_OK") || "", homologado: P.getProperty("HOMOLOGADO") === "SIM",
    linkIdOnly: io ? io.ok : null, linkTestadoEm: io ? io.testadoEm : "", porId, novos };
  gravarJson("camara-painel.json", pac); P.setProperty("CAMARA_GERADO", pac.gerado);
  return pac;
}
function pacoteCamara() {
  if (!PropertiesService.getScriptProperties().getProperty("CAMARA_GERADO")) return null;
  try { return lerJson("camara-painel.json"); } catch (e) { return null; }
}
function statusCamara() {
  const P = PropertiesService.getScriptProperties(), E = JSON.parse(P.getProperty("SYNC_ESTADO") || "null");
  return { ultimaSyncOk: P.getProperty("ULTIMA_SYNC_OK") || "", homologado: P.getProperty("HOMOLOGADO") === "SIM",
    rotinaSemanal: P.getProperty("ROTINA_SEMANAL") === "SIM",
    emAndamento: E ? { inicio: E.inicio, feitas: E.feitas, total: E.tarefas.length, percentual: Math.round(100 * E.feitas / Math.max(1, E.tarefas.length)), falhas: E.falhas.length } : null };
}

/* ---------- Homologação (rode antes de ativar a rotina semanal) ---------- */
function homologarApiCamara() {
  const res = [], add = (t, r, d) => res.push([t, r, typeof d === "string" ? d : JSON.stringify(d).slice(0, 45000)]), ctx = { sync: "homologação" };
  try { const j = apiCamara({ pag: 1, qtd: 1 }, ctx); add("1. API de proposições responde", "OK", { total: j.total, campos: Object.keys(j.Data[0] || {}), paginacao: j.Paginacao }); }
  catch (e) { add("1. API de proposições responde", "FALHA", e.message); return gravarHomologacao(res); }
  try {
    const lista = []; let pag = 1;
    while (pag && pag < 20) { const j = apiGet(CAMARA.URL_PARLAMENTAR, { pag, qtd: 100, detalhes: "false" }, ctx); const arr = j.parlamentares || j.Data || [];
      arr.forEach(x => lista.push(x)); const prox = Number((j.paginacao || j.Paginacao || {}).proxima || 0); pag = prox > pag && arr.length ? prox : null; }
    const ab = lista.filter(x => CAMARA.AUTOR_RX.test([x.parlamentarNome, x.parlamentarRazaoSocial].join(" ")));
    add("2. API de parlamentares: Carlos Abranches", ab.length ? "OK" : "VERIFICAR", { encontrados: ab.map(x => ({ parlamentarID: x.parlamentarID, nome: x.parlamentarNome, razao: x.parlamentarRazaoSocial, partido: x.partidoSigla, situacao: x.parlamentarSituacao })), autorIDusado: CAMARA.AUTOR_ID });
  } catch (e) { add("2. API de parlamentares", "FALHA", e.message); }
  const anoAtual = Number(Utilities.formatDate(new Date(), "America/Sao_Paulo", "yyyy")), porAutor = {}, siglas = {};
  for (let a = CAMARA.ANO_INICIAL; a <= anoAtual; a++) {
    let pag = 1; const vistas = new Set();
    while (pag && pag <= CAMARA.MAX_PAGINAS) {
      if (vistas.has(pag)) { add("4. Paginação " + a, "FALHA", "página repetida " + pag); break; } vistas.add(pag);
      const j = apiCamara({ autorID: CAMARA.AUTOR_ID, ano: a, pag, qtd: CAMARA.QTD }, ctx);
      j.Data.forEach(x => { porAutor[x.id] = x; const k = x.sigla + " · " + x.tipo + " · tipoId " + x.tipoId; siglas[k] = (siglas[k] || 0) + 1; });
      const prox = Number(j.Paginacao && j.Paginacao.proxima || 0); pag = prox > pag && j.Data.length ? prox : null;
    }
    add("4. Paginação " + a, "OK", { paginas: vistas.size, registros: Object.values(porAutor).filter(x => Number(x.ano) === a).length });
  }
  const lista = Object.values(porAutor), ok = lista.filter(x => CAMARA.AUTOR_RX.test((x.AutorRequerenteDados || {}).nomeRazao || "")).length;
  add("3. autorID " + CAMARA.AUTOR_ID + " = Carlos Abranches", lista.length && ok === lista.length ? "OK" : "VERIFICAR", { total: lista.length, comAbranchesComoAutor: ok });
  add("5. Siglas e tipos reais", "INFO", siglas);
  const ids = idsDaPlanilha(), faltam = ids.filter(i => !porAutor[i]);
  add("6. Autoria x coautoria: IDs da planilha fora do filtro autorID", faltam.length ? "ATENÇÃO" : "OK", { idsPlanilha: ids.length, fora: faltam.length, exemplos: faltam.slice(0, 30) });
  /* 7. Links: página oficial e íntegra digital, em processos reais de cada categoria */
  const alvos = [457899].concat(["PL", "PDL", "REQ", "IND", "PLC", "PR"].map(s => { const x = lista.find(y => y.sigla === s && y.arquivo); return x && x.id; })).filter(Boolean);
  const testes = [], VARIANTES = [{ tipo: "somenteId" }, { tipo: "", sufixo: "P" }, { tipo: "tipoId", sufixo: "P" }];
  alvos.filter((v, i, a) => a.indexOf(v) === i).forEach(i => {
    let x = porAutor[i]; if (!x) { try { x = (apiCamara({ proposicaoID: i, pag: 1, qtd: 1 }, ctx).Data || [])[0]; } catch (e) {} } if (!x) return;
    const p = normalizar(x), pagina = linkDaPagina(p, true);
    const variantes = VARIANTES.map(m => { const u = linkIntegra(p, m); return { modo: m, url: u, abre: u ? abreIntegra(u, p) : null, igualPagina: !!(pagina.url && u && semAcento(pagina.url) === semAcento(u)) }; });
    const extraida = pagina.url ? abreIntegra(pagina.url, p) : null;
    testes.push({ proposicao: p.sigla + " " + p.numero + "/" + p.ano, id: p.id, processo: p.processo, arquivoDaAPI: p.documento,
      codigoFonte: { pagina: linkProcesso(p.id), http: pagina.http, integraEncontrada: pagina.url || "não encontrada", outrosDigital: pagina.encontrados, trechos: pagina.trechosCodigoFonte, abre: extraida }, variantes });
  });
  const valido = VARIANTES.find((m, k) => testes.length && testes.every(t => t.variantes[k].abre && t.variantes[k].abre.ok));
  if (valido) PropertiesService.getScriptProperties().setProperty("LINK_MODO", JSON.stringify(valido)); else PropertiesService.getScriptProperties().deleteProperty("LINK_MODO");
  const idOnly = testes.length > 0 && testes.every(t => t.variantes[0].abre && t.variantes[0].abre.ok);
  PropertiesService.getScriptProperties().setProperty("LINK_ID_ONLY", JSON.stringify({ ok: idOnly, testadoEm: new Date().toISOString() }));
  add("7a. Íntegra só com o parâmetro id (linkProcessoDigital)", idOnly ? "OK" : "EXIGE PARÂMETROS ADICIONAIS",
    idOnly ? "Digital.aspx?id=<id> abriu a íntegra de todos os processos testados." :
    { conclusao: "Só o id não abriu a íntegra em todos os testes; veja abaixo quais parâmetros foram necessários.",
      porProcesso: testes.map(t => ({ proposicao: t.proposicao, somenteId: t.variantes[0].abre, completo: t.variantes[1].abre, comTipoId: t.variantes[2].abre, enderecoNaPagina: t.codigoFonte.integraEncontrada })) });
  const porSigla = {}; testes.forEach(t => { const sg = t.proposicao.split(" ")[0]; const ok = (t.codigoFonte.abre && t.codigoFonte.abre.ok) || t.variantes.some(v => v.abre && v.abre.ok); porSigla[sg] = porSigla[sg] || ok; });
  add("7. Links da íntegra digital (processos reais)", ["PL", "REQ", "IND"].every(s => porSigla[s]) ? "OK" : "PENDENTE", { exigido: "abrir a tela Digital.aspx (Íntegra do Processo / Peças do Processo) de pelo menos 1 PL, 1 REQ e 1 IND", resultadoPorSigla: porSigla,
    modoAdotado: valido || "nenhum padrão confirmado: links ficam 'pendente de validação' (exceto os achados e validados na página oficial)", testes });
  const termos = {}, indicios = [];
  ids.slice(0, 2000).forEach(i => { const x = porAutor[i]; if (!x || CAMARA.SIGLAS_PROJETO.indexOf(x.sigla) < 0) return; const p = normalizar(x);
    p.tramitacoes.forEach(t => { const k = [t.fase, t.acao, t.complemento].filter(Boolean).join(" · "); termos[k] = (termos[k] || 0) + 1; });
    const ev = classificar(p); if (ev.length || p.tramitacoes.some(t => /adia/.test(semAcento(t.fase + t.acao + t.complemento)))) indicios.push({ projeto: p.sigla + " " + p.numero + "/" + p.ano, eventos: ev.map(e => e.data + " " + e.tipo + ": " + e.texto) }); });
  add("8. Termos reais de tramitação (pauta, votação, adiamento)", "INFO", Object.keys(termos).filter(k => /adi|vista|retir|pauta|vota|aprov|rejei|arquiv/.test(semAcento(k))).sort((a, b) => termos[b] - termos[a]).map(k => ({ texto: k, vezes: termos[k] })));
  add("9. Projetos com indícios de adiamento", indicios.length ? "CONFERIR" : "NENHUM ENCONTRADO", indicios);
  return gravarHomologacao(res);
}
function gravarHomologacao(res) {
  limparAba("Homologação", 3); anexar("Homologação", res.map(r => [r[0], r[1], String(r[2]).slice(0, 49000)]));
  monSS().getSheetByName("Homologação").getRange(1, 4).setValue("Executada em " + Utilities.formatDate(new Date(), "America/Sao_Paulo", "dd/MM/yyyy HH:mm"));
  return { ok: !res.some(r => r[1] === "FALHA"), resultados: res.map(r => ({ teste: r[0], resultado: r[1] })), planilha: monSS().getUrl() };
}
function sincronizarAgora() { return sincronizarCamara("editor"); }
function aprovarHomologacao() {
  PropertiesService.getScriptProperties().setProperty("HOMOLOGADO", "SIM"); instalarAtualizacaoSemanal();
  return { ok: true, mensagem: "Rotina semanal instalada: segundas-feiras, faixa das 7h (America/Sao_Paulo)." };
}
function instalarAtualizacaoSemanal() {
  if (PropertiesService.getScriptProperties().getProperty("HOMOLOGADO") !== "SIM") throw new Error("Aprove a homologação antes de instalar a rotina semanal.");
  ScriptApp.getProjectTriggers().filter(g => g.getHandlerFunction() === "sincronizarCamara").forEach(g => ScriptApp.deleteTrigger(g));
  ScriptApp.newTrigger("sincronizarCamara").timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(7).inTimezone("America/Sao_Paulo").create();
  PropertiesService.getScriptProperties().setProperty("ROTINA_SEMANAL", "SIM");
}
