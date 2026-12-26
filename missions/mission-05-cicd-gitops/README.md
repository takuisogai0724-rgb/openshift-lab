# Mission 5: CI/CD（OpenShift Pipelines / Tekton）& GitOps（Argo CD）

## ゴール
1. **CI（継続的インテグレーション）**：Git からコードを取得 → 自動テスト → コンテナイメージをビルド＆Push → 自動反映する **Tekton Pipeline** を動かす
2. **CD / GitOps（継続的デリバリー）**：Git リポジトリを唯一の正解（Single Source of Truth）とし、OpenShift 上の構成を自動同期・ドリフト修復する **GitOps** を体験する

---

## 事前準備
このワークスペースを自分の GitHub（Public リポジトリ推奨）に Push しておきます。
```powershell
git init
git add .
git commit -m "Initial OpenShift hands-on lab"
# GitHub でリポジトリを作成して push
```

---

## Part A: OpenShift Pipelines（Tekton）で CI パイプラインを動かす

### 1. クラスターに Tekton Task が入っているか確認
```powershell
oc get tasks -n openshift-pipelines
```
（※Developer Sandbox のバージョンによって ClusterTask 名が異なる場合は、`pipeline.yaml` を環境に合わせて調整します）

### 2. Task と Pipeline を登録
```powershell
oc project <YOUR_USER>-dev
oc apply -f .\missions\mission-05-cicd-gitops\tekton\task-unit-test.yaml
oc apply -f .\missions\mission-05-cicd-gitops\tekton\pipeline.yaml
```

### 3. パイプライン実行（PipelineRun）
`pipelinerun.yaml` の `YOUR_GITHUB_USER/YOUR_REPO` と `YOUR_USER-dev` を書き換えて実行します：
```powershell
oc create -f .\missions\mission-05-cicd-gitops\tekton\pipelinerun.yaml
oc get pipelinerun
oc get pods -w
```
OpenShift Web Console の **Pipelines** メニューを開くと、各ステップ（`fetch-source` → `unit-test` → `build-and-push` → `deploy-dev`）がグラフィカルに進み、リアルタイムにログが見えます！

---

## Part B: GitOps（Argo CD）による宣言的デリバリーとドリフト修復

### 1. Argo CD インスタンスの確認 / 作成
Developer Sandbox では、Web Console の OperatorHub / Topology または namespace 内 ArgoCD（OpenShift GitOps）を利用できます。
（利用可能な場合は `oc get argocd` または Web Console のアプリランチャーから Argo CD UI を開きます）

### 2. Application マニフェストの登録
`argocd-application-dev.yaml` と `argocd-application-stage.yaml` の `repoURL` と `namespace` を自分の値に更新して適用します：
```powershell
oc apply -f .\missions\mission-05-cicd-gitops\gitops\argocd-application-dev.yaml
oc apply -f .\missions\mission-05-cicd-gitops\gitops\argocd-application-stage.yaml
```

### 3. 実戦体験：GitOps の「ドリフト自動修復（Self-Heal）」を試す！
1. `taskboard-dev` が `Synced / Healthy` になったことを確認
2. 手動でクラスタ上のレプリカ数を 3 に書き換えてみる（構成ドリフトを発生させる）：
   ```powershell
   oc scale deployment/taskboard --replicas=3 -n <YOUR_USER>-dev
   oc get pods -n <YOUR_USER>-dev -w
   ```
3. 数秒後、Argo CD が「Git の定義（`replicas: 1`）とズレている！」と検知し、**自動で 1 レプリカに修復する**様子を確認しよう！
4. 今度は Git の `overlays/dev/kustomization.yaml` の `WELCOME_MESSAGE` を編集して `git push` し、手動で `oc apply` しなくても自動でデプロイが反映されることを体験しよう！
