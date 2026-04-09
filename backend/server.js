const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const axios = require("axios");

const app = express();
const PORT = process.env.PORT || 3001;
const FILES_DIR = path.join(__dirname, "files");

// files ディレクトリがなければ作成
if (!fs.existsSync(FILES_DIR)) {
  fs.mkdirSync(FILES_DIR, { recursive: true });
}

app.use(cors());
app.use(express.json());

// .docx ファイルを静的に配信（Document Server がここからファイルを取得する）
app.use("/files", express.static(FILES_DIR));

// ONLYOFFICE Document Server からのコールバック
// 保存時に status=2 (editing complete) で呼ばれる
// https://api.onlyoffice.com/editors/callback
app.post("/onlyoffice/callback", async (req, res) => {
  const { status, url, key } = req.body;

  console.log(`[callback] status=${status}, key=${key}`);

  // status 一覧:
  // 1 = 編集中
  // 2 = 保存準備完了（ファイルDL可能）
  // 3 = 保存エラー
  // 4 = 変更なしで閉じた
  // 6 = 強制保存
  // 7 = 強制保存エラー

  if (status === 2 || status === 6) {
    try {
      console.log(`[callback] Downloading saved file from: ${url}`);
      const response = await axios.get(url, { responseType: "stream" });
      const filePath = path.join(FILES_DIR, "sample.docx");
      const writer = fs.createWriteStream(filePath);
      response.data.pipe(writer);

      await new Promise((resolve, reject) => {
        writer.on("finish", resolve);
        writer.on("error", reject);
      });

      console.log(`[callback] File saved to: ${filePath}`);
    } catch (err) {
      console.error("[callback] Failed to save file:", err.message);
    }
  }

  // Document Server には必ず { error: 0 } を返す
  res.json({ error: 0 });
});

// ヘルスチェック
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
  console.log(`Files served from: ${FILES_DIR}`);
});
