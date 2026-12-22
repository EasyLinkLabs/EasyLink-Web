const $ = (s) => document.querySelector(s),
  dialog = $("dialog");
const groups = [
  "全部",
  "行星与卫星等",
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
function openItem(item) {
  $("#large").src = $("#save").href = item.src;
  $("#save").download = item.id + ".svg";
  $("#title").textContent = item.name;
  $("#english").textContent = item.id;
  $("#copy").textContent = "复制名称";
  dialog.showModal();
}
function render() {
  const q = $("input").value.toLowerCase().trim();
  filtered = items.filter(
    (t) =>
      (!group || group === t.group) &&
      (t.name + t.id).toLowerCase().includes(q),
  );
  $("nav")
    .querySelectorAll("button")
    .forEach((b, i) => b.setAttribute("aria-pressed", i === group));
  $("#count").textContent = filtered.length
    ? "共 " + filtered.length + " 个头像"
    : "没有找到匹配的天体，试试其他名称或分类。";
  $("#random").disabled = !filtered.length;
  $("#grid").replaceChildren(
    ...filtered.map((item) => {
      const b = document.createElement("button");
      b.innerHTML = `<img loading="lazy" alt="" src="${item.src}"><b>${item.name}</b><span>${item.id}</span>`;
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
  $("nav").append(b);
});
$("input").oninput = render;
$("#random").onclick = () =>
  openItem(filtered[Math.floor(Math.random() * filtered.length)]);
$("#copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("#title").textContent);
    $("#copy").textContent = "已复制";
  } catch {
    $("#copy").textContent = "请长按名称复制";
  }
};
render();
