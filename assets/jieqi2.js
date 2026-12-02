// ========================================
// 二十四节气圆形信息图 - 核心逻辑
// ========================================

// 节气数据数组（与 jieqi24 对应）
const solarTermsData = [
    { name: "立春", phenomenon: "东风解冻", hou1: "东风解冻", hou2: "蛰虫始振", hou3: "鱼陟负冰" },
    { name: "雨水", phenomenon: "雨水降临", hou1: "獭祭鱼", hou2: "候雁北", hou3: "草木萌动" },
    { name: "惊蛰", phenomenon: "万物苏醒", hou1: "桃始华", hou2: "仓庚鸣", hou3: "鹰化为鸠" },
    { name: "春分", phenomenon: "春分时节", hou1: "玄鸟至", hou2: "雷乃发声", hou3: "始电" },
    { name: "清明", phenomenon: "天朗气清", hou1: "桐始华", hou2: "田鼠化为鴽", hou3: "虹始见" },
    { name: "谷雨", phenomenon: "谷雨时节", hou1: "萍始生", hou2: "鸣鸠拂其羽", hou3: "戴胜降于桑" },
    { name: "立夏", phenomenon: "夏季开始", hou1: "蝼蝈鸣", hou2: "蚯蚓出", hou3: "王瓜生" },
    { name: "小满", phenomenon: "谷物饱满", hou1: "苦菜秀", hou2: "靡草死", hou3: "麦秋至" },
    { name: "芒种", phenomenon: "芒种忙种", hou1: "螳螂生", hou2: "鵙始鸣", hou3: "反舌无声" },
    { name: "夏至", phenomenon: "夏至节气", hou1: "鹿角解", hou2: "蜩始鸣", hou3: "半夏生" },
    { name: "小暑", phenomenon: "小暑来临", hou1: "温风至", hou2: "蟋蟀居壁", hou3: "鹰始挚" },
    { name: "大暑", phenomenon: "大暑酷热", hou1: "腐草为萤", hou2: "土润溽暑", hou3: "大雨时行" },
    { name: "立秋", phenomenon: "秋季开始", hou1: "凉风至", hou2: "白露降", hou3: "寒蝉鸣" },
    { name: "处暑", phenomenon: "暑气消散", hou1: "鹰乃祭鸟", hou2: "天地始肃", hou3: "禾乃登" },
    { name: "白露", phenomenon: "白露凝霜", hou1: "鸿雁来", hou2: "玄鸟归", hou3: "群鸟养羞" },
    { name: "秋分", phenomenon: "秋分时节", hou1: "雷始收声", hou2: "蛰虫坯户", hou3: "水始涸" },
    { name: "寒露", phenomenon: "寒露降临", hou1: "鸿雁来宾", hou2: "雀入大水为蛤", hou3: "菊有黄华" },
    { name: "霜降", phenomenon: "霜降时节", hou1: "豺乃祭兽", hou2: "草木黄落", hou3: "蛰虫咸俯" },
    { name: "立冬", phenomenon: "冬季开始", hou1: "水始冰", hou2: "地始冻", hou3: "雉入大水为蜃" },
    { name: "小雪", phenomenon: "小雪飘飘", hou1: "虹藏不见", hou2: "天气上升地气下降", hou3: "闭塞而成冬" },
    { name: "大雪", phenomenon: "大雪纷飞", hou1: "鹖鴠不鸣", hou2: "虎始交", hou3: "荔挺出" },
    { name: "冬至", phenomenon: "冬至节气", hou1: "蚯蚓结", hou2: "麋角解", hou3: "水泉动" },
    { name: "小寒", phenomenon: "小寒寒冷", hou1: "雁北乡", hou2: "鹊始巢", hou3: "雉雊" },
    { name: "大寒", phenomenon: "大寒酷寒", hou1: "鸡乳", hou2: "征鸟厉疾", hou3: "水泽腹坚" }
];

// 节气数据（原有）
const solarTerms = [
    { name: "立春", phenomenon: "Spring begins\n春天开始", tradition: "时令播种，迎接新生命。" },
    { name: "雨水", phenomenon: "Rain starts falling\n雨水降临", tradition: "水润大地，适宜撒播种子。" },
    { name: "惊蛰", phenomenon: "Insects awaken\n万物苏醒", tradition: "雷声唤醒沉睡的生命。" },
    { name: "春分", phenomenon: "Spring Equinox\n春分时节", tradition: "白昼与黑夜长度相近，万象更新。" },
    { name: "清明", phenomenon: "Clear skies, bright days\n天朗气清", tradition: "祭扫墓地，缅怀先人。" },
    { name: "谷雨", phenomenon: "Grain Rain\n谷雨时节", tradition: "谷物滋养之雨，蔬菜种植的最佳时节。" },
    { name: "立夏", phenomenon: "Start of Summer\n夏季开始", tradition: "太阳能量显著增强，万物生长。" },
    { name: "小满", phenomenon: "Grain Fullness\n谷物饱满", tradition: "稻穗初现丰盈之态，夏熟作物籽粒开始饱满。" },
    { name: "芒种", phenomenon: "Glume Planting\n芒种忙种", tradition: "播种带芒的作物，收割早熟的农作。" },
    { name: "夏至", phenomenon: "Summer Solstice\n夏至节气", tradition: "一年中最长的一天，太阳能量达到顶峰。" },
    { name: "小暑", phenomenon: "Minor Heat\n小暑来临", tradition: "微热渐起，宜多进行降温活动。" },
    { name: "大暑", phenomenon: "Major Heat\n大暑酷热", tradition: "酷热难耐的盛夏高温期，常伴有暴雨。" },
    { name: "立秋", phenomenon: "Start of Autumn\n秋季开始", tradition: "酷暑退却，秋高气爽的季节来临。" },
    { name: "处暑", phenomenon: "End of Heat\n暑气消散", tradition: "热气消散之时，真正的秋凉尚未到来。" },
    { name: "白露", phenomenon: "White Dew\n白露凝霜", tradition: "清晨草叶上凝结出细微的白色露珠。" },
    { name: "秋分", phenomenon: "Autumn Equinox\n秋分时节", tradition: "秋季昼夜等长，气候转换的关键点。" },
    { name: "寒露", phenomenon: "Cold Dew\n寒露降临", tradition: "露水明显变冷，预示着冬季的临近。" },
    { name: "霜降", phenomenon: "Frost Descent\n霜降时节", tradition: "初霜开始在植物上覆盖，气温骤降。" },
    { name: "立冬", phenomenon: "Start of Winter\n冬季开始", tradition: "冬季的正式开启，进入寒冷季节活动期。" },
    { name: "小雪", phenomenon: "Minor Snow\n小雪飘飘", tradition: "轻微、温和的降雪开始出现。" },
    { name: "大雪", phenomenon: "Major Snow\n大雪纷飞", tradition: "大量且显著的积雪开始落下。" },
    { name: "冬至", phenomenon: "Winter Solstice\n冬至节气", tradition: "一年中最短的一天，标志着白昼变长的转折点。" },
    { name: "小寒", phenomenon: "Minor Cold\n小寒寒冷", tradition: "冬至后进入的极度严寒期。" },
    { name: "大寒", phenomenon: "Major Cold\n大寒酷寒", tradition: "全年中最冷的时期，深度的冰冻条件主导气候。" }
];

// 四季划分（按节气索引：0立春 … 23大寒）
function getSeasonOfTerm(termIndex) {
    if (termIndex <= 5) return 'spring';
    if (termIndex <= 11) return 'summer';
    if (termIndex <= 17) return 'autumn';
    return 'winter';
}

// 应用季节主题（CSS 变量随之切换）
function applySeasonTheme(termIndex) {
    const season = getSeasonOfTerm(termIndex);
    if (document.body.dataset.season !== season) {
        document.body.dataset.season = season;
    }
    readThemeColors();
}

// 从 CSS 变量中读取当前主题色，供 3D 场景使用
let themeColors = {
    accent: '#c08a2e',
    accentSoft: '#e9c97f'
};

function readThemeColors() {
    const cs = getComputedStyle(document.body);
    const pick = (name, fallback) => {
        const v = cs.getPropertyValue(name);
        return (v && v.trim()) ? v.trim() : fallback;
    };
    themeColors = {
        accent: pick('--accent', themeColors.accent),
        accentSoft: pick('--accent-soft', themeColors.accentSoft)
    };
}

// 获取当前节气在黄道上的进度（0~1）
function getOrbitProgress(currentInfo) {
    const total = currentInfo.termIndex + (currentInfo.hou * 5 + currentInfo.daysInHou) / 15;
    return Math.max(0, Math.min(1, total / 24));
}

// 获取当前节气和候的信息
function getCurrentJieqiAndHou() {
    var today = to_day() + " 08:00:00";
    var year = today.split('-')[0];
    var jieqi_list = jieqi_d(year);
    
    // 确保有正确的节气列表
    var keys = Object.keys(jieqi_list);
    if (keys.length === 0) {
        return { termIndex: 0, hou: 0, daysInHou: 0, jieqi_list: {}, year: year, termsStatus: [] };
    }
    
    // 检查是否需要使用去年的数据（针对年初的节气）
    var firstJieqiDate = new Date(jieqi_list[keys[0]]).getTime();
    var nowTime = new Date(today).getTime();
    
    if (firstJieqiDate > nowTime) {
        year = Number(year) - 1;
        jieqi_list = jieqi_d(year);
        keys = Object.keys(jieqi_list);
    }
    
    // 准备下一年的数据
    var nextYearJieqiList = jieqi_d(Number(year) + 1);
    var nextYearKeys = Object.keys(nextYearJieqiList);
    
    // 构建完整的节气日期数组（包含下一年的立春）
    var allJieqiDates = [];
    for (var i = 0; i < keys.length; i++) {
        allJieqiDates.push(new Date(jieqi_list[keys[i]]).getTime());
    }
    allJieqiDates.push(new Date(nextYearJieqiList[nextYearKeys[0]]).getTime());
    
    // 查找当前节气
    var currentTermIndex = -1;
    var termStartDate, termEndDate;
    var termsStatus = [];
    var termDates = [];
    
    for (var i = 0; i < keys.length; i++) {
        var jieqiDate = allJieqiDates[i];
        var nextJieqiDate = allJieqiDates[i + 1];
        termDates.push({
            start: jieqi_list[keys[i]],
            end: i === keys.length - 1 ? nextYearJieqiList[nextYearKeys[0]] : jieqi_list[keys[i + 1]]
        });
        
        // 判断节气状态
        if (nowTime >= nextJieqiDate) {
            termsStatus[i] = 'past';
        } else if (nowTime >= jieqiDate && nowTime < nextJieqiDate) {
            termsStatus[i] = 'current';
            currentTermIndex = i;
            termStartDate = jieqiDate;
            termEndDate = nextJieqiDate;
        } else {
            termsStatus[i] = 'future';
        }
    }
    
    // 如果没找到，默认第一个
    if (currentTermIndex === -1) {
        currentTermIndex = 0;
        termStartDate = allJieqiDates[0];
        termEndDate = allJieqiDates[1];
    }
    
    // 计算候（每候约5天）
    var daysPassed = (nowTime - termStartDate) / (1000 * 60 * 60 * 24);
    var hou = Math.floor(daysPassed / 5);
    if (hou < 0) hou = 0;
    if (hou > 2) hou = 2;
    
    var daysInHou = Math.floor(daysPassed - hou * 5);
    if (daysInHou < 0) daysInHou = 0;
    if (daysInHou > 4) daysInHou = 4;
    
    return {
        termIndex: currentTermIndex,
        hou: hou,
        daysInHou: daysInHou,
        jieqi_list: jieqi_list,
        year: year,
        keys: keys,
        termsStatus: termsStatus,
        allJieqiDates: allJieqiDates,
        termDates: termDates,
        today: today
    };
}

// 设置容器为正方形
function setContainerSquare() {
    const container = document.getElementById('app-container');
    
    let availableWidth, availableHeight;
    
    // 方法1：检测是否在 iframe 中
    const isInIframe = window.self !== window.top;
    
    if (isInIframe) {
        // 在 iframe 中，尝试获取父窗口传递的尺寸或使用 iframe 内部可用空间
        try {
            // 尝试访问父窗口的尺寸信息
            if (window.parent && window.parent.innerWidth > 0) {
                availableWidth = window.parent.innerWidth;
                availableHeight = window.parent.innerHeight;
            }
        } catch (e) {
            // 跨域限制，无法访问父窗口
        }
    }
    
    // 如果还没有获取到有效尺寸，继续尝试其他方法
    if (!availableWidth || availableWidth <= 0) {
        // 方法2：尝试获取 window 尺寸
        if (window.innerWidth > 0 && window.innerHeight > 0) {
            availableWidth = window.innerWidth;
            availableHeight = window.innerHeight;
        }
        // 方法3：尝试获取 documentElement 尺寸
        else if (document.documentElement && document.documentElement.clientWidth > 0) {
            availableWidth = document.documentElement.clientWidth;
            availableHeight = document.documentElement.clientHeight;
        }
        // 方法4：尝试获取 body 尺寸
        else if (document.body && document.body.clientWidth > 0) {
            availableWidth = document.body.clientWidth;
            availableHeight = document.body.clientHeight;
        }
        // 方法5：尝试获取父元素尺寸
        else {
            const parent = container.parentElement;
            availableWidth = parent ? parent.clientWidth || 320 : 320;
            availableHeight = parent ? parent.clientHeight || 320 : 320;
        }
    }
    
    // 减去边距，防止超出屏幕
    const padding = 20; // 留 20px 边距
    let size = Math.min(availableWidth - padding, availableHeight - padding);

    // iframe 场景（index.html → viewer.html 内嵌）：容器不能宽于 iframe 自身视口，
    // 否则会被 iframe 的 overflow:hidden 裁切。上面的 availableWidth 取自父窗口，
    // 与 iframe 实际宽度未必一致，这里再用 iframe 视口宽度收一次口。
    if (isInIframe) {
        const hostWidth = document.documentElement.clientWidth || window.innerWidth;
        if (hostWidth > 0) size = Math.min(size, hostWidth - padding);
    }
    const finalSize = Math.max(320, Math.min(800, size));

    container.style.width = `${finalSize}px`;
    container.style.height = `${finalSize}px`;

    // 关键：jieqi2.css 给 #app-container 设了 max-width/max-height = calc(100vw/100vh - 20px)。
    // 在 iframe 中，viewer.html 的 iframe.onload 会把 iframe 高度设为 body.scrollHeight，
    // 初始阶段 100vh 很小，max-height 会把正方形容器压成扁矩形（如 737×300），
    // 使 3D 相机 aspect ≠ 1、整个黄道仪被压扁 —— 这正是两种加载方式显示不同的原因。
    // 这里在 iframe 侧解除该限制，容器尺寸完全由 JS 计算的正方形决定。
    if (isInIframe) {
        container.style.maxWidth = 'none';
        container.style.maxHeight = 'none';
    }

    // 尺寸变化后重新计算布局度量
    invalidateLayoutMetrics();

    return { width: finalSize, height: finalSize };
}

// 通知父窗口设置正确的 iframe 高度
function notifyParentIframeSize() {
    // 直接打开页面时 body 应保持 100% 高度铺满视口；
    // 旧版无条件把 body 锁成「容器 + 20px」，在更高的窗口底部会露出一条异色带。
    if (window.self === window.top) return;
    const container = document.getElementById('app-container');
    if (!container) return;

    const size = container.offsetWidth || parseInt(container.style.width, 10) || 600;
    const n = typeof size === 'string' ? parseInt(size, 10) : size;
    // +20 对应 body 上下各 10px 的 padding（box-sizing: border-box），
    // 让 body.scrollHeight 稳定等于正方形容器所需高度。
    const frameH = n + 20;

    // 尝试通知父窗口（viewer.html 未监听该消息，保留作兼容，不影响同源直连方案）
    try {
        if (window.parent && window.parent.postMessage) {
            window.parent.postMessage({
                type: 'iframeResize',
                height: frameH,
                width: n
            }, '*');
        }
    } catch (e) {
        // 跨域限制
    }

    // 关键：viewer.html 的 iframe.onload 用 iframe.contentWindow.document.body.scrollHeight
    // 设置 iframe 高度，且只执行一次、也没有监听 postMessage。因此必须让
    // body/documentElement 的高度稳定，使 scrollHeight 直接等于目标高度。
    document.body.style.height = `${frameH}px`;
    document.documentElement.style.height = `${frameH}px`;

    // 同源 iframe 时再直接设置 iframe 元素高度作为双保险：
    // 若 onload 早于校正、或父页面改过高度，仍能保证 iframe 视口是正方形所需尺寸。
    try {
        if (window.frameElement) window.frameElement.style.height = `${frameH}px`;
    } catch (e) {
        // 跨域或 frameElement 不可访问
    }
}

// 延迟重试设置正方形（用于 iframe 延迟加载场景）
function setContainerSquareWithRetry(maxAttempts = 5, delay = 100) {
    let attempts = 0;
    
    function trySet() {
        const container = document.getElementById('app-container');
        if (!container) return;
        
        const size = setContainerSquare();
        
        // 通知父窗口尺寸
        notifyParentIframeSize();
        
        // 如果尺寸还是最小的 320px，尝试延迟重试
        if (size.width === 320 && attempts < maxAttempts) {
            attempts++;
            setTimeout(trySet, delay * Math.pow(2, attempts));
        }
    }
    
    trySet();
}

// 获取容器尺寸
function getContainerSize() {
    const container = document.getElementById('app-container');
    const rect = container.getBoundingClientRect();
    return { width: rect.width, height: rect.height };
}

// 布局度量缓存：统一计算枢纽 / 节点 / 黄道半径，保证互不重叠且不溢出容器
let layoutMetricsCache = null;

function invalidateLayoutMetrics() {
    layoutMetricsCache = null;
}

// 节点尺寸
function calcNodeSize(layoutType, width, R) {
    let base;
    if (layoutType === 'large') base = width >= 1440 ? 150 : 130;
    else if (layoutType === 'medium') base = 105;
    else base = 100;
    
    return Math.min(base, R * 0.36);
}

// 布局度量：3D 模式只需节点尺寸档位（2D 黄道几何与中心枢纽已移除）
function getLayoutMetrics() {
    if (layoutMetricsCache) return layoutMetricsCache;

    const containerSize = getContainerSize();
    const width = containerSize.width;
    const R = Math.min(width, containerSize.height) / 2;
    const layoutType = getLayoutType();
    const nodeSize = calcNodeSize(layoutType, width, R);

    layoutMetricsCache = { nodeSize: nodeSize };
    return layoutMetricsCache;
}

// 按容器短边判断尺寸档位
// 注意：黄道几何恒为正圆，此处仅决定节点与枢纽的大小档位，与形状无关
function getLayoutType() {
    const containerSize = getContainerSize();
    const shortSide = Math.min(containerSize.width, containerSize.height);
    
    if (shortSide >= 900) return 'large';   // 大屏
    if (shortSide >= 560) return 'medium';  // 中等屏
    return 'small';                         // 小屏
}

// 获取节点大小
function getNodeSize(layoutType) {
    return getLayoutMetrics().nodeSize;
}

// 动画循环

// 显示悬浮提示
function showTooltip(term, index, currentInfo, event) {
    let tooltip = document.getElementById('term-tooltip');
    if (!tooltip) {
        tooltip = document.createElement('div');
        tooltip.id = 'term-tooltip';
        tooltip.className = 'term-tooltip';
        document.body.appendChild(tooltip);
    }
    
    const status = currentInfo.termsStatus[index];
    const houxian = ["初候", "二候", "三候"];
    const houList = [term.hou1, term.hou2, term.hou3];
    const z_dic = { 1:"一", 2:"丁", 3:"上", 4:"止", 5:"正" };
    
    let houHtml = '';
    for (let i = 0; i < 3; i++) {
        let dotClass = 'future';
        let dotText = '〇';
        
        if (status === 'past') {
            dotClass = 'past';
            dotText = '正';
        } else if (status === 'current') {
            if (i < currentInfo.hou) {
                dotClass = 'past';
                dotText = '正';
            } else if (i === currentInfo.hou) {
                dotClass = 'active';
                dotText = z_dic[currentInfo.daysInHou + 1];
            }
        }
        
        houHtml += `
            <div class="tooltip-hou-item">
                <div class="tooltip-hou-dot ${dotClass}">${dotText}</div>
                <div><span class="label">${houxian[i]}</span>　${houList[i]}</div>
            </div>
        `;
    }
    
    let dateInfo = '';
    if (currentInfo.termDates && currentInfo.termDates[index]) {
        dateInfo = `<div class="tooltip-date">${currentInfo.termDates[index].start} 交节</div>`;
    }
    
    // 补充英文名称与习俗说明（来自 solarTerms）
    const extra = solarTerms[index] || {};
    const enName = extra.phenomenon ? extra.phenomenon.split('\n')[0] : '';
    const tradition = extra.tradition || '';
    
    tooltip.innerHTML = `
        <div class="tooltip-inner">
            <div class="tooltip-head">
                <div class="tooltip-term-name">${term.name}</div>
                ${enName ? `<div class="tooltip-term-en">${enName}</div>` : ''}
            </div>
            <div class="tooltip-hou-section">
                <div class="tooltip-hou-title">物候 · 三候</div>
                ${houHtml}
            </div>
            ${tradition ? `<div class="tooltip-tradition">${tradition}</div>` : ''}
            ${dateInfo}
        </div>
    `;
    
    moveTooltip(event);
    
    requestAnimationFrame(() => {
        tooltip.classList.add('show');
    });
}

// 检测是否为移动设备
function isMobileDevice() {
    return window.innerWidth <= 768;
}

// 移动悬浮提示
function moveTooltip(event) {
    const tooltip = document.getElementById('term-tooltip');
    if (!tooltip) return;
    
    let x, y;
    
    if (isMobileDevice()) {
        // 移动设备优化：将提示框放在屏幕中央
        x = window.innerWidth / 2;
        y = window.innerHeight / 2;
        
        tooltip.style.left = '50%';
        tooltip.style.top = '50%';
        tooltip.style.transform = 'translate(-50%, -50%)';
    } else {
        // 桌面设备：跟随鼠标
        x = event.clientX + 15;
        y = event.clientY + 15;
        
        // 确保提示框不超出屏幕
        const tooltipRect = tooltip.getBoundingClientRect();
        let finalX = x;
        let finalY = y;
        
        if (x + tooltipRect.width > window.innerWidth) {
            finalX = event.clientX - tooltipRect.width - 15;
        }
        if (y + tooltipRect.height > window.innerHeight) {
            finalY = event.clientY - tooltipRect.height - 15;
        }
        
        tooltip.style.left = `${finalX}px`;
        tooltip.style.top = `${finalY}px`;
        tooltip.style.transform = 'translate(0, 0)';
    }
}

// 隐藏悬浮提示
function hideTooltip() {
    const tooltip = document.getElementById('term-tooltip');
    if (tooltip) {
        tooltip.classList.remove('show');
    }
}

// 防抖函数
function debounce(func, wait = 250) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// 窗口大小改变时同步 3D 场景尺寸（带防抖）
function handleResize() {
    if (typeof window.jieqi3dResize === 'function') window.jieqi3dResize();
    notifyParentIframeSize();
}

// 添加带防抖的 resize 事件监听
window.addEventListener('resize', debounce(handleResize, 300));
