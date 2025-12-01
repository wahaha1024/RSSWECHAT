// webview.js
// 引入readyou解析器
const ReadyouParser = require('../../utils/readyou-parser');

Page({
  data: {
    url: '',
    isLoading: true,
    enableReadyou: true, // 默认启用readyou排版优化
    showError: false,
    errorMessage: '无法打开该链接，请检查网络连接或链接是否有效'
  },

  onLoad: function(options) {
    if (options.url) {
      let url = decodeURIComponent(options.url);
      const enableReadyou = options.enableReadyou === 'true';
      
      // 处理带有#wechat_redirect后缀的链接，这种链接在微信小程序中无法直接打开
      if (url.includes('#wechat_redirect')) {
        url = url.replace('#wechat_redirect', '');
      }
      
      this.setData({
        url: url,
        enableReadyou: enableReadyou
      });
    }
  },

  onWebviewLoad: function() {
    this.setData({ isLoading: false });
    
    // 只在启用readyou优化时执行排版优化
    if (this.data.enableReadyou) {
      // 微信小程序web-view组件的正确脚本注入方式
      const webview = this.selectComponent('#webview');
      if (webview) {
        // Readyou优化脚本，包含完整的解析器代码
        const js = `
          // Readyou解析器类定义
          class ReadyouParser {
            constructor() {
              this.config = {
                lineHeight: {
                  paragraph: 1.8,
                  heading: 1.3,
                  list: 1.6
                },
                margin: {
                  paragraph: '16px 0',
                  heading: {
                    h1: '32px 0 20px 0',
                    h2: '28px 0 16px 0',
                    h3: '24px 0 12px 0',
                    h4: '20px 0 10px 0'
                  },
                  list: '8px 0',
                  blockquote: '16px 0',
                  codeblock: '20px 0'
                },
                fontSize: {
                  base: '18px',
                  h1: '28px',
                  h2: '24px',
                  h3: '22px',
                  h4: '20px',
                  code: '16px'
                }
              };
            }

            // 清理HTML内容
            cleanHtml(html) {
              return html
                .replace(/<script[^>]*>.*?<\\/script>/gs, '')
                .replace(/<style[^>]*>.*?<\\/style>/gs, '')
                .replace(/<iframe[^>]*>.*?<\\/iframe>/gs, '')
                .replace(/<div[^>]*class=["'].*?ad.*?["'][^>]*>.*?<\\/div>/gsi, '')
                .replace(/<(\\w+)[^>]*>\\s*<\\/\\1>/gs, '')
                .replace(/\\r\\n|\\r/g, '\n')
                .replace(/\\s+/g, ' ')
                .replace(/> </g, '>\n<')
                .replace(/<(\\w+)([^>]*)\\s*\\/?>/g, function(match, tag, attrs) {
                  const selfClosingTags = ['br', 'hr', 'img', 'input', 'meta', 'link'];
                  if (selfClosingTags.includes(tag.toLowerCase())) {
                    return '<' + tag + attrs + ' />';
                  }
                  return match;
                });
            }

            // 提取主要内容
            extractMainContent(html) {
              const tempDiv = document.createElement('div');
              tempDiv.innerHTML = html;

              let bestElement = null;
              let highestScore = 0;

              const contentCandidates = tempDiv.querySelectorAll('article, .article, .content, .post, .main, .body, .entry, div');
              
              contentCandidates.forEach(element => {
                const score = this.calculateContentScore(element);
                if (score > highestScore) {
                  highestScore = score;
                  bestElement = element;
                }
              });

              if (bestElement) {
                return bestElement.innerHTML;
              }

              return tempDiv.innerHTML;
            }

            // 计算内容得分
            calculateContentScore(element) {
              let score = 0;
              const tagName = element.tagName.toLowerCase();
              if (tagName === 'article') score += 50;
              else if (['main', 'section'].includes(tagName)) score += 30;
              
              const className = element.className.toLowerCase();
              if (className.includes('article') || className.includes('content')) score += 40;
              else if (className.includes('post') || className.includes('entry')) score += 30;
              else if (className.includes('main') || className.includes('body')) score += 20;
              
              const textLength = element.textContent.length;
              score += Math.min(textLength / 100, 50);
              
              const pCount = element.querySelectorAll('p').length;
              const hCount = element.querySelectorAll('h1, h2, h3, h4').length;
              const imgCount = element.querySelectorAll('img').length;
              
              score += pCount * 2;
              score += hCount * 3;
              score += imgCount * 1;
              
              if (className.includes('sidebar') || className.includes('nav')) score -= 100;
              if (className.includes('footer') || className.includes('header')) score -= 80;
              if (className.includes('ad') || className.includes('advert')) score -= 100;
              
              return score;
            }

            // 获取元素类型
            getElementType(element) {
              const tagName = element.tagName.toLowerCase();
              
              if (['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(tagName)) {
                return 'heading';
              }
              
              if (tagName === 'p') {
                return 'paragraph';
              }
              
              if (['ul', 'ol'].includes(tagName)) {
                return 'list';
              }
              
              if (tagName === 'blockquote') {
                return 'blockquote';
              }
              
              if (tagName === 'pre' || (tagName === 'code' && element.parentElement.tagName.toLowerCase() !== 'pre')) {
                return 'codeblock';
              }
              
              if (tagName === 'img') {
                return 'image';
              }
              
              return 'other';
            }

            // 结构化解析内容
            structureParse(html) {
              const tempDiv = document.createElement('div');
              tempDiv.innerHTML = html;
              
              const elements = [];
              
              // 递归处理所有元素
              function processElement(element) {
                const elementType = this.getElementType(element);
                elements.push({
                  type: elementType,
                  content: element.outerHTML,
                  original: element
                });
                
                // 递归处理子元素
                for (let i = 0; i < element.children.length; i++) {
                  processElement.call(this, element.children[i]);
                }
              }
              
              // 处理所有直接子元素
              for (let i = 0; i < tempDiv.children.length; i++) {
                processElement.call(this, tempDiv.children[i]);
              }
              
              return elements;
            }

            // 应用排版优化
            applyTypography(elements) {
              let optimizedHtml = '';
              
              elements.forEach(element => {
                switch (element.type) {
                  case 'heading':
                    optimizedHtml += this.optimizeHeading(element);
                    break;
                  case 'paragraph':
                    optimizedHtml += this.optimizeParagraph(element);
                    break;
                  case 'list':
                    optimizedHtml += this.optimizeList(element);
                    break;
                  case 'blockquote':
                    optimizedHtml += this.optimizeBlockquote(element);
                    break;
                  case 'codeblock':
                    optimizedHtml += this.optimizeCodeblock(element);
                    break;
                  case 'image':
                    optimizedHtml += this.optimizeImage(element);
                    break;
                  default:
                    optimizedHtml += element.content;
                }
              });
              
              return optimizedHtml;
            }

            // 优化标题
            optimizeHeading(element) {
              const tagName = element.tagName.toLowerCase();
              const text = element.textContent;
              
              return '<' + tagName + ' style="font-size: ' + this.config.fontSize[tagName] + '; font-weight: bold; line-height: ' + this.config.lineHeight.heading + '; margin: ' + this.config.margin.heading[tagName] + '; color: #2c3e50; text-align: center;">' + text + '</' + tagName + '>';
            }

            // 优化段落
            optimizeParagraph(element) {
              const text = element.innerHTML;
              
              return '<p style="font-size: ' + this.config.fontSize.base + '; line-height: ' + this.config.lineHeight.paragraph + '; margin: ' + this.config.margin.paragraph + '; color: #333; text-align: justify;">' + text + '</p>';
            }

            // 优化列表
            optimizeList(element) {
              const tagName = element.tagName.toLowerCase();
              const items = element.querySelectorAll('li');
              let listHtml = '<' + tagName + ' style="margin: ' + this.config.margin.list + '; padding-left: 30px;">';
              
              items.forEach(item => {
                listHtml += '<li style="font-size: ' + this.config.fontSize.base + '; line-height: ' + this.config.lineHeight.list + '; margin-bottom: 8px; color: #333;">' + item.innerHTML + '</li>';
              });
              
              listHtml += '</' + tagName + '>';
              return listHtml;
            }

            // 优化引用块
            optimizeBlockquote(element) {
              const text = element.innerHTML;
              
              return '<blockquote style="margin: ' + this.config.margin.blockquote + '; padding: 16px 20px; background-color: #f8f9fa; border-left: 4px solid #1e88e5; font-size: ' + this.config.fontSize.base + '; line-height: ' + this.config.lineHeight.paragraph + '; color: #6c757d; font-style: italic;">' + text + '</blockquote>';
            }

            // 优化代码块
            optimizeCodeblock(element) {
              const text = element.textContent;
              const isInline = element.tagName.toLowerCase() === 'code' && 
                              element.parentElement.tagName.toLowerCase() !== 'pre';
              
              if (isInline) {
                return '<code style="font-size: ' + this.config.fontSize.code + '; font-family: \'Consolas\', \'Monaco\', monospace; background-color: #f0f0f0; padding: 4px 8px; border-radius: 4px; color: #e74c3c;">' + text + '</code>';
              }
              
              return '<pre style="margin: ' + this.config.margin.codeblock + '; padding: 16px; background-color: #2d3748; border-radius: 8px; overflow-x: auto;"><code style="font-size: ' + this.config.fontSize.code + '; font-family: \'Consolas\', \'Monaco\', monospace; color: #e2e8f0; line-height: 1.6;">' + text + '</code></pre>';
            }

            // 优化图片
            optimizeImage(element) {
              const src = element.src || element.getAttribute('data-src') || '';
              const alt = element.alt || '';
              
              if (!src) return '';
              
              return '<img src="' + src + '" alt="' + alt + '" style="max-width: 100%; height: auto; display: block; margin: 20px auto; border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);">';
            }

            // 获取完整的优化CSS样式
            getFullCss() {
              return '/* Readyou 基础样式重置 */ * { box-sizing: border-box; margin: 0; padding: 0; } body { font-family: -apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, \'Helvetica Neue\', Arial, sans-serif; background-color: #f5f5f5; color: #333; line-height: 1.6; padding: 20px; font-size: ' + this.config.fontSize.base + '; } /* 容器样式 */ #readyou-container { max-width: 800px; margin: 0 auto; background-color: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); } /* 标题样式 */ h1 { font-size: ' + this.config.fontSize.h1 + '; font-weight: bold; margin: ' + this.config.margin.heading.h1 + '; color: #222; line-height: ' + this.config.lineHeight.heading + '; text-align: center; } h2 { font-size: ' + this.config.fontSize.h2 + '; font-weight: bold; margin: ' + this.config.margin.heading.h2 + '; color: #333; line-height: ' + this.config.lineHeight.heading + '; } h3 { font-size: ' + this.config.fontSize.h3 + '; font-weight: bold; margin: ' + this.config.margin.heading.h3 + '; color: #444; line-height: ' + this.config.lineHeight.heading + '; } /* 段落样式 */ p { font-size: ' + this.config.fontSize.base + '; margin: ' + this.config.margin.paragraph + '; line-height: ' + this.config.lineHeight.paragraph + '; color: #333; text-align: justify; } /* 列表样式 */ ul, ol { margin: ' + this.config.margin.list + '; padding-left: 30px; } li { font-size: ' + this.config.fontSize.base + '; margin-bottom: 8px; line-height: ' + this.config.lineHeight.list + '; color: #333; } /* 引用样式 */ blockquote { margin: ' + this.config.margin.blockquote + '; padding: 16px 20px; background-color: #f8f9fa; border-left: 4px solid #1e88e5; font-size: ' + this.config.fontSize.base + '; line-height: ' + this.config.lineHeight.paragraph + '; color: #6c757d; font-style: italic; } /* 代码块样式 */ pre { margin: ' + this.config.margin.codeblock + '; padding: 16px; background-color: #2d3748; border-radius: 8px; overflow-x: auto; } code { font-size: ' + this.config.fontSize.code + '; font-family: \'Consolas\', \'Monaco\', monospace; background-color: #f0f0f0; padding: 4px 8px; border-radius: 4px; color: #e74c3c; } pre code { background-color: transparent; padding: 0; color: #e2e8f0; line-height: 1.6; } /* 图片样式 */ img { max-width: 100%; height: auto; display: block; margin: 20px auto; border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1); } /* 广告隐藏 */ .adsbygoogle, .ad-slot, [class*=\"ads\"], [id*=\"ad\"] { display: none !important; visibility: hidden !important; height: 0 !important; width: 0 !important; } /* 页脚样式 */ footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; font-size: 14px; color: #666; text-align: center; }';
            }

            // 对整个网页应用Readyou优化
            optimizeWebPage() {
              try {
                // 检查页面是否还在安全验证页面
                const pageText = document.body.textContent.toLowerCase();
                if (pageText.includes('安全') && pageText.includes('访问')) {
                  // 页面还在安全验证，1秒后重试
                  setTimeout(() => {
                    this.optimizeWebPage();
                  }, 1000);
                  return;
                }
                
                // 1. 注入完整CSS样式
                const style = document.createElement('style');
                style.textContent = this.getFullCss();
                document.head.appendChild(style);
                
                // 2. 提取主要内容
                const mainContent = this.extractMainContent(document.body.innerHTML);
                
                // 3. 结构化解析
                const structuredContent = this.structureParse(mainContent);
                
                // 4. 应用排版优化
                const optimizedHtml = this.applyTypography(structuredContent);
                
                // 5. 创建优化后的内容容器
                const optimizedContainer = document.createElement('div');
                optimizedContainer.id = 'readyou-container';
                optimizedContainer.innerHTML = optimizedHtml;
                
                // 6. 替换页面内容
                document.body.innerHTML = '';
                document.body.appendChild(optimizedContainer);
                
                console.log('Readyou优化完成');
                
              } catch (error) {
                console.error('Readyou优化失败:', error);
              }
            }
          }
          
          // 执行Readyou优化
          const parser = new ReadyouParser();
          parser.optimizeWebPage();
          
          // 添加页面变化监听，处理可能的页面跳转
          const observer = new MutationObserver(() => {
            // 页面内容发生变化，500毫秒后重新执行优化
            setTimeout(() => {
              parser.optimizeWebPage();
            }, 500);
          });
          
          // 监听页面内容变化
          observer.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true
          });
          
          // 同时设置定时器，定期检查页面状态，确保优化执行
          setInterval(() => {
            parser.optimizeWebPage();
          }, 5000);
        `;
        
        try {
          // 使用setTimeout确保web-view完全加载
          setTimeout(() => {
            // 调用web-view组件的evaluateJavascript方法
            webview.evaluateJavascript(js, function(res) {
              console.log('Readyou优化成功', res);
            });
          }, 1000);
        } catch (e) {
          console.error('Readyou优化失败:', e);
        }
      } else {
        console.error('未找到web-view组件');
      }
    }
  },

  onWebviewError: function() {
    this.setData({ 
      isLoading: false,
      showError: true
    });
  },

  // 复制链接到剪贴板
  copyUrl: function() {
    wx.setClipboardData({
      data: this.data.url,
      success: function() {
        wx.showToast({
          title: '链接已复制',
          icon: 'success',
          duration: 2000
        });
      },
      fail: function() {
        wx.showToast({
          title: '复制失败',
          icon: 'none',
          duration: 2000
        });
      }
    });
  },

  // 重试加载网页
  retryLoad: function() {
    this.setData({ 
      isLoading: true,
      showError: false
    });
    
    // 重新加载网页
    const webview = this.selectComponent('#webview');
    if (webview) {
      webview.reload();
    }
  },
  
  // 尝试在外部浏览器打开链接
  openInBrowser: function() {
    wx.showModal({
      title: '打开链接',
      content: '是否在外部浏览器打开该链接？',
      success: (res) => {
        if (res.confirm) {
          wx.openUrl({
            url: this.data.url,
            success: () => {
              console.log('外部浏览器打开成功');
            },
            fail: (err) => {
              wx.showToast({
                title: '打开失败',
                icon: 'none',
                duration: 2000
              });
              console.error('外部浏览器打开失败:', err);
            }
          });
        }
      }
    });
  },

  onShow: function() {
    wx.setNavigationBarTitle({
      title: '鏂囩珷璇︽儏'
    });
  },

  // 小程序转发功能
  onShareAppMessage: function(res) {
    return {
      title: 'AI ALL IN ONE - 文章阅读',
      path: '/pages/webview/webview',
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
