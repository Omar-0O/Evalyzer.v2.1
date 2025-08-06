// اسكريبت لفحص الملفات المطلوبة
const fs = require('fs');
const path = require('path');

console.log('🔍 Checking required files and folders...\n');

// فحص المجلدات والملفات
const checks = [
    { path: './public', type: 'directory', required: false },
    { path: './localhost+1-key.pem', type: 'file', required: false },
    { path: './localhost+1.pem', type: 'file', required: false },
    { path: './evalyzer.db', type: 'file', required: false },
    { path: './package.json', type: 'file', required: true }
];

checks.forEach(check => {
    const exists = fs.existsSync(check.path);
    const status = exists ? '✅' : (check.required ? '❌' : '⚠️');
    const message = exists ? 'EXISTS' : (check.required ? 'MISSING (REQUIRED)' : 'MISSING (OPTIONAL)');
    
    console.log(`${status} ${check.path} (${check.type}): ${message}`);
    
    if (exists && check.type === 'directory') {
        try {
            const files = fs.readdirSync(check.path);
            if (files.length > 0) {
                console.log(`   📁 Contents: ${files.join(', ')}`);
            } else {
                console.log(`   📁 Empty directory`);
            }
        } catch (err) {
            console.log(`   ❌ Cannot read directory: ${err.message}`);
        }
    }
});

console.log('\n📋 Recommendations:');
console.log('• If public folder is missing, create it: mkdir public');
console.log('• If SSL certificates are missing, the server will use HTTP');
console.log('• Database file will be created automatically');
