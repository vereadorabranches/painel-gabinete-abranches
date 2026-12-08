/* =====================================================================
   Painel do Gabinete Carlos Abranches · backend (Google Apps Script)
   ---------------------------------------------------------------------
   O que este código faz:
   - Confere o login Google (ID token) de quem abre o painel.
   - Decide o perfil (Administradora ou Equipe) AQUI NO SERVIDOR, pela aba "Perfis".
   - Lê a planilha oficial (restrita à administradora) e devolve só dados já tratados:
     sem textos de requerimentos, com nomes abreviados e CRA/CNS/CPF omitidos.
   - Funções de administração (recarregar e trocar a fonte) só rodam para a administradora.
   Publicar: Implantar › Nova implantação › App da Web
             Executar como: Eu (administradora) · Quem pode acessar: Qualquer pessoa
   Nada aqui é segredo: o Client ID é público. Sessões ficam no cache do servidor.
   ===================================================================== */

const CONFIG = {
  CLIENT_ID: "COLE_AQUI_O_MESMO_CLIENT_ID_DO_config.js",   // ex.: 1234567890-abc.apps.googleusercontent.com
  FILE_ID: "1pMTbnbaB-LcmELSbKDgn8c48IoplI8tO",            // planilha oficial (pode ser trocada pela administradora no painel)
  ADMIN_EMAIL: "crysmiguel1990@gmail.com",
  EQUIPE_INICIAL: ["andremiragaia1961@gmail.com", "oliveiramatheuscosta2@gmail.com", "gutoabr@gmail.com", "gmendicelli@uol.com.br"],
  SESSAO_SEG: 21600,      // 6 horas (máximo do cache do Apps Script)
  PERFIS_CACHE_SEG: 120,  // mudanças na aba Perfis valem em até 2 minutos
  META_CACHE_SEG: 20
};
const PERFIL_ADMIN = "Administradora", PERFIL_EQUIPE = "Equipe";
const ACOES_ADMIN = { recarregar: true, fonte: true, sincronizarCamara: true, salvarAdiamento: true, salvarNorma: true, atualizarTudo: true };
const SHEET_MIME = "application/vnd.google-apps.spreadsheet";

/* ---------- 1. Rode UMA vez no editor: cria a planilha de perfis e o cache ---------- */
function configurar() {
  const P = PropertiesService.getScriptProperties();
  if (!P.getProperty("PERFIS_ID")) {
    const ss = SpreadsheetApp.create("Painel do Gabinete · Perfis de acesso");
    const sh = ss.getSheets()[0]; sh.setName("Perfis");
    const linhas = [["E-mail", "Perfil", "Ativo", "Observação"],
      [CONFIG.ADMIN_EMAIL, PERFIL_ADMIN, "SIM", "Administradora: sempre tem acesso total"]]
      .concat(CONFIG.EQUIPE_INICIAL.map(e => [e, PERFIL_EQUIPE, "SIM", ""]));
    sh.getRange(1, 1, linhas.length, 4).setValues(linhas);
    sh.getRange(1, 1, 1, 4).setFontWeight("bold").setBackground("#0E2A47").setFontColor("#FFFFFF");
    sh.setFrozenRows(1); sh.setColumnWidth(1, 280); sh.setColumnWidth(4, 320);
    sh.getRange("B2:B200").setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList([PERFIL_ADMIN, PERFIL_EQUIPE], true).build());
    sh.getRange("C2:C200").setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(["SIM", "NÃO"], true).build());
    P.setProperty("PERFIS_ID", ss.getId());
  }
  if (!P.getProperty("CACHE_ID")) P.setProperty("CACHE_ID", DriveApp.createFile("painel-gabinete-cache.json", "{}", "application/json").getId());
  if (!P.getProperty("FILE_ID")) P.setProperty("FILE_ID", CONFIG.FILE_ID);
  const r = montarDados(true);
  Logger.log("Pronto. Perfis: https://docs.google.com/spreadsheets/d/%s · %s requerimentos lidos.", P.getProperty("PERFIS_ID"), r.D.req.length);
}

/* ---------- 2. Entrada do App da Web ---------- */
function doGet() { return json({ ok: true, servico: "painel-gabinete" }); }

function doPost(e) {
  let req = {};
  try { req = JSON.parse((e && e.postData && e.postData.contents) || "{}"); } catch (err) { return json({ erro: "pedido_invalido" }); }
  try {
    if (req.acao === "login") return json(login(req.idToken));
    const s = sessao(req.sessao);                       // confere sessão e perfil ATUAL
    if (ACOES_ADMIN[req.acao] && s.perfil !== PERFIL_ADMIN) return json({ erro: "acao_restrita", mensagem: "Somente a administradora pode fazer isso." });
    switch (req.acao) {
      case "perfil":     return json({ email: s.email, perfil: s.perfil });
      case "status":     { const m = meta(false); return json({ versao: versao(m) + camaraVersao() + adVersao(), modificado: m.modifiedTime, arquivo: m.name, agora: new Date().toISOString(), camara: camaraStatus() }); }
      case "dados":      return json(resposta(montarDados(false), s));
      case "recarregar": return json(resposta(montarDados(true), s));
      case "fonte":      return json(resposta(trocarFonte(req.fileId), s));
      case "sair":       CacheService.getScriptCache().remove("s:" + req.sessao); return json({ ok: true });
      case "sincronizarCamara": return json(sincronizarCamara("manual"));       // só a administradora (ACOES_ADMIN)
      case "atualizarTudo":     return json(atualizarTudo(s));                   // só a administradora (ACOES_ADMIN)
      case "salvarAdiamento":   return json(salvarAdiamento(req, s));            // só a administradora (ACOES_ADMIN)
      case "salvarNorma":       return json(salvarNorma(req, s));                // só a administradora (ACOES_ADMIN)
      default:           return json({ erro: "acao_desconhecida" });
    }
  } catch (err) {
    const msg = String(err && err.message || err);
    if (/^(sessao_|nao_autorizado)/.test(msg)) return json({ erro: msg.split(":")[0], mensagem: msg.split(":").slice(1).join(":").trim() });
    console.error(err);
    return json({ erro: "falha", mensagem: msg });
  }
}

/* ---------- 3. Login e sessão ---------- */
function login(idToken) {
  if (!idToken) throw new Error("nao_autorizado: login ausente");
  const r = UrlFetchApp.fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(idToken), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error("nao_autorizado: login do Google inválido");
  const t = JSON.parse(r.getContentText());
  const emissorOk = t.iss === "accounts.google.com" || t.iss === "https://accounts.google.com";
  if (t.aud !== CONFIG.CLIENT_ID || !emissorOk || String(t.email_verified) !== "true" || Number(t.exp) * 1000 < Date.now())
    throw new Error("nao_autorizado: login do Google inválido");
  const email = String(t.email).toLowerCase(), perfil = perfilDe(email);
  if (!perfil) throw new Error("nao_autorizado: a conta " + email + " não está autorizada a ver o painel");
  const id = Utilities.getUuid() + Utilities.getUuid().replace(/-/g, "");
  CacheService.getScriptCache().put("s:" + id, JSON.stringify({ email: email }), CONFIG.SESSAO_SEG);
  return { sessao: id, email: email, perfil: perfil, validadeSeg: CONFIG.SESSAO_SEG };
}
function sessao(id) {
  if (!id) throw new Error("sessao_expirada: entre novamente");
  const v = CacheService.getScriptCache().get("s:" + id);
  if (!v) throw new Error("sessao_expirada: entre novamente");
  const email = JSON.parse(v).email, perfil = perfilDe(email);   // perfil relido a cada pedido
  if (!perfil) { CacheService.getScriptCache().remove("s:" + id); throw new Error("nao_autorizado: acesso removido pela administradora"); }
  return { email: email, perfil: perfil };
}
function perfilDe(email) {
  email = String(email || "").toLowerCase().trim();
  if (email === CONFIG.ADMIN_EMAIL.toLowerCase()) return PERFIL_ADMIN;
  const c = CacheService.getScriptCache(); let mapa = c.get("perfis");
  if (!mapa) {
    const m = {}, id = PropertiesService.getScriptProperties().getProperty("PERFIS_ID");
    if (id) SpreadsheetApp.openById(id).getSheetByName("Perfis").getDataRange().getValues().slice(1).forEach(l => {
      const e = String(l[0] || "").toLowerCase().trim(), p = String(l[1] || "").trim(), ativo = String(l[2] || "SIM").toUpperCase() !== "NÃO";
      if (e && ativo && (p === PERFIL_ADMIN || p === PERFIL_EQUIPE)) m[e] = p;
    });
    else CONFIG.EQUIPE_INICIAL.forEach(e => m[e.toLowerCase()] = PERFIL_EQUIPE);
    mapa = JSON.stringify(m); c.put("perfis", mapa, CONFIG.PERFIS_CACHE_SEG);
  }
  return JSON.parse(mapa)[email] || null;
}

/* ---------- 4. Leitura da planilha oficial (somente leitura) ---------- */
function fileId() { return PropertiesService.getScriptProperties().getProperty("FILE_ID") || CONFIG.FILE_ID; }
function driveApi(caminho, opcoes) {
  const o = Object.assign({ headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken() }, muteHttpExceptions: true }, opcoes || {});
  const r = UrlFetchApp.fetch("https://www.googleapis.com/drive/v3/" + caminho, o);
  if (r.getResponseCode() >= 300) throw new Error("Drive " + r.getResponseCode() + ": " + r.getContentText().slice(0, 200));
  return r.getContentText() ? JSON.parse(r.getContentText()) : {};
}
function meta(forcar, id) {
  id = id || fileId();
  const c = CacheService.getScriptCache(), k = "m:" + id, v = !forcar && c.get(k);
  if (v) return JSON.parse(v);
  const m = driveApi("files/" + encodeURIComponent(id) + "?fields=id,name,mimeType,modifiedTime,version&supportsAllDrives=true");
  c.put(k, JSON.stringify(m), CONFIG.META_CACHE_SEG);
  return m;
}
function versao(m) { return m.id + ":" + m.version; }
function lerPlanilha(m) {
  let id = m.id, temp = null;
  if (m.mimeType !== SHEET_MIME) {             // .xlsx: cria uma cópia temporária convertida (a original não é alterada)
    temp = driveApi("files/" + encodeURIComponent(m.id) + "/copy?supportsAllDrives=true", {
      method: "post", contentType: "application/json",
      payload: JSON.stringify({ name: "_painel_temp_" + Date.now(), mimeType: SHEET_MIME })
    }).id;
    id = temp;
  }
  try {
    const ss = SpreadsheetApp.openById(id), abas = {};
    ss.getSheets().forEach(sh => abas[sh.getName()] = sh);
    return Planilha.fromSheets(Object.keys(abas),
      nome => abas[nome] ? abas[nome].getDataRange().getValues() : null,
      n => new Date(Math.round((n - 25569) * 864e5)),
      Date.parse(m.modifiedTime));
  } finally {
    if (temp) driveApi("files/" + temp + "?supportsAllDrives=true", { method: "delete" });
  }
}
function montarDados(forcar) {
  const P = PropertiesService.getScriptProperties(), m = meta(forcar), v = versao(m);
  const cacheId = P.getProperty("CACHE_ID");
  if (!forcar && cacheId && P.getProperty("CACHE_VERSAO") === v) return JSON.parse(DriveApp.getFileById(cacheId).getBlob().getDataAsString());
  const lock = LockService.getScriptLock(); lock.waitLock(60000);
  try {
    if (!forcar && cacheId && P.getProperty("CACHE_VERSAO") === v) return JSON.parse(DriveApp.getFileById(cacheId).getBlob().getDataAsString());
    const r = lerPlanilha(m);
    const pacote = { D: r.D, contagem: Object.assign(r.contagem, { ind: (r.D.ind || []).length }),
                     arquivo: { nome: m.name, modificado: m.modifiedTime, versao: v }, gerado: new Date().toISOString() };
    if (cacheId) { DriveApp.getFileById(cacheId).setContent(JSON.stringify(pacote)); P.setProperty("CACHE_VERSAO", v); }
    return pacote;                              // r.L (textos dos requerimentos) nunca sai do servidor
  } finally { lock.releaseLock(); }
}
function trocarFonte(novo) {
  const id = String(novo || "").match(/[-\w]{25,}/);
  if (!id) throw new Error("Informe o link ou o ID da planilha no Google Drive.");
  let m;
  try { m = meta(true, id[0]); } catch (e) { throw new Error("Não consegui abrir esse arquivo: confira o link e se a conta da administradora tem acesso a ele."); }
  lerPlanilha(m);                               // valida antes de trocar (abas, coluna Subárea…)
  PropertiesService.getScriptProperties().setProperty("FILE_ID", m.id);
  PropertiesService.getScriptProperties().deleteProperty("CACHE_VERSAO");
  return montarDados(true);
}
/* Dados da Câmara (Camara.gs): situação, adiamentos e links validados, combinados no painel sem alterar a planilha */
const temCamara = () => typeof pacoteCamara === "function";
function camaraVersao() { return temCamara() ? "|" + (PropertiesService.getScriptProperties().getProperty("CAMARA_GERADO") || "") : ""; }
function camaraStatus() { try { return temCamara() ? statusCamara() : null; } catch (e) { return null; } }
/* Adiamentos editados no painel pela administradora.
   Ficam num arquivo privado do servidor (não alteram a planilha oficial) e valem para todos os perfis. */
const AD_ARQ = "adiamentos-painel.json";
function lerAdPainel() {
  try { if (typeof lerJson === "function") return lerJson(AD_ARQ) || {}; } catch (e) {}
  return JSON.parse(PropertiesService.getScriptProperties().getProperty("AD_PAINEL") || "{}");
}
function gravarAdPainel(o) {
  if (typeof gravarJson === "function") gravarJson(AD_ARQ, o); else PropertiesService.getScriptProperties().setProperty("AD_PAINEL", JSON.stringify(o));
}
function adVersao() { return "|AD" + (PropertiesService.getScriptProperties().getProperty("AD_GERADO") || ""); }
function salvarAdiamento(req, s) {
  const id = String(req.id || "").trim();
  if (!/^(PL|PLC|PDL|PR|PELO)\s?\d{1,5}\s?\/\s?\d{4}$/i.test(id)) return { erro: "dado_invalido", mensagem: "Projeto não reconhecido." };
  const v = req.valor;
  if (v !== null && !(Number.isInteger(v) && v >= 0 && v <= 999)) return { erro: "dado_invalido", mensagem: "Informe um número inteiro igual ou maior que zero." };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const o = lerAdPainel(), ant = o[id] ? o[id].v : null, agora = new Date().toISOString();
    if (v === null) delete o[id]; else o[id] = { v, em: agora, por: s.email };
    gravarAdPainel(o); PropertiesService.getScriptProperties().setProperty("AD_GERADO", agora);
    console.log("Adiamentos " + id + ": " + ant + " -> " + v + " por " + s.email);
    return { ok: true, adPainel: o };
  } finally { lock.releaseLock(); }
}
/* Norma gerada (nº da lei / decreto) editada no painel pela administradora: arquivo privado, a planilha oficial não muda */
const NM_ARQ = "normas-painel.json";
function lerNmPainel() {
  try { if (typeof lerJson === "function") return lerJson(NM_ARQ) || {}; } catch (e) {}
  return JSON.parse(PropertiesService.getScriptProperties().getProperty("NM_PAINEL") || "{}");
}
function salvarNorma(req, s) {
  const id = String(req.id || "").trim();
  if (!/^(PL|PLC|PDL|PR|PELO)\s?\d{1,5}\s?\/\s?\d{4}$/i.test(id)) return { erro: "dado_invalido", mensagem: "Projeto não reconhecido." };
  let v = req.valor;
  if (v !== null) { v = String(v).replace(/[<>\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim(); if (!v || v.length > 150) return { erro: "dado_invalido", mensagem: "Informe a norma em até 150 caracteres." }; }
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const o = lerNmPainel(), agora = new Date().toISOString();
    if (v === null) delete o[id]; else o[id] = { v, em: agora, por: s.email };
    if (typeof gravarJson === "function") gravarJson(NM_ARQ, o); else PropertiesService.getScriptProperties().setProperty("NM_PAINEL", JSON.stringify(o));
    PropertiesService.getScriptProperties().setProperty("AD_GERADO", agora);
    console.log("Norma " + id + ": " + v + " por " + s.email);
    return { ok: true, normaPainel: o };
  } finally { lock.releaseLock(); }
}
/* Botão "Atualizar tudo": relê a planilha oficial agora e inicia a sincronização com a Câmara (em segundo plano) */
function atualizarTudo(s) {
  const r = resposta(montarDados(true), s);
  let cam = null;
  try { cam = temCamara() ? sincronizarCamara("manual") : { mensagem: "módulo da Câmara (Camara.gs) não instalado" }; }
  catch (e) { cam = { ok: false, mensagem: "Câmara: " + e.message }; }
  r.camaraMsg = cam && cam.mensagem || ""; r.camaraStatus = camaraStatus();
  return r;
}
function resposta(pacote, s) {
  let camara = null; try { camara = temCamara() ? pacoteCamara() : null; } catch (e) {}
  return { D: pacote.D, contagem: pacote.contagem, arquivo: Object.assign({}, pacote.arquivo, { versao: pacote.arquivo.versao + camaraVersao() + adVersao() }),
           camara, camaraStatus: camaraStatus(), adPainel: lerAdPainel(), normaPainel: lerNmPainel(), email: s.email, perfil: s.perfil, agora: new Date().toISOString() };
}
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }


/* =====================================================================
   Leitor da planilha (o MESMO usado no painel) · não editar
   ===================================================================== */
/* Leitura da planilha do gabinete (.xlsx) -> dados do painel.
   Funciona no navegador (com SheetJS) e no Node (para teste). */
(function (root) {
  const PART = "(?:d[aoe]s?|e)";
  const UP = "A-ZÁÉÍÓÚÂÊÔÃÕÇ", LO = "a-záéíóúâêôãõç";
  const NAME = `[${UP}][${LO}]+(?:\\s+(?:${PART}\\s+)?[${UP}][${LO}]+)+`;
  const EXCL = new RegExp("^(Secretaria|Prefeitura|Hospital|Rua|Avenida|Escola|Centro|Jardim|Vila|Parque|Conjunto|Rio|Frente|Câmara|Sistema|Projeto|Bairro|Estação|Cultura|São|Santa|Santo|Campos|Lei|Ensino|Educação|Saúde|Unidade|Defesa|Valorização|Apoio|Neurologista|Cirurgião|Oncologia|Geriatria|Mastologia|Fisioterapia|Ressonância|Tomografia|Transtorno|Espectro|Berçário|Sra|Sr|Agendamento|Avaliação|Consulta|Exame|Exames|Informações|Solicitação|Cirurgia|Urgência|Ações|Serviço|Poda|Providências|Transferência|Vaga|Atendimento|Título|Medicamento|Retorno|Internação|Laudo|Magnética|Alto|Atenção|Déficit|Tratamento|Fiscalização|Preventivas|Plano|Lazer|Adequação|Cronograma|Certidão|Tramitação|Técnica)(?![" + LO + "])");
  const TERM = "(?=,|\\s+inscrit|\\s+de \\d|\\s+no |\\s+na |\\s+n[ºo] |\\s+–|\\s*\\.|\\s*$|\\s+URGENTE|\\s+do |\\s+da UPA|\\s+para |\\s+junto|\\s+portador|\\s+CRA)";
  const RX1 = new RegExp(`((?:^|[^${LO}${UP}])(?:para|Sra?\\.|de|da|aluna|aluno|paciente|criança)\\s+)(${NAME})${TERM}`, "g");
  const RX2 = new RegExp(`((?:^|[^${LO}${UP}])(?:criança|menor|estudante|aluno|aluna|paciente|senhor|senhora|Sr\\.|Sra\\.),?\\s+)(${NAME})`, "g");
  const PARTX = new RegExp(`^${PART}$`);
  const ini = n => n.split(/\s+/).map(w => PARTX.test(w) ? w : w[0] + ".").join(" ");
  const rep = (m, a, n) => EXCL.test(n) ? m : a + ini(n);
  const NAO = ["Carvalho Florence", "Especialidade de Saúde", "Casa Jovem", "Natação"];
  const AREAS_SENS = ["Saúde", "Educação", "Assistência Social"];
  function anon(t, area) {
    if (!t || !AREAS_SENS.includes(area) || NAO.some(x => t.includes(x))) return t || "";
    return t.replace(RX1, rep).replace(RX2, rep).replace(/\.\./g, ".");
  }
  const IDN = /((?:CNS|CRA|SUS|CPF|RG|NIS|cart[ãa]o(?: do SUS| SUS| nacional de sa[úu]de)?)\s*(?:sob\s+(?:o\s+)?)?(?:n[º°o.]*\s*)?[:\-]?\s*)(\d[\d.\-\/ ]{2,}\d)/gi;
  const mask = t => typeof t === "string" ? t.replace(IDN, (m, a) => a + "[omitido]") : t;

  const DATECOLS = new Set(["Data do Protocolo", "Data de Elaboração", "Data de Recebimento do Ofício", "Data da Resposta",
    "Data de Apresentação", "Data de Abertura", "Data", "Prazo legal (20 dias)"]);
  const pad = n => String(n).padStart(2, "0");

  /* Navegador: lê o .xlsx com SheetJS */
  function parse(XLSX, buf, lastModified) {
    const wb = XLSX.read(buf, { type: "array" });
    return fromSheets(wb.SheetNames,
      name => wb.Sheets[name] ? XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: true, defval: null, blankrows: true }) : null,
      n => { const p = XLSX.SSF.parse_date_code(n); return p ? new Date(p.y, p.m - 1, p.d) : null; },
      lastModified);
  }
  /* Núcleo comum (navegador e servidor): sheetNames, getAoa(nome) -> linhas, numToDate(n) -> Date */
  function fromSheets(sheetNames, getAoa, numToDate, lastModified) {
    const asDate = v => {
      if (v == null || v === "") return null;
      if (typeof v === "number") return numToDate(v);
      if (v instanceof Date) return new Date(v.getFullYear(), v.getMonth(), v.getDate());
      const m = String(v).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) return new Date(+m[3], m[2] - 1, +m[1]);
      const i = String(v).match(/(\d{4})-(\d{2})-(\d{2})/); return i ? new Date(+i[1], i[2] - 1, +i[3]) : null;
    };
    const fmt = dt => dt ? `${pad(dt.getDate())}/${pad(dt.getMonth() + 1)}/${dt.getFullYear()}` : "";
    const s = v => v == null ? "" : (typeof v === "number" ? (Number.isInteger(v) ? String(v) : String(+v.toFixed(2))) : String(v).trim());
    const num = v => (v === "" || v == null || isNaN(+v)) ? null : +v;
    function rows(name, must) {
      const a = getAoa(name); if (!a) return [];
      const hi = a.findIndex(r => r && r.includes(must)); if (hi < 0) return [];
      const h = a[hi].map(x => x == null ? "" : String(x).trim());
      if (must === "Nº REQ" && !h.includes("Subárea"))
        throw new Error(`a aba "${name}" não tem a coluna "Subárea". Parece uma versão antiga da planilha; conecte a versão mais recente.`);
      return a.slice(hi + 1).filter(r => r && r[1] != null && String(r[1]).trim() !== "").map(r => {
        const o = {}; h.forEach((k, i) => { if (k) o[k] = DATECOLS.has(k) ? asDate(r[i]) : r[i]; }); return o;
      });
    }
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const dias = (a, b) => Math.round((b - a) / 864e5);
    const D = { req: [], pl: [], lai: [], of: [] }, L = { req: [], pl: [], lai: [], of: [] };
    const REQSID = {};
    const anos = sheetNames.filter(n => /^\d{4}$/.test(n.trim())).sort().reverse();
    for (const y of anos) for (const r of rows(y, "Nº REQ")) {
      const dp = r["Data do Protocolo"], ar = s(r["Área"]);
      D.req.push({ a: +y, m: dp ? dp.getMonth() + 1 : 0, ar, sb: s(r["Subárea"]), st: s(r["Situação"]), rv: s(r["Resultado da Votação"]),
        vc: num(r["Votos Contrários"]), vf: num(r["Votos Favoráveis"]), sid: num(r["ID no Sistema"]),
        n: s(r["Nº REQ"]), proc: s(r["Processo"]), dt: fmt(dp), em: mask(anon(s(r["Ementa / Resumo da Solicitação"]), ar)) });
      REQSID[s(r["Nº REQ"]).replace(/\s+/g, "")] = num(r["ID no Sistema"]);
      L.req.push({ a: +y, req: s(r["Nº REQ"]), proc: s(r["Processo"]), prot: s(r["Protocolo"]), dt: fmt(dp),
        em: anon(s(r["Ementa / Resumo da Solicitação"]), ar), ar, sb: s(r["Subárea"]), st: s(r["Situação"]), ds: s(r["Desdobramentos"]),
        vt: s(r["Andamento / Votação em Plenário"]), rv: s(r["Resultado da Votação"]), dr: fmt(r["Data da Resposta"]), rr: s(r["Resumo da Resposta"]),
        lai: s(r["Nº Processo LAI"]), of: s(r["Nº do Ofício"]), obs: s(r["Observações"]) });
    }
    for (const r of rows("Projetos de Lei", "Identificação")) {
      const id = s(r["Identificação"]), a = num(r["Ano"]) || +((id.match(/\/(\d{4})/) || [])[1] || 0);
      L.pl.push({ a, id, tp: s(r["Tipo"]), proc: s(r["Processo"]), dt: fmt(r["Data de Apresentação"]), em: s(r["Ementa"]), tm: s(r["Tema"]),
        st: s(r["Situação"]), tr: s(r["Tramitação (sistema)"]), nm: s(r["Norma gerada (Lei / Decreto)"]), au: s(r["Autor principal"]),
        co: s(r["Coautores"]), obs: s(r["Observações"]), ad: num(r["Adiamentos (nº)"]), sid: num(r["ID no Sistema"]) });
    }
    for (const r of rows("LAI", "Processo LAI")) {
      const proc = s(r["Processo LAI"]), d0 = r["Data de Abertura"], d1 = r["Data da Resposta"], rs = s(r["Resultado"]), tp = s(r["Tipo de pedido"]) || "LAI";
      const a = num(r["Ano"]) || (d0 ? d0.getFullYear() : 0), aguard = rs.startsWith("Em di");
      const da = aguard && d0 ? dias(d0, hoje) : null;
      const pz = tp !== "LAI" ? (aguard ? "Em análise (não é LAI)" : "Concluído")
               : !aguard ? "Concluído" : da == null ? "" : da > 30 ? "Vencido (mais de 30 dias)" : da > 20 ? "Em prorrogação (21 a 30 dias)" : "Dentro do prazo";
      L.lai.push({ a, proc, dt: fmt(d0), rs, pz, da: da == null ? "" : String(da), req: s(r["REQ de origem"]), em: s(r["Ementa"]),
        rr: s(r["Resumo da Resposta"]), dr: fmt(d1), dd: d0 && d1 ? String(dias(d0, d1)) : "", tp, obs: s(r["Observações"]) });
    }
    for (const r of rows("Ofícios", "Ofício")) {
      const dt = r["Data"], id = s(r["Ofício"]), tm = s(r["Tema"]);
      const a = num(r["Ano"]) || (dt ? dt.getFullYear() : +((id.match(/(\d{4})\s*$/) || [])[1] || 0));
      L.of.push({ a, id, dt: fmt(dt), de: s(r["Destinatário"]), gr: s(r["Grupo de destinatário"]), tm, as: anon(s(r["Assunto"]), tm),
        st: s(r["Status"]), req: s(r["REQ relacionado"]), obs: s(r["Observações"]) });
    }
    for (const k in L) for (const r of L[k]) for (const f of ["em", "rr", "as", "obs", "vt", "tr"]) if (f in r) r[f] = mask(r[f]);
    D.pl = L.pl.map(x => Object.assign({ a: x.a, st: x.st, tm: x.tm, sg: x.id.split(" ")[0] },
      { id: x.id, proc: x.proc, dt: x.dt, em: x.em, nm: x.nm, ad: x.ad, sid: x.sid }));
    D.lai = L.lai.map(x => ({ a: x.a, rs: x.rs, d: x.dd !== "" ? +x.dd : null, tp: x.tp,
      proc: x.proc, dt: x.dt, em: x.em, rr: x.rr, dr: x.dr, pz: x.pz, da: x.da, req: x.req, reqSid: REQSID[(x.req || "").replace(/\s+/g, "")] || null }));
    D.of = L.of.map(x => ({ a: x.a, tm: x.tm, st: x.st, gr: x.gr }));
    const BR = /(?:[Bb][Aa][Ii][Rr][Rr][Oo])\s+(?:d[oa]s?\s+)?([A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9][^,.;()]+?)(?=\s*[,.;(]|\s+em\s|\s+na\s|\s+no\s|$)/;
    const bairroDe = t => { const m = (t||"").match(BR); return m ? m[1].trim() : (/\b(no|do) Centro\b/.test(t||"") ? "Centro" : ""); };
    D.ind = rows("Indicações", "Indicação").map(r => { const dp = r["Data do Protocolo"], em = mask(s(r["Ementa"]));
      return { a: num(r["Ano"]) || (dp ? dp.getFullYear() : 0), m: dp ? dp.getMonth() + 1 : 0, ind: s(r["Indicação"]), proc: s(r["Processo"]), dt: fmt(dp),
        em, tm: s(r["Tema"]) || "Outros", br: s(r["Bairro"]) || bairroDe(em), st: s(r["Situação"]), at: s(r["Atividade Atual (Sistema)"]), sid: num(r["ID no Sistema"]) }; });
    D.atualizado = fmt(lastModified ? new Date(lastModified) : new Date());
    if (!D.req.length) throw new Error("Não encontrei as abas de requerimentos (ex.: aba \"2026\" com a coluna \"Nº REQ\").");
    return { D, L, contagem: { req: L.req.length, pl: L.pl.length, lai: L.lai.length, of: L.of.length } };
  }
  const api = { parse, fromSheets, anon, mask };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Planilha = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
