const officegen = require("officegen");
const fs = require("fs");
const path = require("path");

const docx = officegen("docx");
const output = fs.createWriteStream(
  path.join(__dirname, "files", "sample.docx")
);

const p = docx.createP();
p.addText("ONLYOFFICE サンプルドキュメント", {
  bold: true,
  font_size: 20,
});

const p2 = docx.createP();
p2.addText("このファイルは React + Vite + ONLYOFFICE Docs のテスト用です。");

const p3 = docx.createP();
p3.addText("自由に編集してください。");

docx.generate(output);
output.on("close", () => {
  console.log("sample.docx created in backend/files/");
});
