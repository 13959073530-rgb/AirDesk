# 构建与测试

在 Windows x64 上使用 PowerShell 7，工作目录为仓库根目录。编译器来自 .NET Framework 的 `Framework64\v4.0.30319\csc.exe`。构建和测试使用普通用户权限。开发者无需安装额外的风扇驱动。

## 依赖与许可

| 用途 | 上游版本 | 本地缓存名 |
| --- | --- | --- |
| 窗口宿主 | [Microsoft.Web.WebView2 1.0.4402.50](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.4402.50) | `.cache/webview2-1.0.4402.50.zip` |
| 可选界面测试 | [playwright-core 1.56.1](https://www.npmjs.com/package/playwright-core/v/1.56.1) | `.cache/playwright-core-1.56.1.tgz` |

首次构建或测试时，[依赖脚本](../tools/Get-Dependency.ps1)会下载对应的归档并核对固定的 SHA-256。离线环境可以预先将官方原始文件按表中的名称放到 `.cache/`，将 NuGet 包的后缀改为 `.zip` 即可，无需重新压缩。如果校验失败，请核对下载来源和版本。脚本还会验证 WebView2 DLL 的微软签名。

仓库不包含第三方二进制文件。WebView2 SDK 随附的 LICENSE.txt 和 NOTICE.txt 会复制到 `dist/`。应用本身的 MIT 许可证保存为 LICENSE-AirDesk.txt。测试所用的 Playwright 依赖仅保留在本地缓存。Node.js、Edge、WebView2 Runtime 与可选的 FFmpeg 须自行安装。

## 编译

```powershell
./build.ps1
```

图标由 [icon.cs](../tools/icon.cs) 生成。构建脚本合并本地 HTML、CSS 和 JavaScript，先生成 AirGuard，再将它的 SHA-256 与界面资源一起嵌入 AirDesk。请使用同一次构建生成的程序对。更换控制端后需重新构建主程序。编译不会启动任何风扇控制进程。

- `src/` 保存应用与控制程序的源码。
- `out/` 保存中间产物、测试程序和界面测试截图。
- `dist/` 是 Windows 可运行目录。
- `backups/` 保存只读快照，默认由 Git 忽略。

## 不接触硬件的测试

```powershell
./test.ps1
```

默认测试不需要连接网络或适配机型。策略测试检查曲线、温度下限和边界输入。故障模拟通过测试替身替换 WMI 实现，验证失去供电、转速偏离、传感器中断、守护进程超时和父进程退出等情况。守护进程测试会等待数秒。

界面测试另需 Node.js 20 或更新版本、Windows 自带的 tar.exe 和 Microsoft Edge。请先完成构建。

```powershell
./build.ps1
./test.ps1 -UI
```

测试使用模拟 WebView2 消息与虚拟传感器读数。覆盖滑块、键盘、触摸、快速反向操作、深浅主题、减少动态效果和 320–1280 像素宽度的布局。可选的 `node tests/perf13.cjs` 用于启动性能采样。安装 FFmpeg 后可用 `node tests/walkthrough.cjs` 在 `out/` 生成演示录屏。两项均需先安装好界面测试依赖。

## 开发约定

修改策略后请同时核对 [Policy.cs](../src/Policy.cs) 和 [plots.js](../src/ui/plots.js) 的插值与温度节点，实际控制以 AirGuard 为准。提交前请运行测试并检查 `git diff --cached`。请勿提交硬件快照、个人配置、日志、构建缓存或编译产物。

提交新设备支持前，请分别说明读取接口、独立控制、释放回退与实测范围。保留默认拒绝未验证机型的行为。
