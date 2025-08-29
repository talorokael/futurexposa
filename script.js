// ======================
// Spiral Texture Function
// ======================
function createSpiralTexture(size = 1024, turns = 5, stripeWidth = 0.1) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Fill background black
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, size, size);

    // Draw spiral stripe
    ctx.strokeStyle = "white";
    ctx.lineWidth = stripeWidth * size;

    ctx.beginPath();
    for (let y = 0; y < size; y++) {
        const t = y / size; // 0 at top, 1 at bottom
        const x = size * (0.5 + 0.5 * Math.sin(turns * 2 * Math.PI * t));
        ctx.lineTo(x, y);
    }
    ctx.stroke();

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return texture;
}

// Init function
function init() {
    const container = document.getElementById('canvas-container');

    // Scene
    const scene = new THREE.Scene();

    // Camera
    const camera = new THREE.PerspectiveCamera(
        75,
        container.clientWidth / container.clientHeight,
        0.1,
        1000
    );

    // Define camera positions and orientations for first-person experience
    const cameraPositions = [
        { 
            position: new THREE.Vector3(0, 0, 5.5), 
            lookAt: new THREE.Vector3(0, 0, 0),
            name: "Front View" 
        },
        { 
            position: new THREE.Vector3(0, 5.5, 0), 
            lookAt: new THREE.Vector3(0, 0, 0),
            name: "North Pole" 
        },
        { 
            position: new THREE.Vector3(5.5, 0, 0), 
            lookAt: new THREE.Vector3(0, 0, 0),
            name: "East View" 
        },
        { 
            position: new THREE.Vector3(-5.5, 0, 0), 
            lookAt: new THREE.Vector3(0, 0, 0),
            name: "West View" 
        },
        { 
            position: new THREE.Vector3(0, -5.5, 0), 
            lookAt: new THREE.Vector3(0, 0, 0),
            name: "South Pole" 
        },
        { 
            position: new THREE.Vector3(0, 0, -5.5), 
            lookAt: new THREE.Vector3(0, 0, 0),
            name: "Back View" 
        }
    ];

    // Start at front view (index 0)
    let currentIndex = 0;
    let targetPosition = cameraPositions[currentIndex].position.clone();
    let targetLookAt = cameraPositions[currentIndex].lookAt.clone();
    
    // Update position indicator
    const positionIndicator = document.querySelector('.position-indicator');
    positionIndicator.textContent = cameraPositions[currentIndex].name;

    // Scroll listener
    window.addEventListener("wheel", (event) => {
        if (event.deltaY > 0) {
            if (currentIndex < cameraPositions.length - 1) {
                currentIndex++;
                targetPosition = cameraPositions[currentIndex].position.clone();
                targetLookAt = cameraPositions[currentIndex].lookAt.clone();
                positionIndicator.textContent = cameraPositions[currentIndex].name;
            }
        } else {
            if (currentIndex > 0) {
                currentIndex--;
                targetPosition = cameraPositions[currentIndex].position.clone();
                targetLookAt = cameraPositions[currentIndex].lookAt.clone();
                positionIndicator.textContent = cameraPositions[currentIndex].name;
            }
        }
    });

    let scrollDelta = 0;

    window.addEventListener("wheel", (event) => {
    scrollDelta += event.deltaY * 0.01; // scale down the delta
    scrollDelta = Math.max(-1, Math.min(1, scrollDelta)); // clamp between -1 and 1
    });


    // Button navigation
    document.getElementById('next-btn').addEventListener('click', () => {
        if (currentIndex < cameraPositions.length - 1) {
            currentIndex++;
            targetPosition = cameraPositions[currentIndex].position.clone();
            targetLookAt = cameraPositions[currentIndex].lookAt.clone();
            positionIndicator.textContent = cameraPositions[currentIndex].name;
        }
    });

    document.getElementById('prev-btn').addEventListener('click', () => {
        if (currentIndex > 0) {
            currentIndex--;
            targetPosition = cameraPositions[currentIndex].position.clone();
            targetLookAt = cameraPositions[currentIndex].lookAt.clone();
            positionIndicator.textContent = cameraPositions[currentIndex].name;
        }
    });

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x16213e);
    container.appendChild(renderer.domElement);

    // Sphere geometry
    const geometry = new THREE.SphereGeometry(3, 64, 48);

    // Spiral stripe material
    const spiralTexture = createSpiralTexture(2048, 10, 0.05);

    // Spiral stripe shader material
    const material = new THREE.ShaderMaterial({
        uniforms: {
            turns: { value: 3.0 },
            stripeWidth: { value: 0.7 },
            spiralColor: { value: new THREE.Color(0xffffff) }, 
            baseColor: { value: new THREE.Color(0x0000ff) }, 
        },
        vertexShader: `
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            varying vec2 vUv;
            uniform float turns;
            uniform float stripeWidth;
            uniform vec3 spiralColor;
            uniform vec3 baseColor;

            void main() {
                float angle = turns * vUv.y;
                float stripe = abs(sin(2.0 * 3.1415926 * (vUv.x + angle)));
                float mask = step(stripe, stripeWidth);
                vec3 color = mix(baseColor, spiralColor, mask);
                gl_FragColor = vec4(color, 1.0);
            }
        `,
    });

    const sphere = new THREE.Mesh(geometry, material);
    scene.add(sphere);

    // Add some stars in the background
    const starGeometry = new THREE.BufferGeometry();
    const starCount = 1000;
    const positions = new Float32Array(starCount * 3);
    
    for (let i = 0; i < starCount; i++) {
        const i3 = i * 3;
        positions[i3] = (Math.random() - 0.5) * 2000;
        positions[i3 + 1] = (Math.random() - 0.5) * 2000;
        positions[i3 + 2] = (Math.random() - 0.5) * 2000;
    }
    
    starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const starMaterial = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 1,
        sizeAttenuation: true
    });
    
    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);

    // Lighting
    scene.add(new THREE.AmbientLight(0x444477));
    const directionalLight = new THREE.DirectionalLight(0x4488ff, 0.5);
    directionalLight.position.set(5, 3, 5);
    scene.add(directionalLight);

    // Remove loading text after a short delay
    setTimeout(() => {
        document.getElementById('loading').style.display = 'none';
    }, 1500);

    // Rotation speed control
    const rotationSpeed = 0.002;

    // Animation loop
   let cameraFloatIndex = 0; // starts at front view

function animate() {
    requestAnimationFrame(animate);

    // Update camera index based on scroll
    cameraFloatIndex += scrollDelta * 0.05; // scroll speed factor
    scrollDelta *= 0.9; // damping to gradually slow scroll

    // Clamp within bounds
    cameraFloatIndex = Math.max(0, Math.min(cameraPositions.length - 1, cameraFloatIndex));

    // Calculate integer index and fractional blend
    const index = Math.floor(cameraFloatIndex);
    const nextIndex = Math.min(index + 1, cameraPositions.length - 1);
    const t = cameraFloatIndex - index; // 0..1 fraction

    // Interpolate position and lookAt
    const startPos = cameraPositions[index].position;
    const endPos = cameraPositions[nextIndex].position;
    const startLook = cameraPositions[index].lookAt;
    const endLook = cameraPositions[nextIndex].lookAt;

    const interpolatedPos = startPos.clone().lerp(endPos, t);
    const interpolatedLook = startLook.clone().lerp(endLook, t);

    camera.position.lerp(interpolatedPos, 0.1); // smooth lerp
    camera.lookAt(interpolatedLook);

    // Update position indicator at nearest integer index
    positionIndicator.textContent = cameraPositions[Math.round(cameraFloatIndex)].name;

    // Sphere keeps rotating
    sphere.rotation.y += rotationSpeed;

    renderer.render(scene, camera);
}


    animate();

    // Resize handler
    window.addEventListener('resize', () => {
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
    });
}

window.addEventListener('load', init);
