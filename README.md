# 风衡 AirDesk

Windows 双风扇控制台，针对联想拯救者 Y7000P IRX10 开发。可以分别设置两台风扇的目标转速，也可以让它们跟随温度曲线调速。

**AirDesk 1.3** · Windows x64 · C# / WinForms / WebView2 · [MIT](LICENSE)

> [!IMPORTANT]
> 目前只适配机型 **83NN**、BIOS **S9CN15WW**，并检查两台风扇的能力和转速范围。其他机型或固件版本会被拒绝。请保留这些检查。项目由社区独立开发，与联想无隶属关系。

![风衡深色界面，展示两个独立转速滑块、三种场景及最近一分钟的趋势](docs/preview.png)

*截图由模拟传感器数据生成。大数字为实测读数所在位置，圆点代表调节目标，彩色弧线代表转速比例。*

## 可以做什么

- **独立调速**　拖动滑块时预览目标，松开后应用。范围 1700–5100 RPM，步进 100 RPM。打开双扇联动可同步调整。
- **三种场景**　办公静音、日常、游戏各有一套五点曲线。支持自定义曲线与最多 8 条按程序名称匹配的规则。
- **实时监测**　查看 CPU、GPU 温度和最近 60 秒的双扇趋势。可以切换深浅色、隐藏到托盘或使用减少动画偏好。
- **交还控制**　窗口和托盘都可以恢复自动。独立守护进程在接管期间检查心跳，异常时尝试释放两台风扇。

## 从源码构建

需要 Windows x64、[PowerShell 7](https://learn.microsoft.com/powershell/scripting/install/installing-powershell-on-windows)、.NET Framework 4.8 和 [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)。在普通权限的 PowerShell 中运行。

```powershell
git clone https://github.com/13959073530-rgb/AirDesk.git
cd AirDesk
./test.ps1
./build.ps1
```

脚本从 NuGet 获取固定版本的 WebView2 SDK，核对 SHA-256 和微软 DLL 签名，然后编译两个程序。生成的文件在 `dist` 下。构建和默认测试不会运行风扇控制程序。离线构建与浏览器测试见[开发说明](docs/development.md)。

## 首次使用

1. 核对机型与 BIOS。若要记录当前风扇表和运行状态，在单独的管理员 PowerShell 中运行 `./tools/Snapshot.ps1`。只读快照会写入本机 `backups/` 目录，已有同名文件时会停止。它不包含完整 BIOS，也不能用于刷写。
2. 关闭其他软件的手动风扇控制，保留 `dist` 内所有文件。双击 `AirDesk.exe`，确认管理员提示指向同目录下的 `AirGuard.exe`。自行构建的两个 EXE 没有商业代码签名。
3. 程序启动后先显示监测数据。接通电源、切到联想均衡模式并确认读数正常后，再选择场景或拖动滑块。点击「恢复自动」可交还控制。
4. 最小化会继续运行。关闭窗口会尝试释放控制并退出。联想性能模式与风衡场景互相独立，切换联想模式可能改变系统性能设置。

> [!WARNING]
> 软件可以改变散热行为。CPU 达到 85°C 或 GPU 达到 75°C、拔电、传感器异常及监测中断等情况会触发回退逻辑。若系统、WMI 或固件本身无响应，软件无法保证恢复。请先了解[控制边界与故障处置](docs/operation.md)。未在持续游戏负载下验证全部档位。

## 代码与反馈

| 位置 | 内容 |
| --- | --- |
| [src/Desk.cs](src/Desk.cs) | 主窗口、托盘、偏好、程序规则与进程通信 |
| [src/ui](src/ui) | 本地 HTML、CSS、JavaScript 和矢量插画 |
| [src/Guard.cs](src/Guard.cs) | 控制循环、异常回退和独立守护进程 |
| [src/Lenovo.cs](src/Lenovo.cs) · [src/Policy.cs](src/Policy.cs) | WMI 接口、设备检查、温控与插值 |
| [tests](tests) | 策略、模拟硬件、界面与动效测试 |
| [tools](tools) | 只读快照、依赖校验与图标生成 |

欢迎提交复现步骤、机型代码、BIOS 版本和已脱敏的错误提示。请勿在公开 Issue 中附带设备序列号、完整硬件快照、个人目录或未经检查的日志。

项目代码和自绘素材采用 [MIT 许可证](LICENSE)。外部依赖遵循各自许可证，详见[开发说明](docs/development.md#依赖与许可)。
