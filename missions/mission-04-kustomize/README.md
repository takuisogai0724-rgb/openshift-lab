# Mission 4: Kustomize による環境分離（dev / stage）

## ゴール
Developer Sandbox が標準で用意している 2 つの Project（`<user>-dev` と `<user>-stage`）に対して、共通の `base` と環境別 `overlays` を使った宣言的デプロイを行います。

## 事前準備：イメージ参照先を自分のプロジェクト名に更新
`overlays/dev/kustomization.yaml` と `overlays/stage/kustomization.yaml` の `YOUR_USER-dev` を、自分の `-dev` プロジェクト名に変更します。

## Step 1: レンダリング結果の確認（デプロイ前のドライラン）
```powershell
oc kustomize .\missions\mission-04-kustomize\overlays\dev
oc kustomize .\missions\mission-04-kustomize\overlays\stage
```
`configMapGenerator` によって ConfigMap 名に自動でハッシュが付与され、設定変更時に Deployment が自動的にローリングアップデートされる仕組みにも注目しましょう！

## Step 2: dev 環境へ適用
```powershell
oc project <YOUR_USER>-dev
oc diff -k .\missions\mission-04-kustomize\overlays\dev
oc apply -k .\missions\mission-04-kustomize\overlays\dev
oc get route taskboard
```

## Step 3: stage 環境へ適用（別 Project からのイメージ Pull 権限設定）
OpenShift では別 Project にあるイメージを勝手に Pull できません。実務でも頻出の RBAC 設定を行います：

```powershell
# <YOUR_USER>-stage の default ServiceAccount に、<YOUR_USER>-dev のイメージ Pull 権限を付与
oc policy add-role-to-user system:image-puller `
  system:serviceaccount:<YOUR_USER>-stage:default `
  -n <YOUR_USER>-dev

# stage プロジェクトへ切り替えてデプロイ
oc project <YOUR_USER>-stage
oc apply -k .\missions\mission-04-kustomize\overlays\stage
oc rollout status deployment/taskboard
oc get pods,route
```

## 確認ポイント
- `dev` は 1 レプリカ、`stage` は 2 レプリカで異なるバナーが表示されること
- `WELCOME_MESSAGE` を 1 行変えて `oc apply -k` すると、自動で新しい Pod に切り替わること
