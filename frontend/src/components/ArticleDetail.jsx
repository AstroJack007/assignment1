import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

function ArticleDetail() {
    const { id } = useParams();
    const [article, setArticle] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchArticle();
    }, [id]);

    const fetchArticle = async () => {
        try {
            setLoading(true);
            const response = await axios.get(`${API_URL}/api/articles/${id}`);
            setArticle(response.data.data);
            setError(null);
        } catch (err) {
            console.error('Error fetching article:', err);
            setError('Failed to load article.');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <div className="loading">Loading article...</div>;
    }

    if (error) {
        return (
            <div>
                <Link to="/" className="back-button">← Back to Articles</Link>
                <div className="error">{error}</div>
            </div>
        );
    }

    if (!article) {
        return (
            <div>
                <Link to="/" className="back-button">← Back to Articles</Link>
                <div className="error">Article not found.</div>
            </div>
        );
    }

    return (
        <div>
            <Link to="/" className="back-button">← Back to Articles</Link>

            <div className="article-detail">
                <div className="article-header">
                    <span className={`article-badge ${article.is_enhanced ? 'badge-enhanced' : 'badge-original'}`}>
                        {article.is_enhanced ? 'Enhanced Version' : 'Original Version'}
                    </span>

                    <h1 className="article-title">{article.title}</h1>

                    <div className="article-info">
                        <span>By {article.author || 'BeyondChats Team'}</span>
                        {article.published_date && (
                            <span>{new Date(article.published_date).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                            })}</span>
                        )}
                        {article.url && (
                            <a href={article.url} target="_blank" rel="noopener noreferrer">
                                View Original Source
                            </a>
                        )}
                    </div>
                </div>

                <div className="article-body">
                    {article.content}
                </div>

                {article.citations && article.citations.references && (
                    <div className="citations">
                        <h3>References</h3>
                        {article.citations.references.map((ref, index) => (
                            <div key={index} className="citation-item">
                                {index + 1}. <a href={ref.url} target="_blank" rel="noopener noreferrer">
                                    {ref.title}
                                </a>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default ArticleDetail;
