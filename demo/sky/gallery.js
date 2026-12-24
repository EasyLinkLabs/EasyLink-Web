const $ = (s) => document.querySelector(s),
  dialog = $("dialog");
const groups = [
  "全部",
  "太阳系",
  "彗星",
  "星系",
  "星云",
  "星团",
  "恒星",
  "星座",
];
const items = Object.entries(sky).map(([id, name], i) => ({
  id,
  name,
  group:
    id === "Sun"
      ? 6
      : [39, 43, 60, 88, 96, 126, 214].findIndex((end) => i < end) + 1,
  src:
    "../v2/" +
    (["Earth", "Saturn", "Moon"].includes(id) ? "" : "avatars/") +
    encodeURIComponent(id) +
    ".svg",
}));
let group = 0,
  filtered = [];
const categories = ["All","Solar system","Comets","Galaxies","Nebulae","Clusters","Stars","Constellations"];
const tr = (zh,en) => document.documentElement.lang === "en" ? en : zh;
function openItem(item) {
  $("#large").src = $("#save").href = item.src;
  $("#save").download = item.id + ".svg";
  $("#title").textContent = tr(item.name,item.id);
  $("#english").textContent = tr(item.id,item.name);
  $("#copy").textContent = tr("复制名称","Copy name");
  dialog.showModal();
}
function render() {
  $("input").placeholder = tr("搜索天体名称","Search by name");
  $("input").setAttribute("aria-label",$("input").placeholder);
  $("form button").setAttribute("aria-label",tr("关闭","Close"));
  $("#filters").setAttribute("aria-label",tr("分类","Categories"));
  const q = $("input").value.toLowerCase().trim();
  filtered = items.filter(
    (t) =>
      (!group || group === t.group) &&
      (t.name + t.id).toLowerCase().includes(q),
  );
  $("#filters")
    .querySelectorAll("button")
    .forEach((b, i) => {
      b.textContent = tr(groups[i],categories[i]);
      b.setAttribute("aria-pressed", i === group);
    });
  $("#count").textContent = filtered.length
    ? tr("共 " + filtered.length + " 个头像", filtered.length + (filtered.length === 1 ? " avatar" : " avatars"))
    : tr("没有找到匹配的天体，试试其他名称或分类。","Try another name or category.");
  $("#random").disabled = !filtered.length;
  $("#grid").replaceChildren(
    ...filtered.map((item) => {
      const b = document.createElement("button");
      b.innerHTML = `<img loading="lazy" alt="" src="${item.src}"><b>${tr(item.name,item.id)}</b><span>${tr(item.id,item.name)}</span>`;
      b.onclick = () => openItem(item);
      return b;
    }),
  );
}
groups.forEach((t, i) => {
  const b = document.createElement("button");
  b.textContent = t;
  b.onclick = () => {
    group = i;
    render();
  };
  $("#filters").append(b);
});
$("input").oninput = render;
$("#random").onclick = () =>
  openItem(filtered[Math.floor(Math.random() * filtered.length)]);
$("#copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("#title").textContent);
    $("#copy").textContent = tr("已复制","Copied");
  } catch {
    $("#copy").textContent = tr("请长按名称复制","Select name to copy");
  }
};
render();
document.addEventListener("languagechange:site",render);
