# ScreenStory Studio
在虚拟桌面编排鼠标、打字、消息和摄影机事件，预览后导出 MP4。

[下载 ZIP](https://github.com/Xunpigeon/ScreenStory-Studio/archive/refs/heads/main.zip) · 解压后打开 `02-资产/素材一览.html` 可浏览图片、试听提示音。

## 给 AI 的制作技能

请先读 [ScreenStory 导演技能](skills/screenstory-director/SKILL.md)。其中整理了程序化拼音输入、真实键声去重、鼠标焦点、窗口遮挡、事件和声音联动、MCP 与成片验收。可在 [验收手册](skills/screenstory-director/references/qa.md) 查看键声检查器用法。

Codex 用户可把整个 `skills/screenstory-director` 文件夹放到 `~/.codex/skills/`，保留 references、agents 和 scripts 子目录。重启客户端后用 `$screenstory-director` 指定技能。其他 AI 可直接按仓库里的 Markdown 操作。

## 本地启动
使用 Python 3.10 或更高版本，在仓库根目录执行 `python -X utf8 05-引擎/服务/studio.py`。浏览器打开 http://127.0.0.1:18089 。导出另需安装 Google Chrome、可从 PATH 调用的 FFmpeg 以及 Python 的 playwright 包。导出目录为 03-视频/导出。

默认从空白单元开始。可从工程模板选择夜班演示或特效试片。首次启动会在本机创建资料库。公共资料库的图片中搜索「贴吧」，可找到两张 PNG。双击 02-资产/贴吧/贴吧.html 即可修改昵称、吧名、时间和文案，切换发帖页与帖子页，再导出图片。页面离线模拟，无法向网站发送内容。

## MCP
先启动编辑器，再将 05-引擎/MCP/mcp.example.toml 中的路径换成实际绝对路径，按所用客户端的配置方式载入。bridge.py 通过标准输入输出提供工具。修改工程前先读取当前 revision。

## 素材来源与使用说明

| 素材 | 来源 | 本仓库中的位置 |
| --- | --- | --- |
| Windows XP | [bartekl1/windows-ui-assets](https://github.com/bartekl1/windows-ui-assets) · [对应版本](https://github.com/bartekl1/windows-ui-assets/tree/21970f48b8f66b4d44742cb30388c1454512d681) | [壁纸、图标、指针和窗框](02-资产/Windows%20XP/) |
| QQ 2006 | [mengkunsoft/QQ2006](https://github.com/mengkunsoft/QQ2006) · [对应版本](https://github.com/mengkunsoft/QQ2006/tree/2dce4e47beb9b55494c492a6cf6e2c01eb77dbe3) | [聊天框、联系人面板、头像和按钮](02-资产/QQ2006/) |
| 百度贴吧 | ScreenStory 离线绘制的 2008 年风格场景 | [可编辑页面与两张 PNG](02-资产/贴吧/) |

这里收录项目使用的素材选集。QQ 窗口由本地快照排版后导出，人物和对话场景为演示内容。XP 窗框使用 XP.css 0.2.6，许可见 [XP.css-LICENSE.txt](02-资产/Windows%20XP/XP.css-LICENSE.txt)。[系统与聊天提示音](02-资产/声音/) 已转为 Ogg，文件名前缀为 xp 和 qq。

QQ2006 上游注明仅供学习交流，请勿商用。Windows、QQ、百度等标识及相关美术和声音归各自权利人所有。来源链接不代表已取得再分发或商业授权。其他来源及署名见 [授权记录](04-文档/授权/SOURCES.txt)。完整剧情工程、本机数据库、宣传片和歌曲未随仓库发布。
