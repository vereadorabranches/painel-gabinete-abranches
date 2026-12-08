/* Configuração do login do Google para o Painel do Gabinete.
   O Client ID é um identificador PÚBLICO (aparece em qualquer site que usa login do Google).
   NÃO coloque aqui o "client secret" nem senhas: o painel não usa e não precisa deles.
   Onde obter o Client ID: Google Cloud Console › APIs e serviços › Credenciais (veja o README). */
window.PAINEL_CONFIG = {
  googleClientId: "",                                  // ex.: "1234567890-abc123.apps.googleusercontent.com"
  driveFileId: "1pMTbnbaB-LcmELSbKDgn8c48IoplI8tO",    // ID da planilha oficial no Google Drive
  intervaloSeg: 60,                                    // atualização automática, em segundos
  backendUrl: ""                                       // endereço do App da Web do Apps Script (termina em /exec); ativa os perfis
};
