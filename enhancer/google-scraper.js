import puppeteer from 'puppeteer';

export async function searchGoogle(query) {
    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    try {
        const page = await browser.newPage();
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

        const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
        await page.goto(searchUrl, { waitUntil: 'networkidle2', timeout: 30000 });

        await page.waitForTimeout(2000);

        const results = await page.evaluate(() => {
            const searchResults = [];
            const resultElements = document.querySelectorAll('div.g, div[data-sokoban-container]');

            for (const element of resultElements) {
                const linkElement = element.querySelector('a');
                const titleElement = element.querySelector('h3');

                if (linkElement && titleElement && searchResults.length < 2) {
                    const url = linkElement.href;
                    const title = titleElement.textContent;

                    if (url && !url.includes('google.com') && !url.includes('youtube.com')) {
                        searchResults.push({ title, url });
                    }
                }
            }

            return searchResults;
        });

        console.log(`Found ${results.length} search results for: ${query}`);
        return results;

    } catch (error) {
        console.error('Google search error:', error);
        return [];
    } finally {
        await browser.close();
    }
}

export async function scrapeArticleContent(url) {
    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    try {
        const page = await browser.newPage();
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

        await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
        await page.waitForTimeout(2000);

        const content = await page.evaluate(() => {
            const selectors = [
                'article',
                'main',
                '[role="main"]',
                '.post-content',
                '.article-content',
                '.entry-content',
                '.content',
                'body'
            ];

            for (const selector of selectors) {
                const element = document.querySelector(selector);
                if (element) {
                    const paragraphs = element.querySelectorAll('p');
                    const text = Array.from(paragraphs)
                        .map(p => p.textContent.trim())
                        .filter(t => t.length > 50)
                        .join('\n\n');

                    if (text.length > 200) {
                        return text;
                    }
                }
            }

            const allParagraphs = document.querySelectorAll('p');
            return Array.from(allParagraphs)
                .map(p => p.textContent.trim())
                .filter(t => t.length > 50)
                .slice(0, 10)
                .join('\n\n');
        });

        console.log(`Scraped ${content.length} characters from: ${url}`);
        return content;

    } catch (error) {
        console.error(`Failed to scrape ${url}:`, error.message);
        return '';
    } finally {
        await browser.close();
    }
}
