# 相片与资源管理

公开页面：`/gallery/`、`/resources/`。管理入口：`/admin/`。

组家长使用共享口令进入后台，无需个人账号。填写标题、相册或分类、可选日期与说明后，选择文件或填入链接，点击「保存并发布」。照片可以多选，逐张上传；相册名称可以自由输入，公开页面自动生成筛选项。内容列表可编辑或移除已有条目。

照片上传支持 JPG、PNG、WebP，每张最多 25 MB；初始导入脚本在 Mac 上支持把 HEIC 转成 JPG。后台自动生成 720px WebP 缩略图和最长边 2400px JPG 大图，并去除照片元数据。资源支持 HTTP(S) 链接或 25 MB 以内的 PDF。

## 本机运行

先执行 `npm run build`，再通过环境变量提供 `ADMIN_PASSPHRASE`，执行 `node server/community.mjs`，访问 `http://localhost:3011`。不要将口令写入源码。可配置 `PORT`、`HOST`、`STATIC_DIR`、`DATA_DIR`、`COOKIE_SECURE`。

## 部署与持久化

使用 `Dockerfile.community` 构建，传入口令环境变量并挂载持久目录到 `/data`。公网 HTTPS 部署设置 `COOKIE_SECURE=true`。静态页面仍预先打包，Node 服务提供后台接口、上传文件和页面。

第一次启动将 `public/community-seed/content.json` 初始化为 `/data/content.json`。后续发布仅更新程序，**不会覆盖已编辑内容**。新上传文件在 `/data/media/`；初始化资源在网站构建包 `/community-seed/`。备份时保留整个数据目录以及发布包。写入采用串行队列与原子文件替换，`content.json.backup` 保存上一次内容；移除条目不会立即删除磁盘文件，以便恢复。该服务按单进程运行，不适用于共享同一 JSON 数据文件的多实例写入。

服务端验证口令，使用 HttpOnly、SameSite 会话 Cookie（12 小时），请求来源检查和错误口令限流。重启服务会清除现有会话，需要重新输入口令。持有共享口令的人拥有全部编辑权限。

纯静态托管入口可以浏览导入时的初始内容，但不能提供后台编辑；实时编辑与上传需要运行上述服务。
