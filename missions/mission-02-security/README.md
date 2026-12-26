# Mission 2: 本番対応と OpenShift セキュリティ（SCC / ConfigMap / Secret / Probe）

## ゴール
1. Docker では動くのに OpenShift で落ちる典型トラブル（**SCC `restricted-v2`・ランダム非root UID**）を体験して理解する
2. `ConfigMap` / `Secret`、`Liveness/Readiness Probe`、`requests/limits` を備えた本番向けマニフェストを適用する
3. ヘルスチェックによる**自動復旧（Self-Healing）**と**無停止ローリングアップデート**を体験する

---

## 演習 A: なぜ OpenShift でコンテナが落ちるのか？（SCC 体験）

`Dockerfile.broken` には 2 つの落とし穴があります：
1. ポート `80` で起動しようとしている（非root は 1024 未満の特権ポートを使えない）
2. `/var/taskboard` に GID 0（root グループ）の書き込み権限がない

```powershell
# 失敗用アプリをビルド＆デプロイしてみる
oc new-build --name=taskboard-broken --binary=true --strategy=docker
# Dockerfile.broken を使ってビルド（一時的にコピーして試すか --dockerfile を利用）
Copy-Item .\missions\mission-02-security\Dockerfile.broken .\app\Dockerfile.broken
oc patch bc/taskboard-broken -p '{"spec":{"strategy":{"dockerStrategy":{"dockerfilePath":"Dockerfile.broken"}}}}'
oc start-build taskboard-broken --from-dir=.\app --follow
oc new-app taskboard-broken:latest --name=taskboard-broken

# 状態とログを確認しよう！
oc get pods -l deployment=taskboard-broken
oc logs deployment/taskboard-broken
```
`EACCES: permission denied` が確認できたら成功（学習完了）です！確認後は掃除しておきましょう：
```powershell
Remove-Item .\app\Dockerfile.broken
oc delete all -l app=taskboard-broken
oc delete bc,is taskboard-broken
```

---

## 演習 B: 本番向けマニフェストの適用（ConfigMap / Secret / Probe）

`production-manifests.yaml` の `__PROJECT__` を自分の Project 名（`oc project -q` の出力）に置き換えて適用します。

```powershell
$PROJ = oc project -q
(Get-Content .\missions\mission-02-security\production-manifests.yaml) -replace '__PROJECT__', $PROJ | oc apply -f -
oc rollout status deployment/taskboard
```

### 確認ポイント
1. ブラウザで画面を開き、ConfigMap のメッセージと `Secret (API_KEY): Configured` が表示されることを確認
2. **自動復旧（LivenessProbe）テスト**：
   Route の URL に `/api/simulate/unhealthy` を POST してアプリを異常状態にしてみよう：
   ```powershell
   $ROUTE_HOST = oc get route taskboard -o jsonpath='{.spec.host}'
   Invoke-RestMethod -Method Post -Uri "https://$ROUTE_HOST/api/simulate/unhealthy"
   oc get pods -l app=taskboard -w
   ```
   しばらくすると `RESTARTS` が 1 増え、OpenShift が自動で Pod を再起動・復旧させる様子が観察できます！
