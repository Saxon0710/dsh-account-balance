# dsh-account-balance

在 DeepSeek Harness 桌面端的侧边栏用户名旁，直接显示 DeepSeek 账号的**充值余额**，不用再进入「设置 → 账号与余额」查看。

Adds a topped-up DeepSeek account balance next to the signed-in user's name in the DeepSeek Harness Desktop sidebar.

> 社区插件，并非 DeepSeek 官方项目。当前版本在 DeepSeek Harness **0.3.0-rc.3 / Windows Desktop** 上测试。

## 功能

- **用户名旁显示余额**：已登录且侧边栏展开时，在用户名右侧显示充值余额（与内置设置页的主要“余额”一致）。
- **点击直达**：点击余额打开「设置 → 账号与余额」。
- **自动更新**：启动后立即读取；切回窗口、每 60 秒，以及收到账号刷新事件时更新。
- **加载与失败状态**：加载中显示 `…`；读取失败显示「重试」，不会把失败显示为 `¥0.00`。
- **多币种**：按账户接口返回的顺序显示充值钱包，例如 `¥12.34 + $5.67`；悬停或读屏可获取完整金额。
- **保留账号菜单**：点击头像/用户名仍可打开账号菜单，保留设置、意见反馈和退出登录（包括运行中任务的中断提醒）。会话过期、模型需重新登录的提示也会保留。
- **不干扰未登录与折叠状态**：未登录时使用 DSH 内置账号入口；折叠侧边栏时只显示头像入口，不显示余额。

## 环境要求

- DeepSeek Harness Desktop `0.3.0-rc.3`（Windows 上测试；其他平台未验证）。
- 登录了 DeepSeek 账号，并有权访问内置账号功能。
- 无需单独安装依赖，也无需构建步骤。

## 安装

### 方式一：通过 DSH 插件页安装

1. 打开 DeepSeek Harness 的 **插件** 页面。
2. 点击 **添加插件**。
3. 输入仓库地址：`https://github.com/Saxon0710/dsh-account-balance`
4. 安装并启用 **Sidebar account balance / 侧边栏账号余额**。

也可以在「添加插件」中选择本仓库克隆后的本地目录路径。插件管理器支持 npm 包、Git 仓库和本地目录。

### 方式二：克隆后从本地目录安装

```powershell
git clone https://github.com/Saxon0710/dsh-account-balance.git
```

然后在 DSH 的 **插件 → 添加插件** 中输入该目录的绝对路径，安装并启用。

安装后若左下角仍是旧的内置账号入口，请等待页面同步完成或刷新页面；如尚未生效，可重启 DeepSeek Harness。插件包名为 `dsh-account-balance`，未发布到 npm。

## 使用

- 登录 DeepSeek 账号并展开左侧栏，用户名右侧会显示充值余额。
- 点击余额 → 打开账号与余额设置。
- 点击头像或用户名 → 打开账号菜单（设置、意见反馈、退出登录）。
- 点击加载失败旁的「重试」→ 重新读取余额。

## 隐私与网络请求

- 本插件不读取、不保存账号凭据，也不把任何数据发送到 DSH 之外的目的地。
- 余额和用户名通过 DSH 内置的 `account.getBalance` / `account.getProfile` Remote 读取；刷新时会产生相应的账号接口请求。
- 不发遥测，不持久化余额或用户名到磁盘。
- 「意见反馈」打开的是 DSH 账号插件配置的反馈表单，并沿用内置账号菜单的上下文预填逻辑。

## 实现与兼容性说明

DSH `0.3.0-rc.3` 的 `settings.launcher` 是单占位槽，没有可直接追加余额徽标的子槽。本插件在已登录时以更低优先级（`priority: -1`）临时接管该槽，以便把余额放到用户名旁，并重新实现了已登录状态下的账号启动器。

- 使用官方客户端服务/槽：`settings.launcher`、`shell.overlay`、`accountUi`、`ctx.remote.account`。
- 打开设置时会短暂让出 `settings.launcher`，让内置账号入口完成账号资料/余额刷新，再恢复余额启动器。
- 会话过期等账号提醒由常驻 `shell.overlay` 条目承载，不会因启动器卸载而丢失。
- 未登录时本插件不注册 `settings.launcher`，由内置入口接管。
- 不修改 DSH 安装目录、不修改账号凭据、不向 profile 写入自定义配置。

### 已知限制

- 仅显示充值余额（`normal_wallets`）；赠金余额（`bonus_wallets`）仍请到设置页查看。
- 尚未在 DSH 0.3.0-rc.3 之外验证；`package.json` 的 `engines.dsh` 为 `^0.3.0-rc.3`，但 DSH 后续版本若调整槽、账号服务或账号菜单交互，可能需要更新本插件。
- 侧边栏折叠时不显示余额；这是为了避免挤占 36px 的头像入口。
- 极端长金额或多币种金额会以省略号截断，完整金额保留在悬停提示和读屏标签中。
- 本插件没有重绘内置的重新登录弹窗。正常登录/退出流程不受影响；但如果其他插件在已登录状态下直接调用 `accountSignIn.open()`，该弹窗可能无法显示。

## 开发

仓库即插件根目录，纯 JavaScript，无构建步骤：

```text
client.js             浏览器端插件：槽注册、余额读取、界面与菜单
index.js              Host 端空入口
package.json          DSH 插件清单
cordis.patch.yml      DSH 组合补丁
locale/               插件管理器中的标题和描述（en / zh）
icon.svg              插件图标
```

语法检查：

```powershell
node --check client.js
node --check index.js
```

欢迎通过 GitHub Issues / Pull Requests 反馈问题或改进。提交前请说明测试的 DSH 版本与平台。

## 许可证

[MIT](LICENSE)

部分账号菜单文案、行为及反馈链接构造参考/改编自 DeepSeek Harness（Copyright (c) 2026 DeepSeek，MIT），完整声明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
