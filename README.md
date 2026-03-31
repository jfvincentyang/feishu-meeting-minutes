# 飞书会议纪要生成工具

基于飞书妙记 (Feishu Minutes) 自动生成专业会议纪要的 Skill 工具。

## 功能特点

- ✅ 自动获取飞书妙记内容
- ✅ 生成专业格式会议纪要
- ✅ 支持 PDF 导出
- ✅ 上传到飞书云空间
- ✅ 标准化会议纪要结构

## 使用方法

### 前置条件

1. 安装 `lark-cli`
2. 完成飞书认证：`lark-cli auth login --scope "minutes:minutes:readonly minutes:minutes.artifacts:read minutes:minutes.transcript:export"`

### 获取妙记内容

```bash
# 获取妙记基础信息
lark-cli minutes minutes get --params '{"minute_token": "obcnqx9afzs2xxmjy6g772nq"}'

# 获取会议纪要产物（总结、待办、章节、逐字稿）
lark-cli vc +notes --minute-tokens obcnqx9afzs2xxmjy6g772nq
```

### 生成会议纪要

1. 从妙记 URL 提取 `minute_token`
2. 使用 `lark-cli vc +notes` 获取 AI 总结
3. 根据逐字稿生成专业格式会议纪要
4. 导出 PDF 并上传到飞书云空间

## 会议纪要结构

```
一、会议概要
二、会议议程
三、会议背景与目的
四、讨论事项与决议
五、待办事项清单
六、资源需求
七、风险评估与应对
八、会议总结
九、后续跟进安排
```

## 依赖

- Node.js v22+
- lark-cli
- Playwright (用于 PDF 生成)

## 相关 Skill

- `lark-minutes` - 飞书妙记基础信息获取
- `lark-vc` - 会议纪要产物获取
- `lark-drive` - 飞书云空间上传

## License

MIT