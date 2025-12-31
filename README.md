# BeyondChats Article Manager

A full-stack web application that scrapes, stores, and enhances articles using AI. The system fetches articles from BeyondChats blogs, stores them in a database, and allows users to enhance articles with AI-powered content improvement using Google Search and Gemini AI.

## Live Demo

**Frontend:** [Add your deployed frontend URL here]

## Architecture Overview

![Architecture Diagram](./architecture_diagram.webp)

### System Components

- **Frontend**: React application built with Vite, providing a responsive UI to browse and manage articles
- **Backend API**: Express.js REST API server handling CRUD operations and article enhancement
- **Database**: Supabase PostgreSQL database for persistent article storage
- **Enhancement Service**: AI-powered content enhancement using Google Search (via ZenRows) and Gemini AI
- **Web Scraper**: Automated tool to fetch initial articles from BeyondChats blogs

### Data Flow

1. **Article Collection**: Web scraper fetches articles from BeyondChats blogs and stores them in Supabase
2. **Article Display**: Frontend fetches articles from backend API and displays them in a card grid
3. **Article Enhancement**: User clicks enhance button → Backend searches Google for references → Scrapes reference content → Gemini AI enhances the article → New enhanced version is created
4. **Reference Citations**: Enhanced articles include citations to source materials

## Features

- Browse original articles scraped from BeyondChats blogs
- Filter articles by status (All, Original, Enhanced)
- View detailed article content with metadata
- Enhance articles with AI using reference materials from Google Search
- View citations and references for enhanced articles
- Responsive, modern UI with gradient design

## Tech Stack

### Frontend
- React 19
- React Router for navigation
- Axios for HTTP requests
- Vite for fast development and building

### Backend
- Node.js with Express
- Supabase for PostgreSQL database
- Google Generative AI (Gemini)
- ZenRows for web scraping
- Cheerio for HTML parsing
- CORS enabled

### APIs & Services
- Supabase Database
- Google Gemini AI API
- ZenRows Scraping API

## Local Setup Instructions

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Supabase account
- Google Gemini API key
- ZenRows API key

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd beyondchats
```

### 2. Database Setup

1. Create a Supabase project at [supabase.com](https://supabase.com)
2. Run the schema in Supabase SQL Editor:

```sql
CREATE TABLE articles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    url TEXT,
    author TEXT,
    published_date TIMESTAMP,
    is_enhanced BOOLEAN DEFAULT FALSE,
    original_id UUID REFERENCES articles(id),
    citations JSONB,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_articles_is_enhanced ON articles(is_enhanced);
CREATE INDEX idx_articles_original_id ON articles(original_id);
```

### 3. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create .env file
cat > .env << EOF
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_anon_key
GEMINI_API_KEY=your_gemini_api_key
ZENROWS_API_KEY=your_zenrows_api_key
PORT=3000
EOF

# Run the scraper to populate initial data
node scraper.js

# Start the backend server
node server.js
```

The backend server will run on `http://localhost:3000`

### 4. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Create .env file (optional, defaults to localhost:3000)
cat > .env << EOF
VITE_API_URL=http://localhost:3000
EOF

# Start the development server
npm run dev
```

The frontend will run on `http://localhost:5173`

### 5. Verify Installation

1. Open browser to `http://localhost:5173`
2. You should see articles loaded from the database
3. Click on any article to view details
4. Click "Enhance Article with AI" to test the enhancement feature

## Environment Variables

### Backend (.env)

| Variable | Description | Required |
|----------|-------------|----------|
| `SUPABASE_URL` | Your Supabase project URL | Yes |
| `SUPABASE_KEY` | Your Supabase anonymous key | Yes |
| `GEMINI_API_KEY` | Google Gemini API key | Yes |
| `ZENROWS_API_KEY` | ZenRows API key for scraping | Yes |
| `PORT` | Backend server port | No (default: 3000) |

### Frontend (.env)

| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_API_URL` | Backend API URL | No (default: http://localhost:3000) |

## API Endpoints

### Articles

- `GET /api/articles` - Get all articles
- `GET /api/articles/:id` - Get single article by ID
- `POST /api/articles` - Create new article
- `PUT /api/articles/:id` - Update article
- `DELETE /api/articles/:id` - Delete article
- `POST /api/articles/:id/enhance` - Enhance article with AI

## Project Structure

```
beyondchats/
├── backend/
│   ├── config/
│   │   └── database.js          # Supabase configuration
│   ├── enhancement-service.js   # AI enhancement logic
│   ├── scraper.js              # Web scraper script
│   ├── server.js               # Express API server
│   ├── schema.sql              # Database schema
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.jsx
│   │   │   ├── ArticleList.jsx
│   │   │   ├── ArticleCard.jsx
│   │   │   └── ArticleDetail.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   └── package.json
└── README.md
```

## How It Works

### Article Scraping

The `scraper.js` script:
1. Fetches the blogs page from BeyondChats
2. Extracts article links, titles, authors, and dates
3. Scrapes full content from each article page
4. Stores articles in Supabase database

### Article Enhancement

The enhancement process:
1. User clicks "Enhance Article with AI" button
2. Backend searches Google for similar articles on the topic
3. Scrapes content from top 2 reference articles using ZenRows
4. Sends original article + reference articles to Gemini AI
5. Gemini AI rewrites the article with improved style and structure
6. Creates new enhanced version with citations
7. Frontend displays the enhanced article

## Development

### Running in Development Mode

```bash
# Terminal 1 - Backend
cd backend
npm run dev  # or: node server.js

# Terminal 2 - Frontend
cd frontend
npm run dev
```

### Building for Production

```bash
# Frontend
cd frontend
npm run build
npm run preview  # Preview production build
```

## Troubleshooting

### Backend won't start
- Verify all environment variables are set correctly in `backend/.env`
- Check that Supabase credentials are valid
- Ensure port 3000 is not in use

### Frontend shows "Failed to load articles"
- Verify backend is running on port 3000
- Check CORS settings in `backend/server.js`
- Verify `VITE_API_URL` in frontend `.env`

### Enhancement fails
- Verify `GEMINI_API_KEY` is valid and has quota
- Verify `ZENROWS_API_KEY` is valid and has quota
- Check backend console for detailed error messages
- **Note:** Google may block scraping attempts even with ZenRows. See "Known Limitations" section for details and workarounds

## Known Limitations

### Google Scraping Detection

**Important:** Google actively blocks automated scraping attempts, which affects the article enhancement feature. Even when using ZenRows (a premium proxy service), Google may still detect and block the requests, causing the enhancement process to fail.

**Current Status:**
- The enhancement feature may not work reliably due to Google's anti-bot protection
- Articles can still be viewed and managed normally
- Manual enhancement using the Gemini API directly (without Google Search references) could be implemented as an alternative

**Workarounds:**
1. Use alternative search APIs (Bing, DuckDuckGo) instead of Google Search
2. Implement a fallback that enhances articles using only Gemini AI without reference articles
3. Manually provide reference URLs instead of automated Google searches
4. Use a dedicated web scraping service with better anti-detection capabilities

**Note:** This is a common challenge with web scraping and highlights the importance of using official APIs when available. For production use, consider integrating with search APIs that provide official endpoints (e.g., Google Custom Search API, Bing Web Search API).

## Future Enhancements

- User authentication and authorization
- Article editing and deletion from UI
- Bulk article enhancement
- Custom enhancement prompts
- Article categorization and tagging
- Search and filtering capabilities
- Markdown support in articles
- Export articles to PDF
- Alternative search API integration (Bing, DuckDuckGo)
- Fallback enhancement mode without Google Search

## License

MIT

## Author

[Your Name]
