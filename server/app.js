const express = require('express');
const session = require('express-session');
const RedisStore = require('connect-redis').default;
const redis = require('redis');
const { Pool } = require('pg');
const os = require('os');
const path = require('path');

// Buat aplikasi Express
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware dasar
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Setup Redis client
let redisClient;
try {
    redisClient = redis.createClient({
        url: process.env.REDIS_URL || 'redis://localhost:6379'
    });
    
    redisClient.on('error', (err) => {
        console.log('Redis error:', err);
    });
    
    redisClient.on('connect', () => {
        console.log('Connected to Redis');
    });
    
    redisClient.connect().catch(console.error);
} catch (error) {
    console.log('Redis connection error:', error);
}

// Setup session dengan Redis store
const sessionConfig = {
    store: redisClient ? new RedisStore({ client: redisClient }) : null,
    secret: process.env.SESSION_SECRET || 'my-secret-key-123',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        maxAge: 1000 * 60 * 60 * 24 // 1 hari
    }
};

// Jika Redis tidak ada, gunakan memory store
if (!sessionConfig.store) {
    console.log('Using memory store for sessions (Redis not available)');
    delete sessionConfig.store;
}

app.use(session(sessionConfig));

// Setup database connection pool
let pool;
try {
    pool = new Pool({
        connectionString: process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/mydb',
        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 2000,
    });
    
    // Test koneksi database
    pool.query('SELECT NOW()')
        .then(() => console.log('Connected to PostgreSQL'))
        .catch(err => console.log('PostgreSQL connection error:', err.message));
} catch (error) {
    console.log('Database pool error:', error);
}

// Helper function untuk query database dengan fallback
async function queryDatabase(sql, params = []) {
    if (!pool) {
        throw new Error('Database not connected');
    }
    
    try {
        const result = await pool.query(sql, params);
        return result;
    } catch (error) {
        console.error('Database query error:', error.message);
        throw error;
    }
}

// ==================== ROUTES ====================

// Home page - Dashboard
app.get('/', (req, res) => {
    // Hitung kunjungan
    req.session.visits = (req.session.visits || 0) + 1;
    
    // Dapatkan hostname instance
    const hostname = os.hostname();
    const instanceId = hostname || `instance-${process.pid}`;
    
    // Info sistem
    const systemInfo = {
        instance: instanceId,
        nodeVersion: process.version,
        platform: process.platform,
        memory: {
            used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + ' MB',
            total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024) + ' MB'
        },
        uptime: Math.round(process.uptime()) + ' seconds',
        cpuCores: os.cpus().length
    };
    
    // Render HTML
    const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Scalable Web App Demo</title>
        <style>
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            }
            
            body {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                min-height: 100vh;
                padding: 20px;
            }
            
            .container {
                max-width: 1200px;
                margin: 0 auto;
            }
            
            .header {
                text-align: center;
                margin-bottom: 40px;
                color: white;
            }
            
            .header h1 {
                font-size: 2.5rem;
                margin-bottom: 10px;
            }
            
            .header p {
                font-size: 1.1rem;
                opacity: 0.9;
            }
            
            .dashboard {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
                gap: 20px;
                margin-bottom: 30px;
            }
            
            .card {
                background: white;
                border-radius: 15px;
                padding: 25px;
                box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
                transition: transform 0.3s ease;
            }
            
            .card:hover {
                transform: translateY(-5px);
            }
            
            .card h2 {
                color: #333;
                margin-bottom: 20px;
                padding-bottom: 10px;
                border-bottom: 2px solid #f0f0f0;
                display: flex;
                align-items: center;
                gap: 10px;
            }
            
            .card h2 i {
                font-size: 1.5rem;
            }
            
            .info-item {
                margin-bottom: 15px;
                padding: 10px;
                background: #f8f9fa;
                border-radius: 8px;
                display: flex;
                justify-content: space-between;
                align-items: center;
            }
            
            .info-label {
                font-weight: 600;
                color: #555;
            }
            
            .info-value {
                font-weight: 700;
                color: #667eea;
                background: #eef2ff;
                padding: 5px 10px;
                border-radius: 5px;
            }
            
            .controls {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                gap: 15px;
                margin-top: 30px;
            }
            
            .btn {
                padding: 15px 25px;
                background: #4CAF50;
                color: white;
                text-decoration: none;
                border-radius: 10px;
                text-align: center;
                font-weight: 600;
                transition: all 0.3s ease;
                border: none;
                cursor: pointer;
                font-size: 1rem;
            }
            
            .btn:hover {
                background: #45a049;
                transform: scale(1.05);
            }
            
            .btn-blue {
                background: #2196F3;
            }
            
            .btn-blue:hover {
                background: #1976D2;
            }
            
            .btn-purple {
                background: #9C27B0;
            }
            
            .btn-purple:hover {
                background: #7B1FA2;
            }
            
            .btn-orange {
                background: #FF9800;
            }
            
            .btn-orange:hover {
                background: #F57C00;
            }
            
            .instance-badge {
                display: inline-block;
                padding: 5px 15px;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                border-radius: 20px;
                font-weight: bold;
                margin-left: 10px;
            }
            
            .session-info {
                background: #fff3cd;
                border-left: 4px solid #ffc107;
                padding: 15px;
                border-radius: 8px;
                margin-top: 20px;
            }
            
            .footer {
                text-align: center;
                margin-top: 40px;
                color: white;
                opacity: 0.8;
                font-size: 0.9rem;
            }
            
            @media (max-width: 768px) {
                .dashboard {
                    grid-template-columns: 1fr;
                }
                
                .controls {
                    grid-template-columns: 1fr;
                }
            }
        </style>
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1><i class="fas fa-expand-arrows-alt"></i> Scalable Web Application</h1>
                <p>Demonstrasi Load Balancing & Auto-Scaling</p>
                <div style="margin-top: 10px;">
                    <span class="instance-badge">
                        <i class="fas fa-server"></i> ${systemInfo.instance}
                    </span>
                </div>
            </div>
            
            <div class="dashboard">
                <!-- Card 1: System Info -->
                <div class="card">
                    <h2><i class="fas fa-info-circle"></i> System Information</h2>
                    <div class="info-item">
                        <span class="info-label">Instance ID:</span>
                        <span class="info-value">${systemInfo.instance}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Node.js Version:</span>
                        <span class="info-value">${systemInfo.nodeVersion}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">CPU Cores:</span>
                        <span class="info-value">${systemInfo.cpuCores}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Memory Usage:</span>
                        <span class="info-value">${systemInfo.memory.used} / ${systemInfo.memory.total}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Uptime:</span>
                        <span class="info-value">${systemInfo.uptime}</span>
                    </div>
                </div>
                
                <!-- Card 2: Session Info -->
                <div class="card">
                    <h2><i class="fas fa-user-circle"></i> Session Information</h2>
                    <div class="info-item">
                        <span class="info-label">Session ID:</span>
                        <span class="info-value">${req.session.id.substring(0, 15)}...</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Visit Count:</span>
                        <span class="info-value">${req.session.visits}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Session Store:</span>
                        <span class="info-value">${redisClient ? 'Redis' : 'Memory'}</span>
                    </div>
                    <div class="session-info">
                        <i class="fas fa-lightbulb"></i> 
                        <strong>Tip:</strong> Refresh halaman ini untuk melihat load balancing bekerja!
                        Setiap refresh mungkin dilayani oleh instance yang berbeda.
                    </div>
                </div>
            </div>
            
            <!-- Control Panel -->
            <div class="card">
                <h2><i class="fas fa-sliders-h"></i> Test Controls</h2>
                <p style="margin-bottom: 20px; color: #666;">
                    Gunakan tombol berikut untuk menguji berbagai fitur aplikasi:
                </p>
                
                <div class="controls">
                    <a href="/health" class="btn btn-blue">
                        <i class="fas fa-heartbeat"></i> Health Check
                    </a>
                    <a href="/users" class="btn btn-purple">
                        <i class="fas fa-database"></i> Test Database
                    </a>
                    <a href="/cache-test" class="btn btn-orange">
                        <i class="fas fa-bolt"></i> Test Cache
                    </a>
                    <a href="/heavy" class="btn" style="background: #f44336;">
                        <i class="fas fa-cogs"></i> Heavy Task
                    </a>
                    <a href="/metrics" class="btn" style="background: #607d8b;">
                        <i class="fas fa-chart-line"></i> Metrics
                    </a>
                    <button onclick="location.reload()" class="btn" style="background: #009688;">
                        <i class="fas fa-sync-alt"></i> Refresh Page
                    </button>
                </div>
            </div>
            
            <!-- Status Panel -->
            <div class="card">
                <h2><i class="fas fa-clipboard-check"></i> Service Status</h2>
                <div style="display: flex; gap: 15px; flex-wrap: wrap;">
                    <div style="padding: 10px 20px; background: #e8f5e9; border-radius: 8px;">
                        <i class="fas fa-check-circle" style="color: #4CAF50;"></i>
                        <strong>Web Server:</strong> Running
                    </div>
                    <div style="padding: 10px 20px; background: ${pool ? '#e8f5e9' : '#ffebee'}; border-radius: 8px;">
                        <i class="fas fa-${pool ? 'check-circle' : 'exclamation-circle'}" 
                           style="color: ${pool ? '#4CAF50' : '#f44336'};"></i>
                        <strong>Database:</strong> ${pool ? 'Connected' : 'Disconnected'}
                    </div>
                    <div style="padding: 10px 20px; background: ${redisClient ? '#e8f5e9' : '#fff3e0'}; border-radius: 8px;">
                        <i class="fas fa-${redisClient ? 'check-circle' : 'exclamation-triangle'}" 
                           style="color: ${redisClient ? '#4CAF50' : '#FF9800'};"></i>
                        <strong>Redis Cache:</strong> ${redisClient ? 'Connected' : 'Memory Only'}
                    </div>
                </div>
            </div>
            
            <div class="footer">
                <p>Scalable Web App Demo • Node.js + Express + Docker • ${new Date().getFullYear()}</p>
                <p style="margin-top: 5px; font-size: 0.8rem;">
                    Untuk scaling: Jalankan <code>docker-compose up --scale web=3</code>
                </p>
            </div>
        </div>
        
        <script>
            // Auto-refresh metrics setiap 10 detik
            setInterval(() => {
                fetch('/health')
                    .then(response => response.json())
                    .then(data => {
                        console.log('Health check:', data.status);
                    })
                    .catch(err => console.log('Health check failed:', err));
            }, 10000);
            
            // Alert jika session berubah instance
            let lastInstance = '${systemInfo.instance}';
            window.addEventListener('load', () => {
                const currentInstance = '${systemInfo.instance}';
                if (lastInstance && lastInstance !== currentInstance) {
                    console.log('Instance changed:', lastInstance, '→', currentInstance);
                    showNotification('Load balanced to new instance: ' + currentInstance);
                }
            });
            
            function showNotification(message) {
                if ('Notification' in window && Notification.permission === 'granted') {
                    new Notification('Load Balancing Alert', {
                        body: message,
                        icon: 'https://cdn-icons-png.flaticon.com/512/1006/1006771.png'
                    });
                }
            }
        </script>
    </body>
    </html>
    `;
    
    res.send(html);
});

// Health check endpoint
app.get('/health', (req, res) => {
    const health = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        instance: os.hostname() || `instance-${process.pid}`,
        service: 'Scalable Web App',
        version: '1.0.0',
        checks: {
            database: pool ? 'connected' : 'disconnected',
            redis: redisClient ? 'connected' : 'disconnected',
            memory: {
                heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + ' MB',
                heapTotal: Math.round(process.memoryUsage().heapTotal / 1024 / 1024) + ' MB',
                rss: Math.round(process.memoryUsage().rss / 1024 / 1024) + ' MB'
            },
            uptime: process.uptime() + ' seconds',
            load: os.loadavg()
        }
    };
    
    res.json(health);
});

// Metrics endpoint
app.get('/metrics', (req, res) => {
    const metrics = {
        timestamp: new Date().toISOString(),
        instance: os.hostname() || `instance-${process.pid}`,
        system: {
            cpu: {
                cores: os.cpus().length,
                load: os.loadavg()
            },
            memory: {
                total: Math.round(os.totalmem() / 1024 / 1024) + ' MB',
                free: Math.round(os.freemem() / 1024 / 1024) + ' MB',
                used: Math.round((os.totalmem() - os.freemem()) / 1024 / 1024) + ' MB'
            },
            uptime: os.uptime() + ' seconds'
        },
        process: {
            pid: process.pid,
            memory: process.memoryUsage(),
            uptime: process.uptime() + ' seconds',
            nodeVersion: process.version
        },
        requests: {
            total: req.session.visits || 0,
            sessionId: req.session.id
        }
    };
    
    res.json(metrics);
});

// Test database endpoint
app.get('/users', async (req, res) => {
    try {
        // Coba buat tabel jika belum ada
        await queryDatabase(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100),
                email VARCHAR(100),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        
        // Insert sample data jika kosong
        const countResult = await queryDatabase('SELECT COUNT(*) FROM users');
        if (parseInt(countResult.rows[0].count) === 0) {
            await queryDatabase(`
                INSERT INTO users (name, email) VALUES 
                ('Alice Johnson', 'alice@example.com'),
                ('Bob Smith', 'bob@example.com'),
                ('Charlie Brown', 'charlie@example.com')
            `);
        }
        
        // Get all users
        const result = await queryDatabase('SELECT * FROM users ORDER BY id');
        
        res.json({
            success: true,
            instance: os.hostname() || `instance-${process.pid}`,
            data: result.rows,
            count: result.rowCount,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message,
            message: 'Database error - check if PostgreSQL is running',
            instance: os.hostname() || `instance-${process.pid}`
        });
    }
});

// Test cache endpoint
app.get('/cache-test', async (req, res) => {
    const cacheKey = 'test_data';
    const instanceId = os.hostname() || `instance-${process.pid}`;
    
    try {
        if (redisClient) {
            // Cek cache di Redis
            const cached = await redisClient.get(cacheKey);
            
            if (cached) {
                return res.json({
                    success: true,
                    source: 'redis_cache',
                    data: JSON.parse(cached),
                    instance: instanceId,
                    message: 'Data retrieved from Redis cache',
                    timestamp: new Date().toISOString()
                });
            }
            
            // Jika tidak ada di cache, buat data baru
            const newData = {
                message: 'Hello from cached endpoint!',
                value: Math.random(),
                generatedAt: new Date().toISOString(),
                instance: instanceId
            };
            
            // Simpan ke cache dengan TTL 30 detik
            await redisClient.setEx(cacheKey, 30, JSON.stringify(newData));
            
            res.json({
                success: true,
                source: 'database',
                data: newData,
                instance: instanceId,
                message: 'Data generated and cached in Redis',
                timestamp: new Date().toISOString()
            });
        } else {
            // Fallback jika Redis tidak tersedia
            res.json({
                success: true,
                source: 'memory',
                data: {
                    message: 'Redis not available, using memory fallback',
                    value: Math.random(),
                    instance: instanceId,
                    timestamp: new Date().toISOString()
                },
                instance: instanceId,
                message: 'Redis is not connected - using memory storage'
            });
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message,
            instance: instanceId
        });
    }
});

// Heavy task endpoint (simulasi CPU-intensive)
app.get('/heavy', (req, res) => {
    const startTime = Date.now();
    
    // Simulasi task berat
    let result = 0;
    const iterations = 5000000; // 5 juta iterasi
    
    for (let i = 0; i < iterations; i++) {
        result += Math.sqrt(i) * Math.sin(i) * Math.cos(i);
    }
    
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    res.json({
        success: true,
        task: 'cpu_intensive_calculation',
        result: result.toFixed(6),
        duration: duration + ' ms',
        iterations: iterations,
        instance: os.hostname() || `instance-${process.pid}`,
        timestamp: new Date().toISOString(),
        warning: 'This was a CPU-intensive task. In production, monitor CPU usage!'
    });
});

// Endpoint untuk test load balancing
app.get('/api/instance', (req, res) => {
    res.json({
        instance: os.hostname() || `instance-${process.pid}`,
        pid: process.pid,
        port: PORT,
        timestamp: new Date().toISOString(),
        memory: {
            heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + ' MB'
        }
    });
});

// Simple echo endpoint untuk testing
app.post('/api/echo', (req, res) => {
    res.json({
        success: true,
        message: 'Request received',
        data: req.body,
        instance: os.hostname() || `instance-${process.pid}`,
        timestamp: new Date().toISOString()
    });
});

// Endpoint untuk reset session
app.get('/reset', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ error: 'Could not destroy session' });
        }
        res.redirect('/');
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err.stack);
    res.status(500).json({
        error: 'Something went wrong!',
        message: err.message,
        instance: os.hostname() || `instance-${process.pid}`
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        error: 'Not Found',
        message: `Route ${req.url} not found`,
        instance: os.hostname() || `instance-${process.pid}`,
        timestamp: new Date().toISOString()
    });
});

// Start server
const server = app.listen(PORT, () => {
    console.log(`✅ Server running on port ${PORT}`);
    console.log(`🌐 Instance: ${os.hostname() || `instance-${process.pid}`}`);
    console.log(`📊 Health check: http://localhost:${PORT}/health`);
    console.log(`🎯 Dashboard: http://localhost:${PORT}/`);
    console.log(`🔄 Load balancing test: Refresh the page multiple times`);
    
    // Tampilkan info tambahan
    console.log('\n📈 System Information:');
    console.log(`   CPU Cores: ${os.cpus().length}`);
    console.log(`   Total Memory: ${Math.round(os.totalmem() / 1024 / 1024)} MB`);
    console.log(`   Platform: ${process.platform}`);
    console.log(`   Node.js: ${process.version}`);
    
    console.log('\n🚀 Ready for scaling!');
    console.log('   To scale horizontally: docker-compose up --scale web=3');
    console.log('   Then refresh dashboard to see load balancing in action\n');
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully...');
    server.close(() => {
        console.log('Server closed');
        if (pool) pool.end();
        if (redisClient) redisClient.quit();
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('SIGINT received, shutting down...');
    server.close(() => {
        console.log('Server closed');
        if (pool) pool.end();
        if (redisClient) redisClient.quit();
        process.exit(0);
    });
});

module.exports = app;