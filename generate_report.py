import json
import re

with open('valid_courses_report.json', encoding='utf-8') as f:
    courses = json.load(f)

# Scoring keywords
high_priority = [
    r'\bestatística', r'\bprobabilidade', r'\binferência', r'\bestocástico', 
    r'\bestocástica', r'\bmedida', r'análise multivariada', r'processos estocásticos', 
    r'\bamostragem', r'séries temporais', r'\bregressão', r'inferencia'
]
medium_priority = [
    r'aprendizado de máquina', r'machine learning', r'inteligência artificial', 
    r'ciência de dados', r'otimização', r'pesquisa operacional', r'redes neurais', 
    r'mineração de dados', r'deep learning', r'matemática financeira', r'análise de sobrevivência',
    r'análise exploratória'
]

def calculate_score(course):
    text = (course['nome'] + " " + course.get('objetivos', '') + " " + course.get('resumo', '') + " " + course.get('programa', '')).lower()
    score = 0
    for kw in high_priority:
        if re.search(kw, text):
            score += 10
    for kw in medium_priority:
        if re.search(kw, text):
            score += 5
    return score

# Filter out courses with score 0 if we still have dozens. 
# But we should also check if the course requires something we probably don't have.
# BECD is new. 2026-2 is 2nd semester. So they have completed 1st semester only!
# So prerequisite should either be empty, or something from 1st semester.
# Let's not strictly filter out based on prereq, but let's highlight it.

for c in courses:
    c['score'] = calculate_score(c)

# Sort by score descending
courses.sort(key=lambda x: x['score'], reverse=True)

# Take top ~60
top_courses = [c for c in courses if c['score'] > 0]
if len(top_courses) < 20:
    top_courses = courses[:40]

# Write markdown
md_path = r'C:\Users\Israel\.gemini\antigravity\brain\baad6bd6-b8e5-4a7a-ba25-37144e465ffe\relatorio_optativas_estatistica.md'
with open(md_path, 'w', encoding='utf-8') as f:
    f.write("# Relatório de Disciplinas Optativas para Mestrado em Estatística (2026-2)\n\n")
    f.write("Este relatório contém dezenas de opções de disciplinas optativas oferecidas na USP de São Carlos que:\n")
    f.write("- **Não conflitam** com o seu horário de disciplinas obrigatórias do 2º semestre.\n")
    f.write("- **Não são redundantes** (já foram removidas todas as disciplinas que são obrigatórias da grade do BECD).\n")
    f.write("- Estão **rankeadas e selecionadas** com foco em preparar você para um Mestrado em Estatística.\n\n")
    
    f.write("> [!NOTE]\n> **Sobre Requisitos:** Como você estará no seu segundo semestre, preste muita atenção nos requisitos das disciplinas (destacados nas opções). Para muitas você terá que fazer um **requerimento de matrícula**, já que os sistemas podem exigir disciplinas de anos mais avançados que você ainda não cursou. Use este relatório para planejar quais requerimentos valem a pena tentar!\n\n")

    for i, c in enumerate(top_courses[:50], 1):
        f.write(f"## {i}. {c['codigo']} - {c['nome']} (Score: {c['score']})\n")
        
        # Info
        f.write(f"- **Unidade:** {c.get('unidade', 'Desconhecida')}\n")
        f.write(f"- **Créditos:** {c.get('creditos_aula', 0)} Aula / {c.get('creditos_trabalho', 0)} Trabalho\n")
        
        # Requisitos
        reqs = c.get('requisitos', [])
        req_text = "Nenhum requisito listado."
        if reqs:
            req_text = ", ".join([r.get('codigo', str(r)) if isinstance(r, dict) else str(r) for r in reqs])
        f.write(f"- **Requisitos:** {req_text}\n")
        
        # Horários
        f.write(f"- **Turmas que não conflitam:**\n")
        for t in c['valid_turmas']:
            f.write(f"  - Turma {t.get('codigo', 'N/A')} (Prof(s): {', '.join(t.get('professores', []))})\n")
            for h in t.get('horarios', []):
                f.write(f"    - {h.get('dia')}: {h.get('inicio')} às {h.get('fim')}\n")
        
        f.write("\n")
        
        # Resumo ou Programa
        resumo = c.get('resumo', c.get('objetivos', 'Sem descrição.'))
        if len(resumo) > 400:
            resumo = resumo[:397] + "..."
        f.write(f"**Resumo:** {resumo}\n\n")
        f.write("---\n\n")
