import { useState, useEffect } from 'react';
import axios from 'axios';
import ArticleCard from './ArticleCard';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

function ArticleList() {
    const [articles, setArticles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [filter, setFilter] = useState('all');

    useEffect(() => {
        fetchArticles();
    }, []);

    const fetchArticles = async () => {
        try {
            setLoading(true);
            const response = await axios.get(`${API_URL}/api/articles`);
            setArticles(response.data.data || []);
            setError(null);
        } catch (err) {
            console.error('Error fetching articles:', err);
            setError('Failed to load articles. Please make sure the backend server is running.');
        } finally {
            setLoading(false);
        }
    };

    const filteredArticles = articles.filter(article => {
        if (filter === 'original') return !article.is_enhanced;
        if (filter === 'enhanced') return article.is_enhanced;
        return true;
    });

    if (loading) {
        return <div className="loading">Loading articles...</div>;
    }

    if (error) {
        return <div className="error">{error}</div>;
    }

    return (
        <div>
            <div style={{ marginBottom: '24px', display: 'flex', gap: '12px', justifyContent: 'center' }}>
                <button
                    className={`nav-button ${filter === 'all' ? 'active' : ''}`}
                    onClick={() => setFilter('all')}
                >
                    All Articles ({articles.length})
                </button>
                <button
                    className={`nav-button ${filter === 'original' ? 'active' : ''}`}
                    onClick={() => setFilter('original')}
                >
                    Original ({articles.filter(a => !a.is_enhanced).length})
                </button>
                <button
                    className={`nav-button ${filter === 'enhanced' ? 'active' : ''}`}
                    onClick={() => setFilter('enhanced')}
                >
                    Enhanced ({articles.filter(a => a.is_enhanced).length})
                </button>
            </div>

            {filteredArticles.length === 0 ? (
                <div className="empty-state">
                    <h2>No articles found</h2>
                    <p>Please run the scraper to add articles to the database.</p>
                </div>
            ) : (
                <div className="article-grid">
                    {filteredArticles.map(article => (
                        <ArticleCard key={article.id} article={article} />
                    ))}
                </div>
            )}
        </div>
    );
}

export default ArticleList;
