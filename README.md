# Painel do Gabinete — Ver. Carlos Abranches

Dashboard de requerimentos, projetos de lei, pedidos de acesso à informação (LAI) e ofícios do gabinete, em 2025 e 2026.

## Como abrir
- Abra o `index.html` no Chrome ou no Edge, ou use o link do GitHub Pages, se ele estiver ativado.
- O arquivo funciona sozinho, sem internet: gráficos, fontes e dados estão dentro dele.

## Atualizar com a planilha
1. Clique em **📊 Conectar planilha** e escolha `Requerimentos LAI e Projetos de Lei - Painel Anual.xlsx`.
2. Mantenha o painel aberto. Quando a planilha for salva, o painel se atualiza em alguns segundos.
3. A planilha é lida **no próprio computador** e não é enviada para nenhum servidor, nem para o GitHub.

## Proteção de dados (LGPD)
- **Não coloque a planilha neste repositório.** Ela tem ementas com nomes e documentos de munícipes. O `.gitignore` já bloqueia `.xlsx`, `.csv`, `.pdf` e `.docx`.
- O `index.html` guarda só:
  - números agregados;
  - textos públicos de projetos de lei;
  - ementas e resumos de respostas da LAI, sem nomes nem documentos.
- Em repositório **público** ou com GitHub Pages aberto, qualquer pessoa vê esse conteúdo. Revise antes de tornar público.
