# 哔哩节流阀

Chrome / Edge 114+ 的 Manifest V3 扩展。运行时代码用原生 JavaScript、HTML 和 CSS，直接加载 `extension/`。

## 目录

- `extension/manifest.json` 定义页面范围、注入顺序和执行环境。内容脚本和后台服务在 `extension/src/`。
- `extension/ui/` 放弹窗、欢迎页、设置、周报和 AI 配置。交互变化同步更新[功能地图](docs/功能地图.md)。
- `extension/tests/` 放 Node 单元测试和 Chromium 回归用例。测试和根目录的开发工具不随扩展发布。
- 修改前查阅[纠错台账](docs/纠错台账.md)，按功能地图选择需要手动走的流程。

## 本地验证

在仓库根目录使用 Bash、Node.js 26 和 Python 3（本地验证使用 3.12）。首次准备环境：

```bash
npm ci --ignore-scripts
python3 -m venv .venv
.venv/bin/python3 -m pip install -r requirements-dev.txt
.venv/bin/python3 -m playwright install chromium
```

改动 `extension/`（包括测试）后，先确认差异，再运行 `python3 scripts/checksums.py --write`，一同提交更新的清单。

交付前运行 `npm run verify`。依次检查 ESLint、脚本语法、单元测试、源码清单、两次打包的一致性和成品包的 Chromium 回归。
打包时用 esbuild 压缩各个 JavaScript 文件，保留原有路径和注入顺序。直接加载 `extension/` 可调试未压缩源码。
日志在 `dist/unit.log` 和 `dist/browser.log`，普通包和商店包也在 `dist/`。

## 交付

一个 PR 只做一件事，按[六段模板](.github/pull_request_template.md)附命令和输出。界面变更附页面、操作及截图。
由作者以外的人或独立 agent 复跑验证并走受影响的流程。退回的问题逐条记入台账，重复问题加自动检查。
