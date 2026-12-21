# CHANGELOG

## [Unreleased]

- **Mihomo(Meta) 内核升级至 v1.19.35**

- Android 按系统上报的状态栏、挖孔和手势栏尺寸避让，横屏时也保留侧边安全区。
- 首页优先展示当前节点、网络开关与代理模式。卡片跟随当前主题，窄屏改为单列，流量卡可用键盘打开程序用量。
- 程序流量仍在后台累计；榜单只在面板打开时排序。

## v0.1.3 (2026-09-27)

### ⚡ 优化

- **代理延迟排序**：每个节点只读取一次延迟值，避免排序比较时重复查询。
- **首页节点菜单按需生成**：关闭时仅保留当前选项，打开后再计算并渲染完整节点列表。
- **模式切换断连**：模式更新成功后由后端一次性关闭连接，避免界面提前断连和逐条关闭。
- **Android 界面适配**：隐藏桌面专属控件，并针对窄屏调整导航、首页卡片和内容溢出。

### 🐞 修复问题

- **模式切换失败反馈**：将 mihomo 更新错误返回前端，以便回滚乐观状态；快捷键失败时不再发送切换成功通知。
- **Windows 外部 PAC 保留**：切换系统代理时不再清除用户设置的 PAC 地址。

### 🔨 构建 / 依赖

- **构建期死代理处理**：绕过失效代理，并结束自动恢复看门狗服务，避免构建流程受其影响。

## v0.1.2 (2026-09-06)

### ✨ 新增

- **Android 平台支持（真机全链路打通）**：联想小新 11 平板（Android 16）原生运行 mihomo 代理。Rust 侧模块级 cfg 适配（tray/autostart/hotkey/service/sysopt 等桌面专属能力）、`tauri-plugin-mihomo-revert` 补齐 Android Gradle 工程；核心 mihomo ELF 经 jniLibs 以 `libverge_mihomo.so` 注入 APK 并从 native library path 启动（Android 16 禁止从 app data 执行 ELF）；REST 通信走 app sandbox 内 Unix socket。
- **VPN/TUN 全机接管**：新增 `MihomoVpnService`（VpnService 授权、前台服务、PFD、清除 FD_CLOEXEC），TUN 文件描述符经 `tun.file-descriptor` 写入运行时配置传给 mihomo；Android 下 TUN 配置变更走 core restart，前端 TUN 开关不再依赖桌面 service/admin 状态。已在真机实测：订阅导入、72 节点加载、tun0 建立且其他应用流量经代理节点出站。

### 🐞 修复问题

- **Android 订阅导入 panic**：reqwest 默认的 rustls-platform-verifier 在 Android 需先经 JNI `init_with_env` 初始化（新增 `src-tauri/src/android.rs` JNI 导出，插件 `MihomoPlugin.load()` 调用一次），Java 侧校验器类用官方预编译 AAR（`rustls-platform-verifier-android` 0.1.1）补齐；否则首个 Rust 侧 HTTPS 请求即 panic，订阅导入挂起。
- **内核启动路径**：Android 核心改从 native library 提取路径启动，修复 app data 目录执行权限被拒。

### 🔨 构建 / 依赖

- **Android 构建链**：`scripts/prepare-android-core.mjs` 构建钩子（复制 ARM64 内核到 jniLibs、注入 `extractNativeLibs`）；gen/android repositories 切阿里镜像；Android 证书校验器 AAR 入库。Android 目标内核为自建 mihomo v1.19.30（`cmfa` 标签，绕开 Android 16 禁读 packages.xml 导致 TUN 流量为 0 的问题）。
- **前端平台判定**：Android UA 检查先于桌面平台，避免移动端误执行 `set_minimizable` 等桌面专属命令；`use-system-state` Android 下 TUN 可用性不再被桌面 admin/service 状态阻断。

## v0.1.1 (2026-08-28)

### ⚡ 优化

- **vless 分享直链订阅本地转换**（`src-tauri/src/config/convert.rs` 新增、`src-tauri/src/config/prfitem.rs`）：只返回 base64 `vless://` 分享直链（非 clash yaml）的机场订阅，此前 yaml 解析直接失败、节点显示为空。现 `from_url` 在 yaml 解析失败时兜底：识别明文/整体 base64/逐行 base64 三种直链形态，逐条解析 vless 参数（tls/ws/grpc/reality/alpn/fingerprint/sni 映射为 mihomo 字段），组装含 `[Global]` 选择组与 `MATCH` 规则的完整 clash yaml 存盘。常规 clash 订阅不受影响

### 🔨 构建 / 依赖

- **修复 pnpm-lock 缺失 `@tauri-apps/cli` 平台二进制**（`pnpm-lock.yaml`）：lock 历史生成异常导致 `@tauri-apps/cli@2.11.2` 条目缺 optionalDependencies 平台包记录，`pnpm dev` 报 `Cannot find module './cli.win32-x64-msvc.node'`；`pnpm update '@tauri-apps/cli@2.11.2'` 强制重解析补齐

## v0.1.0 (2026-08-28)

### 🐞 修复问题

- **修复订阅节点显示不全**（`src-tauri/src/utils/network.rs`）：fork 改品牌名时把默认 User-Agent 一并改成了 `red-clash/v{version}`，而 v2board/Xboard 类机场按 UA 名字白名单下发订阅，遇到不认识的 UA 只返回降级内容（空节点或「请立即到官网下载新客户端」这类广告假节点）。实测同一订阅链接：`red-clash/v0.0.12` 只拿到 9 行节点、`clash-verge/v2.4.2` 拿到 18 行；且 `clash-verge/v0.0.12` 与 `clash-verge/v2.4.2` 返回字节数完全相同，说明服务端只认 UA 名字、不看版本号。默认 UA 改回 `clash-verge/v{version}`（同仓 `backup.rs` 的 WebDAV UA 本就是这个格式，未受影响）
- **修复批量测速中途抛错残留 testing 态**（`src/services/delay.ts`、`src/hooks/use-proxy-delay-state.ts`、`src/components/home/current-proxy-card.tsx`）：`checkDelay` 单测完成即通知分组以便排序即时刷新，批量进行中由 `activeBatches` 门控抑制逐节点通知防排序抖动，并用 `Promise.all().finally()` 保证批量结束必通知分组

### ⚡ 优化

- **provider 节点测速改走 mihomo 原生 healthcheck**（`src/services/delay.ts`）：普通 `/proxies/{name}/delay` 测的是单次瞬时延迟，与 URL test group 的实际选路不一致；订阅（provider）节点改用原生单节点健康检查 `healthcheckNodeInProvider`，测速结果与选路一致。自动检测也从整体 `healthcheckProxyProvider`（测整个订阅）简化为单节点测，快一个量级

## v0.0.12 (2026-07-14)

### 🐞 修复问题

- **修复 `prebuild.mjs` 网络异常时进程直接退出**（`scripts/prebuild.mjs`）：`getLatestAlphaVersion`/`getLatestReleaseVersion`/`getLatestServiceVersion` 请求 GitHub 版本号失败时用 `process.exit(1)` 直接杀进程，绕过了任务调度器本该有的 5 次重试机制，导致一次网络抖动就让 `pnpm build` 整体报错退出；改为 `throw err`，让重试机制真正生效

### ⚡ 优化

- **跳过已存在内核的多余版本请求**（`scripts/prebuild.mjs`）：`verge-mihomo`/`verge-mihomo-alpha` 任务此前会无条件先请求最新版本号才检查本地文件是否已存在；现在先检查本地文件，已存在则直接跳过，不再发起网络请求

## v0.0.11 (2026-07-03)

### 🐞 修复问题

- **修复节点全部消失**（`tauri-plugin-mihomo-revert/src/models.rs`）：`ProxyType` 枚举缺少 `PassRule` 变体，mihomo 返回含 `PassRule` 类型的代理时整个 `/proxies` 响应反序列化失败，catch 块兜底导致代理页显示空；新增 `PassRule`，并加 `#[serde(other)] Unknown` 兜底防止未来版本新增类型再次触发同样问题
- **修复 `Proxy` 可选字段缺失导致反序列化失败**（`tauri-plugin-mihomo-revert/src/models.rs`）：`alive`、`history`、`extra`、`interface`、`dialer-proxy`、`routing-mark` 等字段在部分代理类型中不存在于响应 JSON，加 `#[serde(default)]` 容错

### 🔨 构建 / 依赖

- **`tauri-plugin-mihomo` 改为本地路径**（`src-tauri/Cargo.toml`）：由 GitHub `branch = "revert"` 改为 `path = "../tauri-plugin-mihomo-revert"`，便于本地修改直接生效
- **JS 插件同步切换本地版本**（`package.json`）：`tauri-plugin-mihomo-api` 由 GitHub 改为 `file:./tauri-plugin-mihomo-revert`
- **build.bat 新增进程清理**：启动前额外 kill `verge-mihomo.exe` / `verge-mihomo-alpha.exe`

---

## v0.0.10 (2026-07-02)

### 🔨 构建 / CI

- **上游同步 `tauri-plugin-mihomo` revert 分支**（`Cargo.toml`）：插件依赖由默认分支改为 `branch = "revert"`，避免上游回归引入冲突
- **修复 Windows 节点切换慢**（`lib.rs`、`connections_stream.rs`、`speed_task.rs`）：上游 IPC pool + `ConnectionId`  rename 合入，Windows 下切换节点慢的根因消除
- **关闭 Auto Build 定时任务**（`autobuild.yml`）：新增 cron `0 4,10 * * *` 对应的 schedule 注释说明（UTC 4:00/10:00 = 北京时间 12:00/18:00 触发），防止误开导致全平台构建通知轰炸

---

## v0.0.9 (2026-06-18)

### 🐞 修复问题

- **修复延迟测速双重测速导致节点超时率升高**（`proxy-groups.tsx`、`current-proxy-card.tsx`）：`delayGroup`（测速全组）与 `checkListDelay`（逐节点测速）原先通过 `Promise.race` 同时运行，每个节点同时被发起两份连接，对限速/限连的代理服务器雪上加霜；改为串行执行：先 `await delayGroup` 清除 fixed 选中状态，再执行 `checkListDelay` 渐进更新 UI
- **修复超时节点随机显示 "Timeout" / "Error" 不确定**（`services/delay.ts`）：JS 侧 `setTimeout(timeout)` 与 mihomo API 侧超时完全相同，两者同时触发时 `Promise.race` 随机 settle，同一超时节点不同次测速结果不一致；JS 侧超时改为 `timeout + 500ms`，确保 API 先 settle，结果确定性更好
- **修复 `auto_close_connection` 默认值不一致**（`hooks/use-proxy-selection.ts`）：设置页 UI 默认显示"自动关闭连接：开"（`?? true`），但实际 hook 里默认为 `false`，未显式保存过设置的用户行为与显示不符；统一改为 `?? true`

## v0.0.8 (2026-06-16)

### 🐞 修复问题

- **修复首页"内核通信错误"误报**（`clash-mode-card.tsx`、`app-data-provider.tsx`、`app-data-context.ts`）：内核启动时 mihomo API 短暂不可用，3 次快速重试失败后 query 进入 error 状态，`isPending=false` 但 `clashConfig` 仍为 undefined，导致错误横幅持续显示直到 3 秒后的 `refetchInterval` 重试成功。新增 `isClashConfigFetching` 字段传入 context，`isError` 判断加入 `!isClashConfigFetching` 条件，重试期间不显示错误横幅

### 🔨 构建 / CI

- **关闭 Auto Build 定时任务**（`autobuild.yml`）：移除每天 2 次的 cron 触发（北京时间 12:00 / 18:00），改为仅支持手动触发（`workflow_dispatch`），避免因 check-commit 逻辑指向上游仓库导致每次都触发全平台构建并收到失败通知

## v0.0.7 (2026-06-09)

### 🐞 修复问题

- **修复内核通信错误重试逻辑**（`clash-mode-card.tsx`）：重试按钮原先只调用 `refreshClashConfig()`，核心未重启导致节点列表始终为空；改为先 `restartCore()` 再 `refreshAll()`，有异常才降级刷新配置

### 🎨 UI 优化

- **浅色模式主题色显色修复**（`use-custom-theme.ts`）：背景色原先硬编码为 `#ECECEC` 忽略调色板，现改为直接使用 `dt.background_color`，红色浅色模式正确显示 `#F5E8E8` 暖红底色
- **侧边栏选中项高亮增强**（`layout-item.tsx`）：浅色模式选中背景 alpha `0.15 → 0.28`，文字色由 `#1f1f1f` 改为 `primary.dark`，图标补充 `primary.main` 着色，品牌色更突出

### 🔨 构建

- `Cargo.toml` dev profile：`codegen-units=1 → 64`，`debug=1 → 0`，解决低内存机器编译时 LLVM OOM 问题
- 新增 `build.bat`：一键 release 编译打包脚本（限制并行 job 数避免 OOM）

## v0.0.6 (2026-06-08)

### 🐞 修复问题

- **修复 Windows 右键菜单失效**：`_layout.tsx` 中 `onContextMenu` 误用 `e.currentTarget`（始终是 Paper 根元素），导致 Windows 上 `<input>` / `<textarea>` 的右键复制粘贴菜单被拦截；改为 `e.target` 正确检测实际点击元素
- **修复内核通信错误 UI**（`clash-mode-card.tsx`）：
  - 所有模式描述框始终带 primary/红色边框的问题修复，正常描述改为低调灰底无边框
  - 核心离线时由纯文字升级为 ⚠️ 警告黄色图标 + 文字 + 可点击**重试按钮**（带 loading 状态）
- **修复无障碍回归**：`use-custom-theme.ts` 中 `* { outline: none !important }` 删除了键盘导航焦点轮廓，改为 `*:focus:not(:focus-visible) { outline: none }` 仅在鼠标点击时隐藏

### 🎨 UI 优化

- **macOS 交通灯升级**：改为 **group hover** 行为（悬停整组三个按钮同时亮起），hover 时显示 ✕ / − / ⤢ 符号（淡入动画），idle 饱和度降至 0.45，按钮尺寸 12 → 13px
- **标题栏毛玻璃增强**：模糊半径 20px → 28px，饱和度 180% → 200%，透明度 0.72 → 0.60（更通透）；暗色背景调整为 `rgba(10,10,15,0.55)` 并补充 `.dark` 选择器兜底
- **代理页标题跟随模式**：根据当前 Clash 模式动态显示标题 — 规则 → "代理组"，全局 → "全局代理"，直连 → "直连模式"；为全部 13 种语言补充翻译

### 🧹 清理

- **移除"测试"导航项**：侧边栏去掉 `/unlock` 路由及对应导入
- **移除死代码**：`_layout.tsx` 删除空 `<div animation="fadeIn" />` 和每次渲染重注入的内联 `<style>`；`@keyframes fadeIn` 移到 `layout.scss` 并挂到 `.layout` 根容器实现真正入场动画

### 🚀 性能 / 代码质量

- `home.tsx`：`handleSaveSettings` 补加 `useCallback`
- `use-custom-theme.ts`：palette 验证改为 `Array.includes`，补充 `type ThemePalette` 导入

## v0.0.5 (2026-06-07)

### 🚀 优化改进

- **代码质量优化**：提取共享菜单项，减少 `profile-item.tsx` 中的重复代码
- **性能优化**：`rules-editor-viewer.tsx` 中 YAML 解析从 4 次减少到 1 次，提升加载性能
- **维护性优化**：`dns-viewer.tsx` 中 DNS 配置默认值统一管理，减少 3 处重复维护

### 🐞 修复问题

- **修复潜在的内存泄漏**：`profile-item.tsx` 中事件监听器的清理逻辑优化
- **修复 LLM API 通过代理时 SSE 长连接超时**：国内 API（DeepSeek、MiMo）被 `MATCH` 规则误转发到代理节点，导致流式响应中断。在规则中显式添加 `DOMAIN,api.deepseek.com,DIRECT` 等直连规则

## v0.0.4 (2026-06-06)

### 🎉 新增功能

- **macOS 风格窗口 chrome**：交通灯（红/黄/绿）+ 毛玻璃标题栏，覆盖所有平台。替代 Windows 原生标题栏，与 RedCode 风格统一
- **深蓝主题（DeepBlue）**：v0.0.2 主题系统的新调色板，深色 `#0D1B2A` / 浅色 `#F0F4FA`

### 🚀 优化改进

- **红色调色板色相修正**：dark mode background `#1A1A2E` → `#2A1418`（深红黑），light mode `#F5F5F5` → `#F5E8E8`（淡红白）。切换红色调色板时主内容区、侧边栏顶部、标题栏背景都正确变红（之前只有按钮变红）
- **移除"优先系统标题栏"开关**：decorations 改由 Rust 端 `DEFAULT_DECORATIONS` 强制控制，UI 开关失去意义
- **移除未使用的 home/log/rule/test 页面及对应 i18n 词条**：精简包体，减少首次加载翻译资源体积
- **移除未使用的 SVG 图标**（connections/home/logs/rules/unlock/test/apple/github/google/youtube）：减少 dist 资源

### 🐞 修复问题

- **Windows 标题栏与 React 端交通灯并排显示**：根因在 `src-tauri/src/utils/resolve/window.rs:24` 的 `DEFAULT_DECORATIONS` 常量在 Windows/macOS 平台写死为 `true`，Rust builder 调用 `.decorations(DEFAULT_DECORATIONS)` 覆盖了 `tauri.conf.json` 的 `decorations: false`。改 Rust 常量为 `false` 让 React 端 `WindowControls` 接管
- **`tauri.conf.json` 残留 `titleBarStyle: "Overlay"`**（macOS-only，Windows 上无效）：移除
- **`layout.scss:147-163` 悬空代码块**（unmatched `}` 导致整个 React 树挂掉、Vite 报 sass 错误覆盖整个窗口）：清理
- **Vite import 残留**：`_layout.tsx` 引用已删除的 `icon_dark.svg?react` / `icon_light.svg?react` 报 import-analysis 错误 — SVG 已删除，移除 import 与 JSX

### 🔨 构建

- **`pnpm dev`** 走 `verge-dev` feature 编译后端
- **`pnpm build`** 走 release 模式编译，产物为 `target/release/red-clash.exe`
- **cargo features**：`protocol-asset / devtools / tray-icon / image-ico / image-png`

## v0.0.3 (2026-06-06)

### 🪟 窗口 chrome 重塑（macOS 风格）

- **WindowControls 统一 3 圆点交通灯**（红/黄/绿），所有平台同一套，去掉 OS 分支判断（macos/windows/linux 各自一套样式合并）
- **去掉 MUI IconButton 与 Box 圆点**，改用原生 `<button>` 配合 inline sx
- **hover 时显色**，idle 时饱和度降低（macOS 风格）
- **毛玻璃 titlebar**：`backdrop-filter: saturate(180%) blur(20px)` + 半透背景（CSS 变量 `--titlebar-bg`）
  - light: `rgba(245, 245, 245, 0.72)`
  - dark: `rgba(13, 27, 42, 0.6)`
- 去掉 `layout.scss` 里 `.macos` / `.windows` / `.linux` 三套平台分支

### ⚙️ 窗口配置

- `tauri.conf.json` → `app.windows[0]`：`decorations: false` / `transparent: true`
- 默认 1024×720，min 800×540
- `titleBarStyle: "Overlay"` 后续 v0.0.4 移除（macOS-only，Windows 上无效）

### 🎨 主题调色

- `_theme.tsx` 默认 palette 由 `red` 改为 `blue`
- 4 套色板（red/blue/green/beige）保留，blue 排第一
- light + dark 蓝系（macOS 玻璃感）

### 🧹 清理 updater 体系

- 删 `tauri-plugin-updater` 依赖
- 删 `tauri.conf.json` → `plugins.updater` 配置
- 删 `capabilities/desktop.json` → `updater:*` 权限
- 删 `core/updater.rs` 整个文件（579 行） + `mod.rs` 的 `pub mod`
- 删 `lib.rs` → `tauri_plugin_updater` plugin 注册
- 删 `utils/resolve/mod.rs` → `init_silent_updater` 调用

### ✅ 验证

- `cargo check` 通过
- `bun typecheck` 通过

## v0.0.2 (2026-06-06)

### 🎨 主题系统升级

#### ✨ 4 套主题配色

- 🔴 **红色**（默认）— 经典 RedClash 风格
- 🔵 **深蓝** — 沉稳专业
- 🟢 **护眼绿** — 长时使用不疲劳
- 🟡 **米黄** — 暖色调

在 `设置 → 主题配色` 切换。

#### 🌗 默认深色启动

- `theme_mode` 默认 `dark`（跟随系统可手动选 light）
- 启动时立即应用深色主题

#### 🎯 主题色板架构

- 新增 `ThemePalette` 类型：`'red' | 'blue' | 'green' | 'beige'`
- `getThemeByPalette(palette, mode)` 函数统一取色
- `useThemePalette` signal + `ThemePaletteProvider` context
- `verge.theme_palette` 配置持久化（Rust 端 `Option<String>` + `patch!`）

#### 🧩 新增组件

- `theme-palette-switch.tsx` — 配色切换按钮组
- i18n 4 个色系名（`red` / `blue` / `green` / `beige`）

### 🪟 Windows-only 精简

#### 🗑️ 删除

- `tauri.linux.conf.json` / `tauri.macos.conf.json`
- `packages/linux/` / `packages/macos/`
- `icons/icon.icns`（macOS）
- `images/background.png`（DMG 背景）
- `Cargo.toml` macOS-only `objc2*` 依赖

#### 🛡️ 保留

- Rust 代码中 `#[cfg(target_os = "macos"/"linux")]` 块原样保留
  - 不影响 Windows 编译
  - 以后想恢复 macOS / Linux 支持时不用重写

### 🖼️ 图标替换

- 用 `C:\Users\Administrator\Pictures\jiang.ico`（黑猫冰淇淋，256×256）
- 替换全部 14 个尺寸 + 8 个托盘图标
- `script/generate-icons.ts` 用 Pillow 读取 ICO → sharp 切各种尺寸
- 工作目录 `.icon-work/` 已清理

## v0.0.1 (2026-06-06)

### 🎉 初始版本

基于 [clash-verge-rev v2.5.2](https://github.com/clash-verge-rev/clash-verge-rev) 二次开发。

#### 🔄 品牌更名

- 项目名：Clash Verge Rev → **RedClash**
- 版本号：从 v2.5.2 → v0.0.1（独立版本起点）
- 所有用户可见字符串改为 RedClash
- Tauri 配置、Cargo 元数据、包名统一更新

#### 🎨 主题配色（v0.0.1 初版）

- 主色调：红色系（`#DE3C4B` / `#FF4757`）
- 暗色背景：深蓝黑（`#1A1A2E`）

#### 🖼️ 视觉资源

- 全新应用图标：红黑配色 + 闪电标识（v0.0.2 替换为 jiang.ico）

#### ❤️ 致谢上游

本项目的所有核心功能来自 [clash-verge-rev](https://github.com/clash-verge-rev/clash-verge-rev)，在此表示感谢。
