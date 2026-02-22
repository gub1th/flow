-- Thought storage (text + embedding only for now)
CREATE TABLE thoughts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    text TEXT NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    embedding vector(1536), -- OpenAI embedding dimension
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable vector extension for embeddings
CREATE EXTENSION IF NOT EXISTS vector;

-- Create indexes for better performance
CREATE INDEX idx_thoughts_timestamp ON thoughts(timestamp DESC);

-- Create vector index for similarity search (optional, for future optimization)
-- CREATE INDEX idx_thoughts_embedding ON thoughts USING ivfflat (embedding vector_cosine_ops);

-- Drop old tables if they exist
DROP TABLE IF EXISTS dumps CASCADE;
DROP TABLE IF EXISTS goals CASCADE;
