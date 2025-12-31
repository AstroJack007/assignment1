import { Link } from 'react-router-dom';

function ArticleCard({ article }) {
    const isEnhanced = article.is_enhanced;
    const contentPreview = article.content.substring(0, 200) + '...';

    return (
        <Link to={`/article/${article.id}`} className="article-card" style={{ textDecoration: 'none' }}>
            <span className={`article-badge ${isEnhanced ? 'badge-enhanced' : 'badge-original'}`}>
                {isEnhanced ? 'Enhanced' : 'Original'}
            </span>

            <h3>{article.title}</h3>

            <div className="article-meta">
                <span>{article.author || 'BeyondChats Team'}</span>
                {article.published_date && (
                    <span>{new Date(article.published_date).toLocaleDateString()}</span>
                )}
            </div>

            <p className="article-content-preview">{contentPreview}</p>

            <span className="read-more">
                Read More →
            </span>
        </Link>
    );
}

export default ArticleCard;
