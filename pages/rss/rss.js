// rss.js
Page({
  data: {
    rssUrl: 'https://justlovemaki.github.io/CloudFlare-AI-Insight-Daily/rss.xml',
    rssTitle: '',
    articles: [],
    groupedArticles: [],
    loading: false,
    error: '',
    isParsing: false, // 解析中标志，防止重复调用
    // 缓存相关配置
    cacheExpireTime: 3600000, // 缓存过期时间，1小时（毫秒）
    cacheKeyPrefix: 'rss_cache_'
  },

  // 输入框内容变化时更新URL
  onUrlInput: function(e) {
    this.setData({
      rssUrl: e.detail.value
    });
  },

  // 格式化日期，返回相对日期或具体日期
  formatDate: function(dateStr) {
    const date = new Date(dateStr);
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    
    // 格式化日期为YYYY-MM-DD
    const formatDate = (d) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };
    
    // 格式化日期为YYYY年MM月DD日 星期X
    const formatFullDate = (d) => {
      const year = d.getFullYear();
      const month = d.getMonth() + 1;
      const day = d.getDate();
      const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
      const weekday = weekdays[d.getDay()];
      return `${year}年${month}月${day}日 ${weekday}`;
    };
    
    const dateStrFormatted = formatDate(date);
    const nowStr = formatDate(now);
    const yesterdayStr = formatDate(yesterday);
    
    if (dateStrFormatted === nowStr) {
      return '今天';
    } else if (dateStrFormatted === yesterdayStr) {
      return '昨天';
    } else {
      return formatFullDate(date);
    }
  },

  // 按日期分组文章
  groupArticlesByDate: function(articles) {
    const groups = {};
    
    // 按日期分组
    articles.forEach(article => {
      const date = this.formatDate(article.pubDate);
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(article);
    });
    
    // 转换为数组格式
    const groupedArticles = Object.keys(groups).map(date => {
      return {
        date: date,
        articles: groups[date]
      };
    });
    
    // 按日期降序排序
    groupedArticles.sort((a, b) => {
      // 特殊处理"今天"和"昨天"
      if (a.date === '今天') return -1;
      if (b.date === '今天') return 1;
      if (a.date === '昨天') return -1;
      if (b.date === '昨天') return 1;
      // 其他日期按时间戳排序
      return new Date(b.date) - new Date(a.date);
    });
    
    return groupedArticles;
  },

  // 生成缓存键
  generateCacheKey: function(url) {
    // 使用简单的哈希算法生成URL的哈希值，作为缓存键的一部分
    let hash = 0;
    for (let i = 0; i < url.length; i++) {
      const char = url.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // 转换为32位整数
    }
    return `${this.data.cacheKeyPrefix}${hash}`;
  },

  // 保存数据到缓存
  saveToCache: function(url, data) {
    const cacheKey = this.generateCacheKey(url);
    const cacheData = {
      timestamp: Date.now(),
      data: data
    };
    wx.setStorageSync(cacheKey, cacheData);
  },

  // 从缓存获取数据
  getFromCache: function(url) {
    const cacheKey = this.generateCacheKey(url);
    const cacheData = wx.getStorageSync(cacheKey);
    if (!cacheData) return null;
    
    // 检查缓存是否过期
    const now = Date.now();
    if (now - cacheData.timestamp > this.data.cacheExpireTime) {
      // 缓存过期，删除旧缓存
      wx.removeStorageSync(cacheKey);
      return null;
    }
    
    return cacheData.data;
  },

  // 解析RSS链接
  parseRss: function(retryCount = 0, fromCache = false) {
    // 防止重复调用
    if (this.data.isParsing && !fromCache) {
      return;
    }
    
    const url = this.data.rssUrl.trim();
    if (!url) {
      this.setData({
        error: '请输入RSS链接',
        articles: [],
        groupedArticles: [],
        loading: false
      });
      return;
    }

    // 设置解析中标志
    if (!fromCache) {
      this.setData({ isParsing: true });
    }

    // 先从缓存获取数据
    const cachedData = this.getFromCache(url);
    if (cachedData && !fromCache) {
      // 有缓存数据且不是从缓存调用的，先显示缓存数据
      this.setData({
        rssTitle: cachedData.rssTitle,
        articles: cachedData.articles,
        groupedArticles: cachedData.groupedArticles,
        loading: false
      });
      // 异步从网络获取最新数据，使用setTimeout避免阻塞
      setTimeout(() => {
        this.parseRss(0, true);
      }, 100);
      return;
    }

    // 如果是从缓存调用的，或者没有缓存数据，则显示加载状态
    if (fromCache) {
      this.setData({
        loading: true,
        error: ''
      });
    } else {
      this.setData({
        loading: true,
        error: '',
        articles: [],
        groupedArticles: []
      });
    }

    // 微信小程序不支持直接解析XML，需要通过云函数或后端服务转换
    // 使用多个备选API提高可靠性
    const apis = [
      `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(url)}`,
      `https://rss-to-json-serverless-api.vercel.app/api?url=${encodeURIComponent(url)}`
    ];
    
    const currentApi = apis[retryCount % apis.length];
    console.log('请求URL:', currentApi);

    wx.request({
      url: currentApi,
      method: 'GET',
      timeout: 15000, // 增加超时时间到15秒
      success: (res) => {
        console.log('请求成功:', res);
        if (res.statusCode === 200) {
          // 处理不同API的返回格式
          let items = [];
          if (res.data.items) {
            // rss2json格式
            items = res.data.items;
          } else if (res.data.feed && res.data.feed.entries) {
            // 其他API格式
            items = res.data.feed.entries;
          }
          
          if (items.length > 0) {
            // 解析成功，预处理文章描述
            const articles = items.map(item => {
              // 预处理描述内容，确保排版整洁
              let cleanDescription = item.description || item.summary || '';
              // 移除多余的空格和换行
              cleanDescription = cleanDescription.replace(/\s+/g, ' ');
              // 确保图片标签正确关闭
              cleanDescription = cleanDescription.replace(/<img([^>]+)>/g, '<img$1 />');
              
              // 标记是否只提供了摘要（小于150字符且不包含完整段落）
              const isSummaryOnly = cleanDescription.length < 150 || 
                                  (cleanDescription.length < 300 && 
                                   !cleanDescription.includes('<p>') && 
                                   !cleanDescription.includes('<div>'));
              
              // 提取时间部分
              let time = '';
              const pubDate = item.pubDate || item.published || '';
              if (pubDate) {
                const date = new Date(pubDate);
                time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
              }
              
              // 处理作者信息，去掉未知作者
              let author = item.author || item.creator || '';
              if (author === '未知作者' || author === 'Unknown' || author === 'unknown') {
                author = '';
              }
              
              // 检查描述是否为纯URL，如果是则不显示
              let processedDescription = cleanDescription;
              const urlRegex = /^https?:\/\/[\w\-]+(\.[\w\-]+)+([\w\-\.,@?^=%&:/~\+#]*[\w\-\@?^=%&/~\+#])?$/;
              if (urlRegex.test(processedDescription.trim())) {
                processedDescription = '';
              }
              
              return {
                title: item.title || '无标题',
                link: item.link || item.guid || '',
                author: author,
                pubDate: pubDate,
                time: time,
                description: processedDescription,
                isSummaryOnly: isSummaryOnly,
                guid: item.guid || item.link || Math.random().toString(36)
              };
            });
            
            // 按日期分组文章
            const groupedArticles = this.groupArticlesByDate(articles);
            
            // 提取标题
            let rssTitle = '';
            if (res.data.feed && res.data.feed.title) {
              rssTitle = res.data.feed.title;
            } else if (res.data.title) {
              rssTitle = res.data.title;
            }
            
            // 更新UI
            this.setData({
              rssTitle: rssTitle,
              articles: articles,
              groupedArticles: groupedArticles,
              loading: false,
              isParsing: false
            });
            
            // 保存到缓存，使用setTimeout避免阻塞
            setTimeout(() => {
              this.saveToCache(url, {
                rssTitle: rssTitle,
                articles: articles,
                groupedArticles: groupedArticles
              });
            }, 0);
          } else {
            this.setData({
              error: '解析失败：未找到文章数据',
              loading: false,
              isParsing: false
            });
          }
        } else {
          // HTTP错误，尝试使用下一个API
          if (retryCount < apis.length - 1) {
            // 使用setTimeout避免递归过深
            setTimeout(() => {
              this.parseRss(retryCount + 1, fromCache);
            }, 0);
          } else {
            this.setData({
              error: `HTTP错误：${res.statusCode}，所有API均请求失败`,
              loading: false,
              isParsing: false
            });
          }
        }
      },
      fail: (err) => {
        console.error('请求失败:', err);
        // 请求失败，尝试使用下一个API
        if (retryCount < apis.length - 1) {
          console.log(`尝试使用备用API，重试次数：${retryCount + 1}`);
          // 使用setTimeout避免递归过深
          setTimeout(() => {
            this.parseRss(retryCount + 1, fromCache);
          }, 0);
        } else {
          // 所有API都失败，显示友好错误提示
          let errorMsg = '网络请求失败';
          if (err.errMsg) {
            if (err.errMsg.indexOf('timeout') !== -1) {
              errorMsg = '网络请求超时，请检查网络连接后重试';
            } else if (err.errMsg.indexOf('fail') !== -1) {
              errorMsg = '网络请求失败，请稍后重试';
            } else {
              errorMsg += `：${err.errMsg}`;
            }
          }
          
          // 如果有缓存数据，显示缓存数据，否则显示错误
          const cachedData = this.getFromCache(url);
          if (cachedData) {
            this.setData({
              rssTitle: cachedData.rssTitle,
              articles: cachedData.articles,
              groupedArticles: cachedData.groupedArticles,
              loading: false,
              error: `使用缓存数据：${errorMsg}`,
              isParsing: false
            });
          } else {
            this.setData({
              error: errorMsg,
              loading: false,
              isParsing: false
            });
          }
        }
      }
    });
  },



  // 打开文章链接
  openArticle: function(e) {
    const url = e.currentTarget.dataset.link;
    wx.navigateTo({
      url: `/pages/webview/webview?url=${encodeURIComponent(url)}&enableReadyou=true`
    });
  },

  // 生命周期函数--监听页面加载
  onLoad: function(options) {
    // 如果有URL参数，则使用该URL
    if (options.url) {
      // 微信小程序会自动对URL参数进行解码，所以不需要手动解码
      this.setData({
        rssUrl: decodeURIComponent(options.url)
      });
    }
    // 页面加载时自动解析RSS链接
    this.parseRss();
  },

  // 小程序转发功能
  onShareAppMessage: function(res) {
    return {
      title: 'AI ALL IN ONE - RSS阅读',
      path: '/pages/rss/rss',
      imageUrl: '',
      success: function(res) {
        wx.showToast({
          title: '转发成功',
          icon: 'success',
          duration: 2000
        })
      },
      fail: function(res) {
        wx.showToast({
          title: '转发失败',
          icon: 'none',
          duration: 2000
        })
      }
    }
  }
});
