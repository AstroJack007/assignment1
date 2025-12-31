import { GoogleGenerativeAI } from '@google/generative-ai';
import axios from 'axios';
import * as cheerio from 'cheerio';
import dotenv from 'dotenv';

dotenv.config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!GEMINI_API_KEY) {
    console.error('Warning: GEMINI_API_KEY not set. Enhancement will fail.');
}

const genAI = GEMINI_API_KEY ? new GoogleGenerativeAI(GEMINI_API_KEY) : null;

// Search Google for similar articles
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

// Scrape article content from URL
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

// Enhance article content using LLM
async function enhanceArticleContent(article, referenceArticles) {
    try {
        if (!genAI) {
            throw new Error('Gemini AI not initialized. Check GEMINI_API_KEY.');
        }

        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

        const prompt = `You are a professional content writer. I need you to rewrite and enhance the following article based on the style and formatting of the reference articles provided.

ORIGINAL ARTICLE:
Title: ${article.title}
Content: ${article.content}

REFERENCE ARTICLE 1:
${referenceArticles[0]?.content || 'No content available'}

REFERENCE ARTICLE 2:
${referenceArticles[1]?.content || 'No content available'}

Please rewrite the original article to:
1. Match the tone and style of the reference articles
2. Improve the formatting and structure
3. Make it more engaging and professional
4. Keep the core message and information intact
5. Ensure proper paragraph breaks and readability

Return ONLY the enhanced article content without any additional explanations or metadata.`;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const enhancedContent = response.text();

        return enhancedContent;
    } catch (error) {
        console.error('Error enhancing article with LLM:', error.message);
        return article.content;
    }
}

// Main enhancement function
export async function enhanceArticle(article) {
    try {
        console.log(`Starting enhancement for: ${article.title}`);

        // Step 1: Search Google for similar articles
        console.log('Searching Google for reference articles...');
        const searchResults = await searchGoogle(article.title);

        if (searchResults.length === 0) {
            throw new Error('No search results found');
        }

        console.log(`Found ${searchResults.length} reference articles`);

        // Step 2: Scrape content from reference articles
        const referenceArticles = [];
        for (const result of searchResults.slice(0, 2)) {
            console.log(`Scraping: ${result.url}`);
            const content = await scrapeArticleContent(result.url);
            if (content) {
                referenceArticles.push({
                    title: result.title,
                    url: result.url,
                    content: content
                });
            }
        }

        if (referenceArticles.length === 0) {
            throw new Error('Failed to scrape reference articles');
        }

        // Step 3: Enhance with LLM
        console.log('Enhancing article with AI...');
        const enhancedContent = await enhanceArticleContent(article, referenceArticles);

        // Step 4: Add citations
        const citations = {
            references: referenceArticles.map(ref => ({
                title: ref.title,
                url: ref.url
            }))
        };

        console.log('Enhancement completed successfully');

        return {
            content: enhancedContent,
            citations: citations
        };

    } catch (error) {
        console.error('Enhancement failed:', error.message);
        throw error;
    }
}
