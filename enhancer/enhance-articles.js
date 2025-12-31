import { GoogleGenerativeAI } from '@google/generative-ai';
import axios from 'axios';
import dotenv from 'dotenv';
import { searchGoogle, scrapeArticleContent } from './google-scraper.js';

dotenv.config();

const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:3000';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!GEMINI_API_KEY) {
    console.error('GEMINI_API_KEY is required. Please set it in your .env file.');
    process.exit(1);
}

const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

async function fetchOriginalArticles() {
    try {
        const response = await axios.get(`${BACKEND_API_URL}/api/articles`);
        const articles = response.data.data;
        return articles.filter(article => !article.is_enhanced);
    } catch (error) {
        console.error('Error fetching articles:', error.message);
        return [];
    }
}

async function enhanceArticle(article, referenceArticles) {
    try {
        const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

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

async function publishEnhancedArticle(originalArticle, enhancedContent, citations) {
    try {
        const enhancedArticle = {
            title: `${originalArticle.title} (Enhanced)`,
            content: enhancedContent,
            url: originalArticle.url,
            author: originalArticle.author,
            published_date: originalArticle.published_date,
            is_enhanced: true,
            original_id: originalArticle.id,
            citations: citations
        };

        const response = await axios.post(`${BACKEND_API_URL}/api/articles`, enhancedArticle);
        console.log(`Published enhanced article: ${enhancedArticle.title}`);
        return response.data;
    } catch (error) {
        console.error('Error publishing enhanced article:', error.message);
        throw error;
    }
}

async function processArticle(article) {
    console.log(`\nProcessing: ${article.title}`);
    console.log('Searching Google for similar articles...');

    const searchResults = await searchGoogle(article.title);

    if (searchResults.length === 0) {
        console.log('No search results found. Skipping enhancement.');
        return;
    }

    console.log(`Found ${searchResults.length} reference articles`);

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
        console.log('Failed to scrape reference articles. Skipping enhancement.');
        return;
    }

    console.log('Enhancing article with LLM...');
    const enhancedContent = await enhanceArticle(article, referenceArticles);

    const citationsText = `\n\n---\n\nReferences:\n${referenceArticles.map((ref, idx) => `${idx + 1}. ${ref.title} - ${ref.url}`).join('\n')}`;
    const finalContent = enhancedContent + citationsText;

    console.log('Publishing enhanced article...');
    await publishEnhancedArticle(
        article,
        finalContent,
        { references: referenceArticles.map(r => ({ title: r.title, url: r.url })) }
    );

    console.log('Article enhancement completed successfully');
}

async function main() {
    console.log('Article Enhancement Script Starting...\n');

    console.log('Fetching original articles from API...');
    const articles = await fetchOriginalArticles();

    if (articles.length === 0) {
        console.log('No original articles found to enhance.');
        return;
    }

    console.log(`Found ${articles.length} articles to enhance\n`);

    for (let i = 0; i < articles.length; i++) {
        console.log(`\n[${i + 1}/${articles.length}]`);
        try {
            await processArticle(articles[i]);
            await new Promise(resolve => setTimeout(resolve, 5000));
        } catch (error) {
            console.error(`Failed to process article: ${error.message}`);
        }
    }

    console.log('\n\nAll articles processed successfully!');
}

main()
    .then(() => {
        console.log('Enhancement script completed.');
        process.exit(0);
    })
    .catch((error) => {
        console.error('Enhancement script failed:', error);
        process.exit(1);
    });
