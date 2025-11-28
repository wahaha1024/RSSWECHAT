// readyou-parser.js - 基于ReadYou的文本解析和排版优化库

class ReadyouParser {
  constructor() {
    // 配置参数
    this.config = {
      // 行间距配置
      lineHeight: {
        paragraph: 1.8,
        heading: 1.3,
        list: 1.6
      },
      // 段落间距配置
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
      // 字体大小配置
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

  /**
   * 主解析函数 - 处理原始HTML内容
   * @param {string} html - 原始HTML内容
   * @returns {string} - 优化后的HTML内容
   */
  parse(html) {
    if (!html) return '';

    try {
      // 1. 清理HTML
      const cleanedHtml = this.cleanHtml(html);
      
      // 2. 提取主要内容
      const mainContent = this.extractMainContent(cleanedHtml);
      
      // 3. 结构化解析
      const structuredContent = this.structureParse(mainContent);
      
      // 4. 应用排版优化
      const optimizedHtml = this.applyTypography(structuredContent);
      
      return optimizedHtml;
    } catch (error) {
      console.error('Readyou解析出错:', error);
      // 解析失败时返回清理后的原始HTML
      return this.cleanHtml(html);
    }
  }

  /**
   * 清理HTML内容
   * @param {string} html - 原始HTML
   * @returns {string} - 清理后的HTML
   */
  cleanHtml(html) {
    return html
      // 移除脚本标签
      .replace(/<script[^>]*>.*?<\/script>/gs, '')
      // 移除样式标签
      .replace(/<style[^>]*>.*?<\/style>/gs, '')
      // 移除iframe
      .replace(/<iframe[^>]*>.*?<\/iframe>/gs, '')
      // 移除广告相关标签
      .replace(/<div[^>]*class=["'].*?ad.*?["'][^>]*>.*?<\/div>/gsi, '')
      // 移除空标签
      .replace(/<(\w+)[^>]*>\s*<\/\1>/gs, '')
      // 标准化换行
      .replace(/\r\n|\r/g, '\n')
      // 移除多余空格
      .replace(/\s+/g, ' ')
      // 恢复必要的换行
      .replace(/> </g, '>\n<')
      // 修复不完整的标签
      .replace(/<(\w+)([^>]*)\s*\/?>/g, (match, tag, attrs) => {
        const selfClosingTags = ['br', 'hr', 'img', 'input', 'meta', 'link'];
        if (selfClosingTags.includes(tag.toLowerCase())) {
          return `<${tag}${attrs} />`;
        }
        return match;
      });
  }

  /**
   * 提取主要内容
   * @param {string} html - 清理后的HTML
   * @returns {string} - 主要内容
   */
  extractMainContent(html) {
    // 创建临时DOM元素
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;

    // 评分算法：寻找最可能是主要内容的元素
    let bestElement = null;
    let highestScore = 0;

    // 遍历所有可能的内容容器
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

    // 如果没有找到合适的容器，返回整个body内容
    return tempDiv.innerHTML;
  }

  /**
   * 计算元素的内容得分
   * @param {HTMLElement} element - DOM元素
   * @returns {number} - 内容得分
   */
  calculateContentScore(element) {
    let score = 0;

    // 1. 根据标签类型评分
    const tagName = element.tagName.toLowerCase();
    if (tagName === 'article') score += 50;
    else if (['main', 'section'].includes(tagName)) score += 30;
    
    // 2. 根据class评分
    const className = element.className.toLowerCase();
    if (className.includes('article') || className.includes('content')) score += 40;
    else if (className.includes('post') || className.includes('entry')) score += 30;
    else if (className.includes('main') || className.includes('body')) score += 20;
    
    // 3. 根据子元素内容评分
    const textLength = element.textContent.length;
    score += Math.min(textLength / 100, 50); // 最多50分
    
    // 4. 根据子元素类型评分
    const pCount = element.querySelectorAll('p').length;
    const hCount = element.querySelectorAll('h1, h2, h3, h4').length;
    const imgCount = element.querySelectorAll('img').length;
    
    score += pCount * 2; // 每个段落2分
    score += hCount * 3; // 每个标题3分
    score += imgCount * 1; // 每个图片1分
    
    // 5. 扣分项
    if (className.includes('sidebar') || className.includes('nav')) score -= 100;
    if (className.includes('footer') || className.includes('header')) score -= 80;
    if (className.includes('ad') || className.includes('advert')) score -= 100;
    
    return score;
  }

  /**
   * 结构化解析内容
   * @param {string} html - 主要内容HTML
   * @returns {Array} - 结构化内容数组
   */
  structureParse(html) {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    
    const elements = [];
    
    // 遍历所有直接子元素
    for (let i = 0; i < tempDiv.children.length; i++) {
      const child = tempDiv.children[i];
      const elementType = this.getElementType(child);
      elements.push({
        type: elementType,
        content: child.outerHTML,
        original: child
      });
    }
    
    return elements;
  }

  /**
   * 获取元素类型
   * @param {HTMLElement} element - DOM元素
   * @returns {string} - 元素类型
   */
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

  /**
   * 应用排版优化
   * @param {Array} elements - 结构化内容数组
   * @returns {string} - 优化后的HTML
   */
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

  /**
   * 优化标题
   * @param {Object} element - 标题元素
   * @returns {string} - 优化后的标题HTML
   */
  optimizeHeading(element) {
    const tagName = element.original.tagName.toLowerCase();
    const text = element.original.textContent;
    
    return `<${tagName} style="
      font-size: ${this.config.fontSize[tagName]};
      font-weight: bold;
      line-height: ${this.config.lineHeight.heading};
      margin: ${this.config.margin.heading[tagName]};
      color: #2c3e50;
      text-align: center;
    ">${text}</${tagName}>`;
  }

  /**
   * 优化段落
   * @param {Object} element - 段落元素
   * @returns {string} - 优化后的段落HTML
   */
  optimizeParagraph(element) {
    const text = element.original.innerHTML;
    
    return `<p style="
      font-size: ${this.config.fontSize.base};
      line-height: ${this.config.lineHeight.paragraph};
      margin: ${this.config.margin.paragraph};
      color: #333;
      text-align: justify;
    ">${text}</p>`;
  }

  /**
   * 优化列表
   * @param {Object} element - 列表元素
   * @returns {string} - 优化后的列表HTML
   */
  optimizeList(element) {
    const tagName = element.original.tagName.toLowerCase();
    const items = element.original.querySelectorAll('li');
    let listHtml = `<${tagName} style="
      margin: ${this.config.margin.list};
      padding-left: 30px;
    ">`;
    
    items.forEach(item => {
      listHtml += `<li style="
        font-size: ${this.config.fontSize.base};
        line-height: ${this.config.lineHeight.list};
        margin-bottom: 8px;
        color: #333;
      ">${item.innerHTML}</li>`;
    });
    
    listHtml += `</${tagName}>`;
    return listHtml;
  }

  /**
   * 优化引用块
   * @param {Object} element - 引用块元素
   * @returns {string} - 优化后的引用块HTML
   */
  optimizeBlockquote(element) {
    const text = element.original.innerHTML;
    
    return `<blockquote style="
      margin: ${this.config.margin.blockquote};
      padding: 16px 20px;
      background-color: #f8f9fa;
      border-left: 4px solid #1e88e5;
      font-size: ${this.config.fontSize.base};
      line-height: ${this.config.lineHeight.paragraph};
      color: #6c757d;
      font-style: italic;
    ">${text}</blockquote>`;
  }

  /**
   * 优化代码块
   * @param {Object} element - 代码块元素
   * @returns {string} - 优化后的代码块HTML
   */
  optimizeCodeblock(element) {
    const text = element.original.textContent;
    const isInline = element.original.tagName.toLowerCase() === 'code' && 
                    element.original.parentElement.tagName.toLowerCase() !== 'pre';
    
    if (isInline) {
      return `<code style="
        font-size: ${this.config.fontSize.code};
        font-family: 'Consolas', 'Monaco', monospace;
        background-color: #f0f0f0;
        padding: 4px 8px;
        border-radius: 4px;
        color: #e74c3c;
      ">${text}</code>`;
    }
    
    return `<pre style="
      margin: ${this.config.margin.codeblock};
      padding: 16px;
      background-color: #2d3748;
      border-radius: 8px;
      overflow-x: auto;
    "><code style="
      font-size: ${this.config.fontSize.code};
      font-family: 'Consolas', 'Monaco', monospace;
      color: #e2e8f0;
      line-height: 1.6;
    ">${text}</code></pre>`;
  }

  /**
   * 优化图片
   * @param {Object} element - 图片元素
   * @returns {string} - 优化后的图片HTML
   */
  optimizeImage(element) {
    const src = element.original.src || element.original.getAttribute('data-src') || '';
    const alt = element.original.alt || '';
    
    if (!src) return '';
    
    return `<img src="${src}" alt="${alt}" style="
      max-width: 100%;
      height: auto;
      display: block;
      margin: 20px auto;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    ">`;
  }

  /**
   * 获取完整的优化CSS样式
   * @returns {string} - CSS样式字符串
   */
  getFullCss() {
    return `
      /* Readyou 基础样式重置 */
      * {
        box-sizing: border-box;
        margin: 0;
        padding: 0;
      }
      
      body {
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
        background-color: #f5f5f5;
        color: #333;
        line-height: 1.6;
        padding: 20px;
        font-size: ${this.config.fontSize.base};
      }
      
      /* 容器样式 */
      #readyou-container {
        max-width: 800px;
        margin: 0 auto;
        background-color: white;
        padding: 20px;
        border-radius: 8px;
        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      }
      
      /* 标题样式 */
      h1 {
        font-size: ${this.config.fontSize.h1};
        font-weight: bold;
        margin: ${this.config.margin.heading.h1};
        color: #222;
        line-height: ${this.config.lineHeight.heading};
        text-align: center;
      }
      
      h2 {
        font-size: ${this.config.fontSize.h2};
        font-weight: bold;
        margin: ${this.config.margin.heading.h2};
        color: #333;
        line-height: ${this.config.lineHeight.heading};
      }
      
      h3 {
        font-size: ${this.config.fontSize.h3};
        font-weight: bold;
        margin: ${this.config.margin.heading.h3};
        color: #444;
        line-height: ${this.config.lineHeight.heading};
      }
      
      /* 段落样式 */
      p {
        font-size: ${this.config.fontSize.base};
        margin: ${this.config.margin.paragraph};
        line-height: ${this.config.lineHeight.paragraph};
        color: #333;
        text-align: justify;
      }
      
      /* 列表样式 */
      ul, ol {
        margin: ${this.config.margin.list};
        padding-left: 30px;
      }
      
      li {
        font-size: ${this.config.fontSize.base};
        margin-bottom: 8px;
        line-height: ${this.config.lineHeight.list};
        color: #333;
      }
      
      /* 引用样式 */
      blockquote {
        margin: ${this.config.margin.blockquote};
        padding: 16px 20px;
        background-color: #f8f9fa;
        border-left: 4px solid #1e88e5;
        font-size: ${this.config.fontSize.base};
        line-height: ${this.config.lineHeight.paragraph};
        color: #6c757d;
        font-style: italic;
      }
      
      /* 代码块样式 */
      pre {
        margin: ${this.config.margin.codeblock};
        padding: 16px;
        background-color: #2d3748;
        border-radius: 8px;
        overflow-x: auto;
      }
      
      code {
        font-size: ${this.config.fontSize.code};
        font-family: 'Consolas', 'Monaco', monospace;
        background-color: #f0f0f0;
        padding: 4px 8px;
        border-radius: 4px;
        color: #e74c3c;
      }
      
      pre code {
        background-color: transparent;
        padding: 0;
        color: #e2e8f0;
        line-height: 1.6;
      }
      
      /* 图片样式 */
      img {
        max-width: 100%;
        height: auto;
        display: block;
        margin: 20px auto;
        border-radius: 8px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      }
      
      /* 广告隐藏 */
      .adsbygoogle, .ad-slot, [class*="ads"], [id*="ad"] {
        display: none !important;
        visibility: hidden !important;
        height: 0 !important;
        width: 0 !important;
      }
      
      /* 页脚样式 */
      footer {
        margin-top: 30px;
        padding-top: 20px;
        border-top: 1px solid #eee;
        font-size: 14px;
        color: #666;
        text-align: center;
      }
    `;
  }

  /**
   * 对整个网页应用Readyou优化
   */
  optimizeWebPage() {
    try {
      // 1. 注入完整CSS样式
      const style = document.createElement('style');
      style.textContent = this.getFullCss();
      document.head.appendChild(style);
      
      // 2. 提取并优化主要内容
      const mainContent = this.extractMainContent(document.body.innerHTML);
      
      // 3. 创建优化后的内容容器
      const optimizedContainer = document.createElement('div');
      optimizedContainer.id = 'readyou-container';
      
      // 4. 解析结构化内容
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = mainContent;
      const elements = [];
      
      for (let i = 0; i < tempDiv.children.length; i++) {
        const child = tempDiv.children[i];
        elements.push({
          type: this.getElementType(child),
          original: child,
          content: child.outerHTML
        });
      }
      
      // 5. 应用排版优化
      optimizedContainer.innerHTML = this.applyTypography(elements);
      
      // 6. 替换页面内容
      document.body.innerHTML = '';
      document.body.appendChild(optimizedContainer);
      
      console.log('Readyou优化完成');
      
    } catch (error) {
      console.error('Readyou优化失败:', error);
    }
  }
}

// 导出解析器
module.exports = ReadyouParser;