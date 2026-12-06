# Disciplinas USP São Carlos

Catálogo interativo de disciplinas da graduação da USP de São Carlos (ICMC, EESC, IFSC, IQSC, IAU), com busca por ementas, turmas, professores, horários e pré-requisitos.

## Funcionalidades

- **Catálogo web interativo** (`index.html`, `app.js`, `style.css`) com tema claro/escuro.
- **Coleta e processamento de dados** (`scraper.py`, `generate_report.py`) para extrair e validar disciplinas e grades horárias.
- **Relatórios** de disciplinas ofertadas e validação de cursos (`valid_courses_report.json`).

## Como usar

1. Para visualizar o catálogo localmente, sirva a pasta via HTTP:
   ```bash
   python -m http.server 8000
   ```
   e acesse `http://localhost:8000`.
2. Para atualizar os dados ou gerar relatórios:
   ```bash
   python scraper.py
   python generate_report.py
   ```
