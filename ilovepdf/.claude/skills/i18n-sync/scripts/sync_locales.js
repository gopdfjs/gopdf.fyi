const fs = require('fs');
const path = require('path');
const dir = '/Volumes/ORICO/ws/prj/systembug/ilovepdf/apps/web/messages';
const en = JSON.parse(fs.readFileSync(path.join(dir, 'en-US.json'), 'utf8'));

const files = fs.readdirSync(dir).filter(f => f.endsWith('.json') && f !== 'en-US.json' && f !== 'zh-CN.json');

for (const file of files) {
  const data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  
  if (!data.Tools) data.Tools = {};
  if (!data.Tools.extractImages) data.Tools.extractImages = "Extract Images";
  if (!data.Tools.understandPdf) data.Tools.understandPdf = "Understand PDF";
  
  if (!data.ToolsCatalog) data.ToolsCatalog = {};
  if (!data.ToolsCatalog.extractImages) data.ToolsCatalog.extractImages = en.ToolsCatalog.extractImages;
  if (!data.ToolsCatalog.understandPdf) data.ToolsCatalog.understandPdf = en.ToolsCatalog.understandPdf;
  
  if (!data.ToolPages) data.ToolPages = {};
  if (!data.ToolPages.extractImages) data.ToolPages.extractImages = en.ToolPages.extractImages;
  if (!data.ToolPages.understand) data.ToolPages.understand = en.ToolPages.understand;

  fs.writeFileSync(path.join(dir, file), JSON.stringify(data, null, 2) + '\n');
  console.log(`Patched ${file}`);
}
console.log('Done syncing structure keys.');
