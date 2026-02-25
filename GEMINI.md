# Project: TV & Movie App

This project is a web application that allows users to browse and search for top-rated movies and TV series from 2026, and search for actors. It is built with Node.js, Express, and uses the The Movie Database (TMDB) API.

## Project Structure

- `server.js`: The main entry point for the application. It's an Express server that handles API requests and serves the frontend.
- `public/`: This directory contains the static frontend files:
    - `index.html`: The main HTML file.
    - `style.css`: The stylesheet.
    - `script.js`: The client-side JavaScript that fetches data from the API and renders it.
- `package.json`: Defines the project's dependencies and scripts.
- `.env`: This file is required to store the TMDB API key. It is not checked into version control.

## Getting Started

### Prerequisites

- Node.js and npm
- A TMDB API key

### Installation and Running

1.  **Clone the repository.**
2.  **Install dependencies:**
    ```bash
    cd tv-app
    npm install
    ```
3.  **Create a `.env` file** in the `tv-app` directory and add your TMDB API key:
    ```
    TMDB_API_KEY=your_api_key_here
    ```
4.  **Start the server:**
    ```bash
    npm start
    ```
The application will be available at http://localhost:3000.

## API Endpoints

The server provides the following API endpoints:

-   `GET /api/movies`: Returns a paginated list of top-rated movies from 2026.
-   `GET /api/series`: Returns a paginated list of top-rated TV series from 2026.
-   `GET /api/actors?search=<query>`: Searches for actors by name.
-   `GET /api/movie/:id/details`: Returns details for a specific movie, including the cast.
-   `GET /api/series/:id/details`: Returns details for a specific TV series, including the cast.
