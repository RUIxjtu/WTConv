# WTConv 小波卷积交互实验室

非官方课程项目，解读 [Finder 等人，ECCV 2024](https://arxiv.org/abs/2407.05848)。解压后直接打开 index.html。页面包括小波分解动画、可上传图片的 Haar 实验、单层拟合数据、结果视频和论文结果。图片只在浏览器本地计算。前端使用原生 HTML、CSS 和 JavaScript，运行时无需 Python 或构建步骤。保留相对目录结构即可静态托管。

## 如何看结果

1. 切换 0 到 3 级，观察同一个 3×3 卷积如何覆盖更大的输入区域。山峰取样框按 150×102 的示意网格标注，右下角放大原网格像素，以粗线划分九组。公式只统计卷积核权重，实验表包含偏置和可学习缩放。
2. 选择“只看 LL”，增加分解级数，检查逆变换的细节损失。网页先居中裁剪并缩放至 384×384。PSNR 以这个输入和最终显示的 8 位 RGB 重建图计算。色差预览为便于观察做了放大。
3. 在补充实验表格里选择不同模型，观察热力图与平移误差曲线。原始数据保存在 assets/results.js，含各次训练指标与三次平均的绝对梯度。视频展示其中五组，完整六组见网页。
4. 单层拟合的目标是 σ 为 3 的 13×13 高斯滤波，普通 13×13 卷积能够直接表示它。该实验不能代替整网 ImageNet 评估，论文表格单独列在页面末尾。

## 本地复现

在项目根目录使用 Python 3.12。依赖清单记录了实测 macOS arm64 环境。只需运行网页时可跳过全部命令。单独下载实验代码包时也可以直接执行下列命令。

```sh
uv venv --python 3.12 .venv
uv pip install -r experiments/requirements.txt
.venv/bin/python experiments/run.py
.venv/bin/python experiments/movie.py
```

训练使用 CPU 双线程。三组种子下六种配置各训练 600 步。计时只用种子 11，受设备、线程和运行状态影响。重新运行将覆盖本地数据及视频。视频脚本默认使用 macOS 的 Hiragino Sans GB，可用 CJK_FONT 环境变量指定其他中文字体文件。可选运行 experiments/check_mps.py 检查 Apple GPU 前向结果。notes/haar_check.py 是独立的低频简化算例。

## 来源与授权

- experiments/wtconv 来自[官方仓库](https://github.com/BGU-CS-VIL/WTConv/tree/4a84da2218924b3973de2235d641f2ecf969c346/wtconv)，保留原作者 MIT 许可证。使用标准 WTConv2d 实现。未使用 ImageNet 权重。
- assets/peak.jpg 是 chil 的 [Matterhorn from Domhütte](https://commons.wikimedia.org/wiki/File:Matterhorn_from_Domh%C3%BCtte.jpg)，依 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) 授权。网页对照片进行裁剪、加网格、变换与重建，衍生图片沿用同一许可。peak.js 为该 JPEG 的 Base64 副本，以便本地直接打开时读取像素。
- 实验视频由 experiments/movie.py 用本机实测数据生成，1280×720，24 帧/秒，25 秒，无声。脚本与数据即视频源素材。
