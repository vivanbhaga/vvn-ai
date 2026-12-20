
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const container = document.getElementById("robot-container");
const status = document.getElementById("robot-status");

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);

const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

container.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xffffff, 2.2));

const frontLight = new THREE.DirectionalLight(0xffffff, 3);
frontLight.position.set(-3, 5, 6);
scene.add(frontLight);

const purpleLight = new THREE.PointLight(0x9255ff, 35, 12);
purpleLight.position.set(3, 2, 2);
scene.add(purpleLight);

const blueLight = new THREE.PointLight(0x42baff, 18, 10);
blueLight.position.set(-3, 1, 3);
scene.add(blueLight);

let robot = null;

const loader = new GLTFLoader();

loader.load(
    "./models/purple-humanoid-robot.glb",

    (gltf) => {
        robot = gltf.scene;

        const box = new THREE.Box3().setFromObject(robot);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());

        robot.position.x -= center.x;
        robot.position.z -= center.z;
        robot.position.y -= box.min.y;

        const scale = 3.4 / size.y;
        robot.scale.setScalar(scale);

        robot.traverse(object => {
            if (object.isMesh) {
                object.castShadow = true;
                object.receiveShadow = true;
                if (object.material) {
                    object.material.needsUpdate = true;
                }
            }
        });

        scene.add(robot);

        const fittedHeight = size.y * scale;
        const distance =
            fittedHeight /
            (2 * Math.tan(THREE.MathUtils.degToRad(35 / 2))) * 1.45;

        camera.position.set(0, fittedHeight * 0.53, distance);
        camera.lookAt(0, fittedHeight * 0.48, 0);

        status.style.display = "none";
        console.log("VVN AI robot loaded!");
    },

    (progress) => {
        if (progress.total > 0) {
            status.textContent =
                "LOADING ROBOT " +
                Math.round(progress.loaded / progress.total * 100) + "%";
        }
    },

    (error) => {
        console.error("Robot loading error:", error);
        status.textContent = "ROBOT FAILED TO LOAD. CHECK MODEL PATH.";
    }
);

function resizeRobot() {
    const width = container.clientWidth;
    const height = container.clientHeight;

    if (!width || !height) return;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
}

const observer = new ResizeObserver(resizeRobot);
observer.observe(container);
resizeRobot();

function animate() {
    requestAnimationFrame(animate);

    if (robot) {
        robot.rotation.y = Math.sin(Date.now() * 0.00035) * 0.16;
    }

    renderer.render(scene, camera);
}

animate();

/* CHAT SYSTEM */

const form = document.getElementById("chatForm");
const input = document.getElementById("userInput");
const chatArea = document.getElementById("chatArea");
const sendButton = document.getElementById("sendButton");

function addMessage(text, type) {
    const message = document.createElement("div");
    message.className = "message " + type;
    message.textContent = text;
    chatArea.appendChild(message);
    chatArea.scrollTop = chatArea.scrollHeight;
    return message;
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const question = input.value.trim();
    if (!question || sendButton.disabled) return;

    addMessage(question, "user");
    input.value = "";
    sendButton.disabled = true;

    const loading = addMessage("VVN AI is thinking...", "bot");

    try {
        const response = await fetch("/.netlify/functions/ai", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ message: question })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Server error: " + response.status);
        }

        loading.textContent =
            data.reply || data.response || data.message ||
            "No response received.";

    } catch (error) {
        console.error(error);
        loading.textContent =
            "Unable to connect to VVN AI. Please check the server connection.";
    }

    sendButton.disabled = false;
    input.focus();
});
