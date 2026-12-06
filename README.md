# Disciplinas USP São Carlos

Catálogo acadêmico interativo para consulta de disciplinas da graduação da **USP de São Carlos** (ICMC, EESC, IFSC, IQSC e IAU), com busca por ementas, turmas, professores, horários e pré-requisitos.

---

## Funcionalidades

- **Catálogo Web Interativo** (`index.html`, `app.js`, `style.css`) — Interface responsiva com suporte a tema claro e escuro.
- **Busca e Filtros** — Pesquisa por código, nome, ementa, docente, instituto, horários e pré-requisitos.
- **Coleta Automatizada** (`scraper.py`) — Extração e atualização da base de disciplinas (`data/disciplines.json`).
- **Validação e Relatórios** (`generate_report.py`) — Geração de relatórios de integridade e oferta de cursos (`valid_courses_report.json`, `offered_math_stats.txt`).

---

## Estrutura do Projeto

```text
disciplinas-usp-sanca/
├── index.html                  # Interface principal do catálogo
├── app.js                      # Lógica de busca, filtros e renderização
├── style.css                   # Estilização e temas claro/escuro
├── scraper.py                  # Coletor de dados das disciplinas
├── generate_report.py          # Gerador de relatórios e validação
├── valid_courses_report.json   # Relatório de validação dos cursos
├── offered_math_stats.txt      # Estatísticas de disciplinas ofertadas
└── data/
    └── disciplines.json        # Base estruturada de disciplinas
```

---

## Como Executar

### Visualizar o Catálogo Web

Sirva a pasta localmente via HTTP (necessário para carregamento correto dos arquivos JSON):

```bash
python -m http.server 8000
```

Acesse `http://localhost:8000` no navegador.

### Atualizar Dados e Relatórios

```bash
python scraper.py
python generate_report.py
```
