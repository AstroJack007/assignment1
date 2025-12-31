import puppeteer from 'puppeteer';
import { supabase } from './config/database.js';

const BEYONDCHATS_BLOGS_URL = 'https://beyondchats.com/blogs/';

async function scrapeArticles() {
    console.log('Launching browser...');
    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    try {
        const page = await browser.newPage();
        await page.setViewport({ width: 1920, height: 1080 });

        console.log(`Navigating to ${BEYONDCHATS_BLOGS_URL}...`);
        await page.goto(BEYONDCHATS_BLOGS_URL, {
            waitUntil: 'networkidle2',
            timeout: 60000
        });

        await page.waitForTimeout(3000);

        console.log('Finding pagination...');
        const paginationButtons = await page.$$('button, a[href*="page"], .pagination a, nav a');

        let lastPageButton = null;
        for (const button of paginationButtons) {
            const text = await page.evaluate(el => el.textContent.trim(), button);
            const href = await page.evaluate(el => el.getAttribute('href'), button);

            if (text.match(/last|>>|next/i) || href?.includes('page')) {
                lastPageButton = button;
            }
        }

        if (lastPageButton) {
            console.log('Navigating to last page...');
            await Promise.all([
                page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }),
                lastPageButton.click()
            ]);
            await page.waitForTimeout(2000);
        } else {
            console.log('No pagination found, scraping from current page...');
        }

        console.log('Extracting articles...');
        const articles = await page.evaluate(() => {
            const articleElements = document.querySelectorAll('article, .post, .blog-post, [class*="article"], [class*="post"]');
            const results = [];

            for (let i = 0; i < Math.min(5, articleElements.length); i++) {
                const article = articleElements[i];

                const titleElement = article.querySelector('h1, h2, h3, .title, [class*="title"]');
                const linkElement = article.querySelector('a');
                const dateElement = article.querySelector('time, .date, [class*="date"]');
                const authorElement = article.querySelector('.author, [class*="author"]');
                const contentElement = article.querySelector('p, .excerpt, .description, [class*="excerpt"]');

                const title = titleElement?.textContent?.trim() || 'Untitled Article';
                const url = linkElement?.href || window.location.href;
                const publishedDate = dateElement?.getAttribute('datetime') || dateElement?.textContent?.trim() || new Date().toISOString();
                const author = authorElement?.textContent?.trim() || 'BeyondChats Team';
                const content = contentElement?.textContent?.trim() || '';

                results.push({
                    title,
                    url,
                    published_date: publishedDate,
                    author,
                    content
                });
            }

            return results;
        });

        console.log(`Found ${articles.length} articles`);

        if (articles.length === 0) {
            console.log('No articles found with standard selectors, trying alternative approach...');

            const alternativeArticles = await page.evaluate(() => {
                const headings = document.querySelectorAll('h1, h2, h3');
                const results = [];

                for (let i = 0; i < Math.min(5, headings.length); i++) {
                    const heading = headings[i];
                    const link = heading.querySelector('a') || heading.closest('a');

                    results.push({
                        title: heading.textContent.trim(),
                        url: link?.href || window.location.href,
                        published_date: new Date().toISOString(),
                        author: 'BeyondChats Team',
                        content: heading.textContent.trim()
                    });
                }

                return results;
            });

            articles.push(...alternativeArticles);
        }

        console.log('Storing articles in database...');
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
                }
            } catch (err) {
                console.error(`Error storing article "${article.title}":`, err.message);
            }
        }

        console.log(`\nScraping completed. Successfully stored ${successCount} out of ${articles.length} articles.`);

    } catch (error) {
        console.error('Scraping error:', error);
        throw error;
    } finally {
        await browser.close();
        console.log('Browser closed.');
    }
}

scrapeArticles()
    .then(() => {
        console.log('Script finished successfully.');
        process.exit(0);
    })
    .catch((error) => {
        console.error('Script failed:', error);
        process.exit(1);
    });
