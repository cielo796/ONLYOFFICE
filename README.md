# ONLYOFFICE Docs + React + Vite サンプル

React (Vite) フロントエンド + Express バックエンドで ONLYOFFICE Docs を使い、
ブラウザ上で `.docx` ファイルを編集するサンプルプロジェクトです。

## 構成

```
ONLYOFFICE/
├── frontend/          # React + Vite (ポート 5173)
│   └── src/App.tsx    # DocumentEditor コンポーネント
├── backend/           # Express サーバー (ポート 3001)
│   ├── server.js      # API + callback ハンドラ
│   └── files/         # .docx ファイル置き場
└── README.md
```

## 3点構成

| コンポーネント | 役割 |
|---|---|
| **Vite フロント** (`frontend/`) | ONLYOFFICE エディタ UI を表示 |
| **ONLYOFFICE Document Server** | ドキュメント編集エンジン (別途起動が必要) |
| **保存用バックエンド** (`backend/`) | ファイル配信 + callbackUrl で保存処理 |

## セットアップ

### 1. ONLYOFFICE Document Server を起動

Docker で起動する場合:

```bash
docker run -i -t -d -p 8080:80 onlyoffice/documentserver
```

### 2. バックエンドを起動

```bash
cd backend
npm start
```

`backend/files/` に編集したい `sample.docx` を配置してください。

### 3. フロントエンドを起動

```bash
cd frontend
npm run dev
```

ブラウザで http://localhost:5173 を開くとエディタが表示されます。

## 環境変数

`frontend/.env` で以下を設定できます:

| 変数名 | デフォルト値 | 説明 |
|---|---|---|
| `VITE_DOCUMENT_SERVER_URL` | `http://localhost:8080/` | Document Server の URL |
| `VITE_API_BASE_URL` | `http://localhost:3001` | バックエンド API の URL |

## コールバックの仕組み

1. ユーザーがエディタで編集・保存
2. Document Server が `callbackUrl` (`POST /onlyoffice/callback`) に通知
3. バックエンドが `status=2` (保存準備完了) を受け取り、編集後ファイルをダウンロード・保存

## ライセンスについて

商用 SaaS として自社サービスへ組み込む場合は ONLYOFFICE Developer ライセンスが必要です。
用途（社内利用 or 顧客向けサービス）に応じて確認してください。
