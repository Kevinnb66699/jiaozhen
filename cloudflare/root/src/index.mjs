// play.s2i2.si 根路径的 Worker（名字 play-home）。以后这里放“可玩项目”的目录页；在那之前：
//   /             302 到 /jiaozhen/（《较真》）
//   旧地址        /admin…、/ai、/health 302 到 /jiaozhen 下；POST /api/log、/api/ai/… 307 过去（带着内容）
//   /robots.txt   不让搜索引擎收录
//   别的地址      404
// /jiaozhen 开头的地址不会进这里：那是 jiaozhen 的路由（play.s2i2.si/jiaozhen*），比这个自定义域名优先。
// 跳转规则和 jiaozhen 用的是同一份（../../src/paths.mjs）。
import { legacy } from '../../src/paths.mjs';

export default {
  fetch(req) {
    return legacy(req);
  },
};
