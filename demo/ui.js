const $ = (s) => document.querySelector(s),
  app = $("#app"),
  modal = $("dialog");
const ic = (n) =>
  n ? '<svg aria-hidden="true"><use href="icons.svg#' + n + '"/></svg>' : "";
const btn = (a, t, i = "", c = "btn") =>
  '<button class="' + c + '" data-a="' + a + '">' + ic(i) + t + "</button>";
const icon = (a, i, t, c = "") =>
  '<button class="icon ' +
  c +
  '" title="' +
  t +
  '" aria-label="' +
  t +
  '" data-a="' +
  a +
  '">' +
  ic(i) +
  "</button>";
const tile = (i, c = "") => '<span class="tile ' + c + '">' + ic(i) + "</span>";
const sw = (a, v, t) =>
  '<button role="switch" class="switch" aria-label="' +
  t +
  '" aria-checked="' +
  v +
  '" data-a="' +
  a +
  '"></button>';
const line = (t, d, tail = "", i = "") =>
  '<div class="item">' +
  (i ? tile(i) : "") +
  '<div class="info"><b>' +
  t +
  "</b><small>" +
  d +
  "</small></div>" +
  tail +
  "</div>";
const pages = {
  home: ["首页", "house"],
  tasks: ["传输", "arrow-right-left"],
  video: ["摄像头", "video"],
  mic: ["麦克风", "mic"],
  settings: ["设置", "settings"],
};
const peers = ["小米 14", "MacBook Air", "iPad mini"];
const samples = [
  ["海边日落.mp4", 1260, "file-video", "purple"],
  ["旅行照片.zip", 368, "folder-open", "blue"],
  ["项目清单.pdf", 6, "file-text", ""],
  ["山间清晨.jpg", 12, "image", "blue"],
];
const size = (n) => (n >= 1024 ? (n / 1024).toFixed(2) + " GB" : n + " MB");
let page = "home",
  dark = matchMedia("(prefers-color-scheme:dark)").matches,
  phone = false,
  receive = true,
  notifyTimer,
  filter = "all",
  device = 0,
  chosen = 0,
  selection = [],
  incoming = false,
  ready = false;
let sharing = { video: false, mic: false },
  muted = false,
  noise = true,
  echo = true,
  volume = 80,
  zoom = 1,
  flip = false,
  light = false,
  front = true,
  quality = 720,
  focusTimer;
let jobs = [
  { ...sample(1), device: 0, p: 100, when: "今天 14:32", incoming: true },
  { ...sample(2), device: 1, p: 100, when: "昨天 18:06", incoming: false },
];
function sample(i) {
  const [name, mb, type, color] = samples[i];
  return { name, mb, type, color };
}
const narrow = () => $("#frame").clientWidth <= 760;
function notify(t) {
  $("#toast").textContent = t;
  clearTimeout(notifyTimer);
  notifyTimer = setTimeout(() => ($("#toast").textContent = ""), 2600);
}
function sheet(t, html) {
  modal.innerHTML =
    '<div class="between"><h2 id="sheet">' +
    t +
    "</h2>" +
    icon("close", "x", "关闭", "plain") +
    "</div>" +
    html;
  if (!modal.open) modal.showModal();
}
function go(p) {
  modal.close();
  page = p;
  render();
  window.scrollTo(0, 0);
  $("#frame").scrollTop = 0;
}
function brand(m = "") {
  return (
    '<div class="brand ' + m + '"><img src="../mark.svg" alt="">EasyLink</div>'
  );
}
function render() {
  document.body.classList.toggle("dark", dark);
  document.body.classList.toggle("phone", phone);
  const nav = Object.entries(pages)
    .map(([k, [t, i]]) =>
      btn(k, t + (sharing[k] ? " ·" : ""), i, page === k ? "active" : ""),
    )
    .join("");
  app.innerHTML =
    "<aside>" +
    brand() +
    "<nav>" +
    nav +
    '</nav><div class="spacer"></div>' +
    btn("about", "原型说明", "circle-help", "side") +
    '<div class="local">' +
    tile("monitor") +
    '<div><strong>我的电脑</strong><small><i class="dot"></i>局域网在线</small></div></div></aside><main><header><div class="row">' +
    (page === "home" ? brand("mobile") : "") +
    '<h1 class="' +
    page +
    '">' +
    pages[page][0] +
    "</h1>" +
    btn("about", "交互原型", "", "badge") +
    '</div><div class="row">' +
    icon(
      "resize",
      phone ? "monitor" : "smartphone",
      phone ? "切换电脑版" : "预览手机版",
      "resize",
    ) +
    icon("theme", dark ? "sun" : "moon", dark ? "浅色模式" : "深色模式") +
    '</div></header><div id="content"></div></main>';
  $("#content").innerHTML =
    page === "home"
      ? home()
      : page === "tasks"
        ? tasks()
        : page === "settings"
          ? settings()
          : media(page);
  update();
}
function home() {
  return (
    '<div class="actions">' +
    btn(
      "pick",
      '<img src="folder.svg" alt=""><b>发送文件</b><small>' +
        (narrow() ? "照片、视频和文档" : "选择文件，或拖到这里") +
        '</small><span class="primary row">' +
        ic("plus") +
        "选择文件</span>",
      "",
      "hero",
    ) +
    ["video", "mic"]
      .map((k, i) =>
        btn(
          k,
          tile(k, i ? "purple" : "blue") +
            "<span><b>手机" +
            pages[k][0] +
            "</b><small>" +
            (sharing[k]
              ? "正在共享 · 查看"
              : i
                ? "让电脑使用手机收音"
                : "将手机变成电脑镜头") +
            "</small></span>" +
            ic("arrow-up-right"),
          "",
          "feature",
        ),
      )
      .join("") +
    "</div>" +
    '<div class="between heading"><div class="row"><h2>附近设备<small>3</small></h2>' +
    icon("refresh", "refresh-cw", "重新查找", "plain") +
    '</div><div class="row"><span class="muted">允许接收</span>' +
    sw("receive", receive, "允许接收") +
    '</div></div><div class="devices">' +
    peers
      .map((p, i) =>
        btn(
          "peer" + i,
          '<span class="art a' +
            i +
            '"><i></i></span><span><b>' +
            p +
            '</b><small><i class="dot"></i>' +
            (i === 0 ? "已信任" : "在线") +
            "</small></span>" +
            ic("chevron-right"),
          "",
          "device",
        ),
      )
      .join("") +
    "</div>" +
    '<div class="between heading"><h2>最近传输</h2>' +
    btn("tasks", "查看全部", "arrow-right", "link") +
    '</div><div class="panel" id="list">' +
    list(true) +
    "</div>"
  );
}
function tasks() {
  return (
    '<div class="between group">' +
    ["all", "active", "done", "failed"]
      .map((s, i) =>
        btn(
          "tab-" + s,
          ["全部", "进行中", "已完成", "已中断"][i],
          "",
          "chip " + (s === filter ? "active" : ""),
        ),
      )
      .join("") +
    '<div class="end">' +
    btn("inbox", "模拟收件", "download") +
    '</div></div><div class="panel wide" id="list">' +
    list() +
    "</div>" +
    btn("pick", "新建传输", "plus", "primary wide")
  );
}
function list(recent = false) {
  return (
    jobs
      .map((j, i) => {
        const done = j.p >= 100,
          state = j.failed ? "failed" : done ? "done" : "active";
        if (recent ? i >= 3 : filter !== "all" && state !== filter) return "";
        const sub =
          (j.incoming ? "来自 " : "发往 ") +
          peers[j.device] +
          " · " +
          size(j.mb);
        const desc = done
          ? j.when
          : j.failed
            ? "已中断"
            : j.pause
              ? "暂停中"
              : Math.ceil((j.mb * (100 - j.p)) / 100 / rate(j)) +
                " 秒 · " +
                rate(j) +
                " MB/s";
        return (
          '<div class="item">' +
          tile(j.type, j.color) +
          '<div class="info"><b>' +
          j.name +
          "</b><small>" +
          sub +
          "</small>" +
          (done
            ? ""
            : '<div class="track"><i style="width:' + j.p + '%"></i></div>') +
          "<small>" +
          (done ? "" : Math.floor(j.p) + "% · ") +
          desc +
          "</small></div>" +
          (done
            ? btn("detail-" + i, "已完成", "circle-check", "link")
            : j.failed
              ? btn("retry-" + i, "继续", "play", "link")
              : icon(
                  "pause-" + i,
                  j.pause ? "play" : "pause",
                  j.pause ? "继续" : "暂停",
                ) + icon("cancel-" + i, "x", "取消", "plain")) +
          "</div>"
        );
      })
      .join("") || '<p class="empty">这里还没有传输任务</p>'
  );
}
function pick(d = -1, local = []) {
  device = d;
  incoming = false;
  selection = local;
  chosen = 0;
  if (local.length) return next();
  sheet(
    "选择示例文件",
    "<p>体验发送流程，无需读取真实文件。</p>" +
      samples
        .map(([n, m, i, c], idx) =>
          btn(
            "sample" + idx,
            tile(i, c) +
              '<div class="info"><b>' +
              n +
              "</b><small>" +
              size(m) +
              "</small></div>" +
              ic("plus"),
            "",
            "item",
          ),
        )
        .join("") +
      btn("local", "从本机选择", "", "btn wide") +
      '<input hidden type="file" multiple id="files"><small class="wide">本机文件仅显示名称和大小，不会上传。</small>',
  );
}
function next() {
  if (device < 0)
    sheet(
      "发给谁？",
      "<p>选择一个附近的示例设备。</p>" +
        peers
          .map((n, i) =>
            btn(
              "dest" + i,
              tile(["smartphone", "laptop", "tablet"][i]) +
                n +
                ic("chevron-right"),
              "",
              "item",
            ),
          )
          .join(""),
    );
  else confirmJob();
}
function confirmJob() {
  sheet(
    incoming ? "收到文件请求" : "确认发送",
    "<p>" +
      (incoming ? "来自 " : "发往 ") +
      peers[device] +
      " · " +
      selection.length +
      " 个文件</p>" +
      selection.map((j) => line(j.name, size(j.mb), "", j.type)).join("") +
      btn(
        "start",
        incoming ? "接收" : "发送",
        incoming ? "download" : "send",
        "primary wide",
      ) +
      btn("close", incoming ? "拒绝" : "取消", "", "btn wide"),
  );
}
function rate(j) {
  return Math.min(85, Math.max(6, Math.round(j.mb / 10)));
}
function start() {
  jobs.unshift(...selection.map((j) => ({ ...j, device, incoming, p: 0 })));
  filter = "all";
  selection = [];
  go("tasks");
  notify("正在模拟传输");
}
const policyLinks = '<div class="group policy-links"><a href="../privacy.html#demo">隐私政策</a><a href="../code-signing.html">代码签名</a><a href="../#how">使用指南</a></div>';
function settings() {
  return (
    '<div class="panel">' +
    line(
      narrow() ? "我的手机" : "我的电脑",
      "演示设备 · 已连接家庭 Wi-Fi",
      "",
      "wifi",
    ) +
    line(
      "允许接收",
      "每次接收都需手动确认",
      sw("receive", receive, "允许接收"),
    ) +
    line("深色模式", "仅调整原型界面", sw("theme", dark, "深色模式")) +
    line(
      "虚拟设备组件",
      ready ? "已模拟安装" : "演示首次配置",
      btn("setup", ready ? "重新体验" : "查看引导"),
    ) +
    '</div><div class="panel wide">' +
    line(
      "关于交互原型",
      "不访问相机、麦克风或局域网",
      icon("about", "circle-help", "说明"),
    ) +
    line(
      "重置演示",
      "恢复初始设备和任务",
      icon("reset", "rotate-ccw", "重置演示"),
    ) +
    '</div><a class="btn wide" href="../">返回 EasyLink 官网</a>' + policyLinks
  );
}
function setup() {
  sheet(
    "首次使用会议设备",
    "<p>只在会议软件中使用手机时需要配置。此处仅演示安装步骤，不会更改系统。</p>" +
      line("手机配对", "本次使用小米 14", "", "smartphone") +
      line("虚拟摄像头", "会议中选择 EasyLink Camera", "", "video") +
      line("虚拟麦克风", "选择 CABLE Output，播放用耳机", "", "mic") +
      btn("install", "模拟安装组件", "download", "primary wide") +
      btn("close", "暂时跳过", "", "btn wide"),
  );
}
function media(k) {
  const video = k === "video",
    live = sharing[k];
  if (!live)
    return (
      '<div class="panel stage">' +
      tile(k, video ? "blue" : "purple") +
      '<h2 class="wide">连接手机' +
      pages[k][0] +
      "</h2><p>选择一台安卓手机，核对配对码后开始模拟共享。</p>" +
      line(
        "小米 14",
        "已发现 · 局域网在线",
        btn("pair", "连接", "arrow-right", "primary"),
        "smartphone",
      ) +
      '</div><div class="panel wide">' +
      line(
        "会议设备",
        ready ? "组件已就绪（模拟）" : "仅预览可以跳过安装",
        btn("setup", ready ? "查看" : "设置"),
        "settings",
      ) +
      "</div>"
    );
  const preview = video
    ? '<div class="scene" data-a="focus"><img src="scene.svg" alt="模拟相机山景" style="transform:scale(' +
      (flip ? -zoom : zoom) +
      "," +
      zoom +
      ");filter:brightness(" +
      (light ? 1.3 : 1) +
      ") hue-rotate(" +
      (front ? 0 : 48) +
      'deg)"><span>' +
      (front ? "前置" : "后置") +
      " · " +
      quality +
      'p · 模拟画面</span></div><div class="group">' +
      [1, 1.5, 2]
        .map((z) =>
          btn("zoom" + z, z + "×", "", "chip " + (z === zoom ? "active" : "")),
        )
        .join("") +
      btn("quality", quality + "p", "", "chip") +
      '</div><div class="group">' +
      btn("switch", "翻转", "switch-camera") +
      btn("flip", flip ? "关闭镜像" : "镜像", "flip-horizontal-2") +
      btn("light", light ? "关闭补光" : "补光", "zap") +
      "</div><p>轻点画面对焦 · 模拟延迟 36 ms</p>"
    : '<button class="bigmic" data-a="mute" aria-label="' +
      (muted ? "恢复收音" : "静音") +
      '">' +
      ic(muted ? "mic-off" : "mic") +
      "</button>" +
      "<h2>" +
      (muted ? "已静音" : "正在模拟收音") +
      '</h2><div class="wave">' +
      "<i></i>".repeat(30) +
      "</div>" +
      btn("mute", muted ? "恢复收音" : "静音", muted ? "mic" : "mic-off") +
      line(
        "音量",
        "",
        '<input type="range" aria-label="音量" value="' +
          volume +
          '"><output>' +
          volume +
          "%</output>",
        "volume-2",
      ) +
      line("智能降噪", "", sw("noise", noise, "智能降噪")) +
      line("回声消除", "", sw("echo", echo, "回声消除"));
  return (
    '<div class="between"><strong><i class="dot"></i>已连接小米 14</strong><span class="badge">模拟共享中</span></div><div class="panel stage">' +
    preview +
    "</div>" +
    btn("stop", "停止共享", "x", "danger btn wide")
  );
}
function update() {
  document
    .querySelectorAll(".wave i")
    .forEach(
      (i) =>
        (i.style.height =
          (muted ? 3 : 3 + Math.random() * volume * 0.78) + "px"),
    );
}
setInterval(update, 200);
setInterval(() => {
  let changed = false,
    finished = false;
  jobs.forEach((j) => {
    if (j.p >= 100 || j.pause || j.failed) return;
    changed = true;
    j.p = Math.min(100, j.p + (rate(j) * 50) / j.mb);
    if (j.p >= 100) {
      j.when = "刚刚";
      finished = true;
    }
  });
  const el = $("#list");
  if (el && changed) {
    const focus = document.activeElement?.dataset.a;
    el.innerHTML = list(page === "home");
    if (focus && el.querySelector('[data-a="' + focus + '"]'))
      el.querySelector('[data-a="' + focus + '"]').focus({
        preventScroll: true,
      });
  }
  if (finished) notify("模拟传输完成");
}, 500);
function localFiles(files, d) {
  if (!files.length) return;
  if (files.length > 20) return notify("原型一次最多选择 20 项");
  pick(
    d,
    Array.from(files, (f) => ({
      name: f.name
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;"),
      mb: Math.max(0.1, Math.round(f.size / 104857.6) / 10),
      type: "file-text",
      color: "blue",
    })),
  );
}
document.addEventListener("change", (e) => {
  if (e.target.id === "files") localFiles(e.target.files, device);
});
document.addEventListener("input", (e) => {
  if (e.target.type === "range") {
    volume = Number(e.target.value);
    $("output").textContent = volume + "%";
  }
});
document.addEventListener("dragover", (e) => e.preventDefault());
document.addEventListener("drop", (e) => {
  e.preventDefault();
  if (!modal.open && page === "home") {
    const d = e.target.closest(".device");
    localFiles(e.dataTransfer.files, d ? +d.dataset.a.slice(-1) : -1);
  }
});
modal.addEventListener("click", (e) => {
  const r = modal.getBoundingClientRect();
  if (
    e.target === modal &&
    (e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom)
  )
    modal.close();
});
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-a]");
  if (!el) return;
  const a = el.dataset.a;
  if (a in pages) {
    filter = "all";
    return go(a);
  }
  if (a.startsWith("peer")) return pick(+a.slice(-1));
  if (a.startsWith("sample")) {
    chosen = +a.slice(-1);
    selection = [sample(chosen)];
    return next();
  }
  if (a.startsWith("dest")) {
    device = +a.slice(-1);
    return next();
  }
  if (a.startsWith("zoom")) {
    zoom = +a.slice(4);
    return render();
  }
  const [op, arg] = a.split("-"),
    j = jobs[+arg];
  switch (op) {
    case "tab":
      filter = arg;
      break;
    case "close":
      return modal.close();
    case "resize":
      phone = !phone;
      $("#frame").scrollTop = 0;
      return go(page);
    case "theme":
      dark = !dark;
      break;
    case "refresh":
      el.animate(
        [{ transform: "rotate(0)" }, { transform: "rotate(360deg)" }],
        400,
      );
      return notify("已发现 3 台示例设备");
    case "receive":
      receive = !receive;
      notify(receive ? "接收已开启" : "接收已关闭");
      break;
    case "pick":
      return pick();
    case "local":
      return $("#files").click();
    case "start":
      return start();
    case "inbox":
      if (!receive) return notify("请先在首页开启允许接收");
      device = 0;
      incoming = true;
      selection = [sample(0)];
      return confirmJob();
    case "pause":
      j.pause = !j.pause;
      break;
    case "cancel":
      j.failed = true;
      j.pause = false;
      notify("已中断，可以继续");
      break;
    case "retry":
      j.failed = false;
      filter = "all";
      break;
    case "detail":
      return sheet(
        "传输详情",
        line(j.name, size(j.mb), "", j.type) +
          line(j.incoming ? "发送设备" : "接收设备", peers[j.device]) +
          line("状态", "模拟传输完成 · 未保存真实文件") +
          btn("again-" + arg, "再次发送", "send", "primary wide"),
      );
    case "again":
      return pick(j.device, [
        { name: j.name, mb: j.mb, type: j.type, color: j.color },
      ]);
    case "pair":
      return sheet(
        "核对配对码",
        '<p>请确认小米 14 和电脑上显示相同的配对码。</p><h1 class="empty">8 4 2 6</h1><p>本次只模拟' +
          pages[page][0] +
          "共享，不调用真实设备。</p>" +
          btn("share", "确认并开始共享", "check", "primary wide") +
          btn("close", "取消", "", "btn wide"),
      );
    case "share":
      sharing[page] = true;
      modal.close();
      break;
    case "stop":
      sharing[page] = false;
      if (page === "mic") muted = false;
      else {
        zoom = 1;
        front = true;
        flip = light = false;
      }
      notify("已停止共享");
      break;
    case "setup":
      return setup();
    case "install":
      ready = true;
      modal.close();
      notify("模拟安装完成");
      break;
    case "switch":
      front = !front;
      break;
    case "flip":
      flip = !flip;
      break;
    case "light":
      light = !light;
      break;
    case "quality":
      quality = quality === 720 ? 1080 : quality === 1080 ? 480 : 720;
      break;
    case "focus": {
      const r = el.getBoundingClientRect();
      el.querySelector("i")?.remove();
      const f = document.createElement("i");
      f.style.left = e.clientX - r.left + "px";
      f.style.top = e.clientY - r.top + "px";
      el.append(f);
      clearTimeout(focusTimer);
      focusTimer = setTimeout(() => f.remove(), 800);
      return;
    }
    case "mute":
      muted = !muted;
      break;
    case "noise":
      noise = !noise;
      break;
    case "echo":
      echo = !echo;
      break;
    case "reset":
      return location.reload();
    case "about":
      return sheet(
        "EasyLink 交互原型",
        "<p>这是界面体验版。设备、传输、安装和音视频全部模拟。可选本机文件演示，页面只使用文件名和大小，不上传内容。刷新后清空本次操作。</p><p>试试选择文件、暂停再继续，或进入摄像头和麦克风体验配对。</p>" +
          btn("close", "开始体验", "arrow-right", "primary wide") +
          '<a class="btn wide" href="../">前往官网下载应用</a>' + policyLinks,
      );
  }
  render();
});
render();
