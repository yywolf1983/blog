// ========================================
// 二十四节气 - Three.js 3D 黄道仪
// 复用 jieqi2.js 的数据层（节气计算 / 主题色 / tooltip）
// 仅替换渲染层：24 节气沿倾斜黄道环排布，可拖拽旋转、滚轮缩放
// ========================================


(function () {
    'use strict';

    const S = {
        container: null,
        width: 0,
        height: 0,
        scene: null,
        camera: null,
        renderer: null,
        labelRenderer: null,
        controls: null,
        ring: null,
        ringGlow: null,
        innerRing: null,
        ticks: null,
        seasonArcs: [],
        equatorRing: null,
        sunRay: null,
        sun: null,
        sunGlow: null,
        stars: null,
        labels: [],
        currentInfo: null,
        lastAccent: '',
        lastSoft: '',
        glowBase: 0.8,
        raf: 0
    };

    const RADIUS = 4.5;          // 黄道环半径（整体放大，给 24 个节点留出间距）
    const DIAL_R = 2.05;         // 日晷盘半径：与黄道环保持 0.46 : 1 的固定尺度比
    const NODE_WORLD_D = 1.15;   // 节气节点的世界直径上限（屏幕尺寸另由相邻间距收口）

    // 四季固定色（柔化，与主题保持一致）
    const SEASON_COLORS = [0x6dab8b, 0xd17a5a, 0xc9a160, 0x6d8cb3];
    const OBLIQUITY = 23.44 * Math.PI / 180; // 黄赤交角

    // ---------- 节气形状 ----------
    // 24 节气各异：春季花瓣(3~8瓣)、夏季焰角(4~9角)、秋季收敛(8~3角)、冬季冰晶(六角内凹递变)
    // 参数组合保证 24 个形状互不相同，并带有季节语义
    function termShape(index) {
        const season = Math.floor(index / 6);
        const k = index % 6;
        let petals, inner, rot;
        if (season === 0) { petals = 3 + k; inner = 0.60; rot = k * 6; }
        else if (season === 1) { petals = 4 + k; inner = 0.42; rot = k * 8; }
        else if (season === 2) { petals = 8 - k; inner = 0.70; rot = k * 10; }
        else { petals = 6; inner = 0.28 + k * 0.06; rot = k * 5; }

        const points = [];
        const n = petals * 2;
        for (let i = 0; i < n; i++) {
            const r = i % 2 === 0 ? 1 : inner;
            const a = i / n * Math.PI * 2 + rot * Math.PI / 180 - Math.PI / 2;
            points.push(`${(50 + 50 * r * Math.cos(a)).toFixed(2)}% ${(50 + 50 * r * Math.sin(a)).toFixed(2)}%`);
        }
        return `polygon(${points.join(',')})`;
    }

    // ---------- 场景搭建 ----------

    function buildScene() {
        S.scene = new THREE.Scene();

        // 初始视角带明显竖向俯仰角（约 43°，非近正俯视）：
        // 节气环呈扁椭圆、有纵深立体感；同时与中心日晷保持足够屏幕间隙。
        S.camera = new THREE.PerspectiveCamera(42, S.width / S.height, 0.1, 100);
        S.camera.position.set(0, 10, 9);
        S.camera.lookAt(0, 0, 0);

        S.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
        S.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        S.renderer.setSize(S.width, S.height);
        S.renderer.setClearColor(0x000000, 0);
        S.renderer.shadowMap.enabled = true;
        S.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        // 兼容旧版 three.js
        if (THREE.SRGBColorSpace && S.renderer.outputColorSpace !== undefined) {
            S.renderer.outputColorSpace = THREE.SRGBColorSpace;
        } else if (THREE.sRGBEncoding && S.renderer.outputEncoding !== undefined) {
            S.renderer.outputEncoding = THREE.sRGBEncoding;
        }
        S.renderer.domElement.id = 'three-canvas';
        S.container.appendChild(S.renderer.domElement);

        // 柔和的环境光 + 方向光（给日晷投阴影）
        const ambient = new THREE.AmbientLight(0xffffff, 0.55);
        S.scene.add(ambient);
        const dir = new THREE.DirectionalLight(0xfff5e0, 0.9);
        dir.position.set(4, 8, 3);
        dir.castShadow = true;
        dir.shadow.mapSize.set(1024, 1024);
        dir.shadow.camera.near = 0.1;
        dir.shadow.camera.far = 30;
        dir.shadow.camera.left = -5;
        dir.shadow.camera.right = 5;
        dir.shadow.camera.top = 5;
        dir.shadow.camera.bottom = -5;
        dir.shadow.bias = -0.001;
        S.scene.add(dir);
        S.dirLight = dir;

        S.labelRenderer = new THREE.CSS2DRenderer();
        S.labelRenderer.setSize(S.width, S.height);
        S.labelRenderer.domElement.className = 'css2d-layer';
        S.container.appendChild(S.labelRenderer.domElement);

        S.controls = new THREE.OrbitControls(S.camera, S.renderer.domElement);
        S.controls.enableDamping = true;
        S.controls.dampingFactor = 0.06;
        S.controls.enablePan = false;
        S.controls.minDistance = 6.5;
        S.controls.maxDistance = 18;
        S.controls.minPolarAngle = 0.18;
        S.controls.maxPolarAngle = 1.15;
        S.controls.autoRotate = false;      // 取消缓慢自动旋转
        S.controls.autoRotateSpeed = 0;
        S.controls.target.set(0, 0, 0);
        S.controls.update();
    }

    // 生成一段位于 XZ 平面的黄道弧带
    function makeArcMesh(fromA, toA, tube, color, opacity) {
        const pts = [];
        const steps = 48;
        for (let i = 0; i <= steps; i++) {
            const a = fromA + (toA - fromA) * i / steps;
            pts.push(new THREE.Vector3(Math.cos(a) * RADIUS, 0, Math.sin(a) * RADIUS));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        return new THREE.Mesh(
            new THREE.TubeGeometry(curve, steps, tube, 6, false),
            new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
        );
    }

    function buildOrbit() {
        const accent = new THREE.Color(themeColors.accent);

        // 黄道带：春青 / 夏朱 / 秋金 / 冬靛，四段对应四个季节各 6 个节气
        for (let s = 0; s < 4; s++) {
            const from = -Math.PI / 2 + s * Math.PI / 2 + 0.008;
            const to = -Math.PI / 2 + (s + 1) * Math.PI / 2 - 0.008;
            const arc = makeArcMesh(from, to, 0.026, SEASON_COLORS[s], 0.86);
            S.scene.add(arc);
            S.seasonArcs.push(arc);
        }

        // 主题色柔光外环：收成细线，让放大的节气节点成为视觉主体
        S.ringGlow = new THREE.Mesh(
            new THREE.TorusGeometry(RADIUS, 0.045, 8, 192),
            new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.075, depthWrite: false })
        );
        S.ringGlow.rotation.x = -Math.PI / 2;
        S.scene.add(S.ringGlow);

        // 赤道参考环：相对黄道倾斜 23.44°，虚线表达黄赤交角
        const eqPts = [];
        for (let i = 0; i <= 160; i++) {
            const a = i / 160 * Math.PI * 2;
            eqPts.push(new THREE.Vector3(Math.cos(a) * RADIUS * 0.78, 0, Math.sin(a) * RADIUS * 0.78));
        }
        S.equatorRing = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(eqPts),
            new THREE.LineDashedMaterial({ color: accent, transparent: true, opacity: 0.30, dashSize: 0.12, gapSize: 0.08, depthWrite: false })
        );
        S.equatorRing.computeLineDistances();
        S.equatorRing.rotation.x = OBLIQUITY;
        S.scene.add(S.equatorRing);

        // 24 道刻度（四立更长）
        const pts = [];
        for (let i = 0; i < 24; i++) {
            const a = i / 24 * Math.PI * 2 - Math.PI / 2;
            const len = i % 6 === 0 ? 0.26 : 0.12;
            pts.push(new THREE.Vector3(Math.cos(a) * (RADIUS + 0.04), 0, Math.sin(a) * (RADIUS + 0.04)));
            pts.push(new THREE.Vector3(Math.cos(a) * (RADIUS + len), 0, Math.sin(a) * (RADIUS + len)));
        }
        S.ticks = new THREE.LineSegments(
            new THREE.BufferGeometry().setFromPoints(pts),
            new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.5 })
        );
        S.scene.add(S.ticks);
    }

    function buildSun() {
        S.sun = new THREE.Mesh(
            new THREE.SphereGeometry(0.14, 24, 24),
            new THREE.MeshBasicMaterial({ color: 0xffd9a0 })
        );
        S.scene.add(S.sun);

        // 光晕贴图
        const c = document.createElement('canvas');
        c.width = c.height = 128;
        const ctx = c.getContext('2d');
        const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
        g.addColorStop(0, 'rgba(255,238,190,0.95)');
        g.addColorStop(0.25, 'rgba(255,205,120,0.5)');
        g.addColorStop(1, 'rgba(255,190,90,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 128);

        S.sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({
            map: new THREE.CanvasTexture(c),
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        }));
        S.sunGlow.scale.set(1.25, 1.25, 1);
        S.sun.add(S.sunGlow);

        // 日地径向线：从日晷盘外侧指向太阳。太阳置于黄道带内缘（半径 0.90R），
        // 避免被外圈的节气节点完全遮住；起点不落在盘心，避免细线斜穿盘面干扰读数
        S.sunRay = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(DIAL_R + 0.35, 0.06, 0),
                new THREE.Vector3(RADIUS * 0.90, 0.06, 0)
            ]),
            new THREE.LineBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.18, depthWrite: false })
        );
        S.scene.add(S.sunRay);
    }

    // ---------- 3D 日晷（WebGL 实体模型，真正投阴影） ----------

    function buildSundial() {
        console.log('[jieqi3d] buildSundial start');

        // ===== 参数 =====
        const Y_LIFT = 0.28;     // 整体抬升（远离黄道环 y=0）
        const DISC_R = DIAL_R;   // 盘半径：与黄道环保持 0.47 : 1 的固定尺度比
        const DISC_T = 0.09;     // 盘厚度
        const TILT  = 0.95;      // 盘面倾角 ≈54°，正对相机且保留立体感
        const B_R   = 0.14;      // 基座半径
        const B_H   = 0.07;      // 基座高
        // 晷针 = 相对日晷盘面垂直的立柱（沿 flatGroup 局部 +Y，即盘面法线），随盘面整体倾斜；
        // 姿态恒定、不倒、不旋转。晷影 = 立柱投到盘面上的影子：同款圆柱、同粗，从柱脚沿当前时辰方向延伸
        const PILLAR_H = 1.02;             // 立柱高
        const SHADOW_L = DISC_R * 0.70;    // 影长：落在刻度圈内（约 0.70R）
        const NEEDLE_R = 0.040;            // 立柱 / 晷影半径
        const DISC_TOP = DISC_T / 2;
        S.dialGeom = { DISC_R: DISC_R, SHADOW_L: SHADOW_L, DISC_TOP: DISC_TOP, NEEDLE_R: NEEDLE_R };

        // ===== 1. 创建盘面装配体 =====
        // CylinderGeometry 顶面本就朝 +Y（水平盘面），无需再旋转 PI/2（那会立起来正对相机）
        const flatGroup = new THREE.Group();
        flatGroup.rotation.x = 0;   // 盘面水平，顶面朝 +Y
        flatGroup.position.y = Y_LIFT;
        S.scene.add(flatGroup);
        S.flatGroup = flatGroup;

        // 盘体：只负责厚度与侧壁，不再承载纹理
        const disc = new THREE.Mesh(
            new THREE.CylinderGeometry(DISC_R, DISC_R, DISC_T, 64),
            new THREE.MeshStandardMaterial({ color: 0xd8bd8e, roughness: 0.68, metalness: 0.08 })
        );
        disc.castShadow = false; disc.receiveShadow = false;
        flatGroup.add(disc);

        // 盘面贴片：CircleGeometry 的 UV 与 3D 盘面方位一一对应（无 CylinderGeometry 顶面 90° 旋转）。
        // 时辰字、区域阴影、小时刻度全部画进这张动态纹理 → 紧贴盘面、随盘面一起倾斜，不再是悬浮标签。
        const dialTexture = makeSundialTexture();
        const dialFace = new THREE.Mesh(
            new THREE.CircleGeometry(DISC_R * 0.998, 96),
            new THREE.MeshStandardMaterial({
                map: dialTexture,
                emissive: 0xffffff, emissiveMap: dialTexture, emissiveIntensity: 0.10,
                roughness: 0.72, metalness: 0.02, side: THREE.DoubleSide
            })
        );
        dialFace.rotation.x = -Math.PI / 2;
        dialFace.position.y = DISC_TOP + 0.002;
        dialFace.castShadow = false; dialFace.receiveShadow = false;
        flatGroup.add(dialFace);
        S.dialFace = dialFace;

        // 金属环箍：TorusGeometry 默认在 XY 平面，需绕 X 转 -90° 才水平贴合盘边
        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(DISC_R, 0.025, 16, 96),
            new THREE.MeshStandardMaterial({ color: 0xc9a160, roughness: 0.4, metalness: 0.8 })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.castShadow = false; ring.receiveShadow = false;
        flatGroup.add(ring);

        // ===== 2. 相对盘面垂直的立柱（静止不变）+ 晷影装配体（随当前时辰转向）=====
        // 盘面局部坐标：-Z 为屏幕上方（午），+X 为右（酉）。
        // 晷影装配体绕 +Y 旋转 -φ，把局部 -Z 基准方向转到当前时辰方位。

        // --- 基座：贴盘面，静止 ---
        const basePlate = new THREE.Mesh(
            new THREE.CylinderGeometry(B_R * 1.3, B_R * 1.3, 0.015, 32),
            new THREE.MeshStandardMaterial({ color: 0x9a8a5c, roughness: 0.45, metalness: 0.75 })
        );
        basePlate.position.y = DISC_TOP + 0.008;
        flatGroup.add(basePlate);

        const baseCyl = new THREE.Mesh(
            new THREE.CylinderGeometry(B_R, B_R * 0.85, B_H, 24),
            new THREE.MeshStandardMaterial({ color: 0x8a7650, roughness: 0.45, metalness: 0.7 })
        );
        baseCyl.position.y = DISC_TOP + B_H / 2 + 0.015;
        flatGroup.add(baseCyl);

        // --- 立柱组：沿盘面法线（flatGroup 局部 +Y）垂直插在晷面上 ---
        // 不做 -TILT 补偿："立起来"以日晷盘面为基准，立柱随盘面一起倾斜，
        // 在盘面自身坐标系里始终垂直于晷面；整组不参与任何旋转，姿态恒定不变。
        const pillarGroup = new THREE.Group();
        pillarGroup.position.set(0, DISC_TOP + B_H + 0.015, 0);
        flatGroup.add(pillarGroup);

        const pillar = new THREE.Mesh(
            new THREE.CylinderGeometry(NEEDLE_R * 0.72, NEEDLE_R, PILLAR_H, 20),
            new THREE.MeshStandardMaterial({ color: 0xd8c69c, roughness: 0.42, metalness: 0.55 })
        );
        pillar.position.y = PILLAR_H / 2;
        pillarGroup.add(pillar);

        const cap = new THREE.Mesh(
            new THREE.SphereGeometry(NEEDLE_R * 1.5, 20, 20),
            new THREE.MeshStandardMaterial({
                color: 0xe8d6a0, roughness: 0.25, metalness: 0.95,
                emissive: 0x2a1f0c, emissiveIntensity: 0.5
            })
        );
        cap.position.y = PILLAR_H + NEEDLE_R * 0.7;
        pillarGroup.add(cap);

        // --- 晷影装配体：只有影子随当前时辰转向，立柱完全不动 ---
        const shadowGroup = new THREE.Group();
        flatGroup.add(shadowGroup);
        S.shadowPivot = shadowGroup;   // updateSundial 只旋转影子，不碰立柱

        // 影子：与立柱同款圆柱（同粗），躺平贴盘面，从柱脚沿 -Z 延伸
        const shadowMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(NEEDLE_R * 0.72, NEEDLE_R, SHADOW_L, 16),
            new THREE.MeshBasicMaterial({ color: 0x4a341e, transparent: true, opacity: 0.46, depthWrite: false })
        );
        shadowMesh.rotation.x = -Math.PI / 2;        // +Y 轴转到 -Z，沿影向躺平
        shadowMesh.position.set(0, DISC_TOP + 0.012, -SHADOW_L / 2);
        shadowGroup.add(shadowMesh);

        // 影端朱砂点：柱顶在盘面上的投影点
        const shadowTip = new THREE.Mesh(
            new THREE.SphereGeometry(NEEDLE_R * 1.3, 16, 16),
            new THREE.MeshBasicMaterial({ color: 0xb24e2a })
        );
        shadowTip.position.set(0, DISC_TOP + 0.012, -SHADOW_L);
        shadowGroup.add(shadowTip);

        // ===== 3. 最后对整个 flatGroup 加 TILT（让盘面倾斜朝相机）=====
        flatGroup.rotation.x += TILT;
        S.sundial = flatGroup;

        // ===== 4. 黄道带下沉，24 节气节点位于黄道之上（不被弧带压住）=====
        if (S.ringGlow) S.ringGlow.position.y = -0.22;
        if (S.seasonArcs) S.seasonArcs.forEach(a => a.position.y = -0.22);
        if (S.ticks) S.ticks.position.y = -0.18;
        if (S.equatorRing) S.equatorRing.position.y = -0.18;

        console.log('[jieqi3d] sundial built ✓');
    }

    // 日晷盘面纹理：Canvas 画十二时辰 + 刻度 + 同心圆
    // ---------- 动态日晷盘面：时辰准确 + 清晰可读 ----------

    // 盘面时辰顺序：午在上(南)、子在下(北)，顺时针
    const FACE_SHICHEN = ['午', '未', '申', '酉', '戌', '亥', '子', '丑', '寅', '卯', '辰', '巳'];
    function getShichenIndex(hours) {
        if (hours >= 23 || hours < 1) return 0;              // 子时 23:00-01:00
        return Math.floor((hours + 1) / 2);                   // 丑 1-3、寅 3-5 …
    }

    // ===== 统一 3D 盘面角度 =====
    // 局部坐标：-Z = 屏幕上方(午)，+X = 右(酉)，+Z = 下(子)，-X = 左(卯)。
    // φ 从 -Z 起顺时针递增；时辰角 i=0 为午，每时辰 30°。
    function dialAngleOfShichen(i) { return i * Math.PI / 6; }

    // ===== 刻度体系：24 格 × 15°，一格 = 1 小时 =====
    // 格 k 的边界为 k*15° 与 (k+1)*15°，中心为 (k+0.5)*15°。
    // 午正 12:00 位于 φ=0，时间顺时针递增，故格 k 对应小时 (12+k)%24。
    // 偶数 k = 时辰正中（12:00 等整点），奇数 k = 时辰交界（11:00、13:00 等）。
    const HOUR_STEP = Math.PI / 12;
    const HOUR_CELLS = 24;
    function cellCenter(k) { return (k + 0.5) * HOUR_STEP; }
    function cellHour(k) { return (12 + k) % 24; }

    // 当前时刻的唯一状态源：时辰、当前小时格、晷影角
    function dialState(h) {
        const si = getShichenIndex(h);                    // 0=子 … 11=亥
        const ti = (si + 6) % 12;                        // FACE_SHICHEN（午起）下标
        const startH = si === 0 ? 23 : si * 2 - 1;       // 时辰起始：子 23、丑 1 … 亥 21
        let mins = ((h - startH + 24) % 24) * 60;
        if (mins >= 120) mins = 0;
        const hourIdx = Math.min(1, Math.max(0, Math.floor(mins / 60))); // 时辰内第 0 / 1 小时
        // 时辰 ti 覆盖格 (2ti-1) 与 (2ti)；前半为 hourIdx=0
        const cell = ((ti * 2 - 1 + hourIdx) % HOUR_CELLS + HOUR_CELLS) % HOUR_CELLS;
        return {
            si: si, ti: ti, hourIdx: hourIdx, mins: mins, startH: startH,
            cell: cell,
            phiCenter: dialAngleOfShichen(ti),
            pointerPhi: cellCenter(cell)
        };
    }

    // φ=0 对应 3D 盘面 -Z（午/屏幕上方）；CircleGeometry 贴面后 canvas 与 3D 方位一一对应
    function faceCanvasAngle(phi) { return phi - Math.PI / 2; }

    function drawSundialFace(hours) {
        const c = S.dialCanvas;
        if (!c) return;
        const ctx = c.getContext('2d');
        const SIZE = c.width, cx = SIZE / 2, cy = SIZE / 2;
        const R = SIZE * 0.48;
        const now = new Date();
        const h = (typeof hours === 'number') ? hours
            : now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
        const st = dialState(h);
        S.dialState = st;

        const ca = faceCanvasAngle;
        const pt = (phi, r) => [cx + Math.cos(ca(phi)) * r, cy + Math.sin(ca(phi)) * r];
        const half = Math.PI / 12;      // 时辰扇区半宽 15°
        const pie = (phi0, phi1, r) => {
            ctx.beginPath(); ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, r, ca(phi0), ca(phi1)); ctx.closePath();
        };

        ctx.clearRect(0, 0, SIZE, SIZE);
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();

        // 米黄盘底
        const bg = ctx.createRadialGradient(cx, cy - 40, 10, cx, cy, R);
        bg.addColorStop(0, '#fbf3df');
        bg.addColorStop(0.55, '#f2e4c6');
        bg.addColorStop(1, '#dcc49a');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, SIZE, SIZE);

        const hl = ctx.createRadialGradient(cx - 80, cy - 130, 5, cx, cy, R * 0.9);
        hl.addColorStop(0, 'rgba(255,255,255,0.13)');
        hl.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = hl; ctx.fillRect(0, 0, SIZE, SIZE);

        // ===== 24 个小时格：交替底色，一格 = 1 小时 = 15° =====
        for (let k = 0; k < HOUR_CELLS; k++) {
            ctx.fillStyle = (k % 2 === 0)
                ? 'rgba(146,108,60,0.032)'
                : 'rgba(255,255,255,0.045)';
            pie(k * HOUR_STEP, (k + 1) * HOUR_STEP, R * 0.965);
            ctx.fill();
        }

        // ===== 当前时辰：整块 30° 区域阴影 =====
        const sector = ctx.createRadialGradient(cx, cy, R * 0.03, cx, cy, R * 0.965);
        sector.addColorStop(0, 'rgba(150,96,52,0.04)');
        sector.addColorStop(0.55, 'rgba(150,96,52,0.15)');
        sector.addColorStop(1, 'rgba(112,60,28,0.30)');
        ctx.fillStyle = sector;
        pie(st.phiCenter - half, st.phiCenter + half, R * 0.965);
        ctx.fill();

        // ===== 当前小时格：15° 朱砂高亮，两条边界正好压在小时刻度线上 =====
        const hGrad = ctx.createRadialGradient(cx, cy, R * 0.08, cx, cy, R * 0.965);
        hGrad.addColorStop(0, 'rgba(178,78,42,0.05)');
        hGrad.addColorStop(1, 'rgba(178,78,42,0.30)');
        ctx.fillStyle = hGrad;
        pie(st.cell * HOUR_STEP, (st.cell + 1) * HOUR_STEP, R * 0.965);
        ctx.fill();

        // 时辰分界朱线
        ctx.strokeStyle = 'rgba(122,64,28,0.50)'; ctx.lineWidth = 3;
        [st.phiCenter - half, st.phiCenter + half].forEach((phi) => {
            const [x, y] = pt(phi, R * 0.965);
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
        });

        // 同心刻痕
        ctx.strokeStyle = 'rgba(140,105,60,0.18)'; ctx.lineWidth = 1.5;
        [0.28, 0.44, 0.70, 0.86].forEach((k) => {
            ctx.beginPath(); ctx.arc(cx, cy, R * k, 0, Math.PI * 2); ctx.stroke();
        });

        // ===== 24 条小时刻度：全部落在格边界 k*15°，不再偏移 7.5° =====
        // 偶数 k = 时辰正中（12:00 等整点）；k%6==0 为子午卯酉四正，刻度最长；
        // 奇数 k = 时辰交界（11:00 / 13:00 等），刻度最短。
        for (let k = 0; k < HOUR_CELLS; k++) {
            const phi = k * HOUR_STEP;
            const isCardinal = (k % 6 === 0);
            const isCenter = (k % 2 === 0);
            const isCurEdge = (k === st.cell || k === (st.cell + 1) % HOUR_CELLS);
            const r1 = isCardinal ? R * 0.42 : isCenter ? R * 0.52 : R * 0.60;
            const [x1, y1] = pt(phi, r1);
            const [x2, y2] = pt(phi, R * 0.72);
            ctx.strokeStyle = isCurEdge ? '#a83c1e'
                : isCardinal ? 'rgba(92,62,30,0.70)'
                : isCenter ? 'rgba(92,62,30,0.48)' : 'rgba(92,62,30,0.30)';
            ctx.lineWidth = isCurEdge ? 6 : isCardinal ? 4 : isCenter ? 2.8 : 2;
            ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        }

        // ===== 每格中心标小时数 00–23：一格一小时，读数不再靠猜 =====
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        for (let k = 0; k < HOUR_CELLS; k++) {
            const [x, y] = pt(cellCenter(k), R * 0.925);
            const isCur = (k === st.cell);
            const label = String(cellHour(k)).padStart(2, '0');
            ctx.font = `${isCur ? 700 : 600} ${isCur ? 58 : 50}px "STKaiti", "KaiTi", "SimSun", serif`;
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = 'rgba(255,250,235,0.55)';
            ctx.strokeText(label, x, y);
            ctx.fillStyle = isCur ? '#a83c1e' : 'rgba(74,46,22,0.88)';
            ctx.fillText(label, x, y);
        }

        // 十二时辰字：画进纹理 = 紧贴盘面；浓墨 + 浅描边保证与底色差异
        const rText = R * 0.775;
        FACE_SHICHEN.forEach((char, i) => {
            const [x, y] = pt(dialAngleOfShichen(i), rText);
            const isCur = i === st.ti;
            const shi = (i + 6) % 12;
            const isPast = st.si > 0 && shi < st.si;
            if (isCur) {
                // 当前时辰：淡米底 + 朱砂细描边，不用深色实底反白字
                ctx.fillStyle = 'rgba(255,247,229,0.92)';
                ctx.beginPath(); ctx.arc(x, y, R * 0.088, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = 'rgba(168,60,30,0.72)'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(x, y, R * 0.088, 0, Math.PI * 2); ctx.stroke();
            }
            // 当前时辰用常规字重、朱砂色；其余时辰保持浓墨加粗
            ctx.font = `${isCur ? 400 : 700} ${isCur ? 92 : 86}px "STKaiti", "KaiTi", "SimSun", serif`;
            ctx.lineWidth = 9;
            ctx.strokeStyle = 'rgba(255,250,235,0.96)';
            ctx.strokeText(char, x, y);
            ctx.fillStyle = isCur ? '#a83c1e' : isPast ? '#6b5238' : '#201303';
            ctx.fillText(char, x, y);
        });

        // 盘心：晷针基座
        const hubG = ctx.createRadialGradient(cx - 6, cy - 8, 2, cx, cy, R * 0.10);
        hubG.addColorStop(0, 'rgba(255,250,235,0.95)');
        hubG.addColorStop(1, 'rgba(146,116,72,0.55)');
        ctx.fillStyle = hubG;
        ctx.beginPath(); ctx.arc(cx, cy, R * 0.10, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(92,62,30,0.55)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(cx, cy, R * 0.10, 0, Math.PI * 2); ctx.stroke();

        ctx.restore();

        // 外圈金属描边
        ctx.strokeStyle = 'rgba(92,62,30,0.62)'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(cx, cy, R - 3, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(cx, cy, R - 8, 0, Math.PI * 2); ctx.stroke();
    }

    function makeSundialTexture() {
        const c = document.createElement('canvas');
        c.width = c.height = 1024;
        S.dialCanvas = c;

        const tex = new THREE.CanvasTexture(c);
        if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
        else if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
        tex.anisotropy = 8;
        S.dialTexture = tex;

        drawSundialFace();   // 首帧绘制；之后由 updateSundial 每分钟刷新
        return tex;
    }

    // 十二时辰字已并入 drawSundialFace() 的盘面纹理，紧贴晷面；不再使用 CSS2D 悬浮标签。

    function buildStars() {
        const arr = [];
        for (let i = 0; i < 180; i++) {
            const r = 7 + Math.random() * 4;
            const th = Math.random() * Math.PI * 2;
            const ph = Math.acos(2 * Math.random() - 1);
            arr.push(
                r * Math.sin(ph) * Math.cos(th),
                Math.abs(r * Math.cos(ph)) * 0.5 + 0.5,
                r * Math.sin(ph) * Math.sin(th)
            );
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
        S.stars = new THREE.Points(geo, new THREE.PointsMaterial({
            color: new THREE.Color(themeColors.accentSoft),
            size: 0.035,
            transparent: true,
            opacity: 0.38,
            depthWrite: false
        }));
        S.scene.add(S.stars);
    }

    // ---------- 节气标签 ----------

    function buildLabels() {
        const currentInfo = S.currentInfo;
        const z_dic = { 1: '一', 2: '丁', 3: '上', 4: '止', 5: '正' };
        const nodeSize = Math.round(getNodeSize(getLayoutType()) * 0.86);

        solarTermsData.forEach((term, index) => {
            const wrap = document.createElement('div');
            wrap.className = 'jieqi3d-label';

            const node = document.createElement('div');
            node.className = 'node';
            node.dataset.index = index;

            const status = currentInfo.termsStatus[index];
            if (status === 'current') node.classList.add('current-term');
            else if (status === 'past') node.classList.add('past-term');
            else if (status === 'future') node.classList.add('future-term');

            node.style.width = `${nodeSize}px`;
            node.style.height = `${nodeSize}px`;
            node.style.setProperty('--n', `${nodeSize}px`);
            if (nodeSize < 78) node.classList.add('node-minimal');
            else if (nodeSize < 100) node.classList.add('node-sm');

            let houHtml = '';
            if (status === 'past') {
                houHtml = '<div class="hou-indicator"><div class="hou-dot past">正</div><div class="hou-dot past">正</div><div class="hou-dot past">正</div></div>';
            } else if (status === 'current') {
                let dots = '';
                for (let h = 0; h < 3; h++) {
                    if (h < currentInfo.hou) dots += '<div class="hou-dot past">正</div>';
                    else if (h === currentInfo.hou) dots += `<div class="hou-dot active">${z_dic[currentInfo.daysInHou + 1] || '一'}</div>`;
                    else dots += '<div class="hou-dot">〇</div>';
                }
                houHtml = `<div class="hou-indicator">${dots}</div>`;
            } else {
                houHtml = '<div class="hou-indicator"><div class="hou-dot">〇</div><div class="hou-dot">〇</div><div class="hou-dot">〇</div></div>';
            }

            node.innerHTML = `
                <span class="term-shape" style="clip-path:${termShape(index)}"></span>
                <div class="term-name">${term.name}</div>
                <div class="term-phenomenon">${term.phenomenon}</div>
                ${houHtml}
            `;
            wrap.appendChild(node);

            const obj = new THREE.CSS2DObject(wrap);
            const a = index / 24 * Math.PI * 2 - Math.PI / 2;
            // 节气节点抬到黄道带（已下沉到 y=-0.22）之上，形成明确的上/下层级
            obj.position.set(Math.cos(a) * RADIUS, 0.16, Math.sin(a) * RADIUS);
            S.scene.add(obj);
            S.labels.push({ obj: obj, wrap: wrap, node: node, index: index, baseSize: nodeSize });

            // tooltip（复用原逻辑）
            node.addEventListener('mouseenter', (e) => {
                showTooltip(term, index, currentInfo, e);
            });
            node.addEventListener('mousemove', (e) => moveTooltip(e));
            node.addEventListener('mouseleave', () => {
                hideTooltip();
            });
            node.addEventListener('touchstart', (e) => {
                e.preventDefault();
                const t = e.touches[0];
                showTooltip(term, index, currentInfo, { clientX: t.clientX, clientY: t.clientY });
            });
            node.addEventListener('touchmove', (e) => {
                const t = e.touches[0];
                moveTooltip({ clientX: t.clientX, clientY: t.clientY });
            });
            node.addEventListener('touchend', () => {
                setTimeout(hideTooltip, 2000);
            });
        });
    }


    function addHint() {
        const hint = document.createElement('div');
        hint.id = 'jieqi3d-hint';
        hint.textContent = '拖动旋转 · 滚轮缩放';
        S.container.appendChild(hint);
        setTimeout(() => hint.classList.add('faded'), 3500);
        S.controls.addEventListener('start', () => hint.classList.add('faded'));
    }

    // ---------- 每帧更新 ----------

    function syncTheme() {
        if (!S.ringGlow) return;
        if (themeColors.accent !== S.lastAccent) {
            S.lastAccent = themeColors.accent;
            const c = new THREE.Color(themeColors.accent);
            S.ringGlow.material.color.copy(c);
            S.equatorRing.material.color.copy(c);
            S.ticks.material.color.copy(c);
        }
        if (themeColors.accentSoft !== S.lastSoft) {
            S.lastSoft = themeColors.accentSoft;
            S.stars.material.color.copy(new THREE.Color(themeColors.accentSoft));
        }
    }

    // 亮色背景下加性光晕容易糊成一块白斑，按系统主题调整基准强度
    function readGlowBase() {
        const dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        S.glowBase = dark ? 0.82 : 0.42;
    }

    function updateSun() {
        const progress = getOrbitProgress(S.currentInfo);
        const a = progress * Math.PI * 2 - Math.PI / 2;
        S.sun.position.set(Math.cos(a) * RADIUS * 0.90, 0.06, Math.sin(a) * RADIUS * 0.90);
        S.sunGlow.material.opacity = S.glowBase + 0.15 * Math.sin(performance.now() * 0.003);

        // 径向线起终点跟随太阳方向，起点始终在日晷盘外
        const rayPos = S.sunRay.geometry.attributes.position;
        const ux = Math.cos(a), uz = Math.sin(a);
        rayPos.setXYZ(0, ux * (DIAL_R + 0.35), 0.06, uz * (DIAL_R + 0.35));
        rayPos.setXYZ(1, S.sun.position.x, S.sun.position.y, S.sun.position.z);
        rayPos.needsUpdate = true;
    }

    const _worldPos = new THREE.Vector3();
    const _projPos = new THREE.Vector3();
    const _screenPts = [];

    // 节气节点是 CSS2D 平面 DOM，日晷是 3D 实体；两者必须共用同一套屏幕尺度，
    // 否则旋转/缩放时比例失真、节点互相重叠（旧版用固定像素 + 经验系数所致）。
    function updateLabels() {
        const camDist = S.camera.position.distanceTo(S.controls.target);
        const pxPerWorld = S.height / (2 * camDist * Math.tan(S.camera.fov * Math.PI / 360));

        // 先把 24 个节点投影到屏幕坐标（与 CSS2DRenderer 使用同一套投影）
        S.labels.forEach((item, i) => {
            item.obj.getWorldPosition(_worldPos);
            _projPos.copy(_worldPos).project(S.camera);
            _screenPts[i] = {
                x: (_projPos.x * 0.5 + 0.5) * S.width,
                y: (-_projPos.y * 0.5 + 0.5) * S.height,
                dist: S.camera.position.distanceTo(_worldPos)
            };
        });

        // 逐段计算相邻节点的屏幕间距：透视下环被压扁，远端密、近端疏
        const n = S.labels.length;
        const gaps = [];
        for (let i = 0; i < n; i++) {
            const a = _screenPts[i], b = _screenPts[(i + 1) % n];
            gaps[i] = Math.hypot(a.x - b.x, a.y - b.y);
        }
        let minGap = Math.min.apply(null, gaps);
        if (!isFinite(minGap) || minGap < 1) minGap = NODE_WORLD_D * pxPerWorld * 1.3;

        // 基准直径放宽到最密间距的 1.28 倍；每个节点再由自己的局部间距收口，
        // 于是稀疏处（左右两端、近端）的节气明显更大，密集处仍严格不重叠。
        const targetD = Math.min(NODE_WORLD_D * pxPerWorld, minGap * 1.28);
        S.nodeDiameter = S.nodeDiameter
            ? S.nodeDiameter + (targetD - S.nodeDiameter) * 0.14
            : targetD;
        const baseD = S.nodeDiameter;
        const pulse = 1 + 0.025 * Math.sin(performance.now() * 0.002);

        S.labels.forEach((item, i) => {
            const isCurrent = item.node.classList.contains('current-term');
            const isPast = item.node.classList.contains('past-term');
            const p = _screenPts[i];
            // 轻微透视差异：近端略大、远端略小（±10%），消除 2D 贴片感
            const persp = THREE.MathUtils.clamp(camDist / p.dist, 0.9, 1.1);
            const stateK = isCurrent ? 1.16 * pulse : isPast ? 0.96 : 1.0;
            // 与左右邻居中较近的一侧，决定本节点能占的最大直径
            const localGap = Math.min(gaps[i], gaps[(i - 1 + n) % n]);
            const cap = localGap * (isCurrent ? 1.08 : 0.96);
            const d = Math.min(baseD * stateK * persp, cap, minGap * 1.45);

            item.node.style.transform = `scale(${(d / item.baseSize).toFixed(3)})`;
            item.node.style.opacity = isPast ? '0.94' : '1';
            // 屏幕越靠下（离相机越近）层级越高，当前节气恒在最上层
            const depth = THREE.MathUtils.clamp(p.y / S.height, 0, 1);
            item.wrap.style.zIndex = isCurrent ? '300' : String(Math.round(100 + depth * 100));
        });
    }

    function animate() {
        S.raf = requestAnimationFrame(animate);
        S.controls.update();
        syncTheme();
        updateSun();
        updateSundial();
        S.renderer.render(S.scene, S.camera);
        S.labelRenderer.render(S.scene, S.camera);
        updateLabels();
    }

    // 3D 日晷：时辰区域阴影 + 小时刻度刷新；晷影离散指向当前小时，无缓动、无自转
    function updateSundial() {
        const now = new Date();
        const h = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
        const st = dialState(h);

        // 每分钟重绘盘面：当前时辰区域阴影、当前小时格高亮、时辰三态
        const tick = Math.floor(now.getTime() / 60000);
        if (tick !== S.dialLastTick) {
            S.dialLastTick = tick;
            drawSundialFace(h);
            if (S.dialTexture) S.dialTexture.needsUpdate = true;
        }

        if (!S.shadowPivot) return;
        // 立柱始终不动；晷影按「当前小时」离散定位，每小时跳一格，不连续/缓慢旋转
        S.shadowPivot.rotation.y = -st.pointerPhi;
    }

    // ---------- 尺寸与启动 ----------

    function resize() {
        if (!S.renderer) return;
        // iframe 场景：父窗口缩放会改变 viewer.html 中 iframe 的宽度，
        // 重新走一次正方形适配（含解除 max-height 限制、撑高 iframe），
        // 保证 camera.aspect 始终为 1:1，与直接打开页面完全一致。
        if (window.self !== window.top && typeof setContainerSquare === 'function') {
            setContainerSquare();
            if (typeof notifyParentIframeSize === 'function') notifyParentIframeSize();
        }
        const size = getContainerSize();
        S.width = size.width;
        S.height = size.height;
        S.camera.aspect = S.width / S.height;
        S.camera.updateProjectionMatrix();
        S.renderer.setSize(S.width, S.height);
        S.labelRenderer.setSize(S.width, S.height);
    }
    window.jieqi3dResize = resize;

    function boot() {
        if (window.__JIEQI3D_BOOTED) return;
        window.__JIEQI3D_BOOTED = true;

        console.log('[jieqi3d] boot start');

        setContainerSquareWithRetry();
        const container = document.getElementById('app-container');
        S.container = container;
        const size = getContainerSize();
        S.width = size.width;
        S.height = size.height;
        console.log('[jieqi3d] container:', S.width, 'x', S.height);

        S.currentInfo = getCurrentJieqiAndHou();
        applySeasonTheme(S.currentInfo.termIndex);
        readGlowBase();

        buildScene();
        console.log('[jieqi3d] buildScene OK');
        buildOrbit();
        console.log('[jieqi3d] buildOrbit OK');
        buildSun();
        console.log('[jieqi3d] buildSun OK');
        buildStars();
        console.log('[jieqi3d] buildStars OK');
        try {
            buildSundial();
            console.log('[jieqi3d] buildSundial OK', 'mesh count:', S.scene.children.length);
        } catch (e) {
            console.warn('[jieqi3d] buildSundial FAILED:', e);
        }
        buildLabels();
        console.log('[jieqi3d] buildLabels OK');
        addHint();
        animate();
        console.log('[jieqi3d] boot complete');

        // iframe 尺寸二次校正（原 jieqi2 的 500ms 检查已跳过）
        setTimeout(() => {
            setContainerSquareWithRetry();
            resize();
            notifyParentIframeSize();
        }, 500);

        // 系统深浅色切换
        if (window.matchMedia) {
            const mq = window.matchMedia('(prefers-color-scheme: dark)');
            const onChange = () => { readThemeColors(); readGlowBase(); syncTheme(); };
            if (mq.addEventListener) mq.addEventListener('change', onChange);
            else mq.addListener(onChange);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
