// كود تجريبي للتأكد من أن كل شيء يعمل
const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = 3001; // غيرنا البورت علشان ميتعارضش مع الخادم الأصلي

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// إنشاء مجلد public إذا لم يكن موجوداً
const publicPath = path.join(__dirname, "public");
console.log(`📁 Looking for public folder at: ${publicPath}`);

try {
    app.use(express.static(publicPath));
    console.log("✅ Static files middleware added");
} catch (error) {
    console.log("⚠️ Could not set up static files:", error.message);
}

// مسار اختبار الصفحة الرئيسية
app.get('/', (req, res) => {
    console.log("🏠 Root route accessed");
    
    // جرب ترسل ملف index.html إذا كان موجود
    const indexPath = path.join(__dirname, "public", "index.html");
    
    try {
        res.sendFile(indexPath);
    } catch (error) {
        // إذا مفيش ملف، ارسل JSON
        res.json({ 
            success: true, 
            message: "Server is working!",
            timestamp: new Date().toISOString(),
            availableFiles: "Check /files endpoint"
        });
    }
});

// مسار لعرض الملفات الموجودة
app.get('/files', (req, res) => {
    const fs = require('fs');
    try {
        const files = fs.readdirSync(path.join(__dirname, "public"));
        res.json({
            success: true,
            message: "Files in public folder:",
            files: files,
            access: files.map(file => `http://localhost:${PORT}/${file}`)
        });
    } catch (error) {
        res.json({
            success: false,
            message: "Could not read public folder",
            error: error.message
        });
    }
});

// مسار اختبار آخر
app.get('/test', (req, res) => {
    console.log("🧪 Test route accessed");
    res.json({ 
        success: true, 
        message: "Test endpoint working!",
        server: "Express",
        port: PORT,
        publicFolder: publicPath
    });
});

// مسار اختبار API
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: "API is healthy",
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// معالج 404
app.use('*', (req, res) => {
    console.log(`❌ 404 - Route not found: ${req.originalUrl}`);
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.originalUrl}`,
        availableRoutes: ['/', '/test', '/files', '/api/health'],
        suggestion: "Try visiting the root URL first"
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('❌ Server error:', err);
    res.status(500).json({
        success: false,
        message: 'Server error occurred',
        error: err.message
    });
});

// Start server (HTTP أولاً للتجربة)
const server = app.listen(PORT, '0.0.0.0', () => {
    console.log('='.repeat(70));
    console.log('🚀 DEBUG SERVER STARTED SUCCESSFULLY!');
    console.log(`✅ Server running on: http://localhost:${PORT}`);
    console.log('='.repeat(70));
    console.log('📍 Try these URLs in your browser:');
    console.log(`   🏠 http://localhost:${PORT}/                 (Homepage)`);
    console.log(`   📂 http://localhost:${PORT}/files            (List files)`);
    console.log(`   🧪 http://localhost:${PORT}/test             (Test endpoint)`);
    console.log(`   ❤️  http://localhost:${PORT}/api/health       (Health check)`);
    console.log(`   📄 http://localhost:${PORT}/index.html       (Direct file access)`);
    console.log('='.repeat(70));
    console.log('📋 Your public files should be accessible at:');
    
    // اعرض بعض الملفات المهمة
    const importantFiles = ['index.html', 'login.html', 'Register.html', 'analysis-camera.html'];
    importantFiles.forEach(file => {
        console.log(`   📄 http://localhost:${PORT}/${file}`);
    });
    
    console.log('='.repeat(70));
    console.log('💡 If you see this message, your server setup is working correctly!');
    console.log('💡 Press Ctrl+C to stop the server');
    console.log('='.repeat(70));
});

// Handle server errors
server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.log(`❌ Port ${PORT} is already in use!`);
        console.log('💡 Try a different port or close the other server');
        console.log('💡 You can change the PORT variable at the top of this file');
    } else {
        console.log('❌ Server error:', err);
    }
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n👋 Shutting down debug server...');
    server.close(() => {
        console.log('✅ Server closed successfully');
        process.exit(0);
    });
});

console.log('🔄 Starting debug server...');