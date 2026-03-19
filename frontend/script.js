// 1. SUPABASE ALUSTUS
var supabaseUrl = 'https://sezekwwoeyggqnaxpewq.supabase.co';
var supabaseKey = 'sb_publishable_iFIyJFawL7_1NtFFxrSjUA_f-o5_oPT';
var supabase = supabase.createClient(supabaseUrl, supabaseKey);

// Globaalit muuttujat suodatukseen
let divisionsData = [];
let selectedNations = [];
let selectedSide = null;    // 'Allies', 'Axis' tai null
let statusFilter = 'all';   // 'all', 'available', 'banned'

const nationsMap = [
    { name: "Neuvostoliitto", range: [1, 24], side: "Allies" },
    { name: "Jugoslavia", range: [25, 25], side: "Allies" },
    { name: "USA", range: [26, 33], side: "Allies" },
    { name: "Ranska", range: [34, 37], side: "Allies" },
    { name: "Britannia & Kansainyhteisö", range: [38, 48], side: "Allies" },
    { name: "Puola", range: [49, 51], side: "Allies" },
    { name: "Italia (Allies)", range: [52, 52], side: "Allies" },
    { name: "Tšekkoslovakia", range: [53, 55], side: "Allies" },
    { name: "Romania (Allies)", range: [56, 58], side: "Allies" },
    { name: "Bulgaria (Allies)", range: [59, 59], side: "Allies" },
    { name: "Saksa", range: [60, 105], side: "Axis" },
    { name: "Unkari", range: [106, 111], side: "Axis" },
    { name: "Suomi", range: [112, 114], side: "Axis" },
    { name: "Romania (Axis)", range: [115, 117], side: "Axis" },
    { name: "Italia (Axis)", range: [118, 118], side: "Axis" }
];

function getNationInfo(id) {
    return nationsMap.find(n => id >= n.range[0] && id <= n.range[1]);
}

// 2. DATAN HAKU
async function fetchDivisions() {
    const { data, error } = await supabase
        .from('divisions')
        .select('*')
        .order('id', { ascending: true });

    if (error) {
        console.error("Virhe haettaessa:", error);
    } else {
        divisionsData = data;
        render();
    }
}

// 3. SUODATINLOGIIKKA
function initNationFilters() {
    const filterContainer = document.getElementById('nationFilters');
    if (!filterContainer) return;
    
    nationsMap.forEach(n => {
        const chip = document.createElement('div');
        chip.className = `nation-chip ${n.side === 'Axis' ? 'axis-chip' : ''}`;
        chip.innerText = n.name;
        chip.onclick = () => toggleNationFilter(n.name, chip);
        filterContainer.appendChild(chip);
    });
}

function toggleNationFilter(nationName, element) {
    if (selectedNations.includes(nationName)) {
        selectedNations = selectedNations.filter(n => n !== nationName);
        element.classList.remove('active');
    } else {
        selectedNations.push(nationName);
        element.classList.add('active');
    }
    render();
}

function toggleSideFilter(side) {
    const alliesBtn = document.getElementById('filter-allies');
    const axisBtn = document.getElementById('filter-axis');

    if (selectedSide === side) {
        selectedSide = null;
        if (alliesBtn) alliesBtn.classList.remove('active');
        if (axisBtn) axisBtn.classList.remove('active');
    } else {
        selectedSide = side;
        if (alliesBtn) alliesBtn.classList.toggle('active', side === 'Allies');
        if (axisBtn) axisBtn.classList.toggle('active', side === 'Axis');
    }
    render();
}

function setStatusFilter(status) {
    statusFilter = status;
    document.querySelectorAll('.status-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    const activeBtn = document.getElementById(`filter-${status}`);
    if (activeBtn) activeBtn.classList.add('active');
    render();
}

function clearNationFilters() {
    selectedNations = [];
    selectedSide = null;
    statusFilter = 'all';
    
    document.getElementById('searchInput').value = '';
    document.querySelectorAll('.nation-chip').forEach(c => c.classList.remove('active'));
    document.querySelectorAll('.status-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById('filter-all').classList.add('active');
    
    const alliesBtn = document.getElementById('filter-allies');
    const axisBtn = document.getElementById('filter-axis');
    if (alliesBtn) alliesBtn.classList.remove('active');
    if (axisBtn) axisBtn.classList.remove('active');
    
    render();
}

// 4. LASKURI-FUNKTIO
function updateStats(filteredData) {
    const statsContainer = document.getElementById('stats-counter');
    if (!statsContainer) return;

    const totalVisible = filteredData.length;
    const available = filteredData.filter(d => !d.is_banned).length;
    const played = totalVisible - available;

    statsContainer.innerHTML = `
        <div class="stats-grid">
            <span class="stat-item">Näytetään: <strong>${totalVisible}</strong></span>
            <span class="stat-item">Vapaana: <strong style="color: #2ea043;">${available}</strong></span>
            <span class="stat-item">Pelattu: <strong style="color: #ff3e3e;">${played}</strong></span>
        </div>
    `;
}

// 5. RENDERÖINTI
function render() {
    const container = document.getElementById('main-content');
    if (!container) return;
    container.innerHTML = '';
    
    const searchInput = document.getElementById('searchInput');
    const searchTerm = searchInput ? searchInput.value.toLowerCase() : "";

    let currentSide = "";
    let sideDiv = null;
    let filteredForStats = []; // Kerätään tähän suodatetut divisioonat laskuria varten

    divisionsData.forEach((div) => {
        const info = getNationInfo(div.id);
        const fileName = div.file_name;
        const isBanned = div.is_banned;
        let cleanName = fileName.replace(/^\d+\.?/, '').replace('.png', '').replace(/_/g, ' ');

        // Suodatusasetukset
        const matchesSearch = cleanName.toLowerCase().includes(searchTerm);
        const matchesNation = selectedNations.length === 0 || selectedNations.includes(info.name);
        const matchesSide = !selectedSide || info.side === selectedSide;
        const matchesStatus = statusFilter === 'all' || 
                             (statusFilter === 'available' && !isBanned) || 
                             (statusFilter === 'banned' && isBanned);

        if (matchesSearch && matchesNation && matchesSide && matchesStatus) {
            // Lisätään laskuriin pääseviin
            filteredForStats.push(div);

            // Luodaan puoli-otsikko (Allies/Axis) tarvittaessa
            if (info.side !== currentSide) {
                currentSide = info.side;
                sideDiv = document.createElement('div');
                sideDiv.className = currentSide === "Allies" ? "allies-section" : "axis-section";
                sideDiv.innerHTML = `<div class="side-header ${currentSide === 'Allies' ? 'allies-main' : 'axis-main'}">${currentSide === 'Allies' ? 'LIITTOUTUNEET' : 'AKSELIVALLAT'}</div>`;
                container.appendChild(sideDiv);
            }
            
            // Luodaan maa-osio (esim. Saksa) tarvittaessa
            let nSection = sideDiv.querySelector(`[data-nation="${info.name}"]`);
            if (!nSection) {
                nSection = document.createElement('div');
                nSection.className = "nation-section";
                nSection.setAttribute('data-nation', info.name);
                nSection.innerHTML = `<div class="nation-header">${info.name}</div><div class="grid"></div>`;
                sideDiv.appendChild(nSection);
            }

            const grid = nSection.querySelector('.grid');
            const card = document.createElement('div');
            card.className = `card ${isBanned ? 'banned' : ''}`;
            card.innerHTML = `
                <img src="deckit/${fileName}" alt="${cleanName}">
                <div class="card-name">${cleanName}</div>
            `;
            grid.appendChild(card);
        }
    });

    // Päivitetään laskuri lopuksi
    updateStats(filteredForStats);
}

// 6. REAALIAIKAINEN SEURANTA
supabase
    .channel('public:divisions')
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'divisions' }, (payload) => {
        const updatedDiv = payload.new;
        const index = divisionsData.findIndex(d => d.id === updatedDiv.id);
        if (index !== -1) {
            divisionsData[index].is_banned = updatedDiv.is_banned;
            render(); 
        }
    })
    .subscribe();

// 7. ALUSTUS SIVUN LATAUTUESSA
document.addEventListener('DOMContentLoaded', () => {
    initNationFilters();
    fetchDivisions();
});