// 较真的三张插图（src/d/img/）：得意 smug、不服 huff、无奈 meh。打包时嵌进网页，离线也能看。
// 动画（眨眼、抛拼图、汗滴等）写在 SVG 文件自己的 <style> 里，用 <img> 引用也会动；系统开了“减弱动态效果”就静止。
import { readFileSync } from 'node:fs';
const url = (name) => 'data:image/svg+xml;base64,' + readFileSync(new URL(`../src/d/img/${name}.svg`, import.meta.url)).toString('base64');
export const ART = Object.fromEntries(['smug', 'huff', 'meh'].map((name) => [name, url(name)]));
