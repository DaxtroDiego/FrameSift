const fs = require("node:fs");
const read = (path) => fs.readFileSync(__dirname + "/" + path, "utf8");
const script = read("FrameSift.client.luau")
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;");
const html = read("index.html").replace(
  /(<textarea id="source"[^>]*>)[\s\S]*?(<\/textarea>)/,
  (_, open, close) => open + script + close,
);
fs.writeFileSync(__dirname + "/index.html", html);
const standalone = html
  .replace(
    '<link rel="stylesheet" href="style.css">',
    () => "<style>" + read("style.css") + "</style>",
  )
  .replace(
    /<script src="(analyse|app)\.js"><\/script>/g,
    (_, name) => "<script>" + read(name + ".js") + "</script>",
  );
fs.writeFileSync(__dirname + "/FrameSift.html", standalone);
