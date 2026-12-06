import urllib.request
import urllib.parse
from bs4 import BeautifulSoup
import re
import json
import os
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
import threading

# Mapping of unit codes to names
UNITS = {
    18: "EESC",
    55: "ICMC",
    75: "IQSC",
    76: "IFSC",
    90: "Exatas",
    97: "EESC-ICMC",
    99: "IAU",
    65: "Semipresencial",
    1: "PRG"
}

BASE_URL = "https://uspdigital.usp.br/jupiterweb/"

# Thread-safe structures for progress and results
print_lock = threading.Lock()
data_lock = threading.Lock()

scraped_disciplines = {} # code -> discipline_data
discipline_units = {} # code -> set of unit names

def safe_print(msg):
    with print_lock:
        print(msg)

def fetch_html(url, retries=3, delay=1.0):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
    for attempt in range(retries):
        try:
            with urllib.request.urlopen(req, timeout=15) as response:
                return response.read().decode('latin-1')
        except Exception as e:
            if attempt == retries - 1:
                safe_print(f"Error fetching {url}: {e} (failed after {retries} attempts)")
                return None
            time.sleep(delay * (attempt + 1))
    return None

def parse_discipline_links(html):
    if not html:
        return set()
    soup = BeautifulSoup(html, 'html.parser')
    links = soup.find_all('a', href=re.compile(r'obterDisciplina\?'))
    found = set()
    for link in links:
        href = link.get('href')
        # Extract sgldis and verdis
        parsed = urllib.parse.urlparse(href)
        params = urllib.parse.parse_qs(parsed.query)
        sgldis = params.get('sgldis', [None])[0]
        verdis = params.get('verdis', [None])[0]
        if sgldis and verdis:
            found.add((sgldis, verdis))
    return found

def get_unit_disciplines(unit_code):
    unit_name = UNITS[unit_code]
    safe_print(f"[{unit_name}] Iniciando listagem...")
    
    # 1. Fetch main unit page
    url = f"{BASE_URL}jupDisciplinaLista?codcg={unit_code}&tipo=D"
    html = fetch_html(url)
    if not html:
        return set()
        
    soup = BeautifulSoup(html, 'html.parser')
    
    # 2. Find all letter range links
    range_links = soup.find_all('a', href=re.compile(r'letra='))
    ranges = []
    for link in range_links:
        href = link.get('href')
        parsed = urllib.parse.urlparse(href)
        params = urllib.parse.parse_qs(parsed.query)
        letra = params.get('letra', [None])[0]
        if letra:
            ranges.append(letra)
            
    # Collect links directly from main page
    disciplines = parse_discipline_links(html)
    
    if ranges:
        safe_print(f"[{unit_name}] Encontradas {len(ranges)} faixas de letras: {ranges}")
        # Fetch each range page
        for letra in ranges:
            range_url = f"{BASE_URL}jupDisciplinaLista?codcg={unit_code}&letra={urllib.parse.quote(letra)}&tipo=D"
            range_html = fetch_html(range_url)
            range_discs = parse_discipline_links(range_html)
            disciplines.update(range_discs)
    
    safe_print(f"[{unit_name}] Total de disciplinas encontradas: {len(disciplines)}")
    return disciplines

def parse_details_html(html, code_default):
    soup = BeautifulSoup(html, 'html.parser')
    
    # 1. Unit and Dept
    center_tds = []
    for td in soup.find_all('td', align='CENTER'):
        span = td.find('span', class_='txt_arial_10pt_black')
        if span:
            center_tds.append(span.text.strip())
        else:
            text = td.text.strip()
            if text and not text.startswith("Júpiter") and not text.startswith("Créditos"):
                center_tds.append(text)
                
    unidade = center_tds[0] if len(center_tds) > 0 else ""
    depto = center_tds[1] if len(center_tds) > 1 else ""
    if "Disciplina:" in depto:
        depto = ""
        
    # 2. Code and Name
    code, name = "", ""
    name_eng = ""
    
    disp_span = soup.find(string=re.compile(r'Disciplina:\s*'))
    if disp_span:
        parent = disp_span.parent
        while parent and parent.name != 'td':
            parent = parent.parent
        if parent:
            text = parent.text.strip()
            match = re.search(r'Disciplina:\s*(\w+)\s*-\s*(.*)', text)
            if match:
                code = match.group(1).strip()
                name = match.group(2).strip()
            
            tr = parent.find_parent('tr')
            if tr:
                next_tr = tr.find_next_sibling('tr')
                if next_tr:
                    name_eng = next_tr.text.strip()
                    if "Créditos" in name_eng or "Disciplina" in name_eng:
                        name_eng = ""
                        
    if not code:
        code = code_default
        
    # 3. Numeric details (Credits, hours, type)
    cred_aula = 0
    cred_trab = 0
    carga_horaria = ""
    tipo = ""
    
    def find_field_value(label):
        lbl_td = soup.find(string=re.compile(label))
        if lbl_td:
            parent = lbl_td.parent
            while parent and parent.name != 'td':
                parent = parent.parent
            if parent:
                next_td = parent.find_next_sibling('td')
                if next_td:
                    return next_td.text.strip()
        return ""
        
    try:
        cred_aula = int(find_field_value(r'Cr[eé]ditos Aula:'))
    except:
        pass
    try:
        cred_trab = int(find_field_value(r'Cr[eé]ditos Trabalho:'))
    except:
        pass
        
    carga_horaria = find_field_value(r'Carga Hor[aá]ria Total:')
    tipo = find_field_value(r'Tipo:')
    
    # 4. Text blocks
    def find_pre_block(label):
        lbl = soup.find(string=re.compile(label))
        if lbl:
            pre = lbl.find_next('pre')
            if pre:
                return pre.text.strip()
        return ""
        
    ementa = find_pre_block(r'Ementa')
    objetivos = find_pre_block(r'Objetivos')
    programa = find_pre_block(r'Conte[uú]do Program[aá]tico')
    bibliografia = find_pre_block(r'Bibliografia')
    
    # Evaluation parts
    metodo_aval = ""
    criterio_aval = ""
    recup_aval = ""
    
    def find_eval_subfield(label):
        lbl = soup.find(string=re.compile(label))
        if lbl:
            parent = lbl.parent
            while parent and parent.name != 'tr':
                parent = parent.parent
            if parent:
                next_tr = parent.find_next_sibling('tr')
                if next_tr:
                    return next_tr.text.strip()
        return ""
        
    metodo_aval = find_eval_subfield(r'M[eé]todo de Avalia[cç][aã]o')
    criterio_aval = find_eval_subfield(r'Crit[eé]rio de Avalia[cç][aã]o')
    recup_aval = find_eval_subfield(r'Norma de Recupera[cç][aã]o')
    
    # 5. Docentes
    docentes = []
    docentes_lbl = soup.find(string=re.compile(r'Docente\(s\) Respons[aá]vel\(eis\)'))
    if docentes_lbl:
        parent = docentes_lbl.parent
        tr = parent.find_parent('tr')
        if tr:
            next_tr = tr.find_next_sibling('tr')
            if next_tr:
                table = next_tr.find('table')
                if table:
                    for td in table.find_all('td'):
                        text = td.text.strip()
                        if text:
                            docentes.append(text)
                else:
                    text = next_tr.text.strip()
                    if text:
                        docentes.append(text)
                        
    return {
        'codigo': code,
        'nome': name,
        'nome_ingles': name_eng,
        'unidade_oficial': unidade,
        'departamento': depto,
        'creditos_aula': cred_aula,
        'creditos_trabalho': cred_trab,
        'carga_horaria': carga_horaria,
        'tipo': tipo,
        'ementa': ementa,
        'objetivos': objetivos,
        'programa': programa,
        'bibliografia': bibliografia,
        'avaliacao_metodo': metodo_aval,
        'avaliacao_criterio': criterio_aval,
        'avaliacao_recuperacao': recup_aval,
        'docentes': docentes
    }

def parse_offering_html(html):
    if not html:
        return []
    soup = BeautifulSoup(html, 'html.parser')
    divs = soup.find_all('div', style=re.compile(r'border:\s*2px\s+solid\s+#658CCF'))
    
    turmas = []
    for div in divs:
        turma = {}
        tables = div.find_all('table')
        if not tables:
            continue
            
        details_table = tables[0]
        for tr in details_table.find_all('tr'):
            tds = tr.find_all('td')
            if len(tds) >= 2:
                label = tds[0].text.strip()
                value = tds[1].text.strip()
                if "Código da Turma" in label:
                    turma['codigo'] = value
                elif "Início" in label or "In&iacute;cio" in label:
                    turma['inicio'] = value
                elif "Fim" in label:
                    turma['fim'] = value
                elif "Tipo da Turma" in label:
                    turma['tipo'] = value
                elif "Observações" in label or "Observa&ccedil;&otilde;es" in label:
                    turma['observacoes'] = value
                    
        horarios = []
        schedule_table = None
        for table in tables[1:]:
            if table.find(string=re.compile(r'Hor[aá]rio')) or table.find(string=re.compile(r'Prof\(a\)')):
                schedule_table = table
                break
                
        if schedule_table:
            for tr in schedule_table.find_all('tr'):
                if tr.find('b') or tr.find('strong') or tr.find('th'):
                    continue
                tds = [td.text.strip() for td in tr.find_all('td') if td.text.strip()]
                if len(tds) >= 4:
                    horarios.append({
                        'dia': tds[0],
                        'inicio': tds[1],
                        'fim': tds[2],
                        'professor': tds[3]
                    })
                elif len(tds) == 3:
                    horarios.append({
                        'dia': tds[0],
                        'inicio': tds[1],
                        'fim': tds[2],
                        'professor': ''
                    })
        turma['horarios'] = horarios
        
        vagas = []
        vagas_table = None
        for table in tables[1:]:
            if table.find('tr', bgcolor="#658CCF"):
                vagas_table = table
                break
                
        if vagas_table:
            rows = vagas_table.find_all('tr')
            for tr in rows:
                if tr.get('bgcolor') == '#658CCF':
                    continue
                tds = [td.text.strip() for td in tr.find_all('td')]
                if len(tds) >= 5:
                    if tds[0] == '' and len(tds) >= 6:
                        vagas.append({
                            'categoria': tds[1],
                            'vagas': tds[2],
                            'inscritos': tds[3],
                            'pendentes': tds[4],
                            'matriculados': tds[5],
                            'tipo': 'Subgrupo'
                        })
                    else:
                        vagas.append({
                            'categoria': tds[0],
                            'vagas': tds[1] if len(tds) > 1 else '',
                            'inscritos': tds[2] if len(tds) > 2 else '',
                            'pendentes': tds[3] if len(tds) > 3 else '',
                            'matriculados': tds[4] if len(tds) > 4 else '',
                            'tipo': 'Grupo'
                        })
        turma['vagas'] = vagas
        turmas.append(turma)
    return turmas

def parse_requirements_html(html):
    if not html:
        return []
    soup = BeautifulSoup(html, 'html.parser')
    rows = soup.find_all('tr')
    
    requisitos_por_curso = []
    current_curso = None
    
    for tr in rows:
        text = tr.text.strip()
        if "Curso:" in text and tr.get('bgcolor') == '#658CCF':
            course_text = text.replace("Curso:", "").strip()
            course_text = " ".join(course_text.split())
            current_curso = {
                'curso': course_text,
                'requisitos': []
            }
            requisitos_por_curso.append(current_curso)
        elif current_curso is not None:
            tds = tr.find_all('td')
            if len(tds) >= 2:
                req_text = tds[0].text.strip()
                req_text = " ".join(req_text.split())
                match_code = re.search(r'^([A-Z]{3}\d{4}|\d{7})', req_text)
                if match_code:
                    code = match_code.group(1)
                    name = req_text.replace(code, "").replace("-", "").strip()
                    req_type = tds[-1].text.strip()
                    req_type = " ".join(req_type.split())
                    current_curso['requisitos'].append({
                        'codigo': code,
                        'nome': name,
                        'tipo': req_type
                    })
    return requisitos_por_curso

def scrape_full_discipline(sgldis, verdis):
    # Fetch Details
    detail_url = f"{BASE_URL}obterDisciplina?sgldis={sgldis}&verdis={verdis}"
    detail_html = fetch_html(detail_url)
    if not detail_html:
        return None
        
    data = parse_details_html(detail_html, sgldis)
    
    # Fetch Offerings
    offering_url = f"{BASE_URL}obterTurma?sgldis={sgldis}"
    offering_html = fetch_html(offering_url)
    turmas = parse_offering_html(offering_html)
    data['turmas'] = turmas
    
    # Fetch Requirements
    req_url = f"{BASE_URL}listarCursosRequisitos?coddis={sgldis}"
    req_html = fetch_html(req_url)
    reqs = parse_requirements_html(req_html)
    data['requisitos'] = reqs
    
    # Associate units
    with data_lock:
        units_set = discipline_units.get(sgldis, set())
        data['unidades'] = list(units_set)
        
    return data

def main():
    start_time = time.time()
    
    # 1. Discover all disciplines across all units
    all_disciplines = set() # (sgldis, verdis)
    
    for unit_code in UNITS:
        unit_discs = get_unit_disciplines(unit_code)
        unit_name = UNITS[unit_code]
        for sgldis, verdis in unit_discs:
            all_disciplines.add((sgldis, verdis))
            if sgldis not in discipline_units:
                discipline_units[sgldis] = set()
            discipline_units[sgldis].add(unit_name)
            
    total_discs = len(all_disciplines)
    safe_print(f"\nTotal de disciplinas únicas descobertas: {total_discs}")
    
    # 2. Scrape details for all unique disciplines concurrently
    safe_print("Iniciando extração detalhada das disciplinas concorrentemente...")
    
    results = []
    completed = 0
    
    with ThreadPoolExecutor(max_workers=10) as executor:
        futures = {executor.submit(scrape_full_discipline, sgldis, verdis): sgldis for sgldis, verdis in all_disciplines}
        
        for future in as_completed(futures):
            sgldis = futures[future]
            completed += 1
            try:
                data = future.result()
                if data:
                    results.append(data)
                if completed % 50 == 0 or completed == total_discs:
                    pct = (completed / total_discs) * 100
                    safe_print(f"Progresso: {completed}/{total_discs} ({pct:.1f}%) concluído.")
            except Exception as e:
                safe_print(f"Exception for {sgldis}: {e}")
                
    # 3. Save JSON output
    os.makedirs("data", exist_ok=True)
    output_path = "data/disciplines.json"
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)
        
    elapsed = time.time() - start_time
    safe_print(f"\nScraping finalizado! Salvo em: {output_path}")
    safe_print(f"Total de disciplinas salvas: {len(results)}")
    safe_print(f"Tempo total decorrido: {elapsed:.1f} segundos ({elapsed/60:.1f} minutos)")

if __name__ == "__main__":
    main()
