// Configurações
const API_URL = 'https://pokeapi.co/api/v2';
const POKEMON_PER_PAGE = 20;

// Estado da aplicação
let currentPage = 1;
let allPokemon = [];
let filteredPokemon = [];
let currentFilter = '';

// Elementos do DOM
const pokemonGrid = document.getElementById('pokemonGrid');
const loadingSpinner = document.getElementById('loadingSpinner');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const typeFilter = document.getElementById('typeFilter');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const pageInfo = document.getElementById('pageInfo');
const modal = document.getElementById('pokemonModal');
const closeModal = document.querySelector('.close');

// Tradução de stats
const statTranslations = {
    'hp': 'HP',
    'attack': 'Ataque',
    'defense': 'Defesa',
    'special-attack': 'Atq. Especial',
    'special-defense': 'Def. Especial',
    'speed': 'Velocidade'
};

// Inicialização
async function init() {
    showLoading(true);
    await loadPokemonList();
    displayPokemon();
    showLoading(false);
    setupEventListeners();
}

// Event Listeners
function setupEventListeners() {
    searchBtn.addEventListener('click', handleSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSearch();
    });
    
    typeFilter.addEventListener('change', handleTypeFilter);
    prevBtn.addEventListener('click', () => changePage(-1));
    nextBtn.addEventListener('click', () => changePage(1));
    
    closeModal.addEventListener('click', () => {
        modal.style.display = 'none';
    });
    
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });
}

// Carregar lista de Pokémon
async function loadPokemonList() {
    try {
        // Carregar os primeiros 151 Pokémon (Geração 1)
        const response = await fetch(`${API_URL}/pokemon?limit=151`);
        const data = await response.json();
        
        // Buscar detalhes de cada Pokémon
        const pokemonPromises = data.results.map(async (pokemon) => {
            const pokemonData = await fetch(pokemon.url);
            return await pokemonData.json();
        });
        
        allPokemon = await Promise.all(pokemonPromises);
        filteredPokemon = [...allPokemon];
        
    } catch (error) {
        console.error('Erro ao carregar Pokémon:', error);
        pokemonGrid.innerHTML = '<p style="color: white; text-align: center;">Erro ao carregar Pokémon. Tente novamente.</p>';
    }
}

// Mostrar/esconder loading
function showLoading(show) {
    if (show) {
        loadingSpinner.classList.add('show');
        pokemonGrid.style.display = 'none';
    } else {
        loadingSpinner.classList.remove('show');
        pokemonGrid.style.display = 'grid';
    }
}

// Exibir Pokémon na grid
function displayPokemon() {
    pokemonGrid.innerHTML = '';
    
    const startIndex = (currentPage - 1) * POKEMON_PER_PAGE;
    const endIndex = startIndex + POKEMON_PER_PAGE;
    const pokemonToShow = filteredPokemon.slice(startIndex, endIndex);
    
    if (pokemonToShow.length === 0) {
        pokemonGrid.innerHTML = '<p style="color: white; text-align: center; grid-column: 1/-1;">Nenhum Pokémon encontrado.</p>';
        return;
    }
    
    pokemonToShow.forEach(pokemon => {
        const card = createPokemonCard(pokemon);
        pokemonGrid.appendChild(card);
    });
    
    updatePagination();
}

// Criar card de Pokémon
function createPokemonCard(pokemon) {
    const card = document.createElement('div');
    card.className = 'pokemon-card';
    
    const primaryType = pokemon.types[0].type.name;
    card.style.setProperty('--card-color', getTypeColor(primaryType));
    card.querySelector = card.querySelector || function() { return null; };
    
    const types = pokemon.types.map(typeInfo => 
        `<span class="type-badge type-${typeInfo.type.name}">${translateType(typeInfo.type.name)}</span>`
    ).join('');
    
    card.innerHTML = `
        <div class="pokemon-card-header">
            <span class="pokemon-id">#${String(pokemon.id).padStart(3, '0')}</span>
        </div>
        <img src="${pokemon.sprites.other['official-artwork'].front_default || pokemon.sprites.front_default}" 
             alt="${pokemon.name}" 
             class="pokemon-image"
             onerror="this.src='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}.png'">
        <h3 class="pokemon-name">${pokemon.name}</h3>
        <div class="pokemon-types">${types}</div>
    `;
    
    // Aplicar cor de fundo baseada no tipo
    const typeColor = getTypeColor(primaryType);
    card.style.background = `linear-gradient(135deg, ${typeColor}15 0%, white 50%)`;
    
    card.addEventListener('click', () => showPokemonDetails(pokemon));
    
    return card;
}

// Buscar Pokémon
async function handleSearch() {
    const searchTerm = searchInput.value.trim().toLowerCase();
    
    if (!searchTerm) {
        filteredPokemon = [...allPokemon];
        currentPage = 1;
        displayPokemon();
        return;
    }
    
    // Buscar por nome ou ID
    if (isNaN(searchTerm)) {
        // Busca por nome
        filteredPokemon = allPokemon.filter(pokemon => 
            pokemon.name.toLowerCase().includes(searchTerm)
        );
    } else {
        // Busca por ID
        filteredPokemon = allPokemon.filter(pokemon => 
            pokemon.id.toString() === searchTerm
        );
    }
    
    currentPage = 1;
    displayPokemon();
}

// Filtrar por tipo
function handleTypeFilter() {
    currentFilter = typeFilter.value;
    
    if (!currentFilter) {
        filteredPokemon = [...allPokemon];
    } else {
        filteredPokemon = allPokemon.filter(pokemon =>
            pokemon.types.some(typeInfo => typeInfo.type.name === currentFilter)
        );
    }
    
    currentPage = 1;
    displayPokemon();
}

// Mudar página
function changePage(direction) {
    const totalPages = Math.ceil(filteredPokemon.length / POKEMON_PER_PAGE);
    const newPage = currentPage + direction;
    
    if (newPage >= 1 && newPage <= totalPages) {
        currentPage = newPage;
        displayPokemon();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

// Atualizar paginação
function updatePagination() {
    const totalPages = Math.ceil(filteredPokemon.length / POKEMON_PER_PAGE);
    
    pageInfo.textContent = `Página ${currentPage} de ${totalPages}`;
    prevBtn.disabled = currentPage === 1;
    nextBtn.disabled = currentPage === totalPages || totalPages === 0;
}

// Mostrar detalhes do Pokémon
async function showPokemonDetails(pokemon) {
    const primaryType = pokemon.types[0].type.name;
    const typeColor = getTypeColor(primaryType);
    
    const types = pokemon.types.map(typeInfo => 
        `<span class="type-badge type-${typeInfo.type.name}">${translateType(typeInfo.type.name)}</span>`
    ).join('');
    
    const stats = pokemon.stats.map(stat => {
        const statName = statTranslations[stat.stat.name] || stat.stat.name;
        const percentage = (stat.base_stat / 255) * 100;
        
        return `
            <div class="stat-row">
                <span class="stat-name">${statName}</span>
                <span class="stat-value">${stat.base_stat}</span>
                <div class="stat-bar">
                    <div class="stat-bar-fill" style="width: ${percentage}%; background: ${typeColor};">
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    const abilities = pokemon.abilities.map(ability => ability.ability.name).join(', ');
    const weight = (pokemon.weight / 10).toFixed(1);
    const height = (pokemon.height / 10).toFixed(1);
    
    // Buscar descrição da espécie
    let description = 'Carregando descrição...';
    try {
        const speciesResponse = await fetch(pokemon.species.url);
        const speciesData = await speciesResponse.json();
        const flavorText = speciesData.flavor_text_entries.find(
            entry => entry.language.name === 'en'
        );
        if (flavorText) {
            description = flavorText.flavor_text.replace(/\f/g, ' ');
        }
    } catch (error) {
        description = 'Descrição não disponível.';
    }
    
    document.getElementById('modalBody').innerHTML = `
        <div class="modal-header" style="background: ${typeColor};">
            <h2 class="modal-pokemon-name">${pokemon.name}</h2>
            <p class="modal-pokemon-id">#${String(pokemon.id).padStart(3, '0')}</p>
            <div class="pokemon-types" style="margin-top: 15px;">${types}</div>
        </div>
        <div class="modal-body-content">
            <img src="${pokemon.sprites.other['official-artwork'].front_default || pokemon.sprites.front_default}" 
                 alt="${pokemon.name}" 
                 class="modal-pokemon-image">
            
            <p style="text-align: center; color: #757575; margin-top: 20px; font-style: italic;">
                ${description}
            </p>
            
            <div class="info-grid">
                <div class="info-item">
                    <div class="info-label">Altura</div>
                    <div class="info-value">${height} m</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Peso</div>
                    <div class="info-value">${weight} kg</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Habilidades</div>
                    <div class="info-value" style="font-size: 0.9rem;">${abilities}</div>
                </div>
            </div>
            
            <div class="stats-container">
                <h3>Estatísticas Base</h3>
                ${stats}
            </div>
        </div>
    `;
    
    modal.style.display = 'block';
}

// Utilitários
function getTypeColor(type) {
    const colors = {
        normal: '#A8A878',
        fire: '#F08030',
        water: '#6890F0',
        electric: '#F8D030',
        grass: '#78C850',
        ice: '#98D8D8',
        fighting: '#C03028',
        poison: '#A040A0',
        ground: '#E0C068',
        flying: '#A890F0',
        psychic: '#F85888',
        bug: '#A8B820',
        rock: '#B8A038',
        ghost: '#705898',
        dragon: '#7038F8',
        dark: '#705848',
        steel: '#B8B8D0',
        fairy: '#EE99AC'
    };
    return colors[type] || '#A8A878';
}

function translateType(type) {
    const translations = {
        normal: 'Normal',
        fire: 'Fogo',
        water: 'Água',
        electric: 'Elétrico',
        grass: 'Planta',
        ice: 'Gelo',
        fighting: 'Lutador',
        poison: 'Venenoso',
        ground: 'Terra',
        flying: 'Voador',
        psychic: 'Psíquico',
        bug: 'Inseto',
        rock: 'Pedra',
        ghost: 'Fantasma',
        dragon: 'Dragão',
        dark: 'Sombrio',
        steel: 'Aço',
        fairy: 'Fada'
    };
    return translations[type] || type;
}

// Iniciar aplicação
init();
