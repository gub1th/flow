-- Create dumps table
CREATE TABLE dumps (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    text TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    suggestion_generated BOOLEAN DEFAULT FALSE
);

-- Create goals table
CREATE TABLE goals (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    status TEXT DEFAULT 'backlog' CHECK (status IN ('backlog', 'active', 'archived')),
    source_dump_id UUID REFERENCES dumps(id)
);

-- Create indexes for better performance
CREATE INDEX idx_dumps_created_at ON dumps(created_at DESC);
CREATE INDEX idx_goals_created_at ON goals(created_at DESC);
CREATE INDEX idx_goals_status ON goals(status);
