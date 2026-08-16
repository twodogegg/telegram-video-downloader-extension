const downloadButton = document.querySelector('#download');
const filenameInput = document.querySelector('#filename');
const status = document.querySelector('#status');

filenameInput.value = `telegram-video-${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.mp4`;

downloadButton.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab?.id || !tab.url?.startsWith('https://web.telegram.org/')) {
    showStatus('请切换到 Telegram Web 页面后重试。', true);
    return;
  }

  const filename = normalizeFilename(filenameInput.value);
  downloadButton.disabled = true;
  showStatus('正在读取视频并生成下载文件…');

  try {
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      world: 'MAIN',
      func: downloadCurrentVideo,
      args: [filename]
    });
    if (!result?.ok) throw new Error(result?.error || '下载失败');
    showStatus(`已开始下载：${filename}（${formatBytes(result.total)}）`);
  } catch (error) {
    showStatus(error.message || '下载失败', true);
  } finally {
    downloadButton.disabled = false;
  }
});

function showStatus(message, isError = false) {
  status.textContent = message;
  status.className = isError ? 'error' : '';
}

function normalizeFilename(value) {
  const name = value.trim().replace(/[\\/:*?"<>|]/g, '_') || 'telegram-video.mp4';
  return name.toLowerCase().endsWith('.mp4') ? name : `${name}.mp4`;
}

function formatBytes(bytes) {
  return bytes < 1024 ** 2 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}

async function downloadCurrentVideo(filename) {
  const video = document.querySelector('#media-viewer-video');
  if (!video) return { ok: false, error: '未找到视频。请先点击目标视频打开媒体查看器。' };

  try { await video.play(); } catch (_) {}
  await new Promise(resolve => setTimeout(resolve, 800));
  const src = video.currentSrc || video.src;
  if (!src) return { ok: false, error: '当前视频没有可用媒体地址。' };

  const chunkSize = 524288;
  const first = await fetch(src, { headers: { Range: `bytes=0-${chunkSize - 1}` } });
  if (first.status !== 206) return { ok: false, error: `首段请求失败：HTTP ${first.status}` };

  const contentRange = first.headers.get('content-range');
  const total = Number(contentRange?.match(/\/(\d+)$/)?.[1]);
  if (!Number.isSafeInteger(total) || total <= 0) return { ok: false, error: '无法读取视频总大小。' };

  const parts = [await first.arrayBuffer()];
  for (let start = chunkSize; start < total; start += chunkSize * 4) {
    const batch = await Promise.all(Array.from({ length: 4 }, async (_, index) => {
      const offset = start + index * chunkSize;
      if (offset >= total) return null;
      const end = Math.min(offset + chunkSize - 1, total - 1);
      const response = await fetch(src, { headers: { Range: `bytes=${offset}-${end}` } });
      if (response.status !== 206) throw new Error(`分段 ${offset} 请求失败：HTTP ${response.status}`);
      return response.arrayBuffer();
    }));
    parts.push(...batch.filter(Boolean));
  }

  const url = URL.createObjectURL(new Blob(parts, { type: video.type || 'video/mp4' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return { ok: true, total };
}
