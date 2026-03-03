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

// HUOM: Lisää tämä lista vain kerran latausta varten, jos se puuttuu
const initialFileNames = [
    "1.2-y_Gv._Tankovy_korpus.png", "2.3-y_Gv._Tankovy_Korpus.png", "3.10-y_Gv._Tankovy_Korpus.png", "4.19-y_Tankovy_Korpus.png", "5.29-y_Tankovy_Korpus.png",
    "6.3-y Gv._Mechanizi._Korpus.png", "7.7-y_Mechanizi._Korpus.png", "8.Rezerv_43-y_Armii.png", "9.Podv._Gruppa_Tyurina.png", "10.Podv._Gruppa_Bezuglogo.png",
    "11.Podv._Gruppa_Vyborg.png", "12.Podv._Gruppa_Fedyunkina.png", "13.Morskaya_Gruppa_Bakhtina.png", "14.126-y_L._Gornostrelkovy_Korpus.png", "15.3-ya_Gv._VDD.png",
    "16.9-ya_Gvard._Kavalerii.png", "17.26-ya_Gv._Strelkovaya.png", "18.44-ya_Gv._Strelkovaya.png", "19.84-ya_Gv._Strelkovaya.png", "20.97-ya_Gv._Strelkovaya.png",
    "21.184-ya_Strelkovaya.png", "22.242-ya_Gornostrelkovaya.png", "23.358-ya_Strelkovaya.png", "24.7._Eesti_Laskurdiviis.png", "25.NOV.png",
    "26.3rd_Armored_Spearhead.png", "27.4th_Armored.png", "28.1st_Infantry_Big_Red_One.png", "29.2nd_Infantry_Indianhead.png", "30.101st_Airborne_Screaming_Eagles.png",
    "31.1st_Airborne_Task_Force.png", "32.Task_Force_45.png", "33.Task_Force_Butler.png", "34.1e_DFL.png", "35.2e_Blindee.png",
    "36.DBSAS.png", "37.Groupement_Dody.png", "38.Guards_Armoured.png", "39.7th_Armoured_Desert_Rats.png", "40.6th_Airborne.png",
    "41.8th_Indian_Infantry.png", "42.15th_Scottish_Infantry.png", "43.43rd_Wessex_Infantry.png", "44.1st_Special_Service_Brigade.png", "45.3rd_Canadian_Infantry.png",
    "46.4th_Canadian_Armoured.png", "47.2nd_New-Zealand.png", "48.6th_SA_Armoured.png", "49.1_Pancerna.png", "50.1_Piechoty_Tadeusza_Kosciuszki.png",
    "51.Armia_Krajowa.png", "52.Corpo_Italiano_di_Liberazione.png", "53.CIABG.png", "54.1._Ceskoslovensky_Armadni_Sbor.png", "55.SNP.png",
    "56.Div._8_Cav._Purtata.png", "57.9_Infanterie.png", "58.Corpul_VI_Teritorial.png", "59.Brorirana_Brigada.png", 
    "60.2._Panzer.png", "61.5._Panzer.png", "62.9._Panzer.png", "63.16._Panzer.png", "64.20._Panzer.png", "65.21._Panzer.png",
    "66.26._Panzer.png", "67.116._Panzer.png", "68.Panzer_Lehr.png", "69.Fallschirm-Panzer_Hermann__Goering.png", "70.1._SS-Panzer_LSSAH.png",
    "71.5._SS-Panzer_Wiking.png", "72.12._SS-Panzer_Hitlerjugend.png", "73.Panzerdivision_Tatra.png", "74.Panzerverband_Strachwitz.png", "75.11._SS-Fr.-Panzergrenadier_Nordland.png",
    "76.17._SS-Panzergrenadier_Gotz_von_B.png", "77.18._SS-Fr.-Panzgrenadier_Horst_Wessel.png", "78.20._Panzergrenadier.png", "79.25._Panzergrenadier.png", "80.Panzergrenadier_Grossdeutschland.png",
    "81.Grupe_Harteneck.png", "82.Sperrverband_Kessel.png", "83.Kampfgruppe_von_Tettau.png", "84.Kampfgruppe_Walther.png", "85.1._Fallschirmjager.png",
    "86.3._Fallschirmjager.png", "87.4._Fallschirmjager.png", "88.1._Skijager.png", "89.5._Gebirgsjager.png", "90.16._Luftwaffe.png",
    "91.28._Jager.png", "92.52._Sicherungs_z.b.V.png", "93.78._Sturm.png", "94.91._Luftlande.png", "95.14._Infanterie.png",
    "96.122._Infanterie.png", "97.208._Infanterie.png", "98.352._Infanterie.png", "99.715._Infanterie.png", "100.716._Infanterie.png",
    "101.Koruck_559.png", "102.Unternehmen_Rosselsprung.png", "103.Verteidigungsbereich_Toulon.png", "104.Festung_Dunkirchen.png", "105.Festung-Gross-Paris.png",
    "106.1._Pancelos.png", "107.2._Pancelos.png", "108.1._Lovas.png", "109.12._Tartalek.png", "110.13._Gyaloghadosztaly.png",
    "111.25._Gyaloghadosztaly.png", "112.Panssaridivisioona.png", "113.17._Divisioona.png", "114.Ryhma_Raappana.png", "115.1_Blindata_Romania_Mare.png",
    "116.4_Munte.png", "117.5_Cavalerie_motorizata.png", "118.4a_Alpina_Monterosa.png"
];

async function uploadInitialData() {
    const dataToUpload = initialFileNames.map((name, index) => ({
        id: index + 1,
        file_name: name,
        is_banned: false
    }));

    const { error } = await supabase.from('divisions').insert(dataToUpload);
    if (error) {
        console.error("Lataus epäonnistui:", error.message);
    } else {
        console.log("118 divisioonaa ladattu onnistuneesti!");
    }
}
  

// Alustus: haetaan divisioonat tietokannasta heti alussa
initNationFilters();
fetchDivisions();