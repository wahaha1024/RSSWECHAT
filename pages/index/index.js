// index.js
Page({
  data: {
    // 初始菜单项，不会被保存到本地存储
    defaultMenuList: [
      {
        id: 1,
        icon: '📰',
        title: 'AI产品榜日报',
        desc: '每日最新AI资讯',
        tapHandler: 'goToRss',
        y: 0
      },
      {
        id: 2,
        icon: '💻',
        title: 'Hacker News',
        desc: '科技新闻与讨论',
        tapHandler: 'goToHackerNewsRss',
        y: 0
      },
      {
        id: 3,
        icon: '📝',
        title: '宝玉的博客',
        desc: '技术分享与思考',
        tapHandler: 'goToBaoyuRss',
        y: 0
      },
      {
        id: 4,
        icon: '📚',
        title: '阮一峰的网络日志',
        desc: '前端技术与互联网评论',
        tapHandler: 'goToRuanYifengRss',
        y: 0
      }
    ],
    // 实际显示的菜单项，由初始菜单项和自定义菜单项合并而成
    menuList: [],
    // 默认图标列表
    defaultIcons: ['📰', '💻', '📝', '📚', '🔗', '🗞️', '📊', '🎯', '🚀', '🌟', '💡', '🔍', '📈', '📉', '📋', '📌', '📍', '🔖', '📎', '📏'],
    // 随机图标列表
    randomIcons: ['📰', '💻', '📝', '📚', '🔗', '🗞️', '📊', '🎯', '🚀', '🌟', '💡', '🔍', '📈', '📉', '📋', '📌', '📍', '🔖', '📎', '📏', '🎨', '🎭', '🎬', '🎮', '🎰', '🎲', '🎳', '🎴', '🎵', '🎶', '🎹', '🎸', '🎺', '🎷', '🎻', '🎼', '🎤', '🎧', '🎪', '🎭', '🎨', '🎯', '🎱', '🎳', '🎴', '🎵', '🎶', '🎹', '🎸', '🎺', '🎷', '🎻', '🎼', '🎤', '🎧', '🎪', '🎭', '🎨', '🎯', '🎱', '🎳', '🎴', '🎵', '🎶', '🎹', '🎸', '🎺', '🎷', '🎻', '🎼', '🎤', '🎧'],
    // 新增RSS配置模态窗口相关数据
    showModal: false,
    rssForm: {
      icon: '',
      url: '',
      title: '',
      desc: ''
    },
    errors: {},
    // 自定义RSS配置存储键
    customRssStorageKey: 'custom_rss_configs',
    // 编辑模式相关数据
    isEditMode: false,
    showDeleteConfirm: false,
    deletingIndex: -1,
    deletingId: -1,
    // 长按定时器相关数据
    longPressTimer: null,
    longPressStartTime: 0,
    // 默认订阅显示状态
    showDefaultSubscriptions: false,
    // 全局配置存储键
    globalConfigStorageKey: 'global_config',
    // 设置窗口相关数据
    showSettingsModal: false
  },

  // 生命周期函数--监听页面加载
  onLoad: function() {
    // 加载全局配置（所有用户共享）
    const globalConfig = wx.getStorageSync(this.data.globalConfigStorageKey) || {};
    
    // 设置默认订阅显示状态
    this.setData({
      showDefaultSubscriptions: globalConfig.showDefaultSubscriptions !== undefined ? globalConfig.showDefaultSubscriptions : false
    });
    
    // 加载自定义RSS配置
    this.loadCustomRssConfigs();
  },

  // 加载自定义RSS配置
  loadCustomRssConfigs: function() {
    // 从本地存储获取自定义RSS配置
    const customRssConfigs = wx.getStorageSync(this.data.customRssStorageKey) || [];
    
    // 根据显示状态决定是否包含默认订阅
    let menuList = [];
    if (this.data.showDefaultSubscriptions) {
      menuList = [...this.data.defaultMenuList, ...customRssConfigs];
    } else {
      menuList = [...customRssConfigs];
    }
    
    // 处理菜单描述，隐藏URL
    menuList = menuList.map(item => {
      const isUrl = /^https?:\/\/[\w\-]+(\.[\w\-]+)+([\w\-\.,@?^=%&:/~\+#]*[\w\-\@?^=%&/~\+#])?$/.test(item.desc.trim());
      return {
        ...item,
        showDesc: !isUrl,
        y: 0
      };
    });
    
    this.setData({ menuList });
  },

  // 进入编辑模式
  enterEditMode: function(e) {
    this.setData({
      isEditMode: true
    });
  },

  // 退出编辑模式
  exitEditMode: function() {
    // 重置所有菜单项的y坐标
    const menuList = this.data.menuList.map(item => ({
      ...item,
      y: 0
    }));
    
    this.setData({
      isEditMode: false,
      menuList: menuList
    });
  },

  // 长按按钮触摸开始
  onAddBtnTouchStart: function() {
    this.setData({
      longPressStartTime: Date.now()
    });
    // 设置1.5秒定时器
    const timer = setTimeout(() => {
      this.showSettingsModal();
    }, 1500);
    this.setData({
      longPressTimer: timer
    });
  },

  // 长按按钮触摸结束
  onAddBtnTouchEnd: function() {
    // 清除定时器
    if (this.data.longPressTimer) {
      clearTimeout(this.data.longPressTimer);
      this.setData({
        longPressTimer: null
      });
    }
  },

  // 长按按钮事件
  onAddBtnLongPress: function() {
    // 这个事件会在系统默认的长按时间触发（通常是350ms），我们忽略它，使用自己的1.5秒定时器
  },

  // 显示设置窗口
  showSettingsModal: function() {
    this.setData({
      showSettingsModal: true
    });
    // 清除定时器
    if (this.data.longPressTimer) {
      clearTimeout(this.data.longPressTimer);
      this.setData({
        longPressTimer: null
      });
    }
  },

  // 隐藏设置窗口
  hideSettingsModal: function() {
    this.setData({
      showSettingsModal: false
    });
  },

  // 切换默认订阅显示状态
  toggleDefaultSubscriptions: function() {
    this.setData({
      showDefaultSubscriptions: !this.data.showDefaultSubscriptions
    });
  },

  // 保存设置
  saveSettings: function() {
    // 保存全局配置到本地存储（所有用户共享）
    const globalConfig = {
      showDefaultSubscriptions: this.data.showDefaultSubscriptions
    };
    wx.setStorageSync(this.data.globalConfigStorageKey, globalConfig);
    
    // 重新加载菜单列表
    this.loadCustomRssConfigs();
    // 隐藏设置窗口
    this.hideSettingsModal();
    // 显示保存成功提示
    wx.showToast({
      title: '保存成功',
      icon: 'success',
      duration: 2000
    });
  },

  // 显示删除确认对话框
  showDeleteConfirm: function(e) {
    const { index, id } = e.currentTarget.dataset;
    this.setData({
      showDeleteConfirm: true,
      deletingIndex: index,
      deletingId: id
    });
  },

  // 隐藏删除确认对话框
  hideDeleteConfirm: function() {
    this.setData({
      showDeleteConfirm: false,
      deletingIndex: -1,
      deletingId: -1
    });
  },

  // 删除订阅项
  deleteSubscription: function() {
    const { deletingIndex, deletingId } = this.data;
    
    // 获取当前自定义RSS配置
    const customRssConfigs = wx.getStorageSync(this.data.customRssStorageKey) || [];
    
    // 删除指定的配置项
    const updatedCustomRssConfigs = customRssConfigs.filter(item => item.id !== deletingId);
    
    // 保存到本地存储
    wx.setStorageSync(this.data.customRssStorageKey, updatedCustomRssConfigs);
    
    // 重新加载配置
    this.loadCustomRssConfigs();
    
    // 隐藏确认对话框
    this.hideDeleteConfirm();
    
    // 显示删除成功提示
    wx.showToast({
      title: '删除成功',
      icon: 'success',
      duration: 2000
    });
  },

  // 拖动过程中的变化
  onMoveChange: function(e) {
    const { index } = e.currentTarget.dataset;
    const { y } = e.detail;
    
    // 更新当前拖动项的y坐标
    const menuList = this.data.menuList.map((item, i) => {
      if (i === index) {
        return {
          ...item,
          y: y
        };
      }
      return item;
    });
    
    this.setData({ menuList });
    
    // 计算占位符位置
    this.calculatePlaceholder(index, y);
  },

  // 计算拖拽位置
  calculatePlaceholder: function(draggingIndex, y) {
    // 简化拖拽逻辑，移除占位符
    // 只在拖拽结束时处理排序
  },

  // 拖动结束
  onMoveEnd: function(e) {
    const { index } = e.currentTarget.dataset;
    
    // 重置所有菜单项的y坐标
    const menuList = this.data.menuList.map(item => ({
      ...item,
      y: 0
    }));
    
    this.setData({
      menuList: menuList
    });
  },

  // 重新排序菜单项
  reorderMenuItems: function(fromIndex, toIndex) {
    let { menuList } = this.data;
    
    // 深拷贝菜单列表
    menuList = JSON.parse(JSON.stringify(menuList));
    
    // 移除拖动的项
    const [movedItem] = menuList.splice(fromIndex, 1);
    
    // 插入到新位置
    menuList.splice(toIndex, 0, movedItem);
    
    // 更新状态
    this.setData({ menuList });
    
    // 保存到本地存储
    this.saveCustomRssOrder(menuList);
  },

  // 保存自定义RSS顺序
  saveCustomRssOrder: function(menuList) {
    // 分离默认菜单项和自定义菜单项
    const customRssConfigs = menuList.filter(item => item.id > 4);
    
    // 保存到本地存储
    wx.setStorageSync(this.data.customRssStorageKey, customRssConfigs);
  },

  // 显示新增RSS配置模态窗口
  showAddRssModal: function() {
    this.setData({
      showModal: true,
      rssForm: {
        url: '',
        title: '',
        desc: ''
      },
      errors: {}
    });
  },

  // 隐藏新增RSS配置模态窗口
  hideAddRssModal: function() {
    this.setData({
      showModal: false
    });
  },

  // URL输入事件处理
  onUrlInput: function(e) {
    this.setData({
      'rssForm.url': e.detail.value
    });
  },

  // 标题输入事件处理
  onTitleInput: function(e) {
    this.setData({
      'rssForm.title': e.detail.value
    });
  },

  // 介绍输入事件处理
  onDescInput: function(e) {
    this.setData({
      'rssForm.desc': e.detail.value
    });
  },

  // 图标选择事件处理
  selectIcon: function(e) {
    this.setData({
      'rssForm.icon': e.currentTarget.dataset.icon
    });
  },

  // 手动输入图标事件处理
  onIconInput: function(e) {
    this.setData({
      'rssForm.icon': e.detail.value
    });
  },

  // 获取随机图标
  getRandomIcon: function() {
    const { randomIcons } = this.data;
    const randomIndex = Math.floor(Math.random() * randomIcons.length);
    return randomIcons[randomIndex];
  },

  // 表单验证
  validateForm: function() {
    const { title } = this.data.rssForm;
    const errors = {};
    
    // 标题验证
    if (!title.trim()) {
      errors.title = '请输入标题';
    }
    
    this.setData({ errors });
    return Object.keys(errors).length === 0;
  },

  // 跳转到自定义RSS页面
  goToCustomRss: function(e) {
    const url = e.currentTarget.dataset.url;
    wx.navigateTo({
      url: `/pages/rss/rss?url=${encodeURIComponent(url)}`
    });
  },

  // 保存RSS配置
  saveRssConfig: function() {
    // 表单验证
    if (!this.validateForm()) {
      return;
    }
    
    const { icon, url, title, desc } = this.data.rssForm;
    
    // 生成唯一ID，结合时间戳和随机数，确保不重复
    const id = Date.now() + Math.floor(Math.random() * 1000);
    
    // 如果没有选择或输入图标，使用随机图标
    const finalIcon = icon.trim() || this.getRandomIcon();
    
    // 创建新的RSS配置项
    const newRssConfig = {
      id: id,
      icon: finalIcon,
      title: title.trim(),
      desc: desc.trim(),
      url: url.trim(),
      tapHandler: 'goToCustomRss',
      dataUrl: url.trim()
    };
    
    // 从本地存储获取现有自定义RSS配置
    const customRssConfigs = wx.getStorageSync(this.data.customRssStorageKey) || [];
    
    // 添加新配置
    customRssConfigs.push(newRssConfig);
    
    // 保存到本地存储
    wx.setStorageSync(this.data.customRssStorageKey, customRssConfigs);
    
    // 重新加载配置
    this.loadCustomRssConfigs();
    
    // 隐藏模态窗口
    this.hideAddRssModal();
    
    // 显示成功提示
    wx.showToast({
      title: '保存成功',
      icon: 'success',
      duration: 2000
    });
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
  },

  // 小程序转发功能
  onShareAppMessage: function(res) {
    return {
      title: 'AI ALL IN ONE',
      path: '/pages/index/index',
      imageUrl: '',
      success: function(res) {
        // 转发成功
        wx.showToast({
          title: '转发成功',
          icon: 'success',
          duration: 2000
        })
      },
      fail: function(res) {
        // 转发失败
        wx.showToast({
          title: '转发失败',
          icon: 'none',
          duration: 2000
        })
      }
    }
  }
})
