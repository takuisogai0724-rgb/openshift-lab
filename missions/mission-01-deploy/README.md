# Mission 1: はじめてのビルド＆デプロイ（S2I / ImageStream / Route）

## ゴール
ローカルのソースコード（`app/`）を OpenShift クラスター内でコンテナイメージにビルドし、HTTPS の公開URLでブラウザアクセスできる状態にします。

## Kubernetes vs OpenShift の重要概念
- **Project** ≒ Kubernetes の `Namespace`（＋権限・クォータ管理）
- **BuildConfig (BC)**：ソースコードからコンテナイメージを作る設計図（OpenShift固有）
- **ImageStream (IS)**：イメージの論理的なタグ管理。更新をトリガーに自動再デプロイできる（OpenShift固有）
- **Route**：外部からクラスター内 Service への HTTP/HTTPS 公開（Kubernetes の Ingress に相当、設定がシンプル）

---

## ハンズオン手順

### Step 1: 現在の Project とリソース確認
```powershell
oc project
oc get all
```

### Step 2: Binary Build（ローカルソースから OpenShift 上でビルド）
Docker イメージをローカルで build/push しなくても、OpenShift の内蔵ビルダーと内蔵レジストリを使ってデプロイできます。

```powershell
# 1. BuildConfig と ImageStream を作成（Docker 戦略）
oc new-build --name=taskboard --binary=true --strategy=docker

# 2. ローカルの app/ フォルダをアップロードしてクラスター上でビルド実行
oc start-build taskboard --from-dir=.\app --follow
```

### Step 3: ビルドされたイメージからアプリをデプロイ
```powershell
oc new-app taskboard:latest --name=taskboard
oc get pods -w
```
（`Running` になったら `Ctrl+C` で抜けます）

### Step 4: HTTPS で外部公開（Route 作成）
```powershell
oc create route edge taskboard --service=taskboard --port=8080
oc get route taskboard
```
表示された `HOST/PORT` に `https://` を付けてブラウザで開きましょう！

### Step 5: 確認ミッション（チェックリスト）
1. 画面上に表示されている `UID / GID` を確認しよう（`1000xxxxxx / 0` のような大きな数字になっているはず！これが OpenShift のセキュリティ機能です）
2. レプリカ数を 2 にスケールアウトしてみよう：
   ```powershell
   oc scale deployment/taskboard --replicas=2
   oc get pods
   ```
3. 画面を何度かリロードするか `curl` で `/api/info` を叩き、`Pod (Hostname)` が切り替わることを確認しよう。
4. クリーンアップ（Mission 2 へ進む前に、必要なら残してもOK）：
   ```powershell
   oc get bc,is,deploy,svc,route
   ```
