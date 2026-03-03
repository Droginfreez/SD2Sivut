const supabaseUrl = 'https://sezekwwoeyggqnaxpewq.supabase.co';
const supabaseKey = 'sb_publishable_iFIyJFawL7_1NtFFxrSjUA_f-o5_oPT';
const supabase = supabase.createClient(supabaseUrl, supabaseKey);

// Globaali muuttuja divisioonille, jotta renderöinti tietää mitä piirtää
let divisionsData = [];
let selectedNations = [];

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

// 1. HAETAAN DATA TIETOKANNASTA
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

function initNationFilters() {
    const filterContainer = document.getElementById('nationFilters');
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

function clearNationFilters() {
    selectedNations = [];
    document.querySelectorAll('.nation-chip').forEach(c => c.classList.remove('active'));
    render();
}

// 2. MUOKATTU RENDER-FUNKTIO (Käyttää divisionsDataa)
function render() {
    const container = document.getElementById('main-content');
    container.innerHTML = '';
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();

    let currentSide = "";
    let sideDiv = null;

    divisionsData.forEach((div) => {
        const info = getNationInfo(div.id);
        const fileName = div.file_name;
        const isBanned = div.is_banned;
        let cleanName = fileName.replace(/^\d+\.?/, '').replace('.png', '').replace(/_/g, ' ');

        const matchesSearch = cleanName.toLowerCase().includes(searchTerm);
        const matchesNation = selectedNations.length === 0 || selectedNations.includes(info.name);

        if (matchesSearch && matchesNation) {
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
            card.className = `card ${isBanned ? 'banned' : ''}`;
            card.innerHTML = `<img src="deckit/${fileName}" alt="${cleanName}"><div class="card-name">${cleanName}</div>`;
            
            // Etusivulla klikkaus ei tee mitään tai voit laittaa sen avaamaan esim. lisätietoja
            grid.appendChild(card);
        }
    });
}

function updateFilters() { render(); }

// 3. ADMIN-KIRJAUTUMINEN
function showLogin() {
    document.getElementById('loginModal').style.display = 'block';
}

function hideLogin() {
    document.getElementById('loginModal').style.display = 'none';
}

async function handleLogin() {
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const errorMsg = document.getElementById('loginError');

    const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password,
    });

    if (error) {
        errorMsg.innerText = "Virhe: " + error.message;
        errorMsg.style.display = 'block';
    } else {
        window.location.href = 'admin.html';
    }
}

// 4. REAALIAIKAISET TILAUKSET
supabase
  .channel('public:divisions')
  .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'divisions' }, payload => {
    console.log('Muutos havaittu!', payload);
    fetchDivisions(); // Hakee uuden datan heti kun joku tekee muutoksen
  })
  .subscribe();

  
  async function uploadInitialData() {
    // Luodaan objekti-lista tiedostonimistä
    const dataToUpload = fileNames.map((name, index) => ({
        id: index + 1,
        file_name: name,
        is_banned: false
    }));

    console.log("Yritetään ladata...", dataToUpload);

    const { data, error } = await supabase
        .from('divisions')
        .insert(dataToUpload);

    if (error) {
        console.error("Virhe ladattaessa:", error.message);
        alert("Virhe: " + error.message);
    } else {
        console.log("Kaikki 118 divisioonaa ladattu onnistuneesti!");
        alert("Valmista tuli! 118 divisioonaa on nyt tietokannassa.");
    }
}

// Alustus: haetaan divisioonat tietokannasta heti alussa
initNationFilters();
fetchDivisions();