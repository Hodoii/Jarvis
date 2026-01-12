// backend/database.js
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Database file will be stored in /data/jarvis.db
const dbPath = path.join(__dirname, '../data/jarvis.db');

// Create database connection
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('❌ Database connection error:', err.message);
    } else {
        console.log('✅ Connected to JARVIS database');
        initializeTables();
    }
});

// Initialize database tables
function initializeTables() {
    db.serialize(() => {
        // Main executions table - tracks each pipeline run
        db.run(`
            CREATE TABLE IF NOT EXISTS executions (
                id TEXT PRIMARY KEY,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                user_input TEXT NOT NULL,
                compass_output TEXT,
                architect_output TEXT,
                conductor_output TEXT,
                compass_timestamp DATETIME,
                architect_timestamp DATETIME,
                conductor_timestamp DATETIME,
                processing_time_ms INTEGER,
                model_used TEXT DEFAULT 'llama-3.1-8b',
                pipeline_version TEXT DEFAULT 'v0.3'
            )
        `, (err) => {
            if (err) {
                console.error('❌ Error creating executions table:', err.message);
            } else {
                console.log('✅ Executions table ready');
            }
        });
        
        // Outcomes table - tracks what actually happened when humans executed the plan
        db.run(`
            CREATE TABLE IF NOT EXISTS outcomes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                execution_id TEXT NOT NULL,
                executed BOOLEAN,
                execution_date DATETIME,
                attendance INTEGER,
                satisfaction REAL,
                feedback TEXT,
                lessons_learned TEXT,
                timestamp_logged DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (execution_id) REFERENCES executions(id)
            )
        `, (err) => {
            if (err) {
                console.error('❌ Error creating outcomes table:', err.message);
            } else {
                console.log('✅ Outcomes table ready');
            }
        });
        
        // Sage knowledge table - stores learned patterns for future advice
        db.run(`
            CREATE TABLE IF NOT EXISTS sage_knowledge (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                execution_id TEXT NOT NULL,
                void_embedding BLOB,
                void_type TEXT,
                void_severity TEXT,
                void_description TEXT,
                solution_embedding BLOB,
                solution_type TEXT,
                solution_description TEXT,
                outcome_json TEXT,
                success_score REAL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (execution_id) REFERENCES executions(id)
            )
        `, (err) => {
            if (err) {
                console.error('❌ Error creating sage_knowledge table:', err.message);
            } else {
                console.log('✅ Sage knowledge table ready');
            }
        });
        
        // Create indexes for faster queries
        db.run(`CREATE INDEX IF NOT EXISTS idx_timestamp ON executions(timestamp)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_executed ON outcomes(executed)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_void_type ON sage_knowledge(void_type)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_success_score ON sage_knowledge(success_score)`);
        
        console.log('✅ All database indexes created');
    });
}

module.exports = db;