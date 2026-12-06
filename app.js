// app.js - Client-side logic for USP São Carlos Disciplines Catalog

// State management
let disciplines = [];
let filteredDisciplines = [];

const activeFilters = {
    search: '',
    units: new Set(['EESC', 'ICMC', 'IQSC', 'IFSC', 'IAU', 'Exatas', 'EESC-ICMC', 'Semipresencial', 'PRG']),
    modality: 'all', // 'all' or 'online'
    days: new Set(),
    shift: 'all', // 'all', 'diurno', 'noturno'
    minCredits: 0
};

// DOM Cache
const dom = {
    searchInput: document.getElementById('searchInput'),
    unitFilterList: document.getElementById('unitFilterList'),
    modalityBtnGroup: document.getElementById('modalityBtnGroup'),
    dayFilterList: document.getElementById('dayFilterList'),
    shiftBtnGroup: document.getElementById('shiftBtnGroup'),
    creditsBtnGroup: document.getElementById('creditsBtnGroup'),
    sortSelect: document.getElementById('sortSelect'),
    catalogGrid: document.getElementById('catalogGrid'),
    resultsCount: document.getElementById('resultsCount'),
    
    // Stats
    statTotalDisciplines: document.getElementById('statTotalDisciplines'),
    statActiveOfferings: document.getElementById('statActiveOfferings'),
    statOnlineCount: document.getElementById('statOnlineCount'),
    statAvgCredits: document.getElementById('statAvgCredits'),
    
    // Modal
    disciplineModal: document.getElementById('disciplineModal'),
    modalCloseBtn: document.getElementById('modalCloseBtn'),
    modalCode: document.getElementById('modalCode'),
    modalName: document.getElementById('modalName'),
    modalNameEng: document.getElementById('modalNameEng'),
    modalUnit: document.getElementById('modalUnit'),
    modalDept: document.getElementById('modalDept'),
    modalCredits: document.getElementById('modalCredits'),
    modalType: document.getElementById('modalType'),
    modalObjectives: document.getElementById('modalObjectives'),
    modalSyllabus: document.getElementById('modalSyllabus'),
    modalProgram: document.getElementById('modalProgram'),
    modalEvalMethod: document.getElementById('modalEvalMethod'),
    modalEvalCriteria: document.getElementById('modalEvalCriteria'),
    modalEvalRecovery: document.getElementById('modalEvalRecovery'),
    modalBibliography: document.getElementById('modalBibliography'),
    modalInstructors: document.getElementById('modalInstructors'),
    modalOfferingsList: document.getElementById('modalOfferingsList'),
    modalRequirementsList: document.getElementById('modalRequirementsList'),
    
    // Theme
    themeToggleBtn: document.getElementById('themeToggleBtn')
};

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    loadCatalogData();
    setupEventListeners();
});

// Theme Toggle
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
}

function updateThemeIcon(theme) {
    if (theme === 'dark') {
        dom.themeToggleBtn.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="5"></circle>
                <line x1="12" y1="1" x2="12" y2="3"></line>
                <line x1="12" y1="21" x2="12" y2="23"></line>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                <line x1="1" y1="12" x2="3" y2="12"></line>
                <line x1="21" y1="12" x2="23" y2="12"></line>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
            </svg>
        `;
    } else {
        dom.themeToggleBtn.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
            </svg>
        `;
    }
}

// Data Fetching
async function loadCatalogData() {
    dom.catalogGrid.innerHTML = `
        <div style="grid-column: 1/-1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 4rem 0; gap: 1rem;">
            <div class="spinner"></div>
            <p style="color: var(--text-secondary);">Carregando banco de dados das disciplinas...</p>
        </div>
    `;
    
    try {
        const response = await fetch('data/disciplines.json');
        if (!response.ok) {
            throw new Error(`Failed to load JSON: ${response.statusText}`);
        }
        disciplines = await response.json();
        
        // Compute static analytics on raw list
        calculateGlobalStats();
        
        // Initial render
        applyFiltersAndRender();
        
    } catch (error) {
        console.error(error);
        dom.catalogGrid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 4rem 0; color: #ef4444;">
                <h3>Erro ao carregar o catálogo</h3>
                <p style="margin-top: 8px;">Por favor, verifique se o script do scraper foi executado ou recarregue a página.</p>
                <code style="display: inline-block; margin-top: 12px; background: rgba(239, 68, 68, 0.1); padding: 8px 12px; border-radius: 4px;">${error.message}</code>
            </div>
        `;
    }
}

// Global Stats Calculation
function calculateGlobalStats() {
    const total = disciplines.length;
    const active = disciplines.filter(d => d.turmas && d.turmas.length > 0).length;
    const online = disciplines.filter(isOnlineDiscipline).length;
    
    let sumCredits = 0;
    disciplines.forEach(d => {
        sumCredits += d.creditos_aula || 0;
    });
    const avg = total > 0 ? (sumCredits / total).toFixed(1) : '0.0';
    
    dom.statTotalDisciplines.innerText = total;
    dom.statActiveOfferings.innerText = active;
    dom.statOnlineCount.innerText = online;
    dom.statAvgCredits.innerText = avg;
}

// Helper to determine if a discipline is online/semipresencial
function isOnlineDiscipline(disc) {
    // 1. Belongs to Unit 65 (Semipresencial)
    if (disc.unidades && disc.unidades.includes('Semipresencial')) {
        return true;
    }
    
    // 2. Name contains semipresencial keywords
    const keywords = [/semipresencial/i, /a dist[âa]ncia/i, /e[.-]?ad/i, /on[.-]line/i, /virtual/i];
    const textToSearch = `${disc.nome || ''} ${disc.unidade_oficial || ''} ${disc.tipo || ''}`.toLowerCase();
    if (keywords.some(regex => regex.test(textToSearch))) {
        return true;
    }
    
    // 3. Class remarks contain online keywords
    if (disc.turmas) {
        for (const t of disc.turmas) {
            const obs = (t.observacoes || '').toLowerCase();
            if (keywords.some(regex => regex.test(obs)) || obs.includes('remota') || obs.includes('moodle')) {
                return true;
            }
        }
    }
    
    return false;
}

// Filtering & Rendering Core
function applyFiltersAndRender() {
    filteredDisciplines = disciplines.filter(disc => {
        // 1. Search filter
        if (activeFilters.search) {
            const query = activeFilters.search.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            const code = (disc.codigo || '').toLowerCase();
            const name = (disc.nome || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            const syllabus = (disc.ementa || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            const depto = (disc.departamento || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            const instructors = (disc.docentes || []).join(' ').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            
            if (!code.includes(query) && 
                !name.includes(query) && 
                !syllabus.includes(query) && 
                !depto.includes(query) && 
                !instructors.includes(query)) {
                return false;
            }
        }
        
        // 2. Unit filter
        if (activeFilters.units.size > 0 && disc.unidades) {
            const hasMatch = disc.unidades.some(u => activeFilters.units.has(u));
            if (!hasMatch) return false;
        } else if (activeFilters.units.size === 0) {
            return false; // No unit checked
        }
        
        // 3. Modality filter
        if (activeFilters.modality === 'online' && !isOnlineDiscipline(disc)) {
            return false;
        }
        
        // 4. Credits filter
        if (disc.creditos_aula < activeFilters.minCredits) {
            return false;
        }
        
        // 5. Day of week filter
        if (activeFilters.days.size > 0) {
            if (!disc.turmas || disc.turmas.length === 0) return false;
            
            // Check if at least one class has a schedule matching one of the checked days
            const hasMatchingDay = disc.turmas.some(t => {
                return t.horarios && t.horarios.some(h => {
                    const diaClean = (h.dia || '').trim().toLowerCase(); // e.g. "seg", "qui"
                    return activeFilters.days.has(diaClean);
                });
            });
            if (!hasMatchingDay) return false;
        }
        
        // 6. Shift filter
        if (activeFilters.shift !== 'all') {
            if (!disc.turmas || disc.turmas.length === 0) return false;
            
            const hasMatchingShift = disc.turmas.some(t => {
                return t.horarios && t.horarios.some(h => {
                    if (!h.inicio) return false;
                    const hour = parseInt(h.inicio.split(':')[0], 10);
                    if (activeFilters.shift === 'diurno') {
                        return hour < 18;
                    } else if (activeFilters.shift === 'noturno') {
                        return hour >= 18;
                    }
                    return true;
                });
            });
            if (!hasMatchingShift) return false;
        }
        
        return true;
    });
    
    // Sort Results
    sortFilteredDisciplines();
    
    // Render Grid
    renderGrid();
}

function sortFilteredDisciplines() {
    const sortVal = dom.sortSelect.value;
    filteredDisciplines.sort((a, b) => {
        if (sortVal === 'sigla-asc') {
            return (a.codigo || '').localeCompare(b.codigo || '');
        } else if (sortVal === 'sigla-desc') {
            return (b.codigo || '').localeCompare(a.codigo || '');
        } else if (sortVal === 'nome-asc') {
            return (a.nome || '').localeCompare(b.nome || '');
        } else if (sortVal === 'creditos-desc') {
            return (b.creditos_aula || 0) - (a.creditos_aula || 0);
        }
        return 0;
    });
}

function renderGrid() {
    const totalCount = filteredDisciplines.length;
    dom.resultsCount.innerText = `${totalCount} ${totalCount === 1 ? 'disciplina encontrada' : 'disciplinas encontradas'}`;
    
    if (totalCount === 0) {
        dom.catalogGrid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 4rem 0; color: var(--text-secondary);">
                <h3>Nenhuma disciplina encontrada</h3>
                <p style="margin-top: 8px;">Tente alterar os filtros de busca ou unidades de ensino.</p>
            </div>
        `;
        return;
    }
    
    dom.catalogGrid.innerHTML = filteredDisciplines.map(disc => {
        const isOnline = isOnlineDiscipline(disc);
        const excerpt = disc.ementa ? disc.ementa : 'Ementa não disponível.';
        const badgesHtml = (disc.unidades || []).map(u => {
            const unitClass = u.toLowerCase().replace(/[^a-z0-9]/g, '');
            return `<span class="badge unit-${unitClass}">${u}</span>`;
        }).join('');
        
        const modalityBadge = isOnline ? 
            `<span class="badge online">On-line</span>` : 
            `<span class="badge presencial">Presencial</span>`;
            
        return `
            <article class="discipline-card" onclick="openDisciplineDetails('${disc.codigo}')">
                <div class="card-top">
                    <div class="card-badges">
                        ${badgesHtml}
                        ${modalityBadge}
                    </div>
                    <span class="card-code">${disc.codigo}</span>
                    <h3 class="card-title">${disc.nome}</h3>
                    <p class="card-excerpt">${excerpt}</p>
                </div>
                <div class="card-footer">
                    <div class="card-credits">
                        Créditos: <span>${disc.creditos_aula}</span>
                    </div>
                    <div class="card-classes">
                        ${disc.turmas ? disc.turmas.length : 0} turmas
                    </div>
                </div>
            </article>
        `;
    }).join('');
}

// Modal Detail View
function openDisciplineDetails(code) {
    const disc = disciplines.find(d => d.codigo === code);
    if (!disc) return;
    
    // Fill text elements
    dom.modalCode.innerText = disc.codigo;
    dom.modalName.innerText = disc.nome;
    dom.modalNameEng.innerText = disc.nome_ingles || '';
    dom.modalUnit.innerText = disc.unidade_oficial || 'Pró-Reitoria de Graduação';
    dom.modalDept.innerText = disc.departamento || 'Não especificado';
    dom.modalCredits.innerText = `${disc.creditos_aula} Aula / ${disc.creditos_trabalho} Trabalho (Carga Horária: ${disc.carga_horaria})`;
    dom.modalType.innerText = disc.tipo || 'Semestral';
    
    dom.modalObjectives.innerText = disc.objetivos || 'Objetivos não cadastrados.';
    dom.modalSyllabus.innerText = disc.ementa || 'Ementa não cadastrada.';
    dom.modalProgram.innerText = disc.programa || 'Conteúdo programático não cadastrado.';
    
    dom.modalEvalMethod.innerText = disc.avaliacao_metodo || 'Não especificado.';
    dom.modalEvalCriteria.innerText = disc.avaliacao_criterio || 'Não especificado.';
    dom.modalEvalRecovery.innerText = disc.avaliacao_recuperacao || 'Não especificado.';
    
    dom.modalBibliography.innerText = disc.bibliografia || 'Nenhuma bibliografia recomendada.';
    dom.modalInstructors.innerText = (disc.docentes && disc.docentes.length > 0) ? 
        disc.docentes.join('\n') : 'Nenhum docente responsável cadastrado.';
        
    // Render Class Offerings
    renderModalOfferings(disc.turmas);
    
    // Render Requirements
    renderModalRequirements(disc.requisitos);
    
    // Reset tabs to Geral active
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector('[data-tab="tab-geral"]').classList.add('active');
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    document.getElementById('tab-geral').classList.add('active');
    
    // Open modal
    dom.disciplineModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function renderModalOfferings(turmas) {
    if (!turmas || turmas.length === 0) {
        dom.modalOfferingsList.innerHTML = `<p style="color: var(--text-muted);">Não há turmas ou oferecimentos ativos cadastrados para este semestre.</p>`;
        return;
    }
    
    dom.modalOfferingsList.innerHTML = turmas.map(t => {
        // Horários list
        const schedulesHtml = t.horarios.map(h => {
            const prof = h.professor ? ` • Prof. ${h.professor}` : '';
            return `
                <div class="schedule-row">
                    <span><strong>${h.dia.toUpperCase()}</strong>: ${h.inicio} às ${h.fim}</span>
                    <span>${prof}</span>
                </div>
            `;
        }).join('');
        
        // Vagas table
        let vagasHtml = '';
        if (t.vagas && t.vagas.length > 0) {
            vagasHtml = `
                <table class="vagas-table">
                    <thead>
                        <tr>
                            <th>Curso / Categoria</th>
                            <th>Vagas</th>
                            <th>Inscritos</th>
                            <th>Pendentes</th>
                            <th>Matriculados</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${t.vagas.map(v => `
                            <tr class="${v.tipo === 'Subgrupo' ? 'subgroup' : ''}">
                                <td>${v.categoria}</td>
                                <td>${v.vagas}</td>
                                <td>${v.inscritos}</td>
                                <td>${v.pendentes}</td>
                                <td>${v.matriculados}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        }
        
        return `
            <div class="turma-card">
                <div class="turma-header">
                    <span class="turma-code">Turma ${t.codigo}</span>
                    <span class="turma-obs">${t.observacoes || ''}</span>
                </div>
                <p style="font-size: 0.85rem; color: var(--text-muted);">Período de aula: ${t.inicio} a ${t.fim} (${t.tipo})</p>
                <div class="info-block" style="margin-top: 6px;">
                    <h4 style="font-size: 0.85rem; font-weight: 600; color: var(--text-primary);">Horários e Professores</h4>
                    ${schedulesHtml}
                </div>
                ${vagasHtml}
            </div>
        `;
    }).join('');
}

function renderModalRequirements(requisitos) {
    if (!requisitos || requisitos.length === 0) {
        dom.modalRequirementsList.innerHTML = `<p style="color: var(--text-muted);">Esta disciplina não possui pré-requisitos cadastrados.</p>`;
        return;
    }
    
    dom.modalRequirementsList.innerHTML = requisitos.map(r => {
        const reqListHtml = r.requisitos.map(item => `
            <div class="req-item">
                <span><span class="req-item-code">${item.codigo}</span> - ${item.nome}</span>
                <span class="req-item-type">${item.tipo}</span>
            </div>
        `).join('');
        
        return `
            <div class="req-course-block">
                <div class="req-course-title">${r.curso}</div>
                ${reqListHtml}
            </div>
        `;
    }).join('');
}

function closeDisciplineDetails() {
    dom.disciplineModal.classList.remove('active');
    document.body.style.overflow = '';
}

// Event Listeners Setup
function setupEventListeners() {
    // 1. Search Query Debounce
    let searchTimeout;
    dom.searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            activeFilters.search = e.target.value;
            applyFiltersAndRender();
        }, 250);
    });
    
    // 2. Unit checkboxes
    dom.unitFilterList.querySelectorAll('input[type="checkbox"]').forEach(box => {
        box.addEventListener('change', () => {
            const val = box.value;
            if (box.checked) {
                activeFilters.units.add(val);
            } else {
                activeFilters.units.delete(val);
            }
            applyFiltersAndRender();
        });
    });
    
    // 3. Modality buttons
    dom.modalityBtnGroup.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', () => {
            dom.modalityBtnGroup.querySelectorAll('button').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeFilters.modality = btn.getAttribute('data-value');
            applyFiltersAndRender();
        });
    });
    
    // 4. Days checkboxes
    dom.dayFilterList.querySelectorAll('input[type="checkbox"]').forEach(box => {
        box.addEventListener('change', () => {
            const val = box.value;
            if (box.checked) {
                activeFilters.days.add(val);
            } else {
                activeFilters.days.delete(val);
            }
            applyFiltersAndRender();
        });
    });
    
    // 5. Shift buttons
    dom.shiftBtnGroup.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', () => {
            dom.shiftBtnGroup.querySelectorAll('button').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeFilters.shift = btn.getAttribute('data-value');
            applyFiltersAndRender();
        });
    });
    
    // 6. Credits buttons
    dom.creditsBtnGroup.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', () => {
            dom.creditsBtnGroup.querySelectorAll('button').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeFilters.minCredits = parseInt(btn.getAttribute('data-value'), 10);
            applyFiltersAndRender();
        });
    });
    
    // 7. Sort selection
    dom.sortSelect.addEventListener('change', () => {
        applyFiltersAndRender();
    });
    
    // 8. Theme toggle
    dom.themeToggleBtn.addEventListener('click', toggleTheme);
    
    // 9. Close Modal elements
    dom.modalCloseBtn.addEventListener('click', closeDisciplineDetails);
    dom.disciplineModal.addEventListener('click', (e) => {
        if (e.target === dom.disciplineModal) {
            closeDisciplineDetails();
        }
    });
    
    // ESC key to close modal
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeDisciplineDetails();
        }
    });
    
    // 10. Modal Tabs switcher
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class from buttons
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Switch active tab content
            const tabId = btn.getAttribute('data-tab');
            document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
            document.getElementById(tabId).classList.add('active');
        });
    });
}
