/**
 * Decap CMS 的 GitHub OAuth 代理（Cloudflare Worker 单文件版）
 *
 * 部署方式：
 * 1. Cloudflare 控制台 -> Workers & Pages -> Create Worker -> 起个名字（如 decap-oauth-proxy）
 * 2. 把本文件全部内容粘贴进在线编辑器 -> Deploy
 * 3. 在 Worker 的 Settings -> Variables and Secrets 里加两个 Secret：
 *      GITHUB_OAUTH_ID     = GitHub OAuth App 的 Client ID
 *      GITHUB_OAUTH_SECRET = GitHub OAuth App 的 Client Secret
 * 4. 给 Worker 绑定域名（推荐 proxy.maxdw.de5.net），或直接用 workers.dev 地址
 *
 * GitHub OAuth App 填写：
 *   Homepage URL            = https://<代理域名>/
 *   Authorization callback  = https://<代理域名>/callback
 *
 * 对应 admin/config.yml：
 *   base_url: https://<代理域名>
 *   auth_endpoint: auth
 */

function randomHex(bytes) {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return Array.from(buf)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function callbackPage(status, token) {
  const message =
    status === 'success'
      ? `authorization:github:success:${JSON.stringify({ token })}`
      : `authorization:github:error:${JSON.stringify({ message: token })}`;
  return new Response(
    `<!doctype html><html><head><meta charset="utf-8"><title>Authorizing…</title></head>
<body><p>Authorizing Decap CMS… 你可以关闭此窗口。</p>
<script>
  if (window.opener) {
    window.opener.postMessage('authorizing:github', '*');
    window.opener.postMessage(${JSON.stringify(message)}, '*');
  } else {
    document.body.innerHTML += '<p>没有找到打开此页面的窗口，请重新从后台点击登录。</p>';
  }
  window.addEventListener('message', function () { window.close(); });
</script>
</body></html>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  );
}

async function handleAuth(url, env) {
  if (url.searchParams.get('provider') !== 'github') {
    return new Response('Invalid provider', { status: 400 });
  }
  if (!env.GITHUB_OAUTH_ID) {
    return new Response('GITHUB_OAUTH_ID is not configured', { status: 500 });
  }

  // 仓库是公开的，用 public_repo 即可；若是私有仓库，把这里改成 'repo,user'
  const scope = 'public_repo,user';
  const redirectUri = `https://${url.hostname}/callback?provider=github`;
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: env.GITHUB_OAUTH_ID,
    redirect_uri: redirectUri,
    scope,
    state: randomHex(4),
  });

  return new Response(null, {
    status: 302,
    headers: { location: `https://github.com/login/oauth/authorize?${params.toString()}` },
  });
}

async function handleCallback(url, env) {
  if (url.searchParams.get('provider') !== 'github') {
    return new Response('Invalid provider', { status: 400 });
  }
  const code = url.searchParams.get('code');
  if (!code) {
    return callbackPage('error', url.searchParams.get('error_description') || 'Missing code');
  }

  const redirectUri = `https://${url.hostname}/callback?provider=github`;
  try {
    const res = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: env.GITHUB_OAUTH_ID,
        client_secret: env.GITHUB_OAUTH_SECRET,
        code,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });
    const data = await res.json();
    if (!data.access_token) {
      return callbackPage('error', data.error_description || 'No access token returned');
    }
    return callbackPage('success', data.access_token);
  } catch (err) {
    return callbackPage('error', String(err));
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/auth') return handleAuth(url, env);
    if (url.pathname === '/callback') return handleCallback(url, env);
    return new Response('Decap CMS OAuth proxy is running.', {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  },
};
