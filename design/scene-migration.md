# 正式 UI 场景迁移记录

此文档由同目录的 `scene-migration.json` 整理；机器索引以 JSON 为准。

旧正式 UI 共 30 个 TSX、140 个 Frame：93 项绑定到真实场景，47 项明确撤除。删除 30 个生产 TSX 镜像、19 个专属数据夹具、旧 implementation bindings、镜像 switcher motion sidecar，以及无引用的 Viewer compare 状态集。共享 tokens、品牌 artwork、motion patterns 与设计工程配置保留。

Viewer 通过真实 startServer 渲染，内容是独立监测站样例；tokens/motion 使用生产 derived board。Hub 通过真实 startHub 渲染，预览代理仅稳定 API 可见路径和端口。Review 调用真实 review() 及其 report renderer。Provider 不接收浏览器对象或任意脚本。

## 场景清单（62 项）

| 场景 | 产品状态 | 视口 |
| --- | --- | --- |
| `viewer.board` | 真实画布与章节 | 1440x900 |
| `viewer.navigation` | 图层与章节导航 | 1440x900 |
| `viewer.search` | 导航搜索 | 1440x900 |
| `viewer.search-empty` | 导航搜索无结果 | 1440x900 |
| `viewer.zoom-menu` | 缩放菜单 | 1440x900 |
| `viewer.minimap` | 缩略地图 | 1440x900 |
| `viewer.more` | 更多与主题菜单 | 1440x900 |
| `viewer.tooltip` | 真实控件提示 | 1440x900 |
| `viewer.shortcuts` | 键盘快捷键 | 1440x900 |
| `viewer.inspector-source` | 源码 Inspector | 1440x900 |
| `viewer.inspector-frame` | Frame Inspector | 1440x900 |
| `viewer.inspector-element` | 元素与导出关系 Inspector | 1440x900 |
| `viewer.isolated` | 单 Frame 隔离视图 | 1440x900 |
| `viewer.filters` | Frame 筛选菜单 | 1440x900 |
| `viewer.playable` | 可播放流程看板 | 1440x900 |
| `viewer.recent` | 真实 Git 最近变更 | 1440x900 |
| `viewer.recent-impact` | 最近变更影响 | 1440x900 |
| `viewer.comments-panel` | 评论列表 | 1440x900 |
| `viewer.comments-empty` | 空评论列表 | 1440x900 |
| `viewer.comments-hidden` | 隐藏评论锚点 | 1440x900 |
| `viewer.comments-resolved` | 已解决评论列表 | 1440x900 |
| `viewer.comment-thread` | 打开评论讨论 | 1440x900 |
| `viewer.comment-resolved` | 已解决评论讨论 | 1440x900 |
| `viewer.comment-delete` | 评论删除确认 | 1440x900 |
| `viewer.comment-preview` | 评论悬浮预览 | 1440x900 |
| `viewer.comment-compose` | 新评论草稿 | 1440x900 |
| `viewer.tokens` | 真实 Token 看板 | 1440x900 |
| `viewer.tokens-list` | Token 列表 | 1440x900 |
| `viewer.tokens-empty` | Token 搜索无结果 | 1440x900 |
| `viewer.tokens-more` | Token 更多菜单 | 1440x900 |
| `viewer.motion` | 真实 Motion 目录 | 1440x900 |
| `viewer.motion-expanded` | Motion 展开详情 | 1440x900 |
| `viewer.motion-detail` | Motion 独立详情 | 1440x900 |
| `viewer.player` | 真实流程播放器 | 1440x900 |
| `viewer.player-hotspots` | 播放器热点 | 1440x900 |
| `viewer.player-settings` | 播放设置 | 1440x900 |
| `viewer.player-completed` | 完成流程与过渡 Inspector | 1440x900 |
| `viewer.player-paused` | 过渡回看与暂停 | 1440x900 |
| `viewer.player-terminal` | 流程终点 | 1440x900 |
| `hub.populated` | 项目与实例首页 | 1440x900 |
| `hub.phone` | 手机首页 | 390x844 |
| `hub.search` | 项目搜索 | 1440x900 |
| `hub.search-empty` | 项目搜索无结果 | 1440x900 |
| `hub.empty` | 未登记根目录 | 1440x900 |
| `hub.no-projects` | 根目录无项目 | 1440x900 |
| `hub.switcher` | 项目切换器 | 1440x900 |
| `hub.switcher-phone` | 手机项目切换器 | 390x844 |
| `hub.switcher-search` | 切换器搜索 | 1440x900 |
| `hub.switcher-empty` | 切换器搜索无结果 | 1440x900 |
| `hub.instance` | 实例项目入口 | 1440x900 |
| `hub.instance-switcher` | 实例切换器 | 1440x900 |
| `hub.instance-search` | 实例切换器搜索 | 1440x900 |
| `hub.instance-empty` | 实例切换器无结果 | 1440x900 |
| `hub.access` | 访问密钥缺失 | 1440x900 |
| `hub.access-rejected` | 访问密钥被拒绝 | 1440x900 |
| `hub.access-phone` | 手机访问密钥 | 390x844 |
| `review.report` | 真实独立评审报告 | 1440x900 |
| `review.commits` | 按 Commit 分组的评审 | 1440x900 |
| `review.zoom` | 评审放大视图 | 1440x900 |
| `review.embed-codex` | Codex 内嵌评审 | 736x740 |
| `review.embed-antigravity` | Antigravity 内嵌评审 | 736x740 |
| `review.embed-zoom` | 内嵌评审放大 | 736x740 |

所有场景的生产 source 候选均记录在 JSON 的 scenes[].sources；覆盖 public/*.js/css、服务器、token/motion boards、report renderer 以及必要的夹具。legacyFrames 保留全部旧 Frame 的唯一身份；Provider 只发布其中 93 条可跳转映射。

Hub 初始稳定身份为 `hub.empty`（未登记根目录）与 `hub.populated`（项目与实例首页）。迁移映射、关联覆盖与清单均使用这两个 ID。

## 明确撤除的旧 Frame（47 项）

不再单独复制控件切片。下表说明每个删除项的产品意义或无法作为稳定截图入口的原因；完整界面中的相关控件仍通过真实场景观察。

| 旧 source | Frame | 撤除依据 |
| --- | --- | --- |
| `design/components/button.tsx` | `primary` | 撤除无独立产品入口的按钮形态切片（primary）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`hub.access`, `viewer.zoom-menu`。 |
| `design/components/button.tsx` | `secondary` | 撤除无独立产品入口的按钮形态切片（secondary）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`hub.access`, `viewer.zoom-menu`。 |
| `design/components/button.tsx` | `ghost` | 撤除无独立产品入口的按钮形态切片（ghost）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`hub.access`, `viewer.zoom-menu`。 |
| `design/components/button.tsx` | `disabled` | 撤除无独立产品入口的按钮形态切片（disabled）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`hub.access`, `viewer.zoom-menu`。 |
| `design/components/button.tsx` | `zoom` | 撤除无独立产品入口的按钮形态切片（zoom）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`hub.access`, `viewer.zoom-menu`。 |
| `design/components/button.tsx` | `zoom-open` | 撤除无独立产品入口的按钮形态切片（zoom-open）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`hub.access`, `viewer.zoom-menu`。 |
| `design/components/canvas.tsx` | `default` | 撤除无独立产品入口的画布底纹切片（default）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.board`。 |
| `design/components/comment-pin.tsx` | `open` | 撤除无独立产品入口的评论锚点局部切片（open）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.comment-thread`, `viewer.comment-compose`, `viewer.comments-resolved`。 |
| `design/components/comment-pin.tsx` | `changed` | 撤除无独立产品入口的评论锚点局部切片（changed）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.comment-thread`, `viewer.comment-compose`, `viewer.comments-resolved`。 |
| `design/components/comment-pin.tsx` | `resolved` | 撤除无独立产品入口的评论锚点局部切片（resolved）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.comment-thread`, `viewer.comment-compose`, `viewer.comments-resolved`。 |
| `design/components/comment-pin.tsx` | `expanded` | 撤除无独立产品入口的评论锚点局部切片（expanded）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.comment-thread`, `viewer.comment-compose`, `viewer.comments-resolved`。 |
| `design/components/comment-pin.tsx` | `draft` | 撤除无独立产品入口的评论锚点局部切片（draft）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.comment-thread`, `viewer.comment-compose`, `viewer.comments-resolved`。 |
| `design/components/field.tsx` | `search` | 撤除无独立产品入口的输入框形态切片（search）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.search`, `hub.access`, `hub.access-rejected`。 |
| `design/components/field.tsx` | `search-active` | 撤除无独立产品入口的输入框形态切片（search-active）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.search`, `hub.access`, `hub.access-rejected`。 |
| `design/components/field.tsx` | `picker` | 撤除无独立产品入口的输入框形态切片（picker）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.search`, `hub.access`, `hub.access-rejected`。 |
| `design/components/field.tsx` | `input` | 撤除无独立产品入口的输入框形态切片（input）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.search`, `hub.access`, `hub.access-rejected`。 |
| `design/components/field.tsx` | `input-error` | 撤除无独立产品入口的输入框形态切片（input-error）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.search`, `hub.access`, `hub.access-rejected`。 |
| `design/components/icon-button.tsx` | `default` | 撤除无独立产品入口的图标按钮形态切片（default）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.board`, `viewer.comments-panel`。 |
| `design/components/icon-button.tsx` | `active` | 撤除无独立产品入口的图标按钮形态切片（active）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.board`, `viewer.comments-panel`。 |
| `design/components/icon-button.tsx` | `pressed` | 撤除无独立产品入口的图标按钮形态切片（pressed）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.board`, `viewer.comments-panel`。 |
| `design/components/icon-button.tsx` | `accent` | 撤除无独立产品入口的图标按钮形态切片（accent）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.board`, `viewer.comments-panel`。 |
| `design/components/icon-button.tsx` | `disabled` | 撤除无独立产品入口的图标按钮形态切片（disabled）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.board`, `viewer.comments-panel`。 |
| `design/components/menu-item.tsx` | `item` | 撤除无独立产品入口的菜单行形态切片（item）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.more`, `hub.switcher`。 |
| `design/components/menu-item.tsx` | `item-active` | 撤除无独立产品入口的菜单行形态切片（item-active）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.more`, `hub.switcher`。 |
| `design/components/menu-item.tsx` | `check` | 撤除无独立产品入口的菜单行形态切片（check）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.more`, `hub.switcher`。 |
| `design/components/menu-item.tsx` | `option` | 撤除无独立产品入口的菜单行形态切片（option）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.more`, `hub.switcher`。 |
| `design/components/menu-item.tsx` | `disabled` | 撤除无独立产品入口的菜单行形态切片（disabled）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.more`, `hub.switcher`。 |
| `design/components/menu-item.tsx` | `danger` | 撤除无独立产品入口的菜单行形态切片（danger）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.more`, `hub.switcher`。 |
| `design/components/menu-item.tsx` | `label` | 撤除无独立产品入口的菜单行形态切片（label）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.more`, `hub.switcher`。 |
| `design/components/panel.tsx` | `floating` | 撤除无独立产品入口的容器局部切片（floating）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.inspector-source`, `viewer.shortcuts`。 |
| `design/components/panel.tsx` | `menu` | 撤除无独立产品入口的容器局部切片（menu）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.inspector-source`, `viewer.shortcuts`。 |
| `design/components/panel.tsx` | `dialog` | 撤除无独立产品入口的容器局部切片（dialog）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.inspector-source`, `viewer.shortcuts`。 |
| `design/components/toolbar.tsx` | `toolbar` | 撤除无独立产品入口的工具条局部切片（toolbar）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.board`, `hub.switcher`。 |
| `design/components/toolbar.tsx` | `toolbar-wide` | 撤除无独立产品入口的工具条局部切片（toolbar-wide）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.board`, `hub.switcher`。 |
| `design/components/toolbar.tsx` | `separator` | 撤除无独立产品入口的工具条局部切片（separator）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.board`, `hub.switcher`。 |
| `design/components/tooltip.tsx` | `default` | 撤除无独立产品入口的提示气泡局部切片（default）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.tooltip`。 |
| `design/components/tree-row.tsx` | `root` | 撤除无独立产品入口的导航行形态切片（root）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.navigation`, `viewer.search`。 |
| `design/components/tree-row.tsx` | `root-selected` | 撤除无独立产品入口的导航行形态切片（root-selected）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.navigation`, `viewer.search`。 |
| `design/components/tree-row.tsx` | `group` | 撤除无独立产品入口的导航行形态切片（group）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.navigation`, `viewer.search`。 |
| `design/components/tree-row.tsx` | `group-collapsed` | 撤除无独立产品入口的导航行形态切片（group-collapsed）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.navigation`, `viewer.search`。 |
| `design/components/tree-row.tsx` | `item` | 撤除无独立产品入口的导航行形态切片（item）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.navigation`, `viewer.search`。 |
| `design/components/tree-row.tsx` | `item-selected` | 撤除无独立产品入口的导航行形态切片（item-selected）；不再维护生产标记镜像，改在完整真实界面内观察。 相关真实场景：`viewer.navigation`, `viewer.search`。 |
| `design/modules/hub-home.tsx` | `rescan-pending` | 撤除人为固定的扫描瞬态切片；真实 Rescan 完成速度随文件系统变化，静态场景不承诺锁定 pending。扫描入口随 hub.populated 验收。 |
| `design/modules/inspector.tsx` | `element-empty` | 撤除仅为切片拼出的空关系形式；真实元素 Inspector 使用合成内容计算关系，不注入假关系数据。 |
| `design/modules/menus.tsx` | `context-element` | 撤除孤立右键菜单切片；它没有独立页面入口，当前声明式 click 为主键，未把右键私有驱动公开到 provider。 |
| `design/modules/menus.tsx` | `context-frame` | 撤除孤立右键菜单切片；它没有独立页面入口，当前声明式 click 为主键，未把右键私有驱动公开到 provider。 |
| `design/surfaces/canvas.tsx` | `flow-playing` | 撤除固定 64ms 的动画中间态镜像；v1 使用 reducedMotion 与固定 Date，不能把静态截图当作运行中证据。完整播放器、完成状态与回看分别有真实场景。 |

## 验收命令

```sh
node fixtures/check-ui-scenes.mjs
node src/cli.mjs scene list --json
node src/cli.mjs scene check --theme=both --json
node src/cli.mjs scene list --file=public/hub.css --json
npm run check && npm run build
```

只为代表性场景导出截图，输出保存在仓库外：

```sh
node src/cli.mjs scene render viewer.board viewer.inspector-element viewer.comment-thread viewer.tokens viewer.player-completed hub.phone hub.switcher-phone hub.access review.report --theme=light --out-dir=/tmp/adg-ui-representatives --json
```

全量 scene check 使用正式采集路径执行声明式动作与资源就绪检查，不落地全部 PNG。重复执行代表性 render 到不同临时目录可验证同一版本输入的像素稳定性。fixtures/check-ui-scenes.mjs 仅核对 140 条迁移记录、撤除依据、真实 source 路径和兼容映射，不另行实现采集动作。

Git 历史仅为临时合成项目生成，业务仓库未提交。
