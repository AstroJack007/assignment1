import { Link } from 'react-router-dom';

function Header() {
    return (
        <header className="header">
            <div className="header-content">
                <h1>BeyondChats Article Manager</h1>
                <div className="nav-buttons">
                    <Link to="/" className="nav-button">
                        All Articles
                    </Link>
                </div>
            </div>
        </header>
    );
}

export default Header;
