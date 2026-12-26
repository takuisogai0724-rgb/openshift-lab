# OpenShift 推奨の非root対応 Dockerfile（Red Hat UBI ベース）
FROM registry.access.redhat.com/ubi9/nodejs-20-minimal

WORKDIR /opt/app-root/src

COPY package.json server.js test.js ./

# OpenShift はランダムな UID（GID=0 / root グループ所属）でコンテナを実行するため、
# データディレクトリにグループ0の書き込み権限（g=u）を付与しておくのが鉄則。
USER 0
RUN mkdir -p /data && chgrp -R 0 /data /opt/app-root/src && chmod -R g=u /data /opt/app-root/src
USER 1001

ENV PORT=8080 \
    DATA_DIR=/data \
    APP_ENV=dev \
    APP_VERSION=1.0.0

EXPOSE 8080

CMD ["npm", "start"]
