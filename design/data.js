// モックアップ共通のデータ（今の Linktree の内容そのまま）
window.PROFILE = {
  name: "Kota Ooka",
  handle: "@kotaooka",
  bio: "I'm your bias!",
  avatar: "https://ugc.production.linktr.ee/e31ee852-891c-4c3f-a5fc-96275341e9fc_JubUByZsdNAzcAxAftYYldjMjiYRoxN0zproIGWeWg-hkyUHKV-MXBFfZ7guzOYC1YLkREgQHQ-s800-c-k-c0x00ffffff-no-r.jpeg?io=true&size=avatar-v3_0",
};
const si = (s) => `https://cdn.simpleicons.org/${s}/ffffff`;
window.GROUPS = [
  { id: "tech", title: "Tech", color: "#3DF5FF", links: [
    { label: "GitHub", sub: "kotaooka", url: "https://github.com/kotaooka", icon: si("github") },
    { label: "YouTube", sub: "@kotaooka", url: "https://www.youtube.com/@kotaooka", icon: si("youtube") },
  ]},
  { id: "music", title: "Music", color: "#FF3DCB", links: [
    { label: "Last.fm", sub: "scrobbles", url: "https://www.last.fm/user/kotaooka", icon: si("lastdotfm") },
    { label: "SoundCloud", sub: "tracks", url: "https://soundcloud.com/user-838688370", icon: si("soundcloud") },
    { label: "TONE.NET", sub: "AmpliTube tones", url: "https://tone.net/amplitube/users/kota_ooka", icon: null, glyph: "T" },
  ]},
  { id: "film", title: "Film & Anime", color: "#FFD23D", links: [
    { label: "IMDb", sub: "watchlist", url: "https://m.imdb.com/list/ls4109205248/", icon: si("imdb") },
    { label: "MyAnimeList", sub: "manga list", url: "https://myanimelist.net/mangalist/kotaooka", icon: si("myanimelist") },
  ]},
  { id: "photo", title: "Photography", color: "#8C7BFF", links: [
    { label: "500px", sub: "portfolio", url: "https://500px.com/p/kotaooka", icon: si("500px") },
  ]},
  { id: "social", title: "Social", color: "#5BFF9E", links: [
    { label: "X", sub: "@kotaooka", url: "https://x.com/kotaooka", icon: si("x") },
    { label: "Reddit", sub: "u/kotaooka", url: "https://www.reddit.com/user/kotaooka/", icon: si("reddit") },
    { label: "Weibo", sub: "微博", url: "https://weibo.com/u/7381094881", icon: si("sinaweibo") },
    { label: "Rednote", sub: "小红书", url: "https://www.xiaohongshu.com/user/profile/69be473400000000260020c9", icon: si("xiaohongshu") },
  ]},
];
// 最近の活動（本番は GitHub Actions が毎日取得して JSON に書く。ここはダミー）
window.ACTIVITY = [
  { kind: "GitHub", title: "torque-calc", meta: "pushed 2h ago" },
  { kind: "YouTube", title: "New upload", meta: "3 days ago" },
  { kind: "GitHub", title: "radikall-auto", meta: "released v1.4.0" },
];
