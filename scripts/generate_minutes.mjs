#!/usr/bin/env node

/**
 * 飞书会议纪要生成器
 * 从妙记 URL 或 token 自动生成结构化会议纪要
 */

import { execSync } from 'child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// 解析命令行参数
const args = process.argv.slice(2);
const params = {
  'minute-url': null,
  'minute-token': null,
  'transcript-file': null,
  'title': null,
  'output-dir': './output',
  'pdf': false,
  'upload': false
};

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--minute-url' && args[i + 1]) {
    params['minute-url'] = args[++i];
  } else if (args[i] === '--minute-token' && args[i + 1]) {
    params['minute-token'] = args[++i];
  } else if (args[i] === '--transcript-file' && args[i + 1]) {
    params['transcript-file'] = args[++i];
  } else if (args[i] === '--title' && args[i + 1]) {
    params.title = args[++i];
  } else if (args[i] === '--output-dir' && args[i + 1]) {
    params['output-dir'] = args[++i];
  } else if (args[i] === '--pdf') {
    params.pdf = true;
  } else if (args[i] === '--upload') {
    params.upload = true;
  }
}

// 从 URL 提取 minute_token
function extractMinuteToken(url) {
  const match = url.match(/\/minutes\/([a-zA-Z0-9]+)/);
  return match ? match[1] : null;
}

// 执行 shell 命令
function exec(cmd) {
  try {
    return execSync(cmd, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
  } catch (error) {
    console.error(`命令执行失败：${cmd}`);
    console.error(error.stderr || error.message);
    process.exit(1);
  }
}

// 创建输出目录
const outputDir = join(process.cwd(), params['output-dir']);
if (!existsSync(outputDir)) {
  mkdirSync(outputDir, { recursive: true });
}

// 获取 minute_token
let minuteToken = params['minute-token'];
if (!minuteToken && params['minute-url']) {
  minuteToken = extractMinuteToken(params['minute-url']);
}

if (!minuteToken && !params['transcript-file']) {
  console.error('错误：需要提供 --minute-token、--minute-url 或 --transcript-file');
  process.exit(1);
}

console.log(`📋 开始处理会议纪要...`);
console.log(`   Minute Token: ${minuteToken || 'N/A'}`);
console.log(`   输出目录：${outputDir}`);

// 获取会议基础信息
let meetingInfo = { title: params.title || '会议纪要', duration: 'N/A', createTime: 'N/A' };

if (minuteToken) {
  console.log(`\n📊 获取会议信息...`);
  try {
    const infoJson = exec(`lark-cli minutes minutes get --params '{"minute_token": "${minuteToken}"}'`);
    const info = JSON.parse(infoJson);
    if (info.data && info.data.minute) {
      meetingInfo.title = info.data.minute.title || meetingInfo.title;
      meetingInfo.duration = info.data.minute.duration || 'N/A';
      meetingInfo.createTime = info.data.minute.create_time || 'N/A';
      console.log(`   标题：${meetingInfo.title}`);
      console.log(`   时长：${meetingInfo.duration}ms`);
    }
  } catch (error) {
    console.warn(`⚠️  获取会议信息失败：${error.message}`);
  }
}

// 获取逐字稿
let transcriptFile = params['transcript-file'];
if (minuteToken && !transcriptFile) {
  console.log(`\n📝 下载逐字稿...`);
  try {
    exec(`lark-cli vc +notes --minute-tokens ${minuteToken}`);
    const sessionDir = exec('pwd').trim();
    const foundTranscript = exec(`find ${sessionDir} -name "transcript.txt" -path "*${minuteToken}*" 2>/dev/null | head -1`).trim();
    if (foundTranscript && existsSync(foundTranscript)) {
      transcriptFile = foundTranscript;
      console.log(`   逐字稿：${transcriptFile}`);
    }
  } catch (error) {
    console.warn(`⚠️  下载逐字稿失败：${error.message}`);
  }
}

// 读取逐字稿内容
let transcriptContent = '';
if (transcriptFile && existsSync(transcriptFile)) {
  transcriptContent = readFileSync(transcriptFile, 'utf8');
  console.log(`\n📖 已读取逐字稿：${transcriptContent.length} 字符`);
}

// 生成结构化会议纪要
console.log(`\n✍️  生成会议纪要...`);

const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
const safeTitle = meetingInfo.title.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '_').slice(0, 50);
const mdFilename = `meeting_minutes_${timestamp}_${safeTitle}.md`;
const mdPath = join(outputDir, mdFilename);

const meetingMinutes = `# 会议纪要

**会议主题**：${meetingInfo.title}

**会议时间**：${meetingInfo.createTime !== 'N/A' ? new Date(parseInt(meetingInfo.createTime)).toLocaleString('zh-CN') : '待定'}

**会议时长**：${meetingInfo.duration !== 'N/A' ? Math.round(parseInt(meetingInfo.duration) / 60000) : 'N/A'} 分钟

---

## 一、会议概要

${meetingInfo.title}

---

## 二、会议核心内容

### AI 总结

> 待补充：从 lark-cli vc +notes 获取 AI 总结内容

---

## 三、讨论事项

${transcriptContent ? '### 逐字稿摘要\n\n' + transcriptContent.split('\n').slice(0, 50).join('\n') + '\n\n...' : '待补充'}

---

## 四、决议事项

待补充

---

## 五、待办事项清单

| 序号 | 任务内容 | 负责人 | 截止时间 | 备注 |
|------|----------|--------|----------|------|
| 1 | 待补充 | 待补充 | 待补充 | |

---

## 六、后续跟进

待补充

---

**生成时间**：${new Date().toLocaleString('zh-CN')}

**来源**：飞书妙记 ${minuteToken ? `https://*.feishu.cn/minutes/${minuteToken}` : 'N/A'}
`;

writeFileSync(mdPath, meetingMinutes);
console.log(`✅ 会议纪要已保存：${mdPath}`);

// 生成 PDF
if (params.pdf) {
  console.log(`\n📄 生成 PDF...`);
  const pdfFilename = mdFilename.replace('.md', '.pdf');
  const pdfPath = join(outputDir, pdfFilename);
  
  try {
    exec(`pandoc "${mdPath}" -o "${pdfPath}" --pdf-engine=xelatex -V mainfont="Noto Sans CJK SC" -V geometry:margin=1in`);
    console.log(`✅ PDF 已生成：${pdfPath}`);
  } catch (error) {
    console.warn(`⚠️  PDF 生成失败：${error.message}`);
    console.log(`   提示：确保已安装 pandoc、xelatex 和中文字体`);
  }
}

// 上传到飞书云空间
if (params.upload && params.pdf) {
  console.log(`\n☁️  上传到飞书云空间...`);
  const pdfFilename = mdFilename.replace('.md', '.pdf');
  const pdfPath = join(outputDir, pdfFilename);
  
  if (existsSync(pdfPath)) {
    try {
      const uploadResult = exec(`lark-cli drive +upload --file "${pdfPath}" --name "${pdfFilename}"`);
      const uploadInfo = JSON.parse(uploadResult);
      if (uploadInfo.ok && uploadInfo.data) {
        console.log(`✅ 上传成功！`);
        console.log(`   File Token: ${uploadInfo.data.file_token}`);
        console.log(`   链接：https://*.feishu.cn/drive/file/${uploadInfo.data.file_token}`);
      }
    } catch (error) {
      console.warn(`⚠️  上传失败：${error.message}`);
    }
  }
}

console.log(`\n🎉 完成！`);