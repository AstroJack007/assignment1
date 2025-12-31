import axios from 'axios';
import * as cheerio from 'cheerio';

export async function searchGoogle(query) {
    try {
        const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
        const response = await axios.get(searchUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.5',
            }
        });

        const $ = cheerio.load(response.data);
        const results = [];

        $('div.g, div[data-sokoban-container]').each((index, element) => {
            if (results.length >= 2) return false;

            const $element = $(element);
            const $link = $element.find('a').first();
            const $title = $element.find('h3').first();

            const url = $link.attr('href');
            const title = $title.text();

            if (url && title && !url.includes('google.com') && !url.includes('youtube.com')) {
                results.push({ title, url });
            }
        });

        console.log(`Found ${results.length} search results for: ${query}`);
        return results;

    } catch (error) {
        console.error('Google search error:', error.message);
        return [];
    }
}

export async function scrapeArticleContent(url) {
    try {
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            },
            timeout: 10000
        });

        const $ = cheerio.load(response.data);

        $('script, style, nav, header, footer, aside, .advertisement, .ads').remove();

        const selectors = [
            'article',
            'main',
            '[role="main"]',
            '.post-content',
            '.article-content',
            '.entry-content',
            '.content'
        ];

        let content = '';

        for (const selector of selectors) {
            const element = $(selector);
            if (element.length > 0) {
                content = element.find('p').map((i, el) => $(el).text().trim()).get().join('\n\n');
                if (content.length > 200) {
                    break;
                }
            }
        }

        if (!content || content.length < 200) {
            content = $('p').map((i, el) => $(el).text().trim()).get()
                .filter(text => text.length > 50)
                .slice(0, 10)
                .join('\n\n');
        }

        console.log(`Scraped ${content.length} characters from: ${url}`);
        return content;

    } catch (error) {
        console.error(`Failed to scrape ${url}:`, error.message);
        return '';
    }
}
