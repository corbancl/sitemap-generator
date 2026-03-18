// 获取当前标签页信息
document.addEventListener('DOMContentLoaded', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  if (tab) {
    document.getElementById('siteName').textContent = tab.title || '未知网站';
    document.getElementById('siteUrl').textContent = new URL(tab.url).hostname;
    
    // 尝试获取网站favicon
    try {
      const faviconUrl = `https://www.google.com/s2/favicons?domain=${new URL(tab.url).hostname}&sz=64`;
      document.getElementById('siteIcon').innerHTML = `<img src="${faviconUrl}" width="32" height="32" style="border-radius: 6px;">`;
    } catch (e) {
      document.getElementById('siteIcon').textContent = '🌐';
    }
  }
});

// 生成网站地图
let sitemapData = null;

document.getElementById('generateBtn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  if (!tab) {
    alert('无法获取当前页面信息');
    return;
  }
  
  const btn = document.getElementById('generateBtn');
  const progress = document.getElementById('progress');
  const progressFill = document.getElementById('progressFill');
  const progressText = document.getElementById('progressText');
  const result = document.getElementById('result');
  
  // 重置状态
  btn.disabled = true;
  btn.textContent = '🔍 扫描中...';
  progress.classList.add('active');
  result.classList.remove('active');
  
  const startTime = Date.now();
  
  try {
    // 更新进度
    progressFill.style.width = '30%';
    progressText.textContent = '正在注入扫描脚本...';
    
    // 执行内容脚本获取链接
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractAllLinks
    });
    
    progressFill.style.width = '70%';
    progressText.textContent = '正在处理数据...';
    
    const rawLinks = results[0].result || [];
    const baseUrl = new URL(tab.url);
    const baseHostname = normalizeHostname(baseUrl.hostname);
    
    console.log('原始链接数:', rawLinks.length);
    console.log('baseHostname:', baseHostname);
    
    // 使用Map进行去重和分类
    const urlMap = new Map();
    const internalSet = new Set();
    const externalSet = new Set();
    
    rawLinks.forEach(link => {
      try {
        // 处理相对URL和绝对URL
        let fullUrl;
        try {
          fullUrl = new URL(link.href, baseUrl.href);
        } catch (e) {
          return; // 跳过无效URL
        }
        
        const normalizedUrl = fullUrl.href;
        const normalizedHostname = normalizeHostname(fullUrl.hostname);
        
        // 跳过无效URL
        if (!normalizedHostname || normalizedHostname === '') {
          return;
        }
        
        // 创建链接数据
        const linkData = {
          url: normalizedUrl,
          path: fullUrl.pathname,
          title: link.title || '',
          text: link.text || '',
          hostname: normalizedHostname
        };
        
        // 已存在的跳过
        if (urlMap.has(normalizedUrl)) {
          return;
        }
        
        // 判断站内还是站外
        const isInternal = normalizedHostname === baseHostname;
        
        if (isInternal) {
          internalSet.add(normalizedUrl);
        } else {
          externalSet.add(normalizedUrl);
        }
        
        urlMap.set(normalizedUrl, linkData);
        
      } catch (e) {
        console.error('处理链接出错:', e);
      }
    });
    
    progressFill.style.width = '90%';
    progressText.textContent = '正在生成地图...';
    
    // 转换为数组
    const allLinksArray = Array.from(urlMap.values());
    const internalLinks = allLinksArray.filter(link => internalSet.has(link.url));
    const externalLinks = allLinksArray.filter(link => externalSet.has(link.url));
    
    console.log('总链接数(去重后):', allLinksArray.length);
    console.log('站内链接数:', internalLinks.length);
    console.log('站外链接数:', externalLinks.length);
    
    sitemapData = {
      baseUrl: baseUrl.href,
      domain: baseUrl.hostname,
      scanTime: new Date().toISOString(),
      totalLinks: allLinksArray.length,
      internalLinks: internalLinks,
      externalLinks: externalLinks,
      internalCount: internalLinks.length,
      externalCount: externalLinks.length
    };
    
    progressFill.style.width = '100%';
    
    const scanDuration = ((Date.now() - startTime) / 1000).toFixed(1);
    
    // 显示结果
    document.getElementById('totalLinks').textContent = sitemapData.totalLinks;
    document.getElementById('internalLinks').textContent = sitemapData.internalCount;
    document.getElementById('scanTime').textContent = scanDuration + 's';
    
    // 显示站外链接预览
    const externalPreview = document.getElementById('externalPreview');
    const externalList = document.getElementById('externalList');
    const externalCount = document.getElementById('externalCount');
    
    if (sitemapData.externalCount > 0) {
      externalCount.textContent = sitemapData.externalCount;
      externalList.innerHTML = '';
      
      // 显示前10条站外链接
      const displayCount = Math.min(10, sitemapData.externalLinks.length);
      for (let i = 0; i < displayCount; i++) {
        const link = sitemapData.externalLinks[i];
        const item = document.createElement('div');
        item.className = 'external-item';
        item.innerHTML = `<a href="${escapeHtml(link.url)}" target="_blank" title="${escapeHtml(link.url)}">${escapeHtml(link.url)}</a>`;
        externalList.appendChild(item);
      }
      
      if (sitemapData.externalLinks.length > 10) {
        const more = document.createElement('div');
        more.className = 'external-item';
        more.style.color = '#999';
        more.style.fontStyle = 'italic';
        more.textContent = `... 还有 ${sitemapData.externalLinks.length - 10} 条链接`;
        externalList.appendChild(more);
      }
      
      externalPreview.classList.add('active');
    } else {
      externalPreview.classList.remove('active');
    }
    
    result.classList.add('active');
    
  } catch (error) {
    console.error('生成失败:', error);
    progressText.textContent = '生成失败: ' + error.message;
    progressFill.style.background = '#e74c3c';
  } finally {
    btn.disabled = false;
    btn.textContent = '🚀 重新生成网站地图';
    progress.classList.remove('active');
  }
});

// 标准化域名（移除www.前缀）
function normalizeHostname(hostname) {
  if (!hostname) return '';
  // 移除 www. 前缀
  if (hostname.startsWith('www.')) {
    return hostname.substring(4);
  }
  return hostname;
}

// 提取页面所有链接的函数（在页面上下文中执行）
function extractAllLinks() {
  const links = [];
  const anchorElements = document.querySelectorAll('a[href]');
  
  anchorElements.forEach(a => {
    const href = a.getAttribute('href');
    
    // 过滤无效href
    if (!href) return;
    
    // 跳过 javascript:、mailto:、tel:、#（本页锚点）
    const lowerHref = href.toLowerCase();
    if (lowerHref.startsWith('javascript:') || 
        lowerHref.startsWith('mailto:') || 
        lowerHref.startsWith('tel:') ||
        lowerHref.startsWith('ftp:') ||
        lowerHref.startsWith('file:')) {
      return;
    }
    
    // 跳过纯锚点链接（以#开头但不是#开头）
    if (href === '#' || (href.startsWith('#') && href.length === 1)) {
      return;
    }
    
    // 获取链接文本
    let text = '';
    try {
      text = a.textContent.trim().substring(0, 100);
    } catch (e) {
      text = '';
    }
    
    // 获取title属性
    let title = '';
    try {
      title = a.getAttribute('title') || '';
    } catch (e) {
      title = '';
    }
    
    links.push({
      href: href,
      title: title,
      text: text
    });
  });
  
  return links;
}

// 预览按钮
document.getElementById('previewBtn').addEventListener('click', () => {
  if (!sitemapData) return;
  
  const format = document.querySelector('input[name="format"]:checked').value;
  let content = '';
  
  switch (format) {
    case 'xml':
      content = generateXML(sitemapData);
      break;
    case 'json':
      content = JSON.stringify(sitemapData, null, 2);
      break;
    case 'txt':
      content = generateTXT(sitemapData);
      break;
    case 'csv':
      content = generateCSV(sitemapData);
      break;
  }
  
  // 在新标签页打开预览
  const previewWindow = window.open('', '_blank');
  previewWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>网站地图预览 - ${sitemapData.domain}</title>
      <style>
        body { font-family: monospace; padding: 20px; background: #1e1e1e; color: #d4d4d4; }
        pre { white-space: pre-wrap; word-wrap: break-word; }
      </style>
    </head>
    <body>
      <pre>${escapeHtml(content)}</pre>
    </body>
    </html>
  `);
});

// 下载按钮
document.getElementById('downloadBtn').addEventListener('click', () => {
  if (!sitemapData) return;
  
  const format = document.querySelector('input[name="format"]:checked').value;
  let content = '';
  let filename = `sitemap-${sitemapData.domain}`;
  let mimeType = '';
  
  switch (format) {
    case 'xml':
      content = generateXML(sitemapData);
      filename += '.xml';
      mimeType = 'application/xml';
      break;
    case 'json':
      content = JSON.stringify(sitemapData, null, 2);
      filename += '.json';
      mimeType = 'application/json';
      break;
    case 'txt':
      content = generateTXT(sitemapData);
      filename += '.txt';
      mimeType = 'text/plain';
      break;
    case 'csv':
      content = generateCSV(sitemapData);
      filename += '.csv';
      mimeType = 'text/csv';
      break;
  }
  
  // 创建下载
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
});

// 生成XML格式 - 使用站内链接
function generateXML(data) {
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  
  // 使用内部链接数量
  const linksToExport = data.internalLinks.length > 0 ? data.internalLinks : data.externalLinks;
  
  linksToExport.forEach(link => {
    xml += '  <url>\n';
    xml += `    <loc>${escapeXml(link.url)}</loc>\n`;
    xml += `    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>\n`;
    xml += '    <changefreq>weekly</changefreq>\n';
    xml += '    <priority>0.8</priority>\n';
    xml += '  </url>\n';
  });
  
  xml += '</urlset>';
  return xml;
}

// 生成TXT格式 - 使用总链接
function generateTXT(data) {
  let txt = `# 网站地图 - ${data.domain}\n`;
  txt += `# 生成时间: ${data.scanTime}\n`;
  txt += `# 总链接数: ${data.totalLinks}\n`;
  txt += `# 站内链接: ${data.internalCount}\n`;
  txt += `# 站外链接: ${data.externalCount}\n`;
  txt += '='.repeat(50) + '\n\n';
  
  // 优先显示站内链接
  txt += '## 站内链接\n';
  if (data.internalLinks.length > 0) {
    data.internalLinks.forEach(link => {
      txt += `${link.url}\n`;
    });
  } else {
    txt += '(无站内链接)\n';
  }
  
  txt += '\n## 站外链接\n';
  if (data.externalLinks.length > 0) {
    data.externalLinks.forEach(link => {
      txt += `${link.url}\n`;
    });
  } else {
    txt += '(无站外链接)\n';
  }
  
  return txt;
}

// 生成CSV格式 - 使用总链接
function generateCSV(data) {
  let csv = 'URL,Type,Path,Title\n';
  
  // 站内链接
  data.internalLinks.forEach(link => {
    const titleText = (link.title || link.text || '').replace(/"/g, '""');
    csv += `"${link.url}","internal","${escapeCsv(link.path)}","${titleText}"\n`;
  });
  
  // 站外链接
  data.externalLinks.forEach(link => {
    const titleText = (link.title || link.text || '').replace(/"/g, '""');
    csv += `"${link.url}","external","${escapeCsv(link.path)}","${titleText}"\n`;
  });
  
  return csv;
}

// CSV转义
function escapeCsv(text) {
  if (!text) return '';
  return text.replace(/"/g, '""');
}

// HTML转义
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// XML转义
function escapeXml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
