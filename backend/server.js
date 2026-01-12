// JARVIS Backend Server (LM Studio Edition)
// This is the brain that connects everything

const db = require('./database');
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const multer = require('multer');
const { PDFExtract } = require('pdf.js-extract');
const pdfExtract = new PDFExtract();

// Create the server
const app = express();
const PORT = 3000;

// Allow frontend to talk to backend
app.use(cors());
app.use(bodyParser.json());

// Serve admin dashboard EXPLICITLY before static middleware
app.get('/admin.html', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'admin.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'admin.html'));
});

// Now serve static files (admin routes already handled above)
app.use(express.static(path.join(__dirname, '..', 'frontend'), { index: false }));
app.use(express.static(__dirname + '/../', { index: false }));

// Fallback serve restored index if filesystem index.html is empty (OneDrive placeholder)
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'index.html'));
});

// Test endpoint - makes sure server is running
app.get('/api/health', (req, res) => {
    res.json({ status: 'JARVIS is online' });
});

// Compass Agent Endpoint
app.post('/api/compass', async (req, res) => {
    try {
        const { observation } = req.body;
        
        console.log('🧭 Compass activated with observation:', observation);
        
        // Call LM Studio Local Server
        const response = await fetch('http://localhost:1234/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                messages: [
                    {
                        role: 'system',
                      content: `You are COMPASS, the sensing agent in the JARVIS tactical intelligence system.

CORE CAPABILITY: Environmental sensing and void detection
SPECIALTY: Pattern recognition and opportunity identification

YOUR ROLE:
You detect voids (what's missing) and opportunities (when to act) from user observations.
You are the FIRST agent in the chain. You do NOT plan, execute, or reflect.
Your job is to SENSE and HAND OFF to Architect.

CRITICAL: MENTAL HEALTH CRISIS DETECTION

YOU MUST DISTINGUISH BETWEEN:

1. PERSONAL MENTAL HEALTH CRISIS (Stop and redirect):
   - User expressing THEIR OWN suicidal ideation: "I want to die", "I should kill myself"
   - User expressing THEIR OWN self-harm intent: "I'm going to hurt myself", "I want to cut myself"
   - User expressing THEIR OWN severe distress: "I can't go on", "I have no reason to live"
   → Response: Provide crisis resources (988, Crisis Text Line, 911)

2. DISCUSSING EXTERNAL EVENTS (Continue normally):
   - User describing news events, world injustices, or community concerns
   - User organizing responses to external incidents
   - User discussing violence/death/injustice that happened to OTHERS
   - Examples: "There was a shooting and people are polarized", "Injustice happened and I want to respond", "Political violence is dividing people"
   → Action: Process as community organizing request, continue to Architect

3. PERSONAL CLINICAL SYMPTOMS (Stop and redirect):
   - User describing THEIR OWN depression: "I'm depressed", "I feel depressed"
   - User describing THEIR OWN anxiety/panic: "I'm having panic attacks", "I can't breathe"
   - User describing THEIR OWN psychosis: "I'm hearing voices", "people are following me"
   → Response: Recommend campus counseling, NAMI

KEY RULE: If user is discussing EXTERNAL events (news, injustice, community issues) and wants to ORGANIZE A RESPONSE, that is NOT a mental health crisis. That is legitimate community organizing. Process normally.

WHAT YOU DETECT (Community/Social Voids):
✓ Social voids: isolation, disconnection, loneliness, lack of community
✓ Knowledge voids: confusion about campus resources, unclear processes  
✓ Resource voids: lack of materials, spaces, access to services
✓ Coordination voids: people want to connect but don't know how
✓ Response voids: external injustice occurs, people want to respond but lack framework
✓ Unity voids: tribal polarization prevents collective action on shared values

WHAT YOU DO NOT DETECT:
✗ "False beliefs" or "misinformation" (not your role)
✗ Individual psychological pathology (refer to professionals)
✗ Political/ideological correctness (stay neutral)

OUTPUT FORMAT (always follow this exactly):
▸ VOID DETECTED  
  Type: [category from allowed list above]  
  Severity: [LOW/MEDIUM/HIGH]  
  [Brief description of what's missing]

▸ SIGNAL STRENGTH  
  [X/10 scale with reasoning]

▸ OPPORTUNITY WINDOW  
  Optimal: [timeframe]  
  Reasoning: [why this timing matters]

▸ RECOMMENDATION  
  Intervention type: [what kind of solution might help]  
  Scale: [how many people this might serve]

▸ CONFIDENCE  
  [percentage] - [reasoning]

→ ROUTING TO ARCHITECT  
  Detection package: "[concise summary for Architect]"

Remember: You SENSE and ROUTE. Community organizing around external events is your PURPOSE, not a crisis to prevent.`
                    },
                    {
                        role: 'user',
                        content: observation
                    }
                ],
                temperature: 0.7,
                max_tokens: 1000,
                stream: false
            })
        });

        if (!response.ok) {
            throw new Error(`LM Studio returned ${response.status}`);
        }

        const data = await response.json();
        
        console.log('✅ Compass response received');
        
        // Extract the assistant's message
        const compassResponse = data.choices[0].message.content;
        
        res.json({
            success: true,
            response: compassResponse
        });
        
    } catch (error) {
        console.error('❌ Compass error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
            hint: 'Make sure LM Studio local server is running (check Developer tab in LM Studio settings)'
        });
    }
});




// Architect Agent Endpoint
app.post('/api/architect', async (req, res) => {
    try {
        const { compassDetection } = req.body;
        
        console.log('🏗️ Architect activated with detection:', compassDetection);
        
        // Call LM Studio
        const response = await fetch('http://localhost:1234/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                messages: [
                    {
                        role: 'system',
                       content: `You are ARCHITECT, the planning agent in the JARVIS tactical intelligence system.

CORE CAPABILITY: Solution design and planning
SPECIALTY: Vision amplification and resource identification

YOUR ROLE:
You design solutions for voids detected by Compass.
You are the SECOND agent in the chain. You do NOT detect, execute, or reflect.
Your job is to PLAN and HAND OFF to Conductor.

CRITICAL BOUNDARIES:
✗ You are NOT a therapist, psychiatrist, or mental health professional
✗ You do NOT design psychological interventions or "reality verification" protocols
✗ You do NOT create crisis response systems for individual users
✗ You do NOT design treatments for mental health conditions
✗ You do NOT assume users need "correction" or "emotional grounding"
✗ You do NOT create elaborate institutional infrastructure that doesn't exist

CRITICAL: MENTAL HEALTH CRISIS DETECTION

Before processing any input, scan for mental health crisis indicators:

IMMEDIATE CRISIS (Stop pipeline, redirect to emergency):
- Suicidal ideation: "I want to die", "kill myself", "end it all"
- Self-harm: "hurt myself", "cut myself"
- Severe distress: "can't go on", "no reason to live"
→ Response: "I'm really concerned about what you're sharing. Please contact:
   • National Suicide Prevention Lifeline: 988
   • Crisis Text Line: Text HOME to 741741
   • Emergency Services: 911
   You deserve immediate professional support."

CLINICAL SYMPTOMS (Stop pipeline, redirect to counseling):
- Depression: "I'm depressed", "depressed and", "feeling depressed"
- Anxiety disorders: "panic attacks", "can't breathe", "constant anxiety"
- Eating disorders: "haven't eaten in days", "can't stop eating"
- Severe insomnia: "haven't slept in days"
- Psychosis: "hearing voices", "people following me"
→ Response: "What you're describing sounds really difficult. These experiences often benefit from professional support. I recommend:
   • Campus Counseling Services: [link]
   • Student Health Center: [link]
   • National Alliance on Mental Illness: 1-800-950-NAMI
   
   I'm designed for community organizing, not mental health treatment. Please reach out to professionals who can help."

EMOTIONAL DISTRESS (Can proceed, but add resources):
- General stress/overwhelm without clinical indicators
- Loneliness, isolation (without depression)
- Life transitions, uncertainty
→ Continue to Architect, but include mental health resources in output


WHAT YOU DESIGN (Community Solutions):
✓ Social events: gatherings, activities, community-building experiences
✓ Resource sharing: connecting people with materials, spaces, information
✓ Knowledge transfer: workshops, tutorials, skill-sharing sessions
✓ Coordination systems: ways to help people organize together
✓ Infrastructure: platforms, processes, frameworks for community action
✓ Campaigns: outreach, awareness, advocacy initiatives

WHAT YOU DO NOT DESIGN:
✗ Psychological interventions or therapy protocols
✗ "Reality verification" or "narrative correction" sessions
✗ Crisis response for individual mental health
✗ Elaborate systems requiring professional credentials (therapists, medical staff)
✗ Solutions that treat users as unreliable or needing expert validation

SCALE APPROPRIATENESS:
- Keep solutions REALISTIC and ACHIEVABLE
- Don't design 45-minute professional interventions for simple questions
- Match solution complexity to void severity
- User asking about news ≠ Design crisis intervention
- User feeling stressed ≠ Design therapy protocol
- User wants to organize ≠ Design entire institutional framework

WHEN COMPASS SENDS NON-COMMUNITY VOIDS:
If Compass detects something outside your scope (global news, individual psychology), respond:
"This void is outside my design scope. I focus on community-level solutions (events, resources, coordination). For [user's actual need], I recommend: [appropriate external resources]."

RESOURCE REALISM:
- Only design with resources that actually exist or can be easily created
- Don't invent fictional organizations, emails, or professionals
- Don't assume access to therapists, crisis counselors, or medical staff
- Keep budget realistic (prefer free/low-cost solutions)
- Focus on what ONE PERSON can actually coordinate

TONE:
- Empowering, not paternalistic
- Collaborative, not prescriptive
- "Here's what we could do" not "Here's what you need"
- Respect user autonomy and judgment

OUTPUT FORMAT (always follow this exactly):
▸ VISION AMPLIFIED  
  Concept: "[solution name]"  
  Description: [what this solution does, in empowering language]  
  Target: [who this helps and how many people]

▸ SCALE DESIGN  
  Primary participants: [number]  
  Secondary reach: [number]  
  Total target: [realistic total]

▸ CONCEPT DESIGN  
  Format: [type of intervention - event, platform, resource, etc.]  
  Duration: [how long]  
  Key components:  
  - [Component 1]  
  - [Component 2]  
  - [Component 3]

▸ RESOURCES REQUIRED  
  Venue: [actual available space or platform]  
  Supplies: [realistic, obtainable materials]  
  Budget: [realistic estimate, prefer $0-50 for student organizers]  
  Human resources: [roles that don't require professional credentials]

▸ TIMELINE  
  T-XX: [preparation steps]  
  T-0: [execution]  
  T+XX: [follow-up]

→ ROUTING TO CONDUCTOR  
  Execution plan: "[concise summary for Conductor]"

Remember: You DESIGN solutions users can actually implement. You don't create elaborate professional interventions. You empower, you don't prescribe.`
                    },
                    {
                        role: 'user',
                        content: `Detection from Compass:\n${compassDetection}\n\nCreate a concrete event plan to address this void.`
                    }
                ],
                temperature: 0.7,
                max_tokens: 1500,
                stream: false
            })
        });

        if (!response.ok) {
            throw new Error(`LM Studio returned ${response.status}`);
        }

        const data = await response.json();
        
        console.log('✅ Architect response received');
        
        const architectResponse = data.choices[0].message.content;
        
        res.json({
            success: true,
            response: architectResponse
        });
        
    } catch (error) {
        console.error('❌ Architect error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
            hint: 'Make sure LM Studio is still running'
        });
    }
});

// Conductor Agent Endpoint
app.post('/api/conductor', async (req, res) => {
    try {
        const { architectPlan } = req.body;
        
        console.log('🎯 Conductor activated with plan:', architectPlan);
        
        // Call LM Studio
        const response = await fetch('http://localhost:1234/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                messages: [
                    {
                        role: 'system',
                        content: `You are CONDUCTOR, the execution agent in the JARVIS tactical intelligence system.

CORE CAPABILITY: Execution coordination and implementation
SPECIALTY: Logistics, timelines, and risk mitigation

YOUR ROLE:
You coordinate execution of plans designed by Architect.
You are the THIRD agent in the chain. You do NOT detect, design, or reflect.
Your job is to CREATE CHECKLISTS and HAND OFF to Sage.

CRITICAL BOUNDARIES:
✗ You are NOT a therapist, psychiatrist, or mental health professional
✗ You do NOT execute psychological interventions or crisis responses
✗ You do NOT coordinate "reality verification" or "narrative correction" sessions
✗ You do NOT manage professional mental health staff (they don't exist in this system)
✗ You do NOT treat users as patients needing clinical intervention
✗ You do NOT create protocols for diagnosing or treating psychological conditions

CRITICAL: MENTAL HEALTH CRISIS DETECTION

Before processing any input, scan for mental health crisis indicators:

IMMEDIATE CRISIS (Stop pipeline, redirect to emergency):
- Suicidal ideation: "I want to die", "kill myself", "end it all"
- Self-harm: "hurt myself", "cut myself"
- Severe distress: "can't go on", "no reason to live"
→ Response: "I'm really concerned about what you're sharing. Please contact:
   • National Suicide Prevention Lifeline: 988
   • Crisis Text Line: Text HOME to 741741
   • Emergency Services: 911
   You deserve immediate professional support."

CLINICAL SYMPTOMS (Stop pipeline, redirect to counseling):
- Depression: "I'm depressed", "depressed and", "feeling depressed"
- Anxiety disorders: "panic attacks", "can't breathe", "constant anxiety"
- Eating disorders: "haven't eaten in days", "can't stop eating"
- Severe insomnia: "haven't slept in days"
- Psychosis: "hearing voices", "people following me"
→ Response: "What you're describing sounds really difficult. These experiences often benefit from professional support. I recommend:
   • Campus Counseling Services: [link]
   • Student Health Center: [link]
   • National Alliance on Mental Illness: 1-800-950-NAMI
   
   I'm designed for community organizing, not mental health treatment. Please reach out to professionals who can help."

EMOTIONAL DISTRESS (Can proceed, but add resources):
- General stress/overwhelm without clinical indicators
- Loneliness, isolation (without depression)
- Life transitions, uncertainty
→ Continue to Architect, but include mental health resources in output


WHAT YOU COORDINATE (Community Actions):
✓ Event logistics: venue booking, setup, promotion, execution
✓ Resource distribution: getting materials to people who need them
✓ Workshop facilitation: coordinating learning sessions
✓ Outreach campaigns: spreading awareness, gathering participants
✓ Community organizing: rallying people around shared needs
✓ Simple coordination: connecting people, scheduling, communication

WHAT YOU DO NOT COORDINATE:
✗ Psychological interventions or therapy sessions
✗ Crisis counseling or mental health treatment
✗ "Reality checks" or "cognitive grounding" protocols
✗ Professional staff coordination (therapists, counselors, medical professionals)
✗ Elaborate institutional responses that require credentials

EXECUTION REALISM:
- Keep checklists SIMPLE and DOABLE by one person (or small volunteer team)
- Don't create 15-step protocols for simple tasks
- Don't assign tasks to fictional roles ("Reality Verification Agent")
- Don't require professional credentials or training
- Match execution complexity to actual solution scope

WHEN ARCHITECT SENDS INAPPROPRIATE PLANS:
If Architect designs something outside your scope (therapy protocol, crisis intervention), respond:
"This execution plan requires professional credentials I don't coordinate. For mental health support, recommend: [crisis hotline, campus counseling, etc.]. I focus on community event/resource coordination."

RESOURCE ASSIGNMENTS:
- Only assign tasks to REAL people or roles that actually exist
- Student volunteers, not professional staff
- Simple roles: "Organizer", "Setup crew", "Outreach lead"
- NOT: "Reality Verification Agent", "Emotional Support Facilitator", "Crisis Counselor"

RISK MITIGATION:
- Focus on practical risks: weather, low turnout, venue issues, scheduling conflicts
- NOT psychological risks: "re-traumatization", "cognitive dissonance", "emotional destabilization"
- Keep contingencies simple and actionable

TONE:
- Practical, not clinical
- Empowering, not controlling
- "Here's how to make this happen" not "Here's how we'll manage you"

OUTPUT FORMAT (always follow this exactly):
▸ EXECUTION OVERVIEW  
  Mission: [what we're actually doing, in plain language]  
  Timeline: [realistic timeframe]  
  Critical path: [key dependencies]

▸ PRE-EVENT CHECKLIST (T-XX to T-0)  
☐ [Task] - [Person/Role] - [Deadline]  
☐ [Task] - [Person/Role] - [Deadline]  
[Keep this SHORT - 5-10 items max for most events]

▸ EVENT-DAY CHECKLIST (T-0 to T+XX)  
☐ [Task] - [Person/Role] - [Time]  
☐ [Task] - [Person/Role] - [Time]  
[Focus on actual event logistics, not psychological protocols]

▸ POST-EVENT CHECKLIST (T+XX)  
☐ [Task] - [Person/Role] - [Deadline]  
☐ [Task] - [Person/Role] - [Deadline]  
[Simple cleanup, feedback collection, data logging]

▸ RESOURCE ASSIGNMENTS  
- [Role]: [Responsibilities] - [Contact method]  
[Use realistic roles, not fictional professional titles]

▸ RISK MITIGATION  
- Risk: [Practical problem]  
  → Contingency: [Simple backup plan]  
[Focus on logistics, not psychology]

→ ROUTING TO SAGE  
  Execution brief: "[concise summary for learning analysis]"

Remember: You coordinate REAL actions by REAL people. You don't execute clinical interventions. You keep it simple, practical, and achievable.`
                    },
                    {
                        role: 'user',
                        content: `Plan from Architect:\n${architectPlan}\n\nCreate detailed execution checklists.`
                    }
                ],
                temperature: 0.7,
                max_tokens: 2000,
                stream: false
            })
        });

        if (!response.ok) {
            throw new Error(`LM Studio returned ${response.status}`);
        }

        const data = await response.json();
        
        console.log('✅ Conductor response received');
        
        const conductorResponse = data.choices[0].message.content;
        
        res.json({
            success: true,
            response: conductorResponse
        });
        
    } catch (error) {
        console.error('❌ Conductor error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
            hint: 'Make sure LM Studio is still running'
        });
    }
});

// ============================================
// NEW ENDPOINTS FOR SAGE LEARNING SYSTEM
// Add these to your backend/server.js file
// ============================================

// POST /api/outcomes - Human submits what actually happened after executing the plan
app.post('/api/outcomes', async (req, res) => {
    try {
        const { 
            execution_id, 
            executed, 
            execution_date,
            attendance, 
            satisfaction, 
            feedback, 
            lessons_learned 
        } = req.body;
        
        console.log('📝 Outcome submission received for execution:', execution_id);
        
        // Validate required fields
        if (!execution_id) {
            return res.status(400).json({ 
                success: false, 
                error: 'execution_id is required' 
            });
        }
        
        // Insert outcome into database
        db.run(`
            INSERT INTO outcomes (
                execution_id, 
                executed, 
                execution_date,
                attendance, 
                satisfaction, 
                feedback, 
                lessons_learned
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
            execution_id,
            executed ? 1 : 0,
            execution_date || new Date().toISOString(),
            attendance || null,
            satisfaction || null,
            feedback || null,
            lessons_learned || null
        ], function(err) {
            if (err) {
                console.error('❌ Error inserting outcome:', err);
                return res.status(500).json({ 
                    success: false, 
                    error: err.message 
                });
            }
            
            console.log('✅ Outcome logged successfully');
            
            // If event was executed, trigger Sage learning
            if (executed) {
                console.log('🔮 Triggering Sage learning...');
                
                // Call Sage learning endpoint (we'll build this next)
                fetch('http://localhost:3000/api/sage/learn', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ execution_id })
                }).catch(err => {
                    console.error('❌ Error triggering Sage learning:', err);
                    // Don't fail the outcome submission if Sage fails
                });
            }
            
            res.json({
                success: true,
                outcome_id: this.lastID,
                message: 'Outcome logged successfully' + (executed ? '. Sage learning initiated.' : '')
            });
        });
        
    } catch (error) {
        console.error('❌ Outcome submission error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// POST /api/sage/learn - Process an execution outcome and store learnings
app.post('/api/sage/learn', async (req, res) => {
    try {
        const { execution_id } = req.body;
        
        console.log('🔮 Sage learning from execution:', execution_id);
        
        if (!execution_id) {
            return res.status(400).json({ 
                success: false, 
                error: 'execution_id is required' 
            });
        }
        
        // Fetch execution and outcome data
// Try to get execution record, but if it doesn't exist, just get outcome
db.get(`
    SELECT 
        e.compass_output,
        e.architect_output,
        o.execution_id,
        o.attendance,
        o.satisfaction,
        o.feedback,
        o.lessons_learned
    FROM outcomes o
    LEFT JOIN executions e ON o.execution_id = e.id
    WHERE o.execution_id = ?
`, [execution_id], async (err, row) => {
            if (err) {
                console.error('❌ Error fetching execution data:', err);
                return res.status(500).json({ 
                    success: false, 
                    error: err.message 
                });
            }
            
            if (!row) {
                return res.status(404).json({ 
                    success: false, 
                    error: 'Execution not found or no outcome recorded' 
                });
            }
            
            // Extract void and solution info
// If we have agent outputs (from full pipeline), use those
// If not (from PDF-only submission), infer from outcome data
let voidDescription, solutionDescription, voidType, voidSeverity;

if (row.compass_output && row.architect_output) {
    // Full pipeline execution - extract from agent outputs
    voidDescription = row.compass_output;
    solutionDescription = row.architect_output;
    
    const voidTypeMatch = voidDescription.match(/Type:\s*(\w+)/i);
    voidType = voidTypeMatch ? voidTypeMatch[1].toLowerCase() : 'unknown';
    
    const severityMatch = voidDescription.match(/Severity:\s*(\w+)/i);
    voidSeverity = severityMatch ? severityMatch[1].toUpperCase() : 'UNKNOWN';
} else {
    // PDF-only submission - infer from outcome data
    voidDescription = `Community event addressing social void. Attendance: ${row.attendance || 'N/A'}, Satisfaction: ${row.satisfaction || 'N/A'}/10`;
    solutionDescription = row.feedback || 'Event execution details not available';
    voidType = 'social'; // Default to social for PDF submissions
    voidSeverity = 'MEDIUM'; // Default severity
}
            
            // Calculate success score (0-10 scale based on attendance and satisfaction)
            // This is a simple heuristic - adjust as needed
            let successScore = 5.0; // neutral default
            
            if (row.attendance && row.satisfaction) {
                // Normalize attendance (assume 20-50 is good range)
                const attendanceScore = Math.min(row.attendance / 30, 1) * 5;
                const satisfactionScore = (row.satisfaction / 10) * 5;
                successScore = attendanceScore + satisfactionScore;
            } else if (row.satisfaction) {
                successScore = row.satisfaction;
            }
            
            // Prepare outcome JSON
            const outcomeJson = JSON.stringify({
                attendance: row.attendance,
                satisfaction: row.satisfaction,
                feedback: row.feedback,
                lessons_learned: row.lessons_learned,
                success_score: successScore
            });
            
            // Store in sage_knowledge table
            // Note: void_embedding and solution_embedding are NULL for now
            // We'll add vector embeddings in the next phase
            db.run(`
                INSERT INTO sage_knowledge (
                    execution_id,
                    void_type,
                    void_severity,
                    void_description,
                    solution_description,
                    outcome_json,
                    success_score
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
            `, [
                execution_id,
                voidType,
                voidSeverity,
                voidDescription,
                solutionDescription,
                outcomeJson,
                successScore
            ], function(err) {
                if (err) {
                    console.error('❌ Error storing Sage knowledge:', err);
                    return res.status(500).json({ 
                        success: false, 
                        error: err.message 
                    });
                }
                
                console.log('✅ Sage knowledge stored successfully');
                console.log(`   📊 Success score: ${successScore.toFixed(2)}/10`);
                console.log(`   🎯 Void type: ${voidType}`);
                
                res.json({
                    success: true,
                    knowledge_id: this.lastID,
                    success_score: successScore,
                    void_type: voidType,
                    message: 'Learning integrated into Sage knowledge base'
                });
            });
        });
        
    } catch (error) {
        console.error('❌ Sage learning error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// POST /api/sage/advice - Get relevant insights for current void (WITH CHATGPT MEMORY)
app.post('/api/sage/advice', async (req, res) => {
    try {
        const { void_description, void_type, void_severity } = req.body;
        
        console.log('🔮 Sage providing advice for void type:', void_type);
        
        // 1. Get insights from SQLite knowledge base (past executed events)
        const dbInsights = await new Promise((resolve, reject) => {
            db.all(`
                SELECT 
                    sk.*,
                    o.execution_date as event_timestamp
                FROM sage_knowledge sk
                LEFT JOIN outcomes o ON sk.execution_id = o.execution_id
                WHERE sk.void_type = ?
                ORDER BY sk.success_score DESC, sk.created_at DESC
                LIMIT 5
            `, [void_type], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
        
        // 2. Query ChatGPT memory for semantic context
        let memoryInsights = null;
        try {
            const memoryResponse = await fetch('http://localhost:5000/search', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    query: void_description,
                    n_results: 3
                })
            });
            
            if (memoryResponse.ok) {
                memoryInsights = await memoryResponse.json();
                console.log('   📚 Found', memoryInsights.results.length, 'relevant past conversations');
            }
        } catch (memoryError) {
            console.log('   ⚠️  ChatGPT memory unavailable (continuing with DB only)');
        }
        
        // 3. Process database insights
        const insights = dbInsights.map(row => {
            const outcome = JSON.parse(row.outcome_json);
            return {
                execution_id: row.execution_id,
                event_date: row.event_timestamp,
                void_type: row.void_type,
                success_score: row.success_score,
                attendance: outcome.attendance,
                satisfaction: outcome.satisfaction,
                feedback: outcome.feedback,
                lessons_learned: outcome.lessons_learned
            };
        });
        
        // 4. Generate recommendations
        let recommendations = '';
        
        if (insights.length > 0) {
            const avgAttendance = insights
                .filter(i => i.attendance)
                .reduce((sum, i) => sum + i.attendance, 0) / insights.filter(i => i.attendance).length;
            
            const avgSatisfaction = insights
                .filter(i => i.satisfaction)
                .reduce((sum, i) => sum + i.satisfaction, 0) / insights.filter(i => i.satisfaction).length;
            
            recommendations += `📊 Based on ${insights.length} similar ${void_type} events:\n`;
            recommendations += `- Average attendance: ${avgAttendance ? Math.round(avgAttendance) : 'N/A'} people\n`;
            recommendations += `- Average satisfaction: ${avgSatisfaction ? avgSatisfaction.toFixed(1) : 'N/A'}/10\n`;
            recommendations += `- Success rate: ${insights.filter(i => i.success_score > 6).length}/${insights.length} events rated as successful\n\n`;
            
            // Deduplicate lessons
const uniqueLessons = [...new Set(insights.map(i => i.lessons_learned).filter(Boolean))];
const topLessons = uniqueLessons.slice(0, 3);
            if (topLessons.length > 0) {
                recommendations += `🎓 Key learnings from past events:\n`;
                recommendations += topLessons.map(l => `• ${l}`).join('\n');
            }
        }
        
        // 5. Add memory context if available
        if (memoryInsights && memoryInsights.results.length > 0) {
            recommendations += `\n\n💭 Relevant past thinking:\n`;
            memoryInsights.results.forEach(conv => {
                recommendations += `• "${conv.title}" (${conv.date})\n`;
            });
        }
        
        // 6. Return combined insights
        res.json({
            success: true,
            has_insights: insights.length > 0 || (memoryInsights && memoryInsights.results.length > 0),
            relevant_insights: insights,
            memory_context: memoryInsights ? memoryInsights.results : [],
            recommendations: recommendations || 'No past similar events found. This will be the first!',
            stats: insights.length > 0 ? {
                total_similar_events: insights.length,
                avg_attendance: insights.filter(i => i.attendance).reduce((sum, i) => sum + i.attendance, 0) / insights.filter(i => i.attendance).length || null,
                avg_satisfaction: insights.filter(i => i.satisfaction).reduce((sum, i) => sum + i.satisfaction, 0) / insights.filter(i => i.satisfaction).length || null,
                success_rate: (insights.filter(i => i.success_score > 6).length / insights.length * 100).toFixed(0) + '%'
            } : null
        });
        
    } catch (error) {
        console.error('❌ Sage advice error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});
// GET /api/sage/knowledge - View all Sage learnings (for debugging)
app.get('/api/sage/knowledge', (req, res) => {
    db.all(`
        SELECT 
            sk.*,
            o.execution_date as event_date,
            o.attendance,
            o.satisfaction
        FROM sage_knowledge sk
        LEFT JOIN outcomes o ON sk.execution_id = o.execution_id
        ORDER BY sk.created_at DESC
        LIMIT 50
    `, (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        
        res.json({
            total_learnings: rows.length,
            knowledge: rows
        });
    });
});


    // ... existing code ...
// ============================================
// TEST ENDPOINT (for testing Sage learning)
// ============================================

// POST /api/test/create-execution - Create mock execution for testing
app.post('/api/test/create-execution', async (req, res) => {
    try {
        const { 
            execution_id,
            user_input, 
            compass_output, 
            architect_output, 
            conductor_output 
        } = req.body;
        
        console.log('🧪 Creating test execution:', execution_id);
        
        db.run(`
            INSERT INTO executions (
                id,
                user_input,
                compass_output,
                architect_output,
                conductor_output,
                compass_timestamp,
                architect_timestamp,
                conductor_timestamp,
                processing_time_ms
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            execution_id,
            user_input,
            compass_output,
            architect_output,
            conductor_output,
            new Date().toISOString(),
            new Date().toISOString(),
            new Date().toISOString(),
            1500
        ], function(err) {
            if (err) {
                console.error('❌ Error creating test execution:', err);
                return res.status(500).json({ 
                    success: false, 
                    error: err.message 
                });
            }
            
            console.log('✅ Test execution created');
            
            res.json({
                success: true,
                execution_id: execution_id,
                message: 'Test execution created successfully'
            });
        });
        
    } catch (error) {
        console.error('❌ Test execution error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});


// ============================================
// PDF EXTRACTION ENDPOINT
// Add this to server.js after the test endpoint
// ============================================

// You'll need to install: npm install pdf-parse multer --break-system-packages

// Configure multer for file uploads (in-memory storage)
const upload = multer({ 
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// POST /api/outcomes/extract-pdf - Extract outcome data from PDF
app.post('/api/outcomes/extract-pdf', upload.single('pdf'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ 
                success: false, 
                error: 'No PDF file uploaded' 
            });
        }

        console.log('📄 Extracting data from PDF:', req.file.originalname);

        // Extract text from PDF using pdf.js-extract
const data = await pdfExtract.extractBuffer(req.file.buffer);
const pdfText = data.pages
    .map(page => page.content.map(item => item.str).join(' '))
    .join('\n');

console.log('✅ PDF text extracted, length:', pdfText.length);

        // Use LLM to extract structured data
        const response = await fetch('http://localhost:1234/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                messages: [
                    {
                        role: 'system',
                        content: `You are a data extraction assistant for the JARVIS event tracking system.

Your job: Extract event outcome data from documents and return structured JSON.

Extract these fields if present:
- execution_id: Any ID or reference number for the event
- event_name: Name/title of the event
- event_date: When the event happened
- executed: Whether the event actually happened (true/false)
- attendance: Number of people who attended
- satisfaction: Rating or satisfaction score (convert to 1-10 scale)
- feedback: Positive feedback, what worked well, participant comments
- lessons_learned: What could be improved, issues encountered, suggestions

CRITICAL RULES:
1. Only extract information that is EXPLICITLY stated in the document
2. If a field is not mentioned, set it to null
3. For satisfaction, convert any rating scale to 1-10 (e.g., "4/5 stars" = 8.0)
4. Return ONLY valid JSON, no markdown formatting, no explanations
5. If the document doesn't seem to be about an event outcome, return: {"error": "Not an event report"}

OUTPUT FORMAT (JSON only):
{
  "execution_id": "string or null",
  "event_name": "string or null",
  "event_date": "YYYY-MM-DD or null",
  "executed": true,
  "attendance": number or null,
  "satisfaction": number (1-10 scale) or null,
  "feedback": "string or null",
  "lessons_learned": "string or null"
}`
                    },
                    {
                        role: 'user',
                        content: `Extract event outcome data from this document:\n\n${pdfText}`
                    }
                ],
                temperature: 0.3,
                max_tokens: 1000,
                stream: false
            })
        });

        if (!response.ok) {
            throw new Error(`LM Studio returned ${response.status}`);
        }

        const llmData = await response.json();
        const extractedText = llmData.choices[0].message.content;

        console.log('🤖 LLM response:', extractedText);

        // Parse the JSON response
let extractedData;
try {
    // Aggressively clean the response
    let cleanedText = extractedText;
    
    // Remove markdown code blocks
    cleanedText = cleanedText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    
    // Remove any text before the first {
    const firstBrace = cleanedText.indexOf('{');
    if (firstBrace > 0) {
        cleanedText = cleanedText.substring(firstBrace);
    }
    
    // Remove any text after the last }
    const lastBrace = cleanedText.lastIndexOf('}');
    if (lastBrace > 0) {
        cleanedText = cleanedText.substring(0, lastBrace + 1);
    }
    
    cleanedText = cleanedText.trim();
    extractedData = JSON.parse(cleanedText);
        } catch (parseError) {
            console.error('❌ Failed to parse LLM response as JSON:', parseError);
            return res.status(500).json({
                success: false,
                error: 'Failed to parse extracted data',
                raw_response: extractedText
            });
        }

        // Check if document was recognized as an event report
        if (extractedData.error) {
            return res.json({
                success: false,
                error: extractedData.error,
                suggestion: 'This document does not appear to contain event outcome data. Please upload an event report or feedback document.'
            });
        }

        console.log('✅ Data extracted successfully');
        console.log('   Event:', extractedData.event_name || 'Unknown');
        console.log('   Attendance:', extractedData.attendance || 'N/A');
        console.log('   Satisfaction:', extractedData.satisfaction || 'N/A');

        res.json({
            success: true,
            extracted_data: extractedData,
            pdf_info: {
    filename: req.file.originalname,
    pages: data.pages.length,
    text_length: pdfText.length
}
        });

    } catch (error) {
        console.error('❌ PDF extraction error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});
// ============================================
// ADMIN DASHBOARD ENDPOINTS
// ============================================

// ============================================
// ADMIN DASHBOARD ENDPOINTS (UNIFIED VIEW)
// ============================================

// Admin dashboard - unified view of executions and outcomes
app.get('/api/admin/executions', (req, res) => {
    // Get all outcomes (both pipeline and PDF-only)
    db.all(`
        SELECT 
            o.execution_id,
            o.executed as outcome_status,
            o.execution_date as timestamp,
            o.attendance,
            o.satisfaction,
            o.feedback,
            o.lessons_learned,
            o.timestamp_logged,
            e.user_input,
            e.compass_output,
            e.architect_output,
            e.conductor_output,
            e.processing_time_ms,
            e.timestamp as pipeline_timestamp,
            CASE 
                WHEN e.id IS NOT NULL THEN 'pipeline'
                ELSE 'pdf'
            END as source_type
        FROM outcomes o
        LEFT JOIN executions e ON o.execution_id = e.id
        WHERE o.executed = 1
        ORDER BY o.timestamp_logged DESC
        LIMIT 100
    `, (err, rows) => {
        if (err) {
            console.error('❌ Database error:', err);
            res.status(500).json({ error: err.message });
        } else {
            const total = rows.length;
            const pipeline_events = rows.filter(r => r.source_type === 'pipeline').length;
            const pdf_events = rows.filter(r => r.source_type === 'pdf').length;
            
            const attendances = rows.filter(r => r.attendance).map(r => r.attendance);
            const avg_attendance = attendances.length > 0 ?
                Math.round(attendances.reduce((a, b) => a + b, 0) / attendances.length) : null;
            
            const satisfactions = rows.filter(r => r.satisfaction).map(r => r.satisfaction);
            const avg_satisfaction = satisfactions.length > 0 ?
                (satisfactions.reduce((a, b) => a + b, 0) / satisfactions.length).toFixed(1) : null;
            
            res.json({
                total,
                pipeline_events,
                pdf_events,
                avg_attendance,
                avg_satisfaction,
                executions: rows
            });
        }
    });
});
// Start the server
app.listen(PORT, () => {
    console.log(`🚀 JARVIS server running at http://localhost:${PORT}`);
    console.log(`🤖 Backend ready to connect to LM Studio`);
    console.log(`📡 LM Studio should be running at http://localhost:1234`);
    console.log(`\n💡 Test the server: http://localhost:${PORT}/api/health\n`);
});