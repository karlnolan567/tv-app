# Cinema Hub - TV & Movie App

Cinema Hub is a web application designed to help users explore and discover top-rated movies and TV series from 2026, and search for actors with detailed information. It is built with Node.js, Express, and leverages The Movie Database (TMDB) API for rich content.

## Features

*   **Browse Top-Rated Movies & TV Series:** Discover popular movies and TV shows from 2026 with infinite scrolling.
*   **Detailed Media Popups:** Hover over a movie or TV series card to see a quick summary and top cast.
*   **Enhanced Actor Search:**
    *   **Popular Actors on Load:** The actor search tab now displays a curated list of popular actors when first opened.
    *   **"Search As You Type":** Instantly find actors as you type their names, with results updating dynamically.
    *   **Actor Details Modal:** Click on any actor card to open a comprehensive modal featuring their biography, birthday, place of birth, and a visual filmography of their most known works.

## Project Structure

-   `server.js`: The main entry point for the backend application, handling API requests and serving static frontend files.
-   `public/`: Contains all static frontend assets:
    -   `index.html`: The main HTML page.
    -   `style.css`: Stylesheets for the application's look and feel, including responsive design and modal styles.
    -   `script.js`: Client-side JavaScript for fetching data, rendering content, handling user interactions (tabs, search, modals, infinite scroll), and managing the UI.
-   `package.json`: Defines project dependencies and scripts for both frontend and backend.
-   `.env`: Environment variables, primarily used for storing the TMDB API key (not committed to version control).

## Getting Started

### Prerequisites

Before you begin, ensure you have the following installed:

*   [Node.js](https://nodejs.org/en/) (LTS recommended) and `npm` (Node Package Manager)
*   A [TMDB API Key](https://www.themoviedb.org/documentation/api)

### Installation and Running

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/karlnolan567/tv-app.git
    cd tv-app
    ```
2.  **Install dependencies:**
    ```bash
    npm install
    ```
3.  **Create a `.env` file:**
    In the `tv-app` directory, create a file named `.env` and add your TMDB API key:
    ```
    TMDB_API_KEY=your_api_key_here
    ```
    (Replace `your_api_key_here` with your actual TMDB API key.)
4.  **Start the server:**
    ```bash
    npm start
    ```
    The application will be accessible in your web browser at `http://localhost:3000`.

## API Endpoints

The Node.js Express server provides the following API endpoints:

*   `GET /api/movies?page=<page_number>`: Returns a paginated list of top-rated movies from 2026.
*   `GET /api/series?page=<page_number>`: Returns a paginated list of top-rated TV series from 2026.
*   `GET /api/actors?search=<query>`: Searches for actors by name.
*   `GET /api/actors/popular`: Returns a list of currently popular actors.
*   `GET /api/actor/:id`: Returns detailed information for a specific actor, including biography and filmography.
*   `GET /api/movie/:id/details`: Returns details for a specific movie, including the top 5 cast members.
*   `GET /api/series/:id/details`: Returns details for a specific TV series, including the top 5 cast members.

## Future Enhancements

*   Implement client-side routing for deeper links to actor/movie/series details.
*   Add more sorting and filtering options for movies and series.
*   Allow infinite scrolling for actor search results.
*   Improve error handling and user feedback.