import axios from 'axios';
import * as cheerio from 'cheerio';
import { supabase } from './config/database.js';

const BEYONDCHATS_BLOGS_URL = 'https://beyondchats.com/blogs';
const LAST_PAGE_NUMBER = 14;

async function scrapeFullArticle(url) {
    try {
        console.log(`  Fetching full content from: ${url}`);
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            },
            timeout: 10000
        });

        const $ = cheerio.load(response.data);

        $('script, style, nav, header, footer, aside, .advertisement, .ads, .sidebar').remove();

        const selectors = [
            'article .entry-content',
            'article .post-content',
            'article .content',
            '.article-content',
            '.post-content',
            '.entry-content',
            'article',
            'main'
        ];

        let content = '';

        for (const selector of selectors) {
            const element = $(selector);
            if (element.length > 0) {
                content = element.find('p, h1, h2, h3, h4, li').map((i, el) => {
                    const text = $(el).text().trim();
                    return text.length > 20 ? text : '';
                }).get().filter(t => t).join('\n\n');

                if (content.length > 300) {
                    break;
                }
            }
        }

        if (!content || content.length < 300) {
            content = $('p').map((i, el) => $(el).text().trim()).get()
                .filter(text => text.length > 50)
                .slice(0, 20)
                .join('\n\n');
        }

        return content || 'Content not available';

    } catch (error) {
        console.error(`  Failed to fetch full content: ${error.message}`);
        return 'Content not available';
    }
}

async function scrapeArticles() {
    try {
        console.log('Starting article scraper...');
        console.log(`Fetching page ${LAST_PAGE_NUMBER} to get oldest articles...`);

        const url = `${BEYONDCHATS_BLOGS_URL}/page/${LAST_PAGE_NUMBER}/`;
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        });

        const $ = cheerio.load(response.data);
        const articleLinks = [];

        $('article, .post, [class*="post"]').each((index, element) => {
            if (articleLinks.length >= 5) return false;

            const $article = $(element);
            const titleElement = $article.find('h1, h2, h3, .entry-title, [class*="title"]').first();
            const linkElement = $article.find('a').first();
            const authorElement = $article.find('.author, [class*="author"] a, [rel="author"]').first();
            const dateElement = $article.find('time, .date, [class*="date"]').first();

            const title = titleElement.text().trim();
            const articleUrl = linkElement.attr('href');
            const author = authorElement.text().trim() || 'BeyondChats Team';
            const publishedDate = dateElement.attr('datetime') || dateElement.text().trim() || new Date().toISOString();

            if (title && articleUrl) {
                articleLinks.push({
                    title,
                    url: articleUrl.startsWith('http') ? articleUrl : `https://beyondchats.com${articleUrl}`,
                    author,
                    published_date: publishedDate
                });
            }
        });

        if (articleLinks.length === 0) {
            console.log('No articles found with standard selectors, trying alternative approach...');

            $('h2 a, h3 a').each((index, element) => {
                if (articleLinks.length >= 5) return false;

                const $link = $(element);
                const title = $link.text().trim();
                const articleUrl = $link.attr('href');

                if (title && articleUrl && articleUrl.includes('/blogs/')) {
                    const $parent = $link.closest('article, div, section');
                    const author = $parent.find('[class*="author"]').text().trim() || 'BeyondChats Team';
                    const date = $parent.find('time, [class*="date"]').text().trim() || new Date().toISOString();

                    articleLinks.push({
                        title,
                        url: articleUrl.startsWith('http') ? articleUrl : `https://beyondchats.com${articleUrl}`,
                        author,
                        published_date: date
                    });
                }
            });
        }

        console.log(`Found ${articleLinks.length} article links on page ${LAST_PAGE_NUMBER}\n`);

        if (articleLinks.length === 0) {
            console.log('No articles could be scraped. Please check the website structure.');
            return;
        }

        console.log('Fetching full content for each article...\n');
        const articles = [];

        for (const articleInfo of articleLinks) {
            const fullContent = await scrapeFullArticle(articleInfo.url);
            articles.push({
                ...articleInfo,
                content: fullContent
            });
            await new Promise(resolve => setTimeout(resolve, 1000));
        }

        console.log('\nStoring articles in database...');
        let successCount = 0;

        for (const article of articles) {
            try {
                const { data, error } = await supabase
                    .from('articles')
                    .insert([{
                        title: article.title,
                        content: article.content,
                        url: article.url,
                        author: article.author,
                        published_date: article.published_date,
                        is_enhanced: false
                    }])
                    .select();

                if (error) {
                    console.error(`Failed to insert article "${article.title}":`, error.message);
                } else {
                    successCount++;
                    console.log(`Stored: ${article.title}`);
                    console.log(`  URL: ${article.url}`);
                    console.log(`  Content length: ${article.content.length} characters`);
                }
            } catch (err) {
                console.error(`Error storing article "${article.title}":`, err.message);
            }
        }

        console.log(`\nScraping completed. Successfully stored ${successCount} out of ${articles.length} articles.`);

    } catch (error) {
        console.error('Scraping error:', error.message);
        throw error;
    }
}

scrapeArticles()
    .then(() => {
        console.log('\nScript finished successfully.');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\nScript failed:', error);
        process.exit(1);
    });
