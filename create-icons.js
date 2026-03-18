// 简单的图标生成脚本
const fs = require('fs');

// 创建简单的SVG图标
const sizes = [16, 32, 48, 128];

sizes.forEach(size => {
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${size}" height="${size}" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#667eea"/>
      <stop offset="100%" style="stop-color:#764ba2"/>
    </linearGradient>
  </defs>
  <rect width="128" height="128" rx="24" fill="url(#grad)"/>
  <text x="64" y="72" font-size="70" text-anchor="middle" fill="white">🗺️</text>
</svg>`;
  
  fs.writeFileSync(`icons/icon${size}.svg`, svg);
  console.log(`Created icon${size}.svg`);
});

console.log('Icons created! Please convert SVG to PNG for Chrome extension.');
