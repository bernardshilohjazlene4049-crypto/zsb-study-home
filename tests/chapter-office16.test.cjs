'use strict';
const fs=require('node:fs'),path=require('node:path');
const {test}=require('node:test');
const assert=require('node:assert/strict');
const root=path.join(__dirname,'..','study','qike','练习素材','office16');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8'));
test('Office 2016 实机模板清单完整且为可编辑 Office 文件',()=>{
 assert.equal(manifest.length,13);
 const seen=new Set();
 for(const item of manifest){
  assert.ok(/^((Word|Excel|PowerPoint) 2016)$/.test(item.app));
  assert.ok(!seen.has(item.file),item.file); seen.add(item.file);
  assert.ok(!/-merged|答案|参考/.test(item.file),item.file);
  const file=path.join(root,item.file),buf=fs.readFileSync(file);
  assert.ok(buf.length>5000,item.file);
  assert.equal(buf[0],0x50,item.file);
  assert.equal(buf[1],0x4b,item.file);
  assert.ok(/\.(docx|xlsx|pptx)$/.test(item.file),item.file);
 }
 const page=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const raw='https://raw.githubusercontent.com/bernardshilohjazlene4049-crypto/zsb-study-home/main/study/qike/%E7%BB%83%E4%B9%A0%E7%B4%A0%E6%9D%90/office16/';
 for(const item of manifest){
  assert.ok(fs.existsSync(path.join(root,item.file)),item.file);
  assert.ok(page.includes(raw+encodeURIComponent(item.file)),item.file);
 }
 assert.ok(page.includes('href="../../使用说明.html"'));
 assert.ok(page.includes('href="../../index.html#/exam/workshop/a"'));
});
test('实机要求和浏览器预演边界写清楚',()=>{
 const guide=fs.readFileSync(path.join(__dirname,'..','study','qike','使用说明.html'),'utf8');
 const office=fs.readFileSync(path.join(__dirname,'..','study','qike','computer-office.js'),'utf8');
 assert.match(guide,/Office 2016 实机模板/);
 assert.match(guide,/浏览器模拟只用于预演/);
 assert.match(office,/真实 Office 2016/);
 assert.doesNotMatch(office,/这里只模拟题目需要的 WPS 操作/);
});
