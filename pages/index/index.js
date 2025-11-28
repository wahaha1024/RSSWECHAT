// index.js
Page({
  data: {
    menuList: [
      {
        id: 1,
        icon: '📰',
        title: 'AI产品榜日报',
        desc: '每日最新AI资讯',
        tapHandler: 'goToRss'
      },
      {
        id: 2,
        icon: '💻',
        title: 'Hacker News',
        desc: '科技新闻与讨论',
        tapHandler: 'goToHackerNewsRss'
      },
      {
        id: 3,
        icon: '📝',
        title: '宝玉的博客',
        desc: '技术分享与思考',
        tapHandler: 'goToBaoyuRss'
      },
      {
        id: 4,
        icon: '📚',
        title: '阮一峰的网络日志',
        desc: '前端技术与互联网评论',
        tapHandler: 'goToRuanYifengRss'
      }
    ]
  },

  // 生命周期函数--监听页面加载
  onLoad: function() {
    // 处理菜单描述，隐藏URL
    const menuList = this.data.menuList.map(item => {
      const isUrl = /^https?:\/\/[\w\-]+(\.[\w\-]+)+([\w\-\.,@?^=%&:/~\+#]*[\w\-\@?^=%&/~\+#])?$/.test(item.desc.trim());
      return {
        ...item,
        showDesc: !isUrl
      };
    });
    
    this.setData({ menuList });
  },

  // 跳转到RSS解析页面
  goToRss() {
    wx.navigateTo({
      url: '/pages/rss/rss'
    })
  },

  // 跳转到Hacker News RSS页面
  goToHackerNewsRss() {
    wx.navigateTo({
      url: `/pages/rss/rss?url=${encodeURIComponent('https://hacker-news.agi.li/rss.xml')}`
    })
  },

  // 跳转到宝玉的博客RSS页面
  goToBaoyuRss() {
    wx.navigateTo({
      url: `/pages/rss/rss?url=${encodeURIComponent('https://s.baoyu.io/feed.xml')}`
    })
  },

  // 跳转到阮一峰的网络日志RSS页面
  goToRuanYifengRss() {
    wx.navigateTo({
      url: `/pages/rss/rss?url=${encodeURIComponent('https://www.ruanyifeng.com/blog/atom.xml')}`
    })
  }
})
