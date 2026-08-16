"use client";

import { useEffect, useMemo, useState } from "react";

type Member = {
  name: string;
  english?: string;
  identity: "组仔" | "组女";
  line: string;
  image: string;
  categories: string[];
  tags: string[];
  intro: string;
};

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

export default function Home() {
  const [filter, setFilter] = useState("全部");
  const [selected, setSelected] = useState<Member | null>(null);
  const visible = useMemo(() => filter === "全部" ? members : members.filter((member) => member.categories.includes(filter)), [filter]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && setSelected(null);
    document.body.style.overflow = selected ? "hidden" : "";
    window.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", onKeyDown); };
  }, [selected]);

  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="返回首页">HKUST · GROUP 12</a>
        <nav aria-label="主导航"><a className="nav-link" href="#members">认识我们 <span>↘</span></a></nav>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow"><span /> CLASS OF 2030 · NEW BEGINNINGS</p>
          <h1>“12”<br /><em>生笑！</em></h1>
          <p className="hero-note">二十三种性格，同一个新起点。<br />在山海之间，开始我们的科大故事。</p>
        </div>
        <div className="hero-mark" aria-hidden="true">
          <span>1</span><span>2</span>
          <small>二十三位新生<br />一个大家庭</small>
        </div>
      </section>

      <section className="manifesto" aria-label="团队介绍">
        <p>FROM EVERYWHERE</p>
        <h2>来自不同城市，奔赴同一片山海。</h2>
        <div className="stats"><span><b>23</b> 位新生</span><span><b>14+</b> 座城市</span><span><b>∞</b> 种可能</span></div>
      </section>

      <section className="members" id="members">
        <div className="section-heading">
          <div><p className="kicker">MEET THE CREW</p><h2>认识 12 组</h2></div>
          <p>按兴趣筛选，找到你的同好。<br />点击成员卡片，阅读更多自我介绍。</p>
        </div>
        <div className="filter-row" role="group" aria-label="按兴趣筛选成员">
          {filters.map((item) => <button key={item} onClick={() => setFilter(item)} className={filter === item ? "active" : ""} aria-pressed={filter === item}>{item}</button>)}
          <span>{String(visible.length).padStart(2, "0")} MEMBERS</span>
        </div>
        <div className="member-grid">
          {visible.map((member) => {
            const index = members.indexOf(member);
            return (
              <button className="member-card" key={member.name} onClick={() => setSelected(member)} aria-label={`查看 ${member.name} 的详细介绍`}>
                <div className="portrait-wrap">
                  <img src={member.image} alt="" />
                  <span className="card-number">{String(index + 1).padStart(2, "0")}</span>
                  <span className="open-label">READ MORE ↗</span>
                </div>
                <div className="card-copy">
                  <div><h3>{member.name}{member.english && <small>{member.english}</small>}</h3><p>{member.line}</p></div>
                  <div className="tags">{member.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div>
                </div>
                <span className={`identity-badge card-identity ${member.identity === "组女" ? "identity-girl" : "identity-boy"}`}>{member.identity}</span>
              </button>
            );
          })}
        </div>
      </section>

      <footer>
        <div><span className="footer-number">12</span><p>WELCOME TO<br />OUR NEXT CHAPTER</p></div>
        <p>HKUST · CLASS OF 2030<br />GROUP 12</p>
      </footer>

      {selected && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setSelected(null)}>
          <section className="profile-modal" role="dialog" aria-modal="true" aria-labelledby="profile-title">
            <button className="modal-close" onClick={() => setSelected(null)} aria-label="关闭介绍">×</button>
            <div className="modal-image"><img src={selected.image} alt={`${selected.name} 的完整自我介绍`} /></div>
            <div className="modal-copy">
              <p className="kicker modal-kicker"><span className={`identity-badge ${selected.identity === "组女" ? "identity-girl" : "identity-boy"}`}>{selected.identity}</span> HELLO, I AM</p>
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
