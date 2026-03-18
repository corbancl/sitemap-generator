// 后台服务工作者
chrome.runtime.onInstalled.addListener(() => {
  console.log('网站地图生成器已安装');
});

// 监听来自内容脚本的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getLinks') {
    // 可以在这里处理更复杂的链接获取逻辑
    sendResponse({ success: true });
  }
  return true;
});
