const $ = (s) => document.querySelector(s),
  dialog = $("dialog"),
  app = $("#app");
const ico = (i) =>
  i === "history"
    ? '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 1 3 6.7M3 5v7h6M12 7v5l4 2"/></svg>'
    : i
      ? '<svg aria-hidden="true"><use href="../icons.svg#' + i + '"/></svg>'
      : "";
const btn = (a, t, i = "", c = "") =>
  `<button data-a="${a}" class="${c}">${ico(i)}${t}</button>`;
const icon = (a, i, t) =>
  `<button data-a="${a}" title="${t}" aria-label="${t}">${ico(i)}</button>`;
const row = (a, t, i = "", v = "") =>
  btn(
    a,
    `<span>${t}</span><small>${v}</small>${ico("chevron-right")}`,
    i,
    "row",
  );
const esc = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const tabs = [
  ["发送", "upload"],
  ["接收", "download"],
  ["摄像头", "video"],
  ["麦克风", "mic"],
  ["设置", "settings"],
];
const nearbySky = [
  ["Earth", "phone"],
  ["Saturn", "laptop"],
  ["Moon", "tablet"],
];
const aliasKey = "easylink.demo.v2.sky";
const legacyKey = "easylink.demo.v2.alias";
let originalAlias = "",
  draftId;
function randomId(previous) {
  const options = Object.keys(sky).filter(
    (id) =>
      id !== resolveBody(previous || "") &&
      !nearbySky.some(([peer]) => peer === id),
  );
  return options[Math.floor(Math.random() * options.length)];
}
function initialAlias() {
  const fallback = { id: randomId() };
  try {
    const saved = JSON.parse(localStorage.getItem(aliasKey));
    if (
      saved &&
      (Object.hasOwn(sky, saved.id) ||
        (typeof saved.custom === "string" && saved.custom.trim()))
    )
      return saved;
    const old = localStorage.getItem(legacyKey)?.trim();
    const match = old?.match(/^(水星|金星|火星|木星|天王星|海王星) [1-9]\d$/);
    const result = match
      ? { id: Object.keys(sky).find((k) => sky[k] === match[1]), original: old }
      : old
        ? { custom: old }
        : fallback;
    localStorage.setItem(aliasKey, JSON.stringify(result));
    return result;
  } catch {
    return fallback;
  }
}
// Resolve collisions across the entire simulated network, including media-only views.
function displayNames(names) {
  const keys = names.map((n) => n.normalize("NFKC").trim().toLowerCase());
  return names.map((n, i) => {
    const matches = keys.filter((k) => k === keys[i]);
    if (matches.length === 1) return n;
    const rank = keys.slice(0, i + 1).filter((k) => k === keys[i]).length;
    return n + " " + String(rank).padStart(2, "0");
  });
}
const profile = initialAlias();
originalAlias = profile.original || "";
let aliasId = profile.id;
let name = sky[aliasId] ?? profile.custom;
aliasId ??= resolveBody(name);
let localLabel, peers;
function syncNames() {
  const labels = displayNames([name, ...nearbySky.map(([id]) => sky[id])]);
  localLabel = labels[0];
  peers = nearbySky.map(([id, kind], i) => [labels[i + 1], kind, id]);
}
syncNames();
const samples = [
  "项目清单.pdf",
  "旅行照片.zip",
  "海边日落.jpg",
  "海边漫步.mp4",
];
const choices = () =>
  '<div class="choices">' +
  btn("pick", "文件", "file-text") +
  btn("photos", "媒体", "image") +
  "</div>";
const system = matchMedia("(prefers-color-scheme:dark)"),
  narrow = matchMedia("(max-width:760px)");
let mode = 0,
  phone,
  tab = location.hash === "#receive" ? 1 : 0,
  theme = 0,
  receive = tab === 1,
  selected = [],
  target = "",
  jobs = [],
  live = -1,
  muted = false,
  mirror = false,
  flash = false,
  audio = false,
  quality = "高清",
  save = "下载目录",
  trusted = true,
  noise = true,
  timer;
function toast(t) {
  const o = $("output");
  o.textContent = t;
  o.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (o.hidden = true), 2100);
}
function sheet(title, body) {
  delete dialog.dataset.list;
  dialog.innerHTML = `<div class="line"><h2 id="heading">${title}</h2>${icon("close", "x", "关闭")}</div>${body}`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
const actions = (html) => '<div class="actions">' + html + "</div>";
const primary = (a, t, i) => btn(a, t, i, "primary");
function resolveBody(text) {
  const value = text.trim().toLowerCase();
  return Object.keys(sky).find(
    (id) => sky[id] === value || id.toLowerCase() === value,
  );
}
function portrait(id) {
  if (!Object.hasOwn(sky, id)) return "../../mark.svg";
  const folder = ["Earth", "Moon", "Saturn"].includes(id) ? "" : "avatars/";
  return folder + encodeURIComponent(id) + ".svg";
}
function avatar(id) {
  return `<img class="portrait" src="${portrait(id)}" alt="">`;
}
function previewName() {
  draftId = resolveBody($("#name").value);
  $("#draft-avatar").src = portrait(draftId);
}
function art(kind, id) {
  const [symbol, label] = {
    phone: ["smartphone", "手机"],
    laptop: ["laptop", "电脑"],
    tablet: ["tablet", "平板"],
  }[kind];
  return `<span class="art"><img src="${portrait(id)}" alt=""><span class="device-type ${kind}" role="img" aria-label="${label}" title="${label}">${ico(symbol)}</span></span>`;
}
function render(reset = false) {
  const scroll = reset ? 0 : $("main")?.scrollTop || 0;
  phone = mode === 1 || (!mode && narrow.matches);
  document.body.classList.toggle("phone", phone);
  app.style.zoom = !phone && innerWidth < 900 ? innerWidth / 900 : 1;
  document.body.classList.toggle(
    "dark",
    theme === 2 || (!theme && system.matches),
  );
  $("#modes").innerHTML = ["自动", "手机", "电脑"]
    .map(
      (t, i) =>
        `<button data-a="mode:${i}" class="${mode === i ? "active" : ""}" aria-label="${t}布局" title="${t}布局">${ico(["arrow-right-left", "smartphone", "monitor"][i])}<span>${t}</span></button>`,
    )
    .join("");
  const nav = tabs
    .map(([t, i], n) =>
      btn(
        "tab:" + n,
        t,
        i,
        (tab === n ? "active" : "") +
          ((n === 1 && receive) || live === n ? " live" : ""),
      ),
    )
    .join("");
  const tool =
    tab < 2
      ? icon("history", "history", "传输历史")
      : tab === 4
        ? ""
        : icon("prefs", tab === 2 ? "video" : "mic", "参数设置");
  app.innerHTML = `<nav aria-label="功能">${nav}</nav><main aria-label="${tabs[tab][0]}"><section>${tool ? `<header>${tool}</header>` : ""}${[send, inbox, media, media, settings][tab]()}</section></main>`;
  $("main").scrollTop = scroll;
}
function nearby(title, devices, action) {
  const cards = devices.map(([name, kind, id], i) => {
    const status = name === peers[0][0] && trusted ? "已信任" : "在线";
    return btn(
      action(i),
      art(kind, id) + name + "<small>" + status + "</small>",
      "",
      "device",
    );
  });
  return `<div class="line"><h2>${title}</h2>${icon("refresh", "refresh-cw", "刷新设备")}</div><div class="devices">${cards.join("")}</div>`;
}
function send() {
  const queue = selected
    .map(
      (f, i) =>
        `<div class="row">${ico("file-text")}<span>${esc(f)}</span>${icon("remove:" + i, "x", "移除文件")}</div>`,
    )
    .join("");
  return (
    '<div class="hero">' +
    choices() +
    "</div>" +
    (queue
      ? `<div class="line"><h2>已选 ${selected.length} 个文件</h2>${btn("clear", "清空", "", "sub")}</div>${queue}`
      : "") +
    nearby("附近设备", peers, (i) => "peer:" + i) +
    actions(btn("scan", "扫码发送", "scan-line", "accent"))
  );
}
function pick(photos) {
  $("#files").accept = photos ? "image/*,video/*" : "";
  const start = photos ? 2 : 0;
  sheet(
    photos ? "选择媒体" : "选择文件",
    samples
      .slice(start, start + 2)
      .map((f, i) =>
        row(
          "sample:" + (start + i),
          f,
          ["file-text", "folder-open", "image", "file-video"][start + i],
          "示例",
        ),
      )
      .join("") +
      actions(
        primary("local", photos ? "选择照片或视频" : "从本机选择", "plus"),
      ) +
      "<p>仅显示文件名，不上传文件。</p>",
  );
}
function add(names) {
  selected.push(...names);
  render();
  if (target) confirmSend();
  else {
    dialog.close();
    toast("请选择接收设备");
  }
}
function confirmSend() {
  if (!selected.length) return sheet("发送到 " + target, choices());
  sheet(
    "确认发送",
    "<p>" +
      selected.map(esc).join("<br>") +
      "</p><h3>发送到 " +
      target +
      "</h3>" +
      actions(btn("close", "取消") + primary("send", "确认发送", "send")),
  );
}
function inbox() {
  return `<div class="center">
 <div class="beacon ${receive ? "listening" : ""}"><img src="link.svg" alt="EasyLink"></div>
 ${btn("name", avatar(aliasId) + esc(localLabel), "", "identity")}
 <p class="${receive ? "online" : ""}">${receive ? "等待接收" : "已停止接收"}</p>
 ${receive ? actions(btn("code", "收件码", "scan-line", "secondary") + primary("offer", "模拟收到文件", "download")) + btn("listen", "停止接收", "", "sub") : primary("listen", "开启接收", "radio")}
 </div>`;
}
function transfer(incoming) {
  const j = {
    incoming,
    names: incoming ? ["旅行照片.zip"] : [...selected],
    peer: incoming ? peers[0][0] : target,
    progress: 0,
  };
  jobs.unshift(j);
  if (!incoming) selected = [];
  target = "";
  render();
  details(0);
  const interval = setInterval(() => {
    if (j.cancelled || j.progress === 100) {
      clearInterval(interval);
      return;
    }
    if (j.paused) return;
    j.progress += 5;
    if (dialog.open && $("#progress")?.dataset.id === String(jobs.indexOf(j))) {
      $("#progress").value = j.progress;
      $("#percent").textContent = j.progress + "%";
      if (j.progress === 100) details(jobs.indexOf(j));
    }
    if (dialog.open && dialog.dataset.list === "all") {
      const state = dialog.querySelector(
        '[data-a="job:' + jobs.indexOf(j) + '"] small',
      );
      if (state) state.textContent = status(j);
    }
    if (j.progress === 100) {
      render();
      if (!dialog.open) toast("传输完成");
    }
  }, 180);
}
const status = (j) =>
  j.cancelled
    ? "已取消"
    : j.progress === 100
      ? "已完成"
      : j.paused
        ? "已暂停"
        : j.progress + "%";
function details(i) {
  const j = jobs[i];
  sheet(
    j.progress === 100 ? "传输完成" : j.incoming ? "接收文件" : "发送文件",
    "<p>" +
      j.names.map(esc).join("<br>") +
      "</p><h3>" +
      j.peer +
      ' · <span id="percent">' +
      status(j) +
      '</span></h3><progress data-id="' +
      i +
      '" id="progress" max="100" value="' +
      j.progress +
      '"></progress>' +
      actions(
        j.progress === 100 || j.cancelled
          ? primary("close", "完成")
          : btn("cancel:" + i, "取消传输") +
              primary("pause:" + i, j.paused ? "继续" : "暂停"),
      ),
  );
}
function historyList() {
  const list = jobs
    .map((j, i) =>
      row(
        "job:" + i,
        esc(j.names[0]),
        j.incoming ? "download" : "upload",
        status(j),
      ),
    )
    .join("");
  sheet("传输历史", list || "<p>这里还没有文件</p>");
  dialog.dataset.list = "all";
}
function media() {
  const cam = tab === 2,
    peer = peers[phone ? 1 : 0][0],
    label = tabs[tab][0];
  if (live !== tab)
    return (
      '<div class="center"><div class="orb actions">' +
      ico(tabs[tab][1]) +
      "</div><h2>" +
      (phone ? "手机变成电脑" : "使用手机") +
      label +
      "</h2>" +
      "</div>" +
      nearby(
        phone ? "附近电脑" : "附近手机",
        [peers[phone ? 1 : 0]],
        () => "connect",
      )
    );
  const preview = cam
    ? `<img class="scene ${mirror ? "mirror" : ""} ${flash ? "bright" : ""}" src="../scene.svg" alt="模拟摄像头画面">` +
      actions(
        btn("flip", "翻转", "switch-camera") +
          btn("flash", "补光", "zap", flash ? "active" : "") +
          btn(
            "audio",
            audio ? "关闭收音" : "开启收音",
            audio ? "mic" : "mic-off",
          ) +
          btn("quality", quality),
      )
    : '<button class="orb" data-a="mute" aria-label="切换静音">' +
      ico(muted ? "mic-off" : "mic") +
      "</button>" +
      '<div class="wave ' +
      (muted ? "muted" : "") +
      '">' +
      Array.from(
        { length: 30 },
        (_, i) =>
          `<i style="height:${12 + 57 * Math.abs(Math.sin(i * 0.4))}px;animation-delay:-${i * 0.13}s"></i>`,
      ).join("") +
      "</div>" +
      btn("mute", muted ? "已静音 · 点击恢复" : "点击静音");
  return (
    '<div class="center"><h3 class="online">已连接 · ' +
    peer +
    "</h3>" +
    preview +
    btn("stop", "断开连接", "", "danger") +
    "</div>"
  );
}
const appearance = () => ["跟随系统", "浅色", "深色"][theme];
function settings() {
  return (
    '<div class="block">' +
    row(
      "name",
      avatar(aliasId) + esc(localLabel),
      "",
      phone ? "Android" : "Windows",
    ) +
    '</div><div class="block"><h3>通用</h3>' +
    row("language", "语言", "", "简体中文") +
    row("theme", "外观", "", appearance()) +
    row("save", "文件保存位置", "", save) +
    '</div><div class="block"><h3>设备</h3>' +
    row("trust", "可信设备") +
    row("quality", "摄像头设置", "", quality) +
    row("noise", "麦克风设置", "", noise ? "降噪开启" : "降噪关闭") +
    '</div><div class="block"><h3>其他</h3>' +
    row("help", "使用帮助") +
    row("privacy", "隐私政策") +
    row("update", "检查更新") +
    row("about", "关于 EasyLink", "", "v0.9.9 · Build 34") +
    "</div>"
  );
}
function choose(title, key, opts, current) {
  sheet(
    title,
    opts
      .map((v, i) => row(key + ":" + i, v, "", current === v ? "已选" : ""))
      .join(""),
  );
}
function act(key) {
  const [a, b] = key.split(":"),
    i = Number(b);
  switch (a) {
    case "tab":
      tab = i;
      if (i === 1) receive = true;
      return render(true);
    case "mode":
      mode = i;
      return render(true);
    case "close":
      dialog.close();
      target = "";
      return;
    case "refresh":
      return toast(
        `已发现 ${app.querySelectorAll(".devices .device").length} 台附近设备`,
      );
    case "clear":
      selected = [];
      break;
    case "code":
      return sheet(
        "收件码 · 演示",
        '<div class="center"><div class="qr">' +
          Array.from({ length: 441 }, (_, i) =>
            Math.sin(i * 19 + (i % 7)) > 0 ? "<b></b>" : "<i></i>",
          ).join("") +
          "</div></div>",
      );
    case "photos":
    case "pick":
      if (!dialog.open) target = "";
      return pick(a === "photos");
    case "sample":
      return add([samples[i]]);
    case "local":
      return $("#files").click();
    case "remove":
      selected.splice(i, 1);
      break;
    case "peer":
      target = peers[i][0];
      return confirmSend();
    case "scan":
      return sheet(
        "扫码发送",
        '<div class="center"><div class="orb actions">' +
          ico("scan-line") +
          "</div>" +
          primary("peer:1", "模拟识别 " + peers[1][0]) +
          "</div>",
      );
    case "send":
      return transfer(false);
    case "offer":
      return sheet(
        "收到文件请求",
        `<p>${peers[0][0]} 想发送 旅行照片.zip · 368 MB</p>` +
          actions(btn("close", "拒绝") + primary("accept", "接收")),
      );
    case "accept":
      return transfer(true);
    case "pause":
      jobs[i].paused = !jobs[i].paused;
      return details(i);
    case "cancel":
      jobs[i].cancelled = true;
      return details(i);
    case "history":
      return historyList();
    case "job":
      return details(i);
    case "listen":
      receive = !receive;
      break;
    case "connect":
      return sheet(
        "确认连接",
        "<p>" +
          peers[phone ? 1 : 0][0] +
          " · 配对码 372 681</p><p>核对两端配对码后，允许共享" +
          tabs[tab][0] +
          "。" +
          (live >= 0 ? "当前共享将结束。" : "") +
          "</p>" +
          actions(btn("close", "取消") + primary("pair", "允许共享")),
      );
    case "pair":
      live = tab;
      muted = mirror = flash = audio = false;
      break;
    case "stop":
      live = -1;
      audio = false;
      break;
    case "mute":
      muted = !muted;
      break;
    case "flip":
      mirror = !mirror;
      break;
    case "flash":
      flash = !flash;
      break;
    case "audio":
      if (!audio)
        return sheet(
          "允许同时共享麦克风？",
          actions(btn("close", "取消") + primary("allow", "允许")),
        );
      audio = false;
      break;
    case "allow":
      audio = true;
      break;
    case "prefs":
      return act(tab === 2 ? "quality" : "noise");
    case "name":
      draftId = aliasId;
      return sheet(
        "设备名称",
        `<img id="draft-avatar" class="portrait" src="${portrait(draftId)}" alt="">` +
          '<input aria-label="设备名称" id="name" maxlength="24" value="' +
          esc(name) +
          '">' +
          (originalAlias
            ? btn("restore", "恢复原名 · " + esc(originalAlias))
            : "") +
          actions(
            btn("shuffle", "随机换名", "refresh-cw") +
              primary("rename", "保存"),
          ),
      );
    case "shuffle":
      draftId = randomId($("#name").value.trim());
      $("#name").value = sky[draftId];
      previewName();
      return;
    case "restore":
      draftId = undefined;
      $("#name").value = originalAlias;
      previewName();
      return;
    case "rename":
      name = $("#name").value.trim() || name;
      aliasId = resolveBody(name);
      originalAlias = "";
      syncNames();
      try {
        localStorage.setItem(
          aliasKey,
          JSON.stringify(
            aliasId && sky[aliasId] === name
              ? { id: aliasId }
              : { custom: name },
          ),
        );
      } catch {
        toast("设备名仅在本次体验中有效");
      }
      break;
    case "language":
      return sheet("语言", "<p>本次原型提供简体中文。</p>");
    case "theme":
      return choose(
        "外观",
        "appearance",
        ["跟随系统", "浅色", "深色"],
        appearance(),
      );
    case "appearance":
      theme = i;
      break;
    case "quality":
      return choose("画质", "resolution", ["流畅", "高清", "超清"], quality);
    case "resolution":
      quality = ["流畅", "高清", "超清"][i];
      break;
    case "save":
      return choose("保存位置", "path", ["下载目录", "每次询问"], save);
    case "path":
      save = i ? "每次询问" : "下载目录";
      break;
    case "noise":
      return sheet(
        "麦克风设置",
        row("toggle", "环境降噪", "mic", noise ? "已开启" : "已关闭"),
      );
    case "toggle":
      noise = !noise;
      break;
    case "trust":
      return sheet(
        "可信设备",
        trusted
          ? row("forget", peers[0][0], "smartphone", "移除信任")
          : "<p>暂无可信设备</p>",
      );
    case "forget":
      trusted = false;
      break;
    case "privacy":
      return sheet(
        "隐私政策",
        '<p>原型将设备名称保存在本浏览器中。不会上传文件或访问摄像头和麦克风。</p><a class="accent" href="../../privacy.html">查看客户端隐私政策 ↗</a>',
      );
    case "help":
      return sheet(
        "使用帮助",
        "<p>在发送页选择示例文件，再点设备。进入接收页，点击「模拟收到文件」体验收件确认。</p><p>真机找不到设备时，请检查双方是否连接同一网络，接收方是否开启接收。</p>",
      );
    case "update":
      return sheet(
        "检查更新",
        '<p>原型不检查客户端版本。</p><a class="accent" href="../../">查看官网下载页 ↗</a>',
      );
    case "about":
      return sheet(
        "EasyLink · 交互原型 V2",
        '<p>所有设备、传输与音视频均为模拟。刷新后仅保留设备名称。</p><a class="accent" href="../">打开 V1 对比 ↗</a>',
      );
  }
  dialog.close();
  render();
}
document.addEventListener("click", (e) => {
  const button = e.target.closest("[data-a]");
  if (button) act(button.dataset.a);
});
dialog.addEventListener("input", (event) => {
  if (event.target.id === "name") previewName();
});
$("#files").onchange = (e) => {
  const names = Array.from(e.target.files, (f) => f.name);
  if (
    e.target.accept &&
    Array.from(e.target.files).some((f) => !/^(image|video)\//.test(f.type))
  ) {
    dialog.querySelector("p").textContent =
      "请选择照片或视频，其他类型请使用「文件」。";
  } else if (names.length) add(names);
  e.target.value = "";
};
for (const event of ["dragover", "dragleave", "drop"])
  document.addEventListener(event, (e) => {
    e.preventDefault();
    $(".hero")?.classList.toggle("drag", event === "dragover");
    if (
      event === "drop" &&
      tab === 0 &&
      !dialog.open &&
      e.dataTransfer.files.length
    ) {
      target = "";
      add(Array.from(e.dataTransfer.files, (f) => f.name));
    }
  });
window.addEventListener("resize", () => {
  if (!phone) app.style.zoom = Math.min(1, innerWidth / 900);
});
for (const query of [system, narrow]) query.onchange = () => render();
render();
