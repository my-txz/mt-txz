// Minecraft风格3D游戏
class MinecraftGame {
    constructor() {
        // 初始化Three.js组件
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        
        // 游戏状态
        this.blocks = []; // 存储所有方块
        this.selectedBlockType = 'grass';
        this.isJumping = false;
        this.velocity = new THREE.Vector3();
        this.gravity = -0.02;
        this.playerSpeed = 0.1;
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.selectedBlock = null;
        
        // 视角相关
        this.firstPerson = true; // 默认第一人称
        this.thirdPersonOffset = new THREE.Vector3(0, 2, 5); // 第三人称视角偏移
        
        // 建筑物和NPC
        this.buildings = [];
        this.npcs = [];
        this.trees = [];
        
        // 初始化游戏
        this.init();
    }
    
    init() {
        // 设置渲染器
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setClearColor(0x87CEEB); // 天空蓝色
        document.getElementById('gameContainer').appendChild(this.renderer.domElement);
        
        // 设置相机初始位置
        this.camera.position.set(0, 5, 5);
        
        // 添加光源
        this.addLighting();
        
        // 创建地面和一些初始方块
        this.createInitialWorld();
        
        // 绑定事件监听器
        this.bindEventListeners();
        
        // 开始游戏循环
        this.gameLoop();
    }
    
    addLighting() {
        // 环境光
        const ambientLight = new THREE.AmbientLight(0x606060, 1.5);
        this.scene.add(ambientLight);
        
        // 方向光
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(1, 1, 0.5).normalize();
        this.scene.add(directionalLight);
    }
    
    createInitialWorld() {
        // 创建地面
        for (let x = -20; x <= 20; x++) {
            for (let z = -20; z <= 20; z++) {
                if (Math.abs(x) < 8 && Math.abs(z) < 8) {
                    // 中心区域放置草地方块
                    this.addBlock(x, 0, z, 'grass');
                } else {
                    // 边缘区域放置 dirt
                    this.addBlock(x, 0, z, 'dirt');
                }
            }
        }
        
        // 生成多个建筑物
        this.generateBuilding(-8, 1, -8, 6, 4, 6);
        this.generateBuilding(10, 1, 10, 8, 5, 8);
        this.generateBuilding(-15, 1, 5, 7, 6, 5);
        
        // 生成多个树木
        for (let i = 0; i < 15; i++) {
            const x = Math.floor(Math.random() * 30 - 15);
            const z = Math.floor(Math.random() * 30 - 15);
            // 确保不在建筑物上生成树木
            let validPosition = true;
            for (const building of this.buildings) {
                if (x >= building.position.x - 1 && x <= building.position.x + building.size.width + 1 &&
                    z >= building.position.z - 1 && z <= building.position.z + building.size.depth + 1) {
                    validPosition = false;
                    break;
                }
            }
            if (validPosition && Math.abs(x) > 5 && Math.abs(z) > 5) { // 避免在中心区域生成
                this.generateTree(x, 0, z);
            }
        }
        
        // 生成NPC
        this.generateNPC(-5, 1, -5, 'Steve');
        this.generateNPC(5, 1, 5, 'Alex');
        this.generateNPC(0, 1, 8, 'Villager');
        this.generateNPC(-12, 1, 12, 'Guard');
        this.generateNPC(12, 1, -12, 'Merchant');
        
        // 添加一些装饰方块
        for (let i = 0; i < 20; i++) {
            const x = Math.floor(Math.random() * 30 - 15);
            const y = 1;
            const z = Math.floor(Math.random() * 30 - 15);
            const types = ['dirt', 'stone', 'wood', 'leaves'];
            const type = types[Math.floor(Math.random() * types.length)];
            this.addBlock(x, y, z, type);
        }
    }
    
    addBlock(x, y, z, type) {
        // 检查该位置是否已有方块
        for (let block of this.blocks) {
            if (block.position.x === x && block.position.y === y && block.position.z === z) {
                return; // 位置已被占用
            }
        }
        
        let color;
        switch (type) {
            case 'grass':
                color = 0x4CAF50; // 绿色
                break;
            case 'dirt':
                color = 0x795548; // 棕色
                break;
            case 'stone':
                color = 0x9E9E9E; // 灰色
                break;
            case 'wood':
                color = 0x8B4513; // 深棕色
                break;
            case 'leaves':
                color = 0x2E8B57; // 深绿色
                break;
            default:
                color = 0xFFFFFF;
        }
        
        const geometry = new THREE.BoxGeometry(1, 1, 1);
        const material = new THREE.MeshLambertMaterial({ color: color });
        const cube = new THREE.Mesh(geometry, material);
        
        cube.position.set(x, y, z);
        cube.userData = { type: type };
        
        this.scene.add(cube);
        this.blocks.push(cube);
        
        // 更新UI
        document.getElementById('blockCount').textContent = this.blocks.length;
    }
    
    removeBlock(block) {
        this.scene.remove(block);
        const index = this.blocks.indexOf(block);
        if (index !== -1) {
            this.blocks.splice(index, 1);
        }
        
        // 更新UI
        document.getElementById('blockCount').textContent = this.blocks.length;
    }
    
    bindEventListeners() {
        // 键盘事件
        document.addEventListener('keydown', (event) => {
            this.onKeyDown(event);
        });
        
        document.addEventListener('keyup', (event) => {
            this.onKeyUp(event);
        });
        
        // 鼠标事件
        document.addEventListener('mousedown', (event) => {
            this.onMouseDown(event);
        });
        
        document.addEventListener('mousemove', (event) => {
            this.onMouseMove(event);
        });
        
        // 窗口大小调整
        window.addEventListener('resize', () => {
            this.onWindowResize();
        });
        
        // 库存选择
        document.querySelectorAll('.inventory-slot').forEach(slot => {
            slot.addEventListener('click', (event) => {
                document.querySelectorAll('.inventory-slot').forEach(s => s.classList.remove('selected'));
                event.currentTarget.classList.add('selected');
                this.selectedBlockType = event.currentTarget.dataset.block;
            });
        });
    }
    
    onKeyDown(event) {
        switch (event.code) {
            case 'KeyW':
            case 'ArrowUp':
                this.moveForward = true;
                break;
            case 'KeyS':
            case 'ArrowDown':
                this.moveBackward = true;
                break;
            case 'KeyA':
            case 'ArrowLeft':
                this.moveLeft = true;
                break;
            case 'KeyD':
            case 'ArrowRight':
                this.moveRight = true;
                break;
            case 'Space':
                if (!this.isJumping) {
                    this.velocity.y = 0.15; // 跳跃速度
                    this.isJumping = true;
                }
                break;
            case 'Tab':
                event.preventDefault(); // 防止Tab键默认行为
                this.toggleCameraView();
                break;
            case 'Digit1':
                this.selectInventorySlot(0);
                break;
            case 'Digit2':
                this.selectInventorySlot(1);
                break;
            case 'Digit3':
                this.selectInventorySlot(2);
                break;
            case 'Digit4':
                this.selectInventorySlot(3);
                break;
            case 'Digit5':
                this.selectInventorySlot(4);
                break;
        }
    }
    
    onKeyUp(event) {
        switch (event.code) {
            case 'KeyW':
            case 'ArrowUp':
                this.moveForward = false;
                break;
            case 'KeyS':
            case 'ArrowDown':
                this.moveBackward = false;
                break;
            case 'KeyA':
            case 'ArrowLeft':
                this.moveLeft = false;
                break;
            case 'KeyD':
            case 'ArrowRight':
                this.moveRight = false;
                break;
        }
    }
    
    onMouseDown(event) {
        // 使用射线检测来选择方块
        this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
        
        this.raycaster.setFromCamera(this.mouse, this.camera);
        
        const intersects = this.raycaster.intersectObjects(this.blocks);
        
        if (intersects.length > 0) {
            const intersect = intersects[0];
            
            if (event.button === 0) { // 左键 - 破坏方块
                this.removeBlock(intersect.object);
            } else if (event.button === 2) { // 右键 - 放置方块
                // 计算放置位置（在被点击面的相邻位置）
                const normal = intersect.face.normal;
                const newPosition = intersect.object.position.clone().add(normal);
                
                // 检查新位置是否有效（不与现有方块重叠）
                let isValidPosition = true;
                for (let block of this.blocks) {
                    if (block.position.distanceTo(newPosition) < 0.1) {
                        isValidPosition = false;
                        break;
                    }
                }
                
                if (isValidPosition) {
                    this.addBlock(
                        Math.round(newPosition.x),
                        Math.round(newPosition.y),
                        Math.round(newPosition.z),
                        this.selectedBlockType
                    );
                }
            }
        }
    }
    
    onMouseMove(event) {
        // 鼠标移动用于控制视角（需要在点击后锁定鼠标）
        if (document.pointerLockElement === this.renderer.domElement ||
            document.mozPointerLockElement === this.renderer.domElement ||
            document.webkitPointerLockElement === this.renderer.domElement) {
            
            const movementX = event.movementX || event.mozMovementX || event.webkitMovementX || 0;
            const movementY = event.movementY || event.mozMovementY || event.webkitMovementY || 0;
            
            // 更新相机旋转
            this.camera.rotation.y -= movementX * 0.002;
            
            // 限制上下视角
            const newRotationX = this.camera.rotation.x - movementY * 0.002;
            if (newRotationX > -Math.PI/2 && newRotationX < Math.PI/2) {
                this.camera.rotation.x = newRotationX;
            }
        }
    }
    
    selectInventorySlot(index) {
        const slots = document.querySelectorAll('.inventory-slot');
        slots.forEach((slot, i) => {
            if (i === index) {
                slot.classList.add('selected');
                this.selectedBlockType = slot.dataset.block;
            } else {
                slot.classList.remove('selected');
            }
        });
    }
    
    toggleCameraView() {
        this.firstPerson = !this.firstPerson;
        
        if (this.firstPerson) {
            // 切换到第一人称：重置相机位置到玩家位置
            // 第一人称视角下，相机位置就是玩家位置
            // 不需要额外调整
            document.getElementById('cameraMode').textContent = '视角: 第一人称';
        } else {
            // 切换到第三人称：将相机放置在玩家后方
            // 计算玩家前方方向
            const direction = new THREE.Vector3();
            this.camera.getWorldDirection(direction);
            
            // 将相机放置在角色后方
            this.thirdPersonCameraPosition = this.camera.position.clone().sub(direction.multiplyScalar(5)).add(new THREE.Vector3(0, 2, 0));
            document.getElementById('cameraMode').textContent = '视角: 第三人称';
        }
    }
    
    updateThirdPersonCamera() {
        if (!this.firstPerson) {
            // 计算玩家前方方向
            const direction = new THREE.Vector3();
            this.camera.getWorldDirection(direction);
            
            // 计算第三人称相机的目标位置（在玩家后方）
            const targetPosition = new THREE.Vector3();
            targetPosition.copy(this.camera.position);
            targetPosition.sub(direction.multiplyScalar(5));
            targetPosition.add(new THREE.Vector3(0, 2, 0));
            
            // 平滑过渡到目标位置
            this.camera.position.x += (targetPosition.x - this.camera.position.x) * 0.1;
            this.camera.position.y += (targetPosition.y - this.camera.position.y) * 0.1;
            this.camera.position.z += (targetPosition.z - this.camera.position.z) * 0.1;
            
            // 让相机看向玩家位置
            const lookAtPosition = new THREE.Vector3();
            lookAtPosition.copy(this.camera.position);
            lookAtPosition.add(direction.multiplyScalar(10));
            this.camera.lookAt(lookAtPosition);
        }
    }
    
    updateNPCs() {
        // 更新NPC的行为
        for (const npc of this.npcs) {
            // 随机决定NPC是否开始移动
            if (!npc.moving && Math.random() < 0.01) { // 1%的概率开始移动
                // 生成一个新的目标位置，距离当前位置2-10个单位
                const angle = Math.random() * Math.PI * 2;
                const distance = 2 + Math.random() * 8;
                
                npc.targetPosition = {
                    x: npc.position.x + Math.cos(angle) * distance,
                    y: npc.position.y,
                    z: npc.position.z + Math.sin(angle) * distance
                };
                
                npc.moving = true;
            }
            
            // 如果NPC正在移动，使其朝目标位置移动
            if (npc.moving) {
                const dx = npc.targetPosition.x - npc.group.children[0].position.x;
                const dz = npc.targetPosition.z - npc.group.children[0].position.z;
                const distance = Math.sqrt(dx * dx + dz * dz);
                
                if (distance < 0.1) {
                    // 到达目标位置
                    npc.moving = false;
                    npc.position.x = npc.targetPosition.x;
                    npc.position.z = npc.targetPosition.z;
                } else {
                    // 移动NPC
                    const speed = 0.02;
                    npc.group.children[0].position.x += (dx / distance) * speed; // 身体
                    npc.group.children[1].position.x += (dx / distance) * speed; // 头部
                    npc.group.children[2].position.x += (dx / distance) * speed; // 标签
                    npc.group.children[0].position.z += (dz / distance) * speed; // 身体
                    npc.group.children[1].position.z += (dz / distance) * speed; // 头部
                    npc.group.children[2].position.z += (dz / distance) * speed; // 标签
                }
            }
        }
    }
    
    generateBuilding(x, y, z, width = 5, height = 5, depth = 5) {
        // 生成一个简单的建筑
        const buildingBlocks = [];
        
        // 建筑底部
        for (let i = 0; i < width; i++) {
            for (let k = 0; k < depth; k++) {
                this.addBlock(x + i, y, z + k, 'stone');
                buildingBlocks.push({x: x + i, y: y, z: z + k});
            }
        }
        
        // 建筑墙体
        for (let j = 1; j < height; j++) {
            // 四面墙
            for (let i = 0; i < width; i++) {
                this.addBlock(x + i, y + j, z, 'wood'); // 前墙
                this.addBlock(x + i, y + j, z + depth - 1, 'wood'); // 后墙
                buildingBlocks.push({x: x + i, y: y + j, z: z});
                buildingBlocks.push({x: x + i, y: y + j, z: z + depth - 1});
            }
            
            for (let k = 1; k < depth - 1; k++) {
                this.addBlock(x, y + j, z + k, 'wood'); // 左墙
                this.addBlock(x + width - 1, y + j, z + k, 'wood'); // 右墙
                buildingBlocks.push({x: x, y: y + j, z: z + k});
                buildingBlocks.push({x: x + width - 1, y: y + j, z: z + k});
            }
        }
        
        // 建筑顶部
        for (let i = 0; i < width; i++) {
            for (let k = 0; k < depth; k++) {
                this.addBlock(x + i, y + height, z + k, 'wood');
                buildingBlocks.push({x: x + i, y: y + height, z: z + k});
            }
        }
        
        // 添加门
        this.addBlock(x + Math.floor(width/2), y + 1, z, 'dirt');
        
        this.buildings.push({
            position: {x: x, y: y, z: z},
            size: {width: width, height: height, depth: depth},
            blocks: buildingBlocks
        });
    }
    
    generateTree(x, y, z) {
        // 生成一个简单的树
        const treeHeight = 4 + Math.floor(Math.random() * 3); // 树干高度3-5
        
        // 树干
        for (let i = 0; i < treeHeight; i++) {
            this.addBlock(x, y + i + 1, z, 'wood');
        }
        
        // 树叶
        const leafStart = y + treeHeight;
        
        // 第一层树叶
        for (let i = -2; i <= 2; i++) {
            for (let k = -2; k <= 2; k++) {
                // 边缘的树叶减少
                if ((i === -2 || i === 2) && (k === -2 || k === 2)) continue;
                
                if (!(i === 0 && k === 0)) { // 避免树干位置
                    this.addBlock(x + i, leafStart, z + k, 'leaves');
                }
            }
        }
        
        // 第二层树叶（较小）
        for (let i = -1; i <= 1; i++) {
            for (let k = -1; k <= 1; k++) {
                if (!(i === 0 && k === 0)) {
                    this.addBlock(x + i, leafStart + 1, z + k, 'leaves');
                }
            }
        }
        
        // 顶层
        this.addBlock(x, leafStart + 2, z, 'leaves');
        
        this.trees.push({
            position: {x: x, y: y, z: z},
            height: treeHeight
        });
    }
    
    generateNPC(x, y, z, name = 'NPC') {
        // 创建一个简单的NPC（用方块表示）
        const npcGroup = new THREE.Group();
        
        // NPC身体
        const bodyGeometry = new THREE.BoxGeometry(0.5, 1, 0.5);
        const bodyMaterial = new THREE.MeshLambertMaterial({ color: 0x8B4513 });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.set(x, y + 1, z);
        npcGroup.add(body);
        
        // NPC头部
        const headGeometry = new THREE.BoxGeometry(0.6, 0.6, 0.6);
        const headMaterial = new THREE.MeshLambertMaterial({ color: 0xFFD700 });
        const head = new THREE.Mesh(headGeometry, headMaterial);
        head.position.set(x, y + 2, z);
        npcGroup.add(head);
        
        // NPC名字标签
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = 256;
        canvas.height = 128;
        context.fillStyle = 'white';
        context.font = '20px Arial';
        context.textAlign = 'center';
        context.fillText(name, canvas.width / 2, canvas.height / 2);
        
        const texture = new THREE.CanvasTexture(canvas);
        const labelMaterial = new THREE.SpriteMaterial({ map: texture });
        const label = new THREE.Sprite(labelMaterial);
        label.position.set(x, y + 3, z);
        label.scale.set(2, 1, 1);
        npcGroup.add(label);
        
        this.scene.add(npcGroup);
        
        this.npcs.push({
            position: {x: x, y: y, z: z},
            name: name,
            group: npcGroup,
            targetPosition: {x: x, y: y, z: z}, // 目标移动位置
            moving: false
        });
    }
    
    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
    
    updatePlayer() {
        // 重力效果
        this.velocity.y += this.gravity;
        
        // 检测地面碰撞
        let onGround = false;
        for (let block of this.blocks) {
            // 简单的地面碰撞检测
            if (Math.abs(block.position.x - Math.round(this.camera.position.x)) < 1 &&
                Math.abs(block.position.z - Math.round(this.camera.position.z)) < 1 &&
                Math.abs(block.position.y - Math.floor(this.camera.position.y)) < 1.5) {
                
                // 如果玩家在方块上方
                if (this.camera.position.y - 1.6 > block.position.y && 
                    this.camera.position.y - 1.6 < block.position.y + 1.1) {
                    this.camera.position.y = block.position.y + 1.6;
                    this.velocity.y = 0;
                    onGround = true;
                }
            }
        }
        
        if (onGround) {
            this.isJumping = false;
        }
        
        // 更新相机位置
        const direction = new THREE.Vector3();
        this.camera.getWorldDirection(direction);
        
        if (this.moveForward) {
            this.camera.position.x += direction.x * this.playerSpeed;
            this.camera.position.z += direction.z * this.playerSpeed;
        }
        if (this.moveBackward) {
            this.camera.position.x -= direction.x * this.playerSpeed;
            this.camera.position.z -= direction.z * this.playerSpeed;
        }
        
        if (this.moveLeft) {
            this.camera.position.x += direction.z * this.playerSpeed;
            this.camera.position.z -= direction.x * this.playerSpeed;
        }
        if (this.moveRight) {
            this.camera.position.x -= direction.z * this.playerSpeed;
            this.camera.position.z += direction.x * this.playerSpeed;
        }
        
        this.camera.position.y += this.velocity.y;
        
        // 防止掉落到地下
        if (this.camera.position.y < 1) {
            this.camera.position.y = 1;
            this.velocity.y = 0;
            this.isJumping = false;
        }
        
        // 更新位置显示
        document.getElementById('position').textContent = 
            `${this.camera.position.x.toFixed(1)}, ${this.camera.position.y.toFixed(1)}, ${this.camera.position.z.toFixed(1)}`;
    }
    
    gameLoop() {
        requestAnimationFrame(() => this.gameLoop());
        
        this.updatePlayer();
        this.updateThirdPersonCamera(); // 更新第三人称视角
        this.updateNPCs(); // 更新NPC行为
        this.renderer.render(this.scene, this.camera);
    }
}

// 等待页面加载完成后初始化游戏
window.addEventListener('load', () => {
    // 请求指针锁定以控制视角
    document.addEventListener('click', function() {
        const canvas = document.querySelector('canvas');
        if (canvas) {
            canvas.requestPointerLock = canvas.requestPointerLock ||
                                      canvas.mozRequestPointerLock ||
                                      canvas.webkitRequestPointerLock;
            
            if (canvas.requestPointerLock) {
                canvas.requestPointerLock();
            }
        }
    }, { once: true });
    
    // 初始化游戏
    const game = new MinecraftGame();
    
    // 禁用右键菜单，允许右键放置方块
    document.addEventListener('contextmenu', event => event.preventDefault());
});