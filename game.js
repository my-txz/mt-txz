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
        for (let x = -10; x <= 10; x++) {
            for (let z = -10; z <= 10; z++) {
                if (Math.abs(x) < 8 && Math.abs(z) < 8) {
                    // 中心区域放置草地方块
                    this.addBlock(x, 0, z, 'grass');
                } else {
                    // 边缘区域放置 dirt
                    this.addBlock(x, 0, z, 'dirt');
                }
            }
        }
        
        // 添加一些结构
        this.addBlock(2, 1, 2, 'stone');
        this.addBlock(2, 2, 2, 'stone');
        this.addBlock(2, 3, 2, 'wood');
        
        this.addBlock(-2, 1, -2, 'wood');
        this.addBlock(-2, 2, -2, 'leaves');
        this.addBlock(-1, 2, -2, 'leaves');
        this.addBlock(-3, 2, -2, 'leaves');
        this.addBlock(-2, 2, -1, 'leaves');
        this.addBlock(-2, 2, -3, 'leaves');
        
        // 添加一些随机方块
        for (let i = 0; i < 20; i++) {
            const x = Math.floor(Math.random() * 20 - 10);
            const y = 1;
            const z = Math.floor(Math.random() * 20 - 10);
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