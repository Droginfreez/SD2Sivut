// 1. Supabase-asetukset
const supabaseUrl = 'https://sezekwwoeyggqnaxpewq.supabase.co';
const supabaseKey = 'sb_publishable_iFIyJFawL7_1NtFFxrSjUA_f-o5_oPT';

// Alustetaan supabase globaalisti muuttujaan 'supabase'
if (typeof supabase === 'undefined' || !supabase.auth) {
    var supabase = supabase.createClient(supabaseUrl, supabaseKey);
}

let adminDivisions = [];
let selectedSide = null; // Suodatin: 'Allies', 'Axis' tai null

const nationsMap = [
    { name: "Neuvostoliitto", range: [1, 24], side: "Allies" },
    { name: "Jugoslavia", range: [25, 25], side: "Allies" },
    { name: "USA", range: [26, 33], side: "Allies" },
    { name: "Ranska", range: [34, 37], side: "Allies" },
    { name: "Britit & Commonwealth", range: [38, 48], side: "Allies" },
    { name: "Puola", range: [49, 51], side: "Allies" },
    { name: "Vapaa Italia", range: [52, 52], side: "Allies" },
    { name: "Tšekkoslovakia", range: [53, 55], side: "Allies" },
    { name: "Romania (Allies)", range: [56, 58], side: "Allies" },
    { name: "Bulgaria (Allies)", range: [59, 59], side: "Allies" },
    { name: "Saksa", range: [60, 105], side: "Axis" },
    { name: "Unkari", range: [106, 111], side: "Axis" },
    { name: "Suomi", range: [112, 114], side: "Axis" },
    { name: "Romania (Axis)", range: [115, 117], side: "Axis" },
    { name: "Fasistinen Italia", range: [118, 118], side: "Axis" }
];

function getNationInfo(id) {
    return nationsMap.find(n => id >= n.range[0] && id <= n.range[1]);
}

// Suodatusfunktio Allies/Axis nappeja varten
window.toggleSideFilter = function(side) {
    if (selectedSide === side) {
        selectedSide = null;
        document.getElementById('filter-allies').classList.remove('active');
        document.getElementById('filter-axis').classList.remove('active');
    } else {
        selectedSide = side;
        document.getElementById('filter-allies').classList.toggle('active', side === 'Allies');
        document.getElementById('filter-axis').classList.toggle('active', side === 'Axis');
    }
    renderAdmin();
};

// Haetaan divisioonat tietokannasta
async function fetchAdminDivisions() {
    const { data, error } = await supabase
        .from('divisions')
        .select('*')
        .order('id', { ascending: true });

    if (error) {
        console.error("Virhe haettaessa dataa:", error);
    } else {
        adminDivisions = data;
        renderAdmin();
    }
}

// Piirretään hallintapaneelin näkymä
function renderAdmin() {
    const container = document.getElementById('main-content');
    if (!container) return;
    container.innerHTML = '';
    
    // Hae hakusana
    const searchTerm = document.getElementById('adminSearch')?.value.toLowerCase() || "";

    let currentSide = "";
    let sideDiv = null;

    adminDivisions.forEach((div) => {
        const info = getNationInfo(div.id);
        const cleanName = div.file_name.replace(/^\d+\.?/, '').replace('.png', '').replace(/_/g, ' ');

        // SUODATUSLOGIIKKA
        const matchesSide = !selectedSide || info.side === selectedSide;
        const matchesSearch = cleanName.toLowerCase().includes(searchTerm);

        if (matchesSide && matchesSearch) {
            if (info.side !== currentSide) {
                currentSide = info.side;
                sideDiv = document.createElement('div');
                sideDiv.className = currentSide === "Allies" ? "allies-section" : "axis-section";
                sideDiv.innerHTML = `<div class="side-header ${currentSide === 'Allies' ? 'allies-main' : 'axis-main'}">${currentSide === 'Allies' ? 'LIITTOUTUNEET' : 'AKSELIVALLAT'}</div>`;
                container.appendChild(sideDiv);
            }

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
            card.className = `card admin-card ${div.is_banned ? 'banned' : ''}`;
            card.innerHTML = `
                <img src="deckit/${div.file_name}" alt="${cleanName}">
                <div class="card-name">${cleanName}</div>
                <div class="admin-status">${div.is_banned ? '❌ PELATTU' : '✅ VAPAA'}</div>
            `;
            
            card.onclick = () => toggleBan(div.id, div.is_banned);
            grid.appendChild(card);
        }
    });
}

async function toggleBan(id, currentStatus) {
    // 1. Lähetetään päivitys tietokantaan
    const { error } = await supabase
        .from('divisions')
        .update({ is_banned: !currentStatus })
        .eq('id', id);

    if (error) {
        alert("Päivitys epäonnistui: " + error.message);
    } else {
        // 2. Päivitetään paikallinen data ilman sivun latausta
        const divIndex = adminDivisions.findIndex(d => d.id === id);
        if (divIndex !== -1) {
            adminDivisions[divIndex].is_banned = !currentStatus;
            renderAdmin(); // Piirretään hallintapaneeli uudelleen heti
        }
    }
}

async function resetBans() {
    if (confirm("Haluatko varmasti nollata KAIKKI divisioonat vapaiksi?")) {
        const { error } = await supabase
            .from('divisions')
            .update({ is_banned: false })
            .neq('id', 0);

        if (error) {
            alert("Nollaus epäonnistui: " + error.message);
        }
    }
}

async function logout() {
    await supabase.auth.signOut();
    window.location.href = 'index.html';
}

async function login() {
    const email = document.getElementById('email').value;
    const password = document.getElementById('pw').value;
    
    const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password,
    });

    if (error) {
        alert("Kirjautuminen epäonnistui: " + error.message);
    } else {
        location.reload(); 
    }
}

// Eksportoidaan funktiot globaaliin tilaan, jotta HTML-napit löytävät ne
window.login = login;
window.logout = logout;
window.resetBans = resetBans;

// Reaaliaikainen seuranta
supabase
  .channel('admin_changes')
  .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'divisions' }, () => {
    fetchAdminDivisions();
  })
  .subscribe();

// Tarkistetaan istunto heti, kun sivu latautuu
document.addEventListener('DOMContentLoaded', async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    const loginForm = document.getElementById('login-form');
    const adminControls = document.getElementById('admin-controls');
    const adminNav = document.getElementById('admin-nav');

    if (session) {
        if (loginForm) loginForm.style.display = 'none';
        if (adminControls) adminControls.style.display = 'block';
        if (adminNav) adminNav.style.display = 'flex';
        fetchAdminDivisions();
    } else {
        if (loginForm) loginForm.style.display = 'block';
        if (adminControls) adminControls.style.display = 'none';
        if (adminNav) adminNav.style.display = 'none';
    }
});