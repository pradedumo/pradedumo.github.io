// Loopback preview with byte ranges for Safari media playback.
const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path");
const root = path.resolve(__dirname, "..");
const types = {
  html: "text/html; charset=utf-8",
  css: "text/css",
  js: "text/javascript",
  pdf: "application/pdf",
  jpg: "image/jpeg",
  webp: "image/webp",
  png: "image/png",
  mp4: "video/mp4",
  vtt: "text/vtt",
  zip: "application/zip",
  xml: "application/xml",
  txt: "text/plain",
  svg: "image/svg+xml",
};
http
  .createServer((req, res) => {
    let url;
    try {
      url = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    } catch {
      return res.writeHead(400).end();
    }
    const file = path.resolve(
      root,
      "." + url + (url.endsWith("/") ? "index.html" : ""),
    );
    const type = types[path.extname(file).slice(1)];
    if (
      !type ||
      !file.startsWith(root + path.sep) ||
      url.includes("/.") ||
      url.startsWith("/tests/")
    )
      return res.writeHead(404).end();
    fs.stat(file, (err, stat) => {
      if (err || !stat.isFile()) return res.writeHead(404).end();
      const size = stat.size,
        range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
      const start = range ? Number(range[1]) : 0,
        end =
          range && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      if (start > end)
        return res.writeHead(416, { "Content-Range": "bytes */" + size }).end();
      if (range)
        res.setHeader(
          "Content-Range",
          "bytes " + start + "-" + end + "/" + size,
        );
      res.writeHead(range ? 206 : 200, {
        "Accept-Ranges": "bytes",
        "Content-Length": end - start + 1,
        "Content-Type": type,
      });
      if (req.method === "HEAD") return res.end();
      const stream = fs.createReadStream(file, { start, end });
      res.on("close", () => stream.destroy());
      stream.on("error", () => res.destroy());
      stream.pipe(res);
    });
  })
  .listen(Number(process.argv[2] || 4173), "127.0.0.1");
