document.addEventListener('DOMContentLoaded', () => {

    // --- DOM Elements ---
    const tabs = document.querySelectorAll('.tab-link');
    const contents = document.querySelectorAll('.tab-content');
    const moviesContent = document.querySelector('[data-tab-content="movies"]');
    const seriesContent = document.querySelector('[data-tab-content="series"]');
    const actorResults = document.getElementById('actor-results');
    const actorSearchButton = document.getElementById('actor-search-button');
    const actorSearchInput = document.getElementById('actor-search-input');

    // --- Constants and State ---
    const API_BASE_URL = window.location.origin;
    const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w500';
    let popupTimeout;
    let currentPopup = null;
    let movieState = { page: 1, isLoading: false, totalPages: Infinity, observer: null };
    let seriesState = { page: 1, isLoading: false, totalPages: Infinity, observer: null };
    const detailsCache = new Map(); // Cache for movie/series details

    // --- Tab Handling ---
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabId = tab.dataset.tab;

            tabs.forEach(t => t.classList.remove('active'));
            contents.forEach(c => c.classList.remove('active'));

            tab.classList.add('active');
            const activeContent = document.querySelector(`[data-tab-content="${tabId}"]`);
            activeContent.classList.add('active');

            // Handle media tabs (movies and series)
            if (tabId === 'movies') {
                activateMediaTab('movie', movieState, moviesContent);
            } else if (tabId === 'series') {
                activateMediaTab('tv', seriesState, seriesContent);
            }
            // Actor search tab doesn't need this specific handling
        });
    });

    // New helper function to activate/re-activate media tab content
    function activateMediaTab(type, state, element) {

        // If content is not yet loaded, fetch it
        if (element.children.length === 0 || (element.querySelector('.grid') && element.querySelector('.grid').children.length === 0)) {
            fetchMedia(type, state, element);
        } else {
            // If content is already loaded, ensure hover effects and observer are active
            const grid = element.querySelector('.grid');
            const loader = element.querySelector('.loader');
            if (grid) {
                addCardHoverEffects(grid);
            }
            if (loader) {
                // Ensure the observer is set up for the current loader
                setupIntersectionObserver(loader, type, state, element);
            }
        }
    }

    // --- Data Fetching and Rendering ---

    async function fetchMedia(type, state, element) {
        if (state.isLoading || state.page > state.totalPages) return;
        
        state.isLoading = true;
        
        const loader = element.querySelector('.loader');
        if (loader) loader.innerHTML = '<p>Loading more...</p>';

        try {
            const response = await fetch(`${API_BASE_URL}/api/${type === 'movie' ? 'movies' : 'series'}?page=${state.page}`);
            const data = await response.json();
            
            state.totalPages = data.total_pages;
            
            renderMedia(data.results, element, type, state.page === 1);
            state.page++;
        } catch (error) {
            if (state.page === 1) { // Only show error for initial load
                element.innerHTML = `<p class="loading">Error loading ${type === 'movie' ? 'movies' : 'series'}.</p>`;
            } else {
                 if (loader) loader.innerHTML = '<p>Failed to load more items.</p>';
            }
            console.error(`Error fetching ${type}:`, error);
        } finally {
            state.isLoading = false;
            if (loader && state.page > state.totalPages) { // No more pages
                loader.innerHTML = '<p>No more items to load.</p>';
            }
        }
    }

    function renderMedia(items, element, type, isFirstPage) {
        let grid = element.querySelector('.grid');
        let loader = element.querySelector('.loader');

        if (isFirstPage) {
            if (!items || items.length === 0) {
                element.innerHTML = '<p class="loading">No results found for 2026 yet.</p>';
                return;
            }
            // Clear existing content if it's the first page load for this tab
            element.innerHTML = ''; 
            grid = document.createElement('div');
            grid.className = 'grid';
            element.appendChild(grid);

            loader = document.createElement('div');
            loader.className = 'loader';
            element.appendChild(loader);
        } else {
            if (!grid) {
                // This case should ideally not happen if isFirstPage logic is robust, but for safety:
                console.error("Grid element not found for subsequent page rendering.");
                return;
            }
            if (!loader) {
                // If loader somehow disappeared, re-create it and append
                loader = document.createElement('div');
                loader.className = 'loader';
                element.appendChild(loader);
            }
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
                </div>
            `;
            grid.appendChild(card);
        });

        addCardHoverEffects(grid);
        // Ensure the observer is set up for the current loader, even on subsequent renders
        setupIntersectionObserver(loader, type, (type === 'movie' ? movieState : seriesState), element);
    }

    async function searchActors() {
        const query = actorSearchInput.value.trim();
        if (!query) {
            actorResults.innerHTML = '<p class="loading">Please enter an actor\'s name to search.</p>';
            return;
        }

        actorResults.innerHTML = '<p class="loading">Searching...</p>'; // Show loading
        try {
            const response = await fetch(`${API_BASE_URL}/api/actors?search=${encodeURIComponent(query)}`);
            const actors = await response.json();
            renderActors(actors, actorResults);
        } catch (error) {
            actorResults.innerHTML = '<p class="loading">Error searching for actors.</p>';
            console.error('Error searching actors:', error);
        }
    }
    
    function renderActors(actors, element) {
         if (!actors || actors.length === 0) {
            element.innerHTML = '<p class="loading">No actors found for that search.</p>';
            return;
        }

        element.innerHTML = '<div class="grid"></div>';
        const grid = element.querySelector('.grid');

        actors.forEach(actor => {
            if (actor.profile_path) {
                const card = document.createElement('div');
                card.className = 'actor-card';

                const knownForTitles = (actor.known_for || [])
                    .filter(item => item.media_type === 'movie' || item.media_type === 'tv')
                    .map(item => item.title || item.name)
                    .slice(0, 3)
                    .join(', ');

                card.innerHTML = `
                    <img src="${actor.profile_path ? IMAGE_BASE_URL + actor.profile_path : 'https://via.placeholder.com/100x100.png?text=No+Image'}" alt="${actor.name}">
                    <h3 class="actor-name">${actor.name}</h3>
                    <p class="known-for">Known for: ${knownForTitles || 'N/A'}</p>
                `;
                grid.appendChild(card);
            }
        });
    }

    // --- Infinite Scroll ---
    // A single observer instance can be used for multiple targets.
    function setupIntersectionObserver(loaderElement, type, state, container) {
        // Disconnect previous observer for this state if it exists
        if (state.observer) {
            state.observer.disconnect();
        }

        const options = {
            root: null, // relative to the viewport
            rootMargin: '200px', // Trigger when loader is 200px from viewport
            threshold: 0.1
        };

        const observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting && !state.isLoading && state.page <= state.totalPages) {
                fetchMedia(type, state, container);
            }
        }, options);


        observer.observe(loaderElement);
        state.observer = observer; // Store the observer in the state
    }
    
    // --- Popup Logic ---
    function addCardHoverEffects(gridElement) {
        gridElement.querySelectorAll('.card').forEach(card => {
            card.addEventListener('mouseenter', handleCardMouseEnter);
            card.addEventListener('mouseleave', handleCardMouseLeave);
        });
    }

    async function handleCardMouseEnter(event) {
        clearTimeout(popupTimeout);
        const card = event.currentTarget;
        const mouseEvent = event; // Capture the mouse event

        popupTimeout = setTimeout(async () => {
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
                    detailsCache.set(cacheKey, details); // Store in cache
                }
                showPopup(details, card, mouseEvent); // Pass mouseEvent
            } catch (error) {
                console.error(`Error fetching details:`, error);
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

    function showPopup(details, targetCard, mouseEvent) { // Accept mouseEvent
        if (currentPopup) currentPopup.remove();

        const popup = document.createElement('div');
        popup.className = 'popup';
        popup.innerHTML = `
            <h3 class="popup-title">${details.title || details.name}</h3>
            <p class="popup-summary">${details.overview ? details.overview.slice(0, 280) + '...' : 'No summary available.'}</p>
            <p class="popup-actors"><strong>Actors:</strong> ${(details.cast || []).join(', ') || 'N/A'}</p>
            <p class="popup-rating">Worth Watching: ${details.vote_average ? details.vote_average.toFixed(1) : 'N/A'}/10</p>
        `;

        document.body.appendChild(popup);
        currentPopup = popup;

        const cardRect = targetCard.getBoundingClientRect();
        
        // Position relative to mouse Y, but constrained by card's vertical position
        let popupY = mouseEvent.clientY + window.scrollY - (popup.offsetHeight / 2);

        // Ensure popup doesn't go above the top of the card or below the bottom of the card
        if (popupY < cardRect.top + window.scrollY) {
            popupY = cardRect.top + window.scrollY + 5; // Small offset from card top
        }
        if (popupY + popup.offsetHeight > cardRect.bottom + window.scrollY) {
            popupY = cardRect.bottom + window.scrollY - popup.offsetHeight - 5; // Small offset from card bottom
        }

        // Global viewport bounds check
        if (popupY < window.scrollY + 10) {
            popupY = window.scrollY + 10;
        }
        if (popupY + popup.offsetHeight > window.scrollY + window.innerHeight - 10) {
            popupY = window.scrollY + window.innerHeight - popup.offsetHeight - 10;
        }

        // Horizontal positioning relative to card (centered for now)
        let popupX = cardRect.left + (cardRect.width / 2);

        // Horizontal viewport bounds check
        if (popupX - (popup.offsetWidth / 2) < 0) {
            popupX = (popup.offsetWidth / 2) + 10;
        }
        if (popupX + (popup.offsetWidth / 2) > window.innerWidth) {
            popupX = window.innerWidth - (popup.offsetWidth / 2) - 10;
        }
        
        popup.style.left = `${popupX}px`;
        popup.style.top = `${popupY}px`;
        popup.style.transform = 'translateX(-50%)';

        requestAnimationFrame(() => popup.classList.add('active'));
    }

    // --- Event Listeners & Initial Load ---
    actorSearchButton.addEventListener('click', searchActors);
    actorSearchInput.addEventListener('keyup', (event) => {
        if (event.key === 'Enter') searchActors();
    });

    // Initial Load - activate the first tab by simulating a click
    document.querySelector('.tab-link[data-tab="movies"]').click();
});