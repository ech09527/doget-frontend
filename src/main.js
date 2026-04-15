const DEFAULT_API_BASE_URL = "https://doget-api.oopscloud.xyz";
const ENV_API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? import.meta.env.VITE_API_DOMAIN ?? "").trim();
const API_BASE_URL = (ENV_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/+$/, "");
const QR_CODE_IMAGE_PATH = (import.meta.env.VITE_QR_CODE_IMAGE_PATH ?? "").trim();
const QR_CODE_IMAGE_ALT = (import.meta.env.VITE_QR_CODE_IMAGE_ALT ?? "二维码").trim();
const TOKEN_ENDPOINT = "/api/get_download_token";
const DOWNLOAD_ENDPOINT = "/api/download";

const form = document.getElementById("download-form");
const sourceInput = document.getElementById("source-url");
const submitBtn = document.getElementById("submit-btn");
const statusEl = document.getElementById("status");
const resultWrap = document.getElementById("result");
const resultInput = document.getElementById("result-url");
const copyBtn = document.getElementById("copy-btn");

function resolveProjectPath(path) {
  const normalizedPath = path.replace(/^\/+/, "");

  if (!normalizedPath) {
    return "";
  }

  return `${import.meta.env.BASE_URL}${normalizedPath}`.replace(/\/+/g, "/");
}

if (QR_CODE_IMAGE_PATH) {
  const qrFigure = document.createElement("figure");
  qrFigure.className = "qr-code";
  qrFigure.setAttribute("aria-label", QR_CODE_IMAGE_ALT);

  const qrImage = document.createElement("img");
  qrImage.src = resolveProjectPath(QR_CODE_IMAGE_PATH);
  qrImage.alt = QR_CODE_IMAGE_ALT;
  qrImage.loading = "lazy";
  qrImage.decoding = "async";

  qrFigure.appendChild(qrImage);
  document.body.appendChild(qrFigure);
}

function setStatus(message, type) {
  statusEl.textContent = message;
  statusEl.classList.remove("ok", "err");
  if (type) {
    statusEl.classList.add(type);
  }
}

function showResult(url) {
  resultInput.value = url;
  resultWrap.classList.remove("hidden");
}

function hideResult() {
  resultInput.value = "";
  resultWrap.classList.add("hidden");
}

function extractToken(data) {
  if (!data || typeof data !== "object") {
    return "";
  }

  if (typeof data.data === "string") {
    return data.data;
  }

  if (typeof data.token === "string") {
    return data.token;
  }

  return "";
}

function isValidUrl(text) {
  try {
    const value = new URL(text);
    return Boolean(value.protocol && value.hostname);
  } catch {
    return false;
  }
}

async function requestAcceleratedUrl(inputUrl) {
  const params = new URLSearchParams({ url: inputUrl });
  const tokenApi = `${API_BASE_URL}${TOKEN_ENDPOINT}?${params.toString()}`;

  const resp = await fetch(tokenApi, {
    method: "GET",
    headers: {
      Accept: "application/json, text/plain, */*"
    }
  });

  if (!resp.ok) {
    const bodyText = await resp.text();
    throw new Error(bodyText || `请求失败，状态码 ${resp.status}`);
  }

  const data = await resp.json();
  const token = extractToken(data);

  if (!token) {
    throw new Error("接口返回成功，但没有可用的 token 字段。");
  }

  return `${API_BASE_URL}${DOWNLOAD_ENDPOINT}?token=${encodeURIComponent(token)}`;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const rawValue = sourceInput.value.trim();
  if (!rawValue) {
    hideResult();
    setStatus("请输入链接后再提交。", "err");
    return;
  }

  if (!isValidUrl(rawValue)) {
    hideResult();
    setStatus("请输入有效的 URL。", "err");
    return;
  }

  submitBtn.disabled = true;
  setStatus("正在请求加速链接...", null);

  try {
    const newUrl = await requestAcceleratedUrl(rawValue);
    showResult(newUrl);
    setStatus("加速链接获取成功。", "ok");
  } catch (error) {
    hideResult();
    setStatus(error.message || "请求失败，请稍后重试。", "err");
  } finally {
    submitBtn.disabled = false;
  }
});

copyBtn.addEventListener("click", async () => {
  const value = resultInput.value.trim();
  if (!value) {
    setStatus("当前没有可复制的内容。", "err");
    return;
  }

  try {
    await navigator.clipboard.writeText(value);
    setStatus("已复制到剪贴板。", "ok");
  } catch {
    resultInput.focus();
    resultInput.select();
    const ok = document.execCommand("copy");
    if (ok) {
      setStatus("已复制到剪贴板。", "ok");
      return;
    }
    setStatus("复制失败，请手动复制。", "err");
  }
});