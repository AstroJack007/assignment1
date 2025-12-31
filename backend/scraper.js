import axios from 'axios';
import * as cheerio from 'cheerio';
import { supabase } from './config/database.js';

const BEYONDCHATS_BLOGS_URL = 'https://beyondchats.com/blogs';
const LAST_PAGE_NUMBER = 15;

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
        const articles = [];

        $('article, .post, [class*="post"]').each((index, element) => {
            if (articles.length >= 5) return false;

            const $article = $(element);

            const titleElement = $article.find('h1, h2, h3, .entry-title, [class*="title"]').first();
            const linkElement = $article.find('a').first();
            const authorElement = $article.find('.author, [class*="author"] a, [rel="author"]').first();
            const dateElement = $article.find('time, .date, [class*="date"]').first();
            const excerptElement = $article.find('p, .excerpt, [class*="excerpt"]').first();

            const title = titleElement.text().trim();
            const url = linkElement.attr('href');
            const author = authorElement.text().trim() || 'BeyondChats Team';
            const publishedDate = dateElement.attr('datetime') || dateElement.text().trim() || new Date().toISOString();
            const excerpt = excerptElement.text().trim();

            if (title && url) {
                articles.push({
                    title,
                    url: url.startsWith('http') ? url : `https://beyondchats.com${url}`,
                    author,
                    published_date: publishedDate,
                    content: excerpt || title
                });
            }
        });

        if (articles.length === 0) {
            console.log('No articles found with standard selectors, trying alternative approach...');

            $('h2 a, h3 a').each((index, element) => {
                if (articles.length >= 5) return false;

                const $link = $(element);
                const title = $link.text().trim();
                const url = $link.attr('href');

                if (title && url && url.includes('/blogs/')) {
                    const $parent = $link.closest('article, div, section');
                    const author = $parent.find('[class*="author"]').text().trim() || 'BeyondChats Team';
                    const date = $parent.find('time, [class*="date"]').text().trim() || new Date().toISOString();
                    const excerpt = $parent.find('p').first().text().trim();

                    articles.push({
                        title,
                        url: url.startsWith('http') ? url : `https://beyondchats.com${url}`,
                        author,
                        published_date: date,
                        content: excerpt || title
                    });
                }
            });
        }

        console.log(`Found ${articles.length} articles on page ${LAST_PAGE_NUMBER}`);

        if (articles.length === 0) {
            console.log('No articles could be scraped. Please check the website structure.');
            return;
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
