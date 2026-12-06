# Disciplinas USP São Carlos

Catálogo acadêmico interativo e scraper concorrente para consulta completa das disciplinas de graduação da **USP de São Carlos**, reunindo ementas, objetivos, programas, bibliografia, docentes, turmas, horários, pré-requisitos e critérios de avaliação em uma interface web responsiva com busca instantânea.

---

## Visão Geral e Cobertura

O coletor (`scraper.py`) varre o sistema **JupiterWeb** (`https://uspdigital.usp.br/jupiterweb/`) across todas as unidades acadêmicas associadas ao campus de São Carlos e disciplinas compartilhadas:

| Código | Unidade |
|---:|---|
| `18` | **EESC** — Escola de Engenharia de São Carlos |
| `55` | **ICMC** — Instituto de Ciências Matemáticas e de Computação |
| `75` | **IQSC** — Instituto de Química de São Carlos |
| `76` | **IFSC** — Instituto de Física de São Carlos |
| `99` | **IAU** — Instituto de Arquitetura e Urbanismo |
| `90` | **Exatas** — Disciplinas básicas das unidades de Exatas |
| `97` | **EESC-ICMC** — Disciplinas interunidades EESC/ICMC |
| `65` | **Semipresencial** — Ofertas semipresenciais / EAD |
| `1` | **PRG** — Pró-Reitoria de Graduação |

---

## Funcionalidades

### 1. Catálogo Web Interativo (`index.html`, `app.js`, `style.css`)
- **Painel de Métricas Globais:** Exibe em tempo real o total de disciplinas indexadas, quantas possuem turmas ofertadas ativas, quantidade de ofertas semipresenciais/online e média de créditos-aula.
- **Busca Normalizada (Sem Acentos):** Pesquisa simultânea por código (`codigo`), nome (`nome`), ementa (`ementa`), departamento (`departamento`) e docentes (`docentes`), ignorando maiúsculas/minúsculas e diacríticos via normalização Unicode (`NFD`).
- **Filtros Combináveis:**
  - **Unidade:** Seleção múltipla entre as 9 unidades listadas acima.
  - **Modalidade:** Todas ou apenas ofertas online/semipresenciais (detectadas pela unidade `65` ou por palavras-chave como `semipresencial`, `a distância`, `EAD`, `remota`, `moodle`).
  - **Dia da Semana:** Filtra turmas por dia de oferecimento (`seg`, `ter`, `qua`, `qui`, `sex`, `sab`).
  - **Turno:** `Todos`, `Diurno` (`início < 18:00`) ou `Noturno` (`início >= 18:00`).
  - **Créditos-Aula Mínimos:** Filtro por carga mínima de créditos-aula.
- **Modal Detalhado de Disciplina:** Exibe nome em português e inglês, unidade oficial, departamento, créditos aula/trabalho, carga horária total, tipo, objetivos, ementa, conteúdo programático, método/critério/norma de avaliação e recuperação, bibliografia, docentes, lista de turmas/horários e requisitos por curso.
- **Tema Claro / Escuro Persistente:** Alternância de tema salva em `localStorage`.

### 2. Scraper Concorrente (`scraper.py`)
- **Descoberta por Faixas Alfabéticas:** Consulta `jupDisciplinaLista` e percorre automaticamente todas as paginações por letra (`letra=...`).
- **Extração Paralela:** Utiliza `ThreadPoolExecutor(max_workers=10)` com retentativas exponenciais e decodificação `latin-1` para coletar simultaneamente:
  - Ficha completa (`obterDisciplina`)
  - Turmas e horários (`obterTurma`)
  - Requisitos por curso (`listarCursosRequisitos`)
- **Saída Estruturada:** Grava a base unificada em `data/disciplines.json` com codificação UTF-8.

### 3. Análise e Ranqueamento de Optativas (`generate_report.py`)
- Lê `valid_courses_report.json` (disciplinas previamente filtradas por compatibilidade de horário e não redundância).
- Pontua disciplinas com pesos baseados em expressões regulares voltadas para preparação em **Estatística / Ciência de Dados**:
  - **Alta prioridade (+10 pts):** estatística, probabilidade, inferência, processos estocásticos, teoria da medida, análise multivariada, amostragem, séries temporais, regressão.
  - **Média prioridade (+5 pts):** aprendizado de máquina, inteligência artificial, ciência de dados, otimização, pesquisa operacional, redes neurais, mineração de dados, deep learning, matemática financeira, análise de sobrevivência.
- Exporta um relatório ranqueado em Markdown com créditos, requisitos, horários sem conflito e resumo.

---

## Estrutura do Projeto

```text
disciplinas-usp-sanca/
├── index.html                  # Interface web principal do catálogo
├── app.js                      # Estado, filtros, busca normalizada e renderização de cards/modais
├── style.css                   # Estilização responsiva e variáveis de tema claro/escuro
├── scraper.py                  # Scraper concorrente do JupiterWeb (10 workers)
├── generate_report.py          # Ranqueador de optativas compatíveis em Markdown
├── valid_courses_report.json   # Base pré-filtrada de disciplinas sem conflito de horário
├── offered_math_stats.txt      # Listagem de ofertas de matemática e estatística
└── data/
    └── disciplines.json        # Base JSON completa extraída pelo scraper
```

---

## Requisitos e Execução

### Pré-requisitos
- Python 3.10+
- Dependência para o scraper: `beautifulsoup4`

```bash
pip install beautifulsoup4
```

### 1. Abrir o Catálogo Web Localmente
Como o navegador bloqueia `fetch('data/disciplines.json')` via protocolo `file://`, sirva a pasta via HTTP:

```bash
python -m http.server 8000
```

Abra [http://localhost:8000](http://localhost:8000) no navegador.

### 2. Atualizar a Base de Disciplinas
```bash
python scraper.py
```

### 3. Gerar Relatório de Optativas
```bash
python generate_report.py
```
