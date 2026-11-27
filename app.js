/* 页面从 data.json 读取内容。后台（/admin/）编辑的就是这个文件。 */

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = (n) => String(n).padStart(2, '0');

let CONFIG = {
  profile: {
    name: '卡子大丸', titleTop: '卡子', titleBottom: '大丸',
    urlPill: 'link3.cc/maxkazi', stampText: 'GAME\nRESOURCE\nHUB',
    handle: 'by: maxkazi', role: 'GAME RESOURCE HUB',
    bio: '单机 · 安卓 · 怀旧 · 模拟器 · 工具\n分享精品游戏全合集，觉得有用就分享给你的好友吧 ↓',
    footer: 'made with care by 大丸 · 2026',
  },
  socials: [
    { label: '哔哩哔哩 ↗', url: 'https://example.com/bilibili' },
    { label: 'YouTube ↗', url: 'https://example.com/youtube' },
    { label: 'Telegram ↗', url: 'https://example.com/telegram' },
    { label: '邮箱 ↗', url: 'mailto:hello@example.com' },
  ],
  links: [
    { title: '单机游戏合集', desc: 'PC 单机游戏资源 · 绿色版 / 完整版', url: 'https://example.com/pc-games' },
    { title: '安卓手游资源', desc: '安卓 APK、修改版与实用手游', url: 'https://example.com/android-games' },
    { title: '怀旧经典游戏', desc: '红白机 · 街机 · 掌机经典 ROM', url: 'https://example.com/retro-games' },
    { title: '模拟器与工具', desc: '常用模拟器、游戏工具一站式下载', url: 'https://example.com/emulators' },
    { title: '全部资源目录', desc: '按分类浏览完整资源清单', url: 'https://example.com/all-resources' },
    { title: '关注获取更新', desc: '新资源发布第一时间通知', url: 'https://example.com/follow' },
  ],
};

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value == null ? '' : value;
}

function render() {
  const { profile, socials, links } = CONFIG;

  document.title = `${profile.name || '主页'} - 游戏资源库`;
  setText('titleTop', profile.titleTop);
  setText('titleBottom', profile.titleBottom);
  setText('urlPill', profile.urlPill);
  setText('stampText', profile.stampText);
  setText('role', profile.role);
  setText('handle', profile.handle);
  setText('bio', profile.bio);
  setText('footer', profile.footer);
  setText('linkCount', `${pad2((links || []).length)} items`);

  document.getElementById('socials').innerHTML = (socials || [])
    .map((s) => `<a class="social" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a>`)
    .join('');

  document.getElementById('links').innerHTML = (links || [])
    .map((l, i) => `
      <a class="link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">
        <span class="num">${pad2(i + 1)}</span>
        <span class="link-body">
          <span class="link-title">${esc(l.title)}</span>
          <span class="link-desc">${esc(l.desc)}</span>
        </span>
        <span class="go" aria-hidden="true">→</span>
      </a>`)
    .join('');
}

async function load() {
  try {
    const res = await fetch('./data.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (data && data.profile && Array.isArray(data.links)) CONFIG = data;
  } catch (err) {
    // 本地以 file:// 直接打开时无法 fetch，使用上方内置数据兜底
  }
  render();
}

let toastTimer;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

async function share() {
  const data = { title: document.title, text: String(CONFIG.profile.bio || '').replace('\n', ' '), url: location.href };
  try {
    if (navigator.share) {
      await navigator.share(data);
      return;
    }
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(location.href);
    } else {
      const input = document.createElement('textarea');
      input.value = location.href;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      input.remove();
    }
    toast('链接已复制，快分享给好友吧');
  } catch (err) {
    if (err.name !== 'AbortError') toast('复制失败，请手动复制地址栏链接');
  }
}

load();
document.getElementById('shareBtn').addEventListener('click', share);
