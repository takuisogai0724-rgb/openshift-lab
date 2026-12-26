# OpenShift 実戦ハンズオン道場（TaskBoard プロジェクト）

Docker の知識からスタートして、**Kubernetes 基礎 → OpenShift 実務 → CI/CD・GitOps** までを **Developer Sandbox for Red Hat OpenShift（無料）** 上で手を動かしながら身につけるための実戦カリキュラムです。

## 全体ロードマップ

| Mission | テーマ | 身につく実戦スキル |
| :--- | :--- | :--- |
| **Mission 0** | 環境準備 & `oc` CLI | Developer Sandbox 起動、`oc login`、Project と Namespace の理解 |
| **Mission 1** | ビルド・デプロイ基礎 | `oc new-app`、Binary Build / S2I、BuildConfig、ImageStream、Service、Route（HTTPS公開） |
| **Mission 2** | 本番設定 & SCC セキュリティ | OpenShift特有のランダム非root UID（SCC `restricted-v2`）、ConfigMap / Secret、Liveness/Readiness Probe、無停止ローリング更新 |
| **Mission 3** | 永続化 & 障害対応ドリル | PVC マウントによるデータ永続化、わざと壊したアプリ群の原因調査（`oc describe`, `oc logs`, `oc get events`, `oc rsh`）と復旧 |
| **Mission 4** | 環境分離（Kustomize） | `base` + `overlays/dev` / `overlays/stage` による宣言的管理、`oc diff -k` / `oc apply -k` |
| **Mission 5** | CI/CD & GitOps | OpenShift Pipelines（Tekton）による自動テスト・ビルド・デプロイ、OpenShift GitOps（Argo CD）による継続的同期とドリフト修復 |

## ディレクトリ構成

```text
openshift/
├── README.md                  # このガイド（全体マップ）
├── app/                       # 教材Webアプリ（TaskBoard: Node.js 依存ゼロ）
│   ├── server.js              # Web UI + REST API + /healthz /readyz + 障害再現API
│   ├── test.js                # CIパイプラインで実行する自動テスト
│   ├── package.json
│   └── Dockerfile             # OpenShift非root対応（UBI9ベース）
├── missions/
│   ├── mission-01-deploy/     # Mission 1: はじめてのビルド＆デプロイ手順
│   ├── mission-02-security/   # Mission 2: SCC失敗例・本番マニフェスト（ConfigMap/Secret/Probe）
│   ├── mission-03-ops-debug/  # Mission 3: PVC永続化＆障害トラブルシューティング演習
│   ├── mission-04-kustomize/  # Mission 4: Kustomize による dev / stage 環境分離
│   └── mission-05-cicd-gitops/# Mission 5: Tekton Pipeline & Argo CD GitOps 実践
```

## 進め方
チャットで「**Mission 0 から始めたい**」「**Mission 2 のエラーを一緒に見たい**」のように声をかけてください。各ミッションでコマンド実行や結果確認、なぜそう動くのかの解説を対話しながら進めます。
