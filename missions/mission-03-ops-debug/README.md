# Mission 3: 永続化（PVC）＆ 障害対応トラブルシューティング演習

## 演習 A: PVC マウントによるデータ永続化
これまで Pod を削除すると追加したタスクは消えていました。`PersistentVolumeClaim (PVC)` をマウントして永続化します。

```powershell
$PROJ = oc project -q
(Get-Content .\missions\mission-03-ops-debug\pvc-and-deployment.yaml) -replace '__PROJECT__', $PROJ | oc apply -f -
oc get pvc
oc rollout status deployment/taskboard
```

### 永続化テスト
1. ブラウザで TaskBoard を開き、適当なタスクを追加する
2. Pod を強制削除して再作成させる：
   ```powershell
   oc delete pod -l app=taskboard
   oc get pods -l app=taskboard -w
   ```
3. ブラウザをリロードして、**Pod名が変わったのにタスクが残っていること**を確認しよう！
4. Pod の中に入ってファイルを確認する（実務で頻出の `oc rsh`）：
   ```powershell
   oc rsh deployment/taskboard cat /data/tasks.json
   ```

---

## 演習 B: 実戦トラブルシューティングドリル（3問）
実務で最も遭遇する 3 つの障害パターンを意図的に発生させ、原因調査と復旧を行います。

```powershell
$PROJ = oc project -q
(Get-Content .\missions\mission-03-ops-debug\broken-labs.yaml) -replace '__PROJECT__', $PROJ | oc apply -f -
oc get pods,svc,endpoints,route -l lab=debug
```

### 調査に使う必殺コマンド集
- 全体状況: `oc get pods -l lab=debug`
- 直近イベント: `oc get events --sort-by='.lastTimestamp'`
- 詳細調査: `oc describe pod <pod-name>`
- ログ確認: `oc logs <pod-name>` / `oc logs <pod-name> --previous`
- Service と Pod の紐づき確認: `oc get endpoints debug-case-3`

### クリア条件
- **Case 1**: なぜクラッシュしているかログから特定し、原因を説明できる
- **Case 2**: なぜ `ImagePullBackOff` になったかイベントから特定できる
- **Case 3**: Pod は `Running` なのに Route が `503` になる原因を `endpoints` から特定し、`oc patch` またはマニフェスト修正で `200 OK` に復旧させる！

終了後のクリーンアップ：
```powershell
oc delete all -l lab=debug
```
