"use client";

import { useEffect, useMemo, useState } from "react";
import { CommunityNav } from './community';

type Member = {
  name: string;
  english?: string;
  identity: string;
  line: string;
  image: string;
  categories: string[];
  tags: string[];
  intro: string;
};

const groupParents: Member[] = [
  { name: "范峻恺", identity: "大爸爸", line: "长沙 · COMP", image: "/parents/fan-junkai.jpg", categories: ["运动", "探索", "游戏"], tags: ["跑步", "阅读", "围棋"], intro: "来自长沙、就读 COMP 的 ENFJ。喜欢跑步、徒步、旅行和自然风景，也爱小说、诗歌、羽毛球、乒乓球与围棋；亲和好聊，欢迎大家随时来问问题。" },
  { name: "薛贝琳", identity: "大妈妈", line: "南京 · MATH", image: "/parents/xue-beilin.jpg", categories: ["创作", "运动", "音乐", "探索"], tags: ["跳舞", "摄影", "演唱会"], intro: "来自南京、就读 MATH 的 ENFP。爱跳舞、摄影、旅行和剪视频，也喜欢羽毛球、演唱会与音乐节；经常出现在组桌、海边和球场，消息基本秒回。" },
  { name: "陈梓熙", identity: "小爸爸", line: "Engineering", image: "/parents/chen-zixi.jpg", categories: ["运动", "游戏"], tags: ["篮球", "桌游", "破冰游戏"], intro: "工学院学生，最喜欢打篮球，闲暇时会玩游戏放松。精通各种破冰小游戏，也热衷桌游，希望和大家快速熟悉、一起玩成一片。" },
  { name: "陈修杰", identity: "小爸爸", line: "IEDA · 粤语交流", image: "/parents/chen-xiujie.jpg", categories: ["音乐", "运动", "游戏", "探索"], tags: ["唱歌", "乒乓球", "心理学"], intro: "就读 IEDA，熟悉香港生活并会讲粤语。喜欢独唱与合唱、乒乓球、游戏、聊天和爬山，也对心理学感兴趣，欢迎大家来深入交流。" },
  { name: "田佳晨", identity: "小妈妈", line: "北京 · ECOF", image: "/parents/tian-jiachen.jpg", categories: ["运动", "探索", "创作"], tags: ["跑步", "City Walk", "音乐剧"], intro: "就读商学院 ECOF，毕业于北京二中。喜欢跑步、骑车、徒步与健身，也爱 City Walk、逛展、博物馆、话剧和音乐剧，还是健康食谱与深圳觅食达人。" },
  { name: "段蕴珂", identity: "小妈妈", line: "昆明 · CPEG", image: "/parents/duan-yunke.jpg", categories: ["音乐", "游戏", "探索"], tags: ["旅行", "音乐", "第五人格"], intro: "来自昆明、就读 CPEG，IB 背景。喜欢旅行、说唱、日音与欧美音乐，也玩第五人格和 Steam 游戏、看番；性格温和细腻，有疑难问题都可以找她。" },
  { name: "蒋金庭", identity: "组local", line: "Science A + AI", image: "/parents/jiang-jinting.jpg", categories: ["创作", "探索"], tags: ["推理小说", "国画", "书店"], intro: "就读 Science (Group A) + AI。喜欢推理小说，熟悉九龙和港岛的小书店；擅长国画花鸟，也欢迎大家借画具、一起画画或交流艺术。" },
  { name: "计蕴萌", identity: "组姨", line: "江苏 · LIFS", image: "/parents/ji-yunmeng.jpg", categories: ["音乐", "游戏", "探索"], tags: ["K-pop", "麻将", "跳舞"], intro: "来自江苏、就读 LIFS 的 ENTJ。喜欢 K-pop、旅行探店、麻将、桌游、跳舞和游戏，欢迎一起旅游出片、练舞或约麻将局。" },
  { name: "晏智翔", identity: "组叔", line: "长沙 · Computer Science", image: "/parents/yan-zhixiang.jpg", categories: ["运动", "音乐", "创作", "游戏"], tags: ["徒步", "健身", "摄影"], intro: "来自长沙、就读 Computer Science。喜欢徒步、健身和篮球，最近想学摄影；也听周杰伦、方大同、陶喆等音乐，工院或计算机选课问题都可以问他。" },
  { name: "陈思宇", identity: "组叔", line: "ECE · Local", image: "/parents/chen-siyu.jpg", categories: ["创作", "音乐", "游戏", "探索"], tags: ["摄影", "City Walk", "历史哲学"], intro: "也可以叫味精，就读 ECE。喜欢历史与哲学、街头摄影和 City Walk，也看番、玩游戏，音乐涉猎从古典到后朋；可以一起扫街或爬山。" },
  { name: "杨梓玥", identity: "组姨", line: "CBE", image: "/parents/yang-ziyue.jpg", categories: ["运动", "音乐", "创作", "探索"], tags: ["跑步", "钢琴", "摄影"], intro: "就读 CBE 的 ENFP，热爱交朋友。喜欢跑步、游泳、羽毛球和钢琴，也爱欧美音乐、摄影与美食探店；关于 CBE 专业和课程可以来交流。" },
  { name: "姚伟文", identity: "组叔", line: "南京 · PHYS", image: "/parents/yao-weiwen.jpg", categories: ["游戏", "探索", "创作"], tags: ["单机游戏", "历史", "棋子涂装"], intro: "就读 PHYS，自我身份认同是南京。偏爱历史与游戏相关话题，是重度单机爱好者；平时也会涂棋子、读历史闲书，享受安静独处。" },
  { name: "张莜然", identity: "组姨", line: "上海 · Business", image: "/parents/zhang-youran.jpg", categories: ["运动", "探索", "创作"], tags: ["跳舞", "网球", "烘焙"], intro: "来自上海的商学院 Year 2 学生。喜欢跳舞、网球、羽毛球和旅行，也爱烹饪烘焙与美食探店；有任何问题都可以轻松来找她。" },
  { name: "楊鈞博", identity: "组叔", line: "粤语 · UROP", image: "/parents/yang-junbo.jpg", categories: ["运动", "游戏", "探索"], tags: ["阅读", "越野徒步", "UROP"], intro: "大家也可以叫他古菌。喜欢和朋友聊天、爬山、非 FPS 游戏、阅读和运动，会讲粤语；有学业或 UROP 问题欢迎交流，也组织人文社科群和郊游群。" },
  { name: "华祎辰", english: "Emily", identity: "组姨", line: "上海 · MATH", image: "/parents/hua-yichen.jpg", categories: ["音乐", "创作", "探索"], tags: ["K-pop", "花滑", "画画"], intro: "来自上海、就读 MATH 的 ENFP，非常喜欢答疑解惑。追 K-pop、看花滑，也常画画、看电影和追剧，在科大遇到问题可以随时找她。" },
  { name: "董國馨", identity: "组姨", line: "佛山 · IEDA", image: "/parents/dong-guoxin.jpg", categories: ["音乐", "探索"], tags: ["爵士舞", "韩舞", "粤语"], intro: "在广东佛山长大、就读 IEDA，DSE 入学。会听粤语，性格好相处也喜欢聊天；爱跳爵士舞和韩舞，欢迎一起练舞、扒舞或抢舞蹈室。" },
  { name: "王霖键", identity: "组叔", line: "香港 · SCI A / PHYS", image: "/parents/wang-linjian.jpg", categories: ["游戏", "运动", "探索"], tags: ["天文", "ACG", "观鸟"], intro: "来自香港、就读 SCI A PHYS，计划向天文方向发展。兴趣从 ACG、观鸟、时政到游戏，也会游泳、打网球和羽毛球；欢迎在饭堂、图书馆或 LG3 野生捕获。" },
  { name: "冯馨冉", identity: "组姨", line: "青岛 · MATH", image: "/parents/feng-xinran.jpg", categories: ["运动", "音乐", "创作"], tags: ["羽毛球", "摄影", "听歌"], intro: "来自青岛、就读 MATH，生人面前偏 I、熟悉后会变 E。喜欢羽毛球、听歌和摄影，很期待在科大认识大家、成为好朋友。" },
  { name: "林霆朗", identity: "组爷爷", line: "福建 · Information Systems", image: "/parents/lin-tinglang.jpg", categories: ["音乐", "运动", "探索"], tags: ["唱歌", "乒乓球", "海边活动"], intro: "来自福建、就读商学院信息系统，也可以叫逸朗。喜欢唱歌、聊天和乒乓球，还组织每周五晚的海边音乐活动；不开心时也欢迎来聊聊。" },
  { name: "胡倩仪", identity: "组奶奶", line: "EVMT", image: "/parents/hu-qianyi.jpg", categories: ["运动", "探索"], tags: ["爬山", "旅行", "聊天"], intro: "就读环境管理与科技 EVMT。喜欢爬山、亲近自然和探索新地方，也很享受旅行与聊天；期待和大家一起参加活动、创造美好回忆。" },
];

const identityClass = (identity: string) => identity === "组女" ? "identity-girl" : identity === "组仔" ? "identity-boy" : "identity-parent";
const thumbnailFor = (image: string) => image.replace(/^\/(members|parents)\//, "/thumbs/$1/").replace(/\.(?:jpe?g|png)$/i, ".webp");

const members: Member[] = [
  { name: "朱翌", identity: "组仔", line: "深圳 · 物理学梦想家", image: "/members/zhu-yi.jpg", categories: ["音乐", "运动"], tags: ["双簧管", "游泳", "写歌"], intro: "来自深圳中学，想成为一名拓宽科学认知边界的物理学家。会吹双簧管，也爱弹琴写歌；陆上运动不太擅长，但把运动天赋都点在了游泳上。" },
  { name: "宋奕霏", english: "Eva", identity: "组女", line: "上海 · Business & Management", image: "/members/song-yifei.jpg", categories: ["创作", "探索", "运动"], tags: ["电影", "手作", "City Walk"], intro: "INFJ，初见稍安静，熟悉之后就会变 E。喜欢电影、美剧、绘画手作和烘焙，也在寻找羽毛球、徒步与 City Walk 搭子。" },
  { name: "韩笑", identity: "组仔", line: "南通 / 上海 · ENGG + AI", image: "/members/han-xiao.jpg", categories: ["音乐", "运动"], tags: ["羽毛球", "唱K", "演唱会"], intro: "慢热但随和爽朗的 ISTJ，正在思考大二细分专业方向。平时打羽毛球、轻量健身，也喜欢邓紫棋和林俊杰，欢迎一起看演唱会或组队唱 K。" },
  { name: "林慧妍", english: "Grace", identity: "组女", line: "福建 × 菲律宾 · 多语成长", image: "/members/lin-huiyan.jpg", categories: ["音乐", "游戏"], tags: ["R&B", "二胡", "解谜"], intro: "从小在菲律宾长大，会闽南话和菲律宾语。喜欢 R&B，做过三年民乐团二胡乐手，也爱阅读、追剧和各种烧脑解谜游戏。" },
  { name: "杨晶晶", identity: "组女", line: "深圳 · Business", image: "/members/yang-jingjing.jpg", categories: ["探索", "运动", "创作"], tags: ["摄影", "美食", "羽毛球"], intro: "随和的 INTP，喜欢国产剧、羽毛球、旅行、美食探店、摄影、逛街与 KTV。不是特别主动，却很喜欢交朋友，随时欢迎搭伙出游。" },
  { name: "胡楚枫", identity: "组女", line: "长沙 · 动漫与小说爱好者", image: "/members/hu-chufeng.jpg", categories: ["游戏", "音乐"], tags: ["动漫", "日语歌", "追星"], intro: "来自长沙、无辣不欢的 INFP。喜欢宅家看动漫、漫画与小说，也关注日娱舞台和日语歌，正在鼓励自己多多运动。" },
  { name: "黎启诚", identity: "组仔", line: "深圳 · Business", image: "/members/li-qicheng.jpg", categories: ["运动", "音乐", "游戏", "探索"], tags: ["水上运动", "乐队", "桌游"], intro: "兴趣版图很大：篮球、飞盘、徒步、滑雪与桨板，也爱历史科幻推理、唱歌与钢琴。想组乐队、唱 K、玩桌游或探索科大海边，都可以找他。" },
  { name: "卢一帆", identity: "组女", line: "深圳 · Science", image: "/members/lu-yifan.jpg", categories: ["运动", "创作", "游戏"], tags: ["滑雪", "手工", "桌游"], intro: "慢热但熟了会“原形毕露”的 ISTJ。喜欢滑雪、飞盘和羽毛球，也会拼图拼豆、读推理科幻小说，还是扑克、剧本杀与桌游爱好者。" },
  { name: "谭佑琳", identity: "组女", line: "珠海 · Business", image: "/members/tan-youlin.jpg", categories: ["探索", "运动"], tags: ["旅行", "普拉提", "美食"], intro: "A-Level 背景的 ESTJ 狮子座，热爱出门玩和旅行。平时练普拉提、会一点篮球，也喜欢四处探店，是召集活动与美食局的活力担当。" },
  { name: "张一", identity: "组仔", line: "宁波 · Science A", image: "/members/zhang-yi.jpg", categories: ["音乐", "运动", "游戏", "探索"], tags: ["演唱会", "骑行", "密室"], intro: "喜欢音乐、演唱会、旅行、Steam 游戏、密室逃脱、剧本杀与唱 K。运动方面涉猎健身、骑行、乒乓球、徒步和爬山。" },
  { name: "林科全", identity: "组仔", line: "深圳 · ECE", image: "/members/lin-kequan.jpg", categories: ["音乐", "探索", "游戏"], tags: ["摇滚", "吉他", "台球"], intro: "热爱自然与人文旅行，钟情欧美摇滚和 Radiohead，会弹吉他、吹笛子。电脑游戏、桌游和台球也都在兴趣清单里。" },
  { name: "张嘉毅", identity: "组仔", line: "苏州 · CSE", image: "/members/zhang-jiayi.jpg", categories: ["创作", "音乐", "运动"], tags: ["摄影", "科技", "钢琴"], intro: "随和的 INTP，喜欢摄影、音乐、拍视频、羽毛球和钢琴，也爱折腾科技产品，希望未来成为技术博主。" },
  { name: "韦骁玲", identity: "组女", line: "川渝 · CSE", image: "/members/wei-xiaoling.jpg", categories: ["运动", "探索"], tags: ["滑雪", "雪山", "搭子"], intro: "来自川渝的 INTJ，刚认识时有一点社恐。最期待在大学找到滑雪搭子，一起去雪山，也一起认识新朋友。" },
  { name: "王子唯", english: "Wesley", identity: "组仔", line: "北京 · ECE", image: "/members/wang-ziwei.jpg", categories: ["游戏", "运动", "创作"], tags: ["游戏", "摄影", "粤语"], intro: "什么都愿意试一点：爬山、跑步、逛街、看番、听歌、台球与游戏。擅长 Minecraft、黎明杀机和原神，最近想重拾摄影与画画，也想学粤语。" },
  { name: "程禹铭", identity: "组仔", line: "长沙 · CSE", image: "/members/cheng-yuming.jpg", categories: ["运动", "音乐", "游戏"], tags: ["篮球", "象棋", "唱歌"], intro: "温柔有礼貌、风趣幽默的 ENFP-T。喜欢篮球、中国象棋和唱歌，是薛之谦歌迷，也爱火影忍者、海贼王和游戏。" },
  { name: "陈亮宇", identity: "组仔", line: "青岛 · SSCIB / BIOT", image: "/members/chen-liangyu.jpg", categories: ["创作", "探索", "运动"], tags: ["生物", "摄影", "国画"], intro: "由生物竞赛申请科大，喜欢动植物分类与生物实验。也爱爬山摄影、自驾旅行、羽毛球、书法和国画，是正在努力变 E 的 INFP。" },
  { name: "李铭皓", identity: "组仔", line: "无锡 · Business", image: "/members/li-minghao.jpg", categories: ["探索", "运动", "游戏"], tags: ["航模", "阅读", "游泳"], intro: "兴趣横跨航模、旅行、阅读、轻音乐和游戏，也会打羽毛球、游泳。偶尔研究历史与哲学，对人文社科很有兴趣。" },
  { name: "马颢旖", identity: "组女", line: "电影 · 旅行 · 户外", image: "/members/ma-haoyi.jpg", categories: ["探索", "运动", "创作"], tags: ["旅行", "摄影", "冲浪"], intro: "性格开朗，期待认识更多有趣的朋友。喜欢电影和旅行，养了一只猫叫熊仔，也在尝试冲浪、攀岩、桨板与游泳等新爱好。" },
  { name: "张铭萱", identity: "组女", line: "西安 · Business & Management", image: "/members/zhang-mingxuan.jpg", categories: ["游戏", "音乐", "创作"], tags: ["电影", "漫画", "小动物"], intro: "来自西安的 INTP，平常喜欢电影和音乐，有空也会看漫画、打游戏。非常喜欢小动物，家里有一只猫和两只小鸡。" },
  { name: "黄政霖", english: "Andy", identity: "组仔", line: "香港 × 上海 · ENGG + AI", image: "/members/huang-zhenglin.jpg", categories: ["音乐", "游戏", "创作", "探索", "运动"], tags: ["指弹吉他", "军模", "摄影"], intro: "出生于香港、在上海长大，就读 Engineering with AI。喜欢指弹吉他、军模和拍摄建筑与交通工具，也玩 DCS World、CS2、东方 Project 和 Minecraft；闲时会做饭、骑车或在城市里随意游走。" },
  { name: "俞雅萱", identity: "组女", line: "苏州 · MAEC", image: "/members/yu-yaxuan.jpg", categories: ["音乐", "运动", "游戏"], tags: ["钢琴", "羽毛球", "滑板"], intro: "来自苏州的 ESFJ，爱好广泛：钢琴、羽毛球、舞蹈、围棋和滑板都愿意玩。还想尝试更多运动和乐器，游戏方面也欢迎大家随时组队。" },
  { name: "厉米馨", identity: "组女", line: "上海 · ENGG + AI", image: "/members/li-mixin.jpg", categories: ["游戏", "探索"], tags: ["Steam", "番剧", "密室"], intro: "来自上海，A-Level 背景，是 ENGG + AI 的 ENFJ 新生。喜欢 Steam 游戏、番剧、剧本杀和密室，也会关注二次元、内娱与韩娱，欢迎大家来找她玩。" },
  { name: "杜菁慧", identity: "组女", line: "上海 · Economics", image: "/members/du-jinghui.png", categories: ["创作", "音乐", "游戏", "探索"], tags: ["摄影", "吉他", "Livehouse"], intro: "在上海生活和长大的 Econ 新生。喜欢摄影、烘焙、单机游戏、唱歌和音乐剧，最近正在学吉他，也爱去 Livehouse 和演唱会；很愿意尝试新的爱好，期待和大家成为好朋友。" },
];

const filters = ["全部", "音乐", "运动", "探索", "创作", "游戏"];

type NetworkInformationLike = {
  saveData?: boolean;
  effectiveType?: string;
};

type IdleSchedulerWindow = Window & {
  requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
  cancelIdleCallback?: (handle: number) => void;
};

function useProgressiveImagePreload() {
  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
    const effectiveType = connection?.effectiveType;
    const isSlowConnection = effectiveType === "slow-2g" || effectiveType === "2g";

    if (connection?.saveData || isSlowConnection) return;

    const profiles = [...groupParents, ...members];
    const remainingThumbnails = profiles.slice(3).map((profile) => thumbnailFor(profile.image));
    const shouldPreloadOriginals = !effectiveType || effectiveType === "4g";
    const queue = shouldPreloadOriginals
      ? [...remainingThumbnails, ...profiles.map((profile) => profile.image)]
      : remainingThumbnails;
    const schedulerWindow = window as IdleSchedulerWindow;

    let stopped = false;
    let idleHandle: number | undefined;
    let timeoutHandle: number | undefined;
    let activeImage: HTMLImageElement | undefined;

    const scheduleNext = (delay = 0) => {
      if (stopped || queue.length === 0) return;

      if (delay > 0) {
        timeoutHandle = window.setTimeout(() => scheduleNext(), delay);
      } else if (schedulerWindow.requestIdleCallback) {
        idleHandle = schedulerWindow.requestIdleCallback(loadNext, { timeout: 2_000 });
      } else {
        timeoutHandle = window.setTimeout(loadNext, 300);
      }
    };

    const loadNext = () => {
      if (stopped) return;
      if (document.hidden) {
        scheduleNext(1_000);
        return;
      }

      const source = queue.shift();
      if (!source) return;

      const image = new window.Image();
      let finished = false;
      activeImage = image;
      image.decoding = "async";

      const finish = () => {
        if (finished) return;
        finished = true;
        image.onload = null;
        image.onerror = null;
        activeImage = undefined;
        scheduleNext(180);
      };

      image.onload = finish;
      image.onerror = finish;
      image.src = source;
      if (image.complete) finish();
    };

    scheduleNext();

    return () => {
      stopped = true;
      if (idleHandle !== undefined) schedulerWindow.cancelIdleCallback?.(idleHandle);
      if (timeoutHandle !== undefined) window.clearTimeout(timeoutHandle);
      if (activeImage) {
        activeImage.onload = null;
        activeImage.onerror = null;
      }
    };
  }, []);
}

function ProgressiveProfileImage({ member }: { member: Member }) {
  const thumbnail = thumbnailFor(member.image);
  const [source, setSource] = useState(thumbnail);
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");

  useEffect(() => {
    let active = true;

    const fullImage = new window.Image();
    fullImage.decoding = "async";
    fullImage.onload = () => {
      fullImage.decode().catch(() => undefined).finally(() => {
        if (active) {
          setSource(member.image);
          setStatus("loaded");
        }
      });
    };
    fullImage.onerror = () => active && setStatus("error");
    fullImage.src = member.image;

    return () => { active = false; };
  }, [member.image, thumbnail]);

  return (
    <div className="progressive-image">
      <img key={source} src={source} alt={`${member.name} 的完整自我介绍`} decoding="async" />
      {status === "loading" && <span className="image-loading-label" aria-live="polite">高清图加载中…</span>}
      {status === "error" && <span className="image-loading-label image-loading-error">暂时显示缩略图</span>}
    </div>
  );
}

export default function Home() {
  const [filter, setFilter] = useState("全部");
  const [selected, setSelected] = useState<Member | null>(null);
  useProgressiveImagePreload();
  const visible = useMemo(() => filter === "全部" ? members : members.filter((member) => member.categories.includes(filter)), [filter]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && setSelected(null);
    document.body.style.overflow = selected ? "hidden" : "";
    window.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", onKeyDown); };
  }, [selected]);

  return (
    <main>
      <CommunityNav current="/" />

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow"><span /> CLASS OF 2030 · NEW BEGINNINGS</p>
          <h1>“12”<br /><em>生笑！</em></h1>
          <p className="hero-note">不同的性格，同一个新起点。<br />在山海之间，开始我们的科大故事。</p>
        </div>
        <div className="hero-mark" aria-hidden="true">
          <span>1</span><span>2</span>
          <small>相聚的新生<br />一个大家庭</small>
        </div>
      </section>

      <section className="manifesto" aria-label="团队介绍">
        <p>FROM EVERYWHERE</p>
        <h2>来自不同城市，奔赴同一片山海。</h2>
        <div className="stats"><span><b>相聚</b> 科大新生</span><span><b>14+</b> 座城市</span><span><b>∞</b> 种可能</span></div>
      </section>

      <section className="members" id="members">
        <div className="section-heading">
          <div><p className="kicker">MEET THE FAMILY</p><h2>认识组家长</h2></div>
          <p>从组 mentor 到组 helper，学长学姐们会陪伴大家适应科大生活。<br />点击卡片，认识 12 组的家长们。</p>
        </div>
        <p className="family-count">20 GROUP FAMILY</p>
        <div className="member-grid family-grid">
          {groupParents.map((member, index) => (
            <button className="member-card family-card" key={`${member.identity}-${member.name}`} onClick={() => setSelected(member)} aria-label={`查看${member.identity} ${member.name} 的详细介绍`}>
              <div className="portrait-wrap">
                <img src={thumbnailFor(member.image)} alt="" loading={index < 3 ? "eager" : "lazy"} decoding="async" fetchPriority={index < 3 ? "high" : "auto"} />
                <span className="card-number">{String(index + 1).padStart(2, "0")}</span>
                <span className="open-label">READ MORE ↗</span>
              </div>
              <div className="card-copy">
                <div><h3>{member.name}{member.english && <small>{member.english}</small>}</h3><p>{member.line}</p></div>
                <div className="tags">{member.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div>
              </div>
              <span className={`identity-badge card-identity ${identityClass(member.identity)}`}>{member.identity}</span>
            </button>
          ))}
        </div>

        <div className="section-heading student-heading">
          <div><p className="kicker">MEET THE CREW</p><h2>认识组仔女</h2></div>
          <p>按兴趣筛选，找到你的同好。<br />点击成员卡片，阅读更多自我介绍。</p>
        </div>
        <div className="filter-row" role="group" aria-label="按兴趣筛选成员">
          {filters.map((item) => <button key={item} onClick={() => setFilter(item)} className={filter === item ? "active" : ""} aria-pressed={filter === item}>{item}</button>)}
          <span>MEET THE CREW</span>
        </div>
        <div className="member-grid">
          {visible.map((member) => {
            const index = members.indexOf(member);
            return (
              <button className="member-card" key={member.name} onClick={() => setSelected(member)} aria-label={`查看 ${member.name} 的详细介绍`}>
                <div className="portrait-wrap">
                  <img src={thumbnailFor(member.image)} alt="" loading="lazy" decoding="async" />
                  <span className="card-number">{String(index + 1).padStart(2, "0")}</span>
                  <span className="open-label">READ MORE ↗</span>
                </div>
                <div className="card-copy">
                  <div><h3>{member.name}{member.english && <small>{member.english}</small>}</h3><p>{member.line}</p></div>
                  <div className="tags">{member.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div>
                </div>
                <span className={`identity-badge card-identity ${identityClass(member.identity)}`}>{member.identity}</span>
              </button>
            );
          })}
        </div>
      </section>

      <footer className="home-footer">
        <div><span className="footer-number">12</span><p>WELCOME TO<br />OUR NEXT CHAPTER</p></div>
        <p>HKUST · CLASS OF 2030<br />GROUP 12</p>
        <span className="footer-admin"><a href="/roster/" style={{ marginRight: 20 }}>名单</a><a href="/admin/">后台</a></span>
        <small className="footer-version">V2.0</small>
      </footer>

      {selected && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setSelected(null)}>
          <section className="profile-modal" role="dialog" aria-modal="true" aria-labelledby="profile-title">
            <button className="modal-close" onClick={() => setSelected(null)} aria-label="关闭介绍">×</button>
            <div className="modal-image"><ProgressiveProfileImage key={selected.image} member={selected} /></div>
            <div className="modal-copy">
              <p className="kicker modal-kicker"><span className={`identity-badge ${identityClass(selected.identity)}`}>{selected.identity}</span> HELLO, I AM</p>
              <h2 id="profile-title">{selected.name}<small>{selected.english}</small></h2>
              <p className="modal-line">{selected.line}</p>
              <p className="modal-intro">{selected.intro}</p>
              <div className="modal-tags">{selected.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div>
              <p className="source-note">上方图片保留了成员的原始自我介绍页面。</p>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
