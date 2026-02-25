document.addEventListener('DOMContentLoaded', () => {

    // --- DOM Elements ---
    const tabs = document.querySelectorAll('.tab-link');
    const contents = document.querySelectorAll('.tab-content');
    const moviesContent = document.querySelector('[data-tab-content="movies"]');
    const seriesContent = document.querySelector('[data-tab-content="series"]');
    const actorsContent = document.querySelector('[data-tab-content="actors"]');
    const actorResults = document.getElementById('actor-results');
    const actorSearchInput = document.getElementById('actor-search-input');
    const spinner = document.getElementById('loading-spinner');

    // --- Spinner Control ---
    function showSpinner() { spinner.style.display = 'flex'; }
    function hideSpinner() { spinner.style.display = 'none'; }

    // --- Constants and State ---
    const API_BASE_URL = window.location.origin;
    const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w500';
    let popupTimeout;
    let currentPopup = null;
    let movieState = { page: 1, isLoading: false, totalPages: Infinity, observer: null };
    let seriesState = { page: 1, isLoading: false, totalPages: Infinity, observer: null };
    let actorState = { popular: [], search: [], currentQuery: '' }; // To store actor data
    const detailsCache = new Map(); // Cache for movie/series/actor details

    // --- Utility ---
    const debounce = (func, delay) => {
        let timeoutId;
        return (...args) => {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => {
                func.apply(this, args);
            }, delay);
        };
    };

    // --- Tab Handling ---
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabId = tab.dataset.tab;

            tabs.forEach(t => t.classList.remove('active'));
            contents.forEach(c => c.classList.remove('active'));

            tab.classList.add('active');
            const activeContent = document.querySelector(`[data-tab-content="${tabId}"]`);
            activeContent.classList.add('active');

            if (tabId === 'movies') activateMediaTab('movie', movieState, moviesContent);
            else if (tabId === 'series') activateMediaTab('tv', seriesState, seriesContent);
            else if (tabId === 'actors') activateActorTab();
        });
    });

    function activateMediaTab(type, state, element) {
        if (element.children.length === 0 || (element.querySelector('.grid') && element.querySelector('.grid').children.length === 0)) {
            fetchMedia(type, state, element);
        } else {
            const loader = element.querySelector('.loader');
            if (loader) setupIntersectionObserver(loader, type, state, element);
        }
    }

    function activateActorTab() {
        if (actorSearchInput.value.trim() === '') {
             if (actorState.popular.length === 0) {
                fetchPopularActors();
            } else {
                renderActors(actorState.popular, actorResults, 'popular');
            }
        } else {
            // If there's a query, show the existing search results
            renderActors(actorState.search, actorResults, 'search');
        }
    }

    // --- Data Fetching and Rendering ---

    async function fetchMedia(type, state, element) {
        if (state.isLoading || state.page > state.totalPages) return;
        state.isLoading = true;
        const isInitialLoad = state.page === 1;
        if (isInitialLoad) showSpinner();

        const loader = element.querySelector('.loader');
        if (loader) loader.innerHTML = '<p>Loading more...</p>';

        try {
            const fetchPromise = fetch(`${API_BASE_URL}/api/${type === 'movie' ? 'movies' : 'series'}?page=${state.page}`);
            const [response] = await Promise.all([fetchPromise, new Promise(res => setTimeout(res, 300))]);
            const data = await response.json();
            state.totalPages = data.total_pages;
            renderMedia(data.results, element, type, isInitialLoad);
            state.page++;
        } catch (error) {
            console.error(`Error fetching ${type}:`, error);
        } finally {
            state.isLoading = false;
            if (isInitialLoad) hideSpinner();
            if (loader && state.page > state.totalPages) loader.innerHTML = '<p>No more items to load.</p>';
        }
    }

    function renderMedia(items, element, type, isFirstPage) {
        let grid = element.querySelector('.grid');
        let loader = element.querySelector('.loader');

        if (isFirstPage) {
            element.innerHTML = ''; 
            grid = document.createElement('div');
            grid.className = 'grid';
            element.appendChild(grid);
            loader = document.createElement('div');
            loader.className = 'loader';
            element.appendChild(loader);
        }
        
        items.forEach(item => {
            const card = document.createElement('div');
            card.className = 'card';
            card.dataset.id = item.id;
            card.dataset.type = type;
            card.innerHTML = `
                <img src="${item.poster_path ? IMAGE_BASE_URL + item.poster_path : 'https://via.placeholder.com/500x750.png?text=No+Image'}" alt="${item.title || item.name}">
                <div class="card-content">
                    <h3 class="card-title">${item.title || item.name}</h3>
                    <p class="card-rating">Rating: ${item.vote_average ? item.vote_average.toFixed(1) : 'N/A'}</p>
                </div>`;
            card.addEventListener('mouseenter', handleCardMouseEnter);
            card.addEventListener('mouseleave', handleCardMouseLeave);
            grid.appendChild(card);
        });

        setupIntersectionObserver(loader, type, (type === 'movie' ? movieState : seriesState), element);
    }
    
    async function fetchPopularActors() {
        showSpinner();
        try {
            const response = await fetch(`${API_BASE_URL}/api/actors/popular`);
            const actors = await response.json();
            actorState.popular = actors;
            renderActors(actors, actorResults, 'popular');
        } catch (error) {
            actorResults.innerHTML = '<p class="loading">Error fetching popular actors.</p>';
            console.error('Error fetching popular actors:', error);
        } finally {
            hideSpinner();
        }
    }

    async function searchActors(query) {
        if (actorState.currentQuery === query) return;
        actorState.currentQuery = query;

        if (!query) {
            renderActors(actorState.popular, actorResults, 'popular');
            return;
        }

        showSpinner();
        try {
            const fetchPromise = fetch(`${API_BASE_URL}/api/actors?search=${encodeURIComponent(query)}`);
            const [response] = await Promise.all([fetchPromise, new Promise(res => setTimeout(res, 300))]);
            const actors = await response.json();
            actorState.search = actors;
            renderActors(actors, actorResults, 'search');
        } catch (error) {
            actorResults.innerHTML = '<p class="loading">Error searching for actors.</p>';
            console.error('Error searching actors:', error);
        } finally {
            hideSpinner();
        }
    }
    
    function renderActors(actors, element, type) {
        const grid = element.querySelector('.grid');
        const title = type === 'popular' ? 'Popular Actors' : 'Search Results';

        if (!actors || actors.length === 0) {
            element.innerHTML = `<h2 class="grid-title">${title}</h2><p class="loading">No actors found.</p>`;
            return;
        }

        element.innerHTML = `<h2 class="grid-title">${title}</h2><div class="grid"></div>`;
        const newGrid = element.querySelector('.grid');

        actors.forEach(actor => {
            if (actor.profile_path) {
                const card = document.createElement('div');
                card.className = 'actor-card';
                card.dataset.actorId = actor.id;

                const knownForTitles = (actor.known_for || [])
                    .filter(item => item.media_type === 'movie' || item.media_type === 'tv')
                    .map(item => item.title || item.name).slice(0, 3).join(', ');

                card.innerHTML = `
                    <img src="${IMAGE_BASE_URL + actor.profile_path}" alt="${actor.name}">
                    <h3 class="actor-name">${actor.name}</h3>
                    <p class="known-for">Known for: ${knownForTitles || 'N/A'}</p>`;
                newGrid.appendChild(card);
            }
        });
    }

    // --- Infinite Scroll ---
    function setupIntersectionObserver(loaderElement, type, state, container) {
        if (state.observer) state.observer.disconnect();
        state.observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting && !state.isLoading && state.page <= state.totalPages) {
                fetchMedia(type, state, container);
            }
        }, { root: null, rootMargin: '200px', threshold: 0.1 });
        state.observer.observe(loaderElement);
    }
    
    // --- Popup Logic for Movies/Series ---
    async function handleCardMouseEnter(event) {
        clearTimeout(popupTimeout);
        const card = event.currentTarget;
        const mouseEvent = event;

        popupTimeout = setTimeout(async () => {
            card.classList.add('is-loading-details');
            try {
                const id = card.dataset.id;
                const type = card.dataset.type;
                const apiEndpointType = type === 'tv' ? 'series' : type;
                const cacheKey = `${type}-${id}`;
                let details;
                if (detailsCache.has(cacheKey)) {
                    details = detailsCache.get(cacheKey);
                } else {
                    const response = await fetch(`${API_BASE_URL}/api/${apiEndpointType}/${id}/details`);
                    details = await response.json();
                    detailsCache.set(cacheKey, details);
                }
                showPopup(details, card, mouseEvent);
            } catch (error) {
                console.error(`Error fetching details:`, error);
            } finally {
                card.classList.remove('is-loading-details');
            }
        }, 300);
    }

    function handleCardMouseLeave() {
        clearTimeout(popupTimeout);
        if (currentPopup) {
            currentPopup.remove();
            currentPopup = null;
        }
    }

    function showPopup(details, targetCard, mouseEvent) {
        if (currentPopup) currentPopup.remove();
        const popup = document.createElement('div');
        popup.className = 'popup';
        popup.innerHTML = `
            <h3 class="popup-title">${details.title || details.name}</h3>
            <p class="popup-summary">${details.overview ? details.overview.slice(0, 280) + '...' : 'No summary available.'}</p>
            <p class="popup-actors"><strong>Actors:</strong> ${(details.cast || []).join(', ') || 'N/A'}</p>
            <p class="popup-rating">Worth Watching: ${details.vote_average ? details.vote_average.toFixed(1) : 'N/A'}/10</p>`;
        document.body.appendChild(popup);
        currentPopup = popup;
        // Position popup logic... (simplified for brevity)
        const cardRect = targetCard.getBoundingClientRect();
        popup.style.left = `${cardRect.left + (cardRect.width / 2)}px`;
        popup.style.top = `${mouseEvent.clientY + window.scrollY - (popup.offsetHeight / 2)}px`;
        popup.style.transform = 'translateX(-50%)';
        requestAnimationFrame(() => popup.classList.add('active'));
    }

    // --- Actor Modal Logic ---
    async function handleActorCardClick(event) {
        const card = event.target.closest('.actor-card');
        if (!card) return;

        const actorId = card.dataset.actorId;
        showSpinner();
        try {
            const cacheKey = `actor-${actorId}`;
            let details;
            if (detailsCache.has(cacheKey)) {
                details = detailsCache.get(cacheKey);
            } else {
                const response = await fetch(`${API_BASE_URL}/api/actor/${actorId}`);
                details = await response.json();
                detailsCache.set(cacheKey, details);
            }
            createActorModal(details);
        } catch (error) {
            console.error('Error fetching actor details:', error);
        } finally {
            hideSpinner();
        }
    }

    function createActorModal(details) {
        const modalBackdrop = document.createElement('div');
        modalBackdrop.className = 'modal-backdrop';

        const filmography = (details.combined_credits?.cast || [])
            .filter(c => c.poster_path)
            .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
            .slice(0, 10)
            .map(item => `
                <div class="film-item">
                    <img src="${IMAGE_BASE_URL + item.poster_path}" alt="${item.title || item.name}">
                    <p>${item.title || item.name}</p>
                </div>
            `).join('');

        modalBackdrop.innerHTML = `
            <div class="modal-content">
                <button class="modal-close-button">&times;</button>
                <div class="modal-header">
                    <img src="${details.profile_path ? IMAGE_BASE_URL + details.profile_path : 'https://via.placeholder.com/150x225.png?text=No+Image'}" alt="${details.name}">
                    <div class="modal-header-text">
                        <h2>${details.name}</h2>
                        <p><strong>Birthday:</strong> ${details.birthday || 'N/A'}</p>
                        <p><strong>Place of Birth:</strong> ${details.place_of_birth || 'N/A'}</p>
                    </div>
                </div>
                <div class="modal-body">
                    <p class="bio">${details.biography ? details.biography.slice(0, 800) + '...' : 'No biography available.'}</p>
                    <div class="filmography">
                        <h3>Known For</h3>
                        <div class="filmography-grid">
                            ${filmography}
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modalBackdrop);
        
        const closeModal = () => modalBackdrop.remove();
        modalBackdrop.addEventListener('click', (e) => {
            if (e.target === modalBackdrop) closeModal();
        });
        modalBackdrop.querySelector('.modal-close-button').addEventListener('click', closeModal);

        requestAnimationFrame(() => modalBackdrop.classList.add('active'));
    }

    // --- Event Listeners & Initial Load ---
    const debouncedSearch = debounce(searchActors, 300);
    actorSearchInput.addEventListener('input', (event) => {
        debouncedSearch(event.target.value.trim());
    });
    
    actorsContent.addEventListener('click', handleActorCardClick);

    // Initial Load - activate the first tab
    document.querySelector('.tab-link[data-tab="movies"]').click();
});