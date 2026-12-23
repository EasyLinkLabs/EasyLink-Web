// All four links work without this script. Browser hints never select or start a download.
(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const agent = navigator.userAgent;
  let device;
  if (/iPhone|iPod|iPad/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1)) {
    device = ['ios', '检测到 iOS。开发包未签名，无法直接安装。', 'apple'];
  } else if (/Android/.test(agent) && !/Windows Phone/.test(agent)) {
    device = ['android', '这台安卓设备请选 APK，需支持 64 位应用。', 'android'];
  } else if (/Windows NT/.test(agent) && !/Windows Phone|ARM/i.test(agent)) {
    device = ['windows', '这台 Windows 电脑请选 EXE，先确认处理器为 x64。', 'windows'];
  } else if (/Macintosh/.test(agent)) {
    device = ['mac', '检测到 Mac。仅提供未经公证的开发版。', 'apple'];
  }

  if (device) {
    byId(device[0]).classList.add('current');
    byId('device-hint').textContent = device[1];
    byId('install-' + device[2]).open = true;
  }

  const api = 'https://api.github.com/repos/EasyLinkLabs/EasyLink/releases';
  const releases = 'https://github.com/EasyLinkLabs/EasyLink/releases';
  const mainFiles = ['EasyLink-Android.apk', 'EasyLink-Setup-x64.exe', 'SHA256SUMS.txt'];
  const windowsFiles = ['EasyLink-Setup-x64.exe', 'SHA256SUMS.txt'];
  const windowsTag = byId('windows-link').href.split('/').pop();
  const windowsPattern = /^windows-(v\d+\.\d+\.\d+)-preview\.(\d+)$/;
  const appleFiles = ['EasyLink-macOS.dmg', 'EasyLink-macOS.zip', 'EasyLink-iOS-unsigned.ipa', 'SHA256SUMS.txt'];

  // Never follow URLs from release notes or assets. Require a complete published set
  // from the expected project, then construct every URL from a validated tag.
  function parseRelease(item) {
    if (!item || item.draft !== false || typeof item.tag_name !== 'string' ||
        typeof item.published_at !== 'string' || !Number.isFinite(Date.parse(item.published_at)) ||
        !Array.isArray(item.assets)) return null;
    const tag = item.tag_name;
    const apple = /^apple-(v\d+\.\d+\.\d+)-dev\.(\d+)$/.exec(tag);
    const windows = windowsPattern.exec(tag);
    const main = typeof item.name === 'string' && /^EasyLink (v\d+\.\d+\.\d+) 测试版 · (build-\d+)$/.exec(item.name);
    if (item.prerelease !== Boolean(apple || windows)) return null;
    // Versions up to 0.7 used build-N tags. From 0.8 the tag is the version itself.
    if (!apple && !windows && (!main || (main[1] !== tag && main[2] !== tag))) return null;
    const url = releases + '/tag/' + tag;
    const prefix = releases + '/download/' + tag + '/';
    if (item.html_url !== url) return null;
    const files = apple ? appleFiles : windows ? windowsFiles : mainFiles;
    for (const file of files) {
      const matches = item.assets.filter(asset => asset && asset.name === file);
      const asset = matches[0];
      if (matches.length !== 1 || asset.state !== 'uploaded' || !Number.isSafeInteger(asset.size) ||
          asset.size <= 0 || asset.browser_download_url !== prefix + file) return null;
    }
    const note = typeof item.body === 'string' && /^\*\*本轮更新\*\*[ \t　]*([^\r\n]{1,360})$/m.exec(item.body);
    return {
      tag, url, prefix, apple: Boolean(apple), windows: Boolean(windows), date: item.published_at,
      build: apple || windows ? null : main[2],
      label: apple ? apple[1] + ' 开发版 ' + apple[2] :
        windows ? windows[1] + ' 预览版 ' + windows[2] : main[1],
      note: note ? note[1].trim() : ''
    };
  }

  async function request(path) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch(api + path, {
        signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error'
      });
      return response.ok ? await response.json() : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  function showHistory(rows) {
    const list = byId('history');
    const descriptions = new Map(Array.from(list.children, item => [
      item.querySelector('a').href, item.querySelector('p').textContent
    ]));
    list.textContent = '';
    for (const row of rows.slice(0, 8)) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = row.url;
      const platform = row.apple ? '苹果设备' : row.windows ? 'Windows' : row.build;
      link.textContent = row.label + ' · ' + platform + ' ↗';
      item.append(link, '　' + row.date.slice(0, 10));
      const description = row.note || descriptions.get(row.url);
      if (description) {
        const note = document.createElement('p');
        note.textContent = description;
        item.append(note);
      }
      list.append(item);
    }
  }

  // A preview is offered only when explicitly selected in index.html. Even if
  // the list is missing or stale, a matching or newer /latest pair takes priority.
  function updateWindows(main, preview) {
    const target = windowsPattern.exec(windowsTag);
    const paired = main && target &&
      main.label.localeCompare(target[1], 'en', { numeric: true }) >= 0;
    if (paired) {
      byId('windows-release').hidden = true;
      byId('android-warning').textContent = '旧版签名可能不同。';
      document.querySelectorAll('[data-windows-version]').forEach(el => el.textContent = main.label);
      document.querySelector('#windows .button').href = releases + '/latest/download/' + windowsFiles[0];
      byId('windows-sums').remove();
      byId('main-sums').textContent = '安卓和 Windows 校验清单 ↓';
      byId('main-label').textContent = '安卓与 Windows';
    } else if (preview) {
      byId("windows-release").hidden = false;
      byId("releases").open = true;
      byId("windows-sums").hidden = false;
      byId("main-sums").textContent = "安卓校验清单 ↓";
      byId("main-label").textContent = "安卓";
      document.querySelector("#windows .button").href = preview.prefix + windowsFiles[0];
      document.querySelectorAll("[data-windows-version]").forEach(el => el.textContent = preview.label);
      if (preview.note) byId('windows-note-release').textContent = preview.note;
      byId('windows-link').textContent = preview.date.slice(0, 10) + ' · Windows 预览版说明 ↗';
    }
    return paired;
  }

  async function refresh() {
    // GitHub's Releases list may start with an old build. Only /latest controls
    // the Android/Windows version associated with the permanent download links.
    const [latest, entries] = await Promise.all([request('/latest'), request('')]);
    const current = parseRelease(latest);
    const rows = Array.isArray(entries) ? entries.map(parseRelease).filter(Boolean)
      .sort((a, b) => Date.parse(b.date) - Date.parse(a.date)) : [];
    const apple = rows.find(row => row.apple);
    const preview = rows.find(row => row.tag === windowsTag);
    const main = current && !current.apple && !current.windows ? current : null;
    const paired = updateWindows(main, preview);
    if (main) {
      const changed = main.label !== document.querySelector('[data-version]').textContent;
      document.querySelectorAll('[data-version]').forEach(el => el.textContent = main.label);
      byId('release-link').href = main.url;
      byId('release-link').textContent = main.build + ' · ' + main.date.slice(0, 10) + ' · 发布说明 ↗';
      if (main.note || changed) byId('release-note').textContent = main.note || '请查看本版公开发布说明。';
      const history = rows.filter(row => row.tag !== main.tag && row !== apple &&
        (paired || row !== preview));
      if (history.length) showHistory(history);
    }
    if (apple) {
      document.querySelectorAll('[data-apple-version]').forEach(el => el.textContent = apple.label);
      document.querySelectorAll('[data-apple-file]').forEach(el => {
        if (appleFiles.includes(el.dataset.appleFile)) el.href = apple.prefix + el.dataset.appleFile;
      });
      if (apple.note) {
        byId('apple-release-note').textContent = apple.note;
        byId('apple-release-note').hidden = false;
      }
      byId('apple-link').href = apple.url;
      byId('apple-link').textContent = apple.date.slice(0, 10) + ' · 苹果开发版说明 ↗';
    }
    byId('release-status').textContent = main && apple && (paired || preview)
      ? '版本与更新说明来自 GitHub 公开发布记录。请按设备选择，下载前核对系统要求。'
      : '部分版本信息未能同步，未更新的项目保留官网发布时的下载入口和说明。';
  }

  if (location.protocol !== 'file:' && window.fetch && window.AbortController) refresh();
})();
