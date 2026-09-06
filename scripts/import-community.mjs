import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

const source = process.argv[2];
if (!source) throw new Error('Pass the USTPMP12Web asset directory');
const dest = 'public/community-seed';
await fs.mkdir(dest, { recursive: true });
const photos = [];
for (const [index, name] of (await fs.readdir(path.join(source, 'Photo'))).filter(x => /\.(jpe?g|png|heic)$/i.test(x)).sort().entries()) {
  let input = path.join(source, 'Photo', name);
  const id = `seed-photo-${index + 1}`;
  if (/\.heic$/i.test(name)) {
    const temp = await fs.mkdtemp('/tmp/pmp-heic-');
    const converted = path.join(temp, 'converted.jpg');
    execFileSync('sips', ['-s', 'format', 'jpeg', input, '--out', converted]);
    input = converted;
  }
  const image = sharp(input).rotate();
  await image.clone().resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 88 }).toFile(`${dest}/${id}.jpg`);
  await image.clone().resize({ width: 720, height: 900, fit: 'inside', withoutEnlargement: true }).webp({ quality: 78 }).toFile(`${dest}/${id}.webp`);
  photos.push({ id, title: `相聚的片刻 ${index + 1}`, description: '', category: '我们的相聚', date: '', image: `/community-seed/${id}.jpg`, thumbnail: `/community-seed/${id}.webp` });
}
await fs.copyFile(path.join(source, '扩展资源', '香港科技大学常用网站及App汇总（2023版）.pdf'), `${dest}/hkust-guide-2023.pdf`);
const resources = [
  { id: 'seed-pastpaper', title: 'Pastpaper 下载', description: '按课程查找历年试卷，准备复习时可以从这里开始。', category: '学习与选课', date: '', url: 'https://petergao.cc/ustpastpaper/index.php' },
  { id: 'seed-guide', title: '科大常用网站与 App 汇总', description: '2023 版资料，涵盖学习与校园生活。部分链接或服务可能已有更新，请以官方最新信息为准。', category: '校园生活', date: '', url: '/community-seed/hkust-guide-2023.pdf', file: true }
];
await fs.writeFile(`${dest}/content.json`, JSON.stringify({ photos, resources }, null, 2));
console.log(`Imported ${photos.length} photos and ${resources.length} resources`);
