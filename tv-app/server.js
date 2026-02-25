require('dotenv').config();
const express = require('express');
const axios = require('axios');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.TMDB_API_KEY;

const tmdb = axios.create({
  baseURL: 'https://api.themoviedb.org/3',
  params: {
    api_key: API_KEY,
    language: 'en-US',
  },
});

// Serve static files from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// API endpoint for top-rated movies of 2026
app.get('/api/movies', async (req, res) => {
  const page = req.query.page || 1;
  try {
    const response = await tmdb.get('/discover/movie', {
      params: {
        sort_by: 'vote_average.desc',
        'primary_release_date.gte': '2025-01-01',
        'primary_release_date.lte': '2026-02-14',
        'vote_count.gte': 100,
        page: page,
      },
    });
    res.json(response.data); // Send full page data
  } catch (error) {
    console.error('Error fetching movies:', error);
    res.status(500).json({ message: 'Error fetching movies' });
  }
});

// API endpoint for top-rated TV series of 2026
app.get('/api/series', async (req, res) => {
  const page = req.query.page || 1;
  try {
    const response = await tmdb.get('/discover/tv', {
      params: {
        sort_by: 'vote_average.desc',
        'first_air_date.gte': '2025-01-01',
        'first_air_date.lte': '2026-02-14',
        'vote_count.gte': 50,
        page: page,
      },
    });
    res.json(response.data); // Send full page data
  } catch (error) {
    console.error('Error fetching series:', error);
    res.status(500).json({ message: 'Error fetching series' });
  }
});

// API endpoint for searching actors
app.get('/api/actors', async (req, res) => {
    const query = req.query.search;
    if (!query) {
        return res.status(400).json({ message: 'Search query is required' });
    }
    try {
        const response = await tmdb.get('/search/person', {
            params: {
                query: query,
                page: 1
            }
        });
        res.json(response.data.results);
    } catch (error) {
        console.error('Error searching for actors:', error);
        res.status(500).json({ message: 'Error searching for actors' });
    }
});

// API endpoint for popular actors
app.get('/api/actors/popular', async (req, res) => {
  try {
    const response = await tmdb.get('/person/popular', {
      params: {
        page: 1,
      },
    });
    res.json(response.data.results);
  } catch (error) {
    console.error('Error fetching popular actors:', error);
    res.status(500).json({ message: 'Error fetching popular actors' });
  }
});

// API endpoint for an actor's details
app.get('/api/actor/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const response = await tmdb.get(`/person/${id}`, {
            params: {
                append_to_response: 'combined_credits'
            }
        });
        res.json(response.data);
    } catch (error) {
        console.error(`Error fetching actor ${id} details:`, error);
        res.status(500).json({ message: 'Error fetching actor details' });
    }
});

// API endpoint for movie details (including cast)
app.get('/api/movie/:id/details', async (req, res) => {
    const { id } = req.params;
    try {
        const movieDetails = await tmdb.get(`/movie/${id}`);
        const movieCredits = await tmdb.get(`/movie/${id}/credits`);
        res.json({
            ...movieDetails.data,
            cast: movieCredits.data.cast.slice(0, 5).map(actor => actor.name) // Top 5 actors
        });
    } catch (error) {
        console.error(`Error fetching movie ${id} details:`, error);
        res.status(500).json({ message: 'Error fetching movie details' });
    }
});

// API endpoint for TV series details (including cast)
app.get('/api/series/:id/details', async (req, res) => {
    const { id } = req.params;
    try {
        const seriesDetails = await tmdb.get(`/tv/${id}`);
        const seriesCredits = await tmdb.get(`/tv/${id}/credits`);
        res.json({
            ...seriesDetails.data,
            cast: seriesCredits.data.cast.slice(0, 5).map(actor => actor.name) // Top 5 actors
        });
    } catch (error) {
        console.error(`Error fetching series ${id} details:`, error);
        res.status(500).json({ message: 'Error fetching series details' });
    }
});


app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
