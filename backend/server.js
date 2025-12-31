import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { supabase } from './config/database.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/api/articles', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('articles')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;

        res.json({
            success: true,
            count: data.length,
            data: data
        });
    } catch (error) {
        console.error('Error fetching articles:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch articles',
            error: error.message
        });
    }
});

app.get('/api/articles/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { data, error } = await supabase
            .from('articles')
            .select('*')
            .eq('id', id)
            .single();

        if (error) throw error;

        if (!data) {
            return res.status(404).json({
                success: false,
                message: 'Article not found'
            });
        }

        res.json({
            success: true,
            data: data
        });
    } catch (error) {
        console.error('Error fetching article:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch article',
            error: error.message
        });
    }
});

app.post('/api/articles', async (req, res) => {
    try {
        const { title, content, url, author, published_date, is_enhanced, original_id, citations } = req.body;

        if (!title || !content) {
            return res.status(400).json({
                success: false,
                message: 'Title and content are required'
            });
        }

        const { data, error } = await supabase
            .from('articles')
            .insert([{
                title,
                content,
                url,
                author,
                published_date,
                is_enhanced: is_enhanced || false,
                original_id: original_id || null,
                citations: citations || null
            }])
            .select();

        if (error) throw error;

        res.status(201).json({
            success: true,
            message: 'Article created successfully',
            data: data[0]
        });
    } catch (error) {
        console.error('Error creating article:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create article',
            error: error.message
        });
    }
});

app.put('/api/articles/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { title, content, url, author, published_date, is_enhanced, citations } = req.body;

        const updates = {};
        if (title !== undefined) updates.title = title;
        if (content !== undefined) updates.content = content;
        if (url !== undefined) updates.url = url;
        if (author !== undefined) updates.author = author;
        if (published_date !== undefined) updates.published_date = published_date;
        if (is_enhanced !== undefined) updates.is_enhanced = is_enhanced;
        if (citations !== undefined) updates.citations = citations;
        updates.updated_at = new Date().toISOString();

        const { data, error } = await supabase
            .from('articles')
            .update(updates)
            .eq('id', id)
            .select();

        if (error) throw error;

        if (!data || data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Article not found'
            });
        }

        res.json({
            success: true,
            message: 'Article updated successfully',
            data: data[0]
        });
    } catch (error) {
        console.error('Error updating article:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update article',
            error: error.message
        });
    }
});

app.delete('/api/articles/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const { data, error } = await supabase
            .from('articles')
            .delete()
            .eq('id', id)
            .select();

        if (error) throw error;

        if (!data || data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Article not found'
            });
        }

        res.json({
            success: true,
            message: 'Article deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting article:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete article',
            error: error.message
        });
    }
});

app.post('/api/articles/:id/enhance', async (req, res) => {
    try {
        const { id } = req.params;

        const { data: article, error: fetchError } = await supabase
            .from('articles')
            .select('*')
            .eq('id', id)
            .single();

        if (fetchError) throw fetchError;

        if (!article) {
            return res.status(404).json({
                success: false,
                message: 'Article not found'
            });
        }

        if (article.is_enhanced) {
            return res.status(400).json({
                success: false,
                message: 'Article is already enhanced'
            });
        }

        // Use real AI enhancement
        const { enhanceArticle } = await import('./enhancement-service.js');
        const { content: enhancedContent, citations } = await enhanceArticle(article);

        const enhancedArticle = {
            title: `${article.title} (Enhanced)`,
            content: enhancedContent,
            url: article.url,
            author: article.author,
            published_date: article.published_date,
            is_enhanced: true,
            original_id: article.id,
            citations: citations
        };

        const { data: newArticle, error: insertError } = await supabase
            .from('articles')
            .insert([enhancedArticle])
            .select();

        if (insertError) throw insertError;

        res.json({
            success: true,
            message: 'Article enhanced successfully',
            data: newArticle[0]
        });
    } catch (error) {
        console.error('Error enhancing article:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to enhance article',
            error: error.message
        });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
