# Telegram 当前视频下载扩展

下载 Telegram Web 媒体查看器里当前打开的视频，复用 Telegram Web 页面自身的登录态与 Service Worker，不需要复制视频链接。

## 安装

1. 在 Chrome 打开 `chrome://extensions`。
2. 开启右上角的「开发者模式」。
3. 点击「加载已解压的扩展程序」。
4. 选择本目录：`telegram-video-downloader-extension`。

## 使用

1. 登录 `https://web.telegram.org/a/`。
2. 在聊天中点击视频，使其在媒体查看器中打开。
3. 点击工具栏的「Telegram 当前视频下载」扩展图标。
4. 可修改文件名，点击「下载当前视频」。

下载会保存到 Chrome 的默认下载目录。扩展仅匹配 `web.telegram.org`，且不会上传视频或读取其他网站数据。
