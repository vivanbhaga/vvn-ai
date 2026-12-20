
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/* ==================================
   VVN AI - 3D ROBOT
================================== */

const robotContainer = document.getElementById("robot");
const robotLoading = document.getElementById("robotLoading");

if (robotContainer) {

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
        35,
        robotContainer.clientWidth / robotContainer.clientHeight,
        0.1,
        100
    );

    camera.position.set(0, 0, 7);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(
        robotContainer.clientWidth,
        robotContainer.clientHeight
    );

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    robotContainer.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 2));

    const mainLight = new THREE.DirectionalLight(0xffffff, 3);
    mainLight.position.set(3, 5, 5);
    scene.add(mainLight);

    const blueLight = new THREE.PointLight(0x129bf1, 35, 12);
    blueLight.position.set(-3, 2, 3);
    scene.add(blueLight);

    const rimLight = new THREE.PointLight(0x476dff, 25, 12);
    rimLight.position.set(2, 3, -3);
    scene.add(rimLight);

    let robot = null;
    let mixer = null;

    const loader = new GLTFLoader();

    loader.load(
        "./models/cute-companion-robot.glb",

        (gltf) => {

            robot = gltf.scene;

            const box = new THREE.Box3().setFromObject(robot);
            const size = new THREE.Vector3();
            const center = new THREE.Vector3();

            box.getSize(size);
            box.getCenter(center);

            robot.position.sub(center);

            const scale = 2.2 / Math.max(size.x, size.y, size.z);
            robot.scale.setScalar(scale);

            const newBox = new THREE.Box3().setFromObject(robot);
            const newCenter = new THREE.Vector3();

            newBox.getCenter(newCenter);
            robot.position.sub(newCenter);

            scene.add(robot);

            if (gltf.animations.length > 0) {

                mixer = new THREE.AnimationMixer(robot);

                gltf.animations.forEach((clip) => {
                    mixer.clipAction(clip).play();
                });

            }

            if (robotLoading) {
                robotLoading.style.display = "none";
            }

            console.log("VVN AI robot loaded.");
        },

        undefined,

        (error) => {

            console.error("Robot loading error:", error);

            if (robotLoading) {
                robotLoading.textContent = "Robot failed to load.";
            }

        }
    );

    const resizeObserver = new ResizeObserver(() => {

        const width = robotContainer.clientWidth;
        const height = robotContainer.clientHeight;

        if (!width || !height) return;

        camera.aspect = width / height;
        camera.updateProjectionMatrix();

        renderer.setSize(width, height);

    });

    resizeObserver.observe(robotContainer);

    const clock = new THREE.Clock();

    function animate() {

        requestAnimationFrame(animate);

        const delta = clock.getDelta();
        const elapsed = clock.elapsedTime;

        if (robot) {

            robot.position.y = Math.sin(elapsed * 1.2) * 0.035;
            robot.rotation.y = Math.sin(elapsed * 0.5) * 0.12;

            if (mixer) mixer.update(delta);
        }

        renderer.render(scene, camera);
    }

    animate();
}


/* ==================================
   VVN AI - CHAT SYSTEM
================================== */

const input = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");
const messages = document.getElementById("messages");
const welcome = document.getElementById("welcome");
const newChat = document.getElementById("newChat");

let isSending = false;

function addMessage(text, sender) {

    const message = document.createElement("div");

    message.className =
        sender === "user"
            ? "message user-message"
            : "message ai-message";

    const content = document.createElement("div");
    content.textContent = text;

    message.appendChild(content);
    messages.appendChild(message);

    messages.scrollTop = messages.scrollHeight;

    return message;
}

function sendMessage() {

    if (!input || !sendButton || isSending) return;

    const text = input.value.trim();

    if (!text) return;

    welcome.style.display = "none";
    messages.style.display = "block";

    addMessage(text, "user");

    input.value = "";
    isSending = true;
    sendButton.disabled = true;

    const typing = addMessage("VVN AI is thinking...", "ai");

    setTimeout(() => {

        typing.remove();

        addMessage(
            "Your message has been received! The real VVN AI brain still needs to be connected.",
            "ai"
        );

        isSending = false;
        sendButton.disabled = false;
        input.focus();

    }, 900);
}

if (input && sendButton) {

    sendButton.addEventListener("click", sendMessage);

    input.addEventListener("keydown", (event) => {

        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            sendMessage();
        }

    });
}

document.querySelectorAll(".suggestion").forEach((button) => {

    button.addEventListener("click", () => {

        input.value = button.textContent.trim();
        input.focus();

    });

});

if (newChat) {

    newChat.addEventListener("click", () => {

        messages.innerHTML = "";
        messages.style.display = "none";

        welcome.style.display = "block";

        input.value = "";
        isSending = false;

        if (sendButton) sendButton.disabled = false;

    });

}


/* ==================================
   VVN AI - FACE MODE CAMERA
================================== */

const faceModeButton = document.getElementById("faceModeButton");
const faceModePanel = document.getElementById("faceModePanel");

const closeFaceMode = document.getElementById("closeFaceMode");
const startCameraButton = document.getElementById("startCameraButton");
const stopCameraButton = document.getElementById("stopCameraButton");

const cameraVideo = document.getElementById("cameraVideo");
const cameraStatus = document.getElementById("cameraStatus");
const cameraPlaceholder = document.getElementById("cameraPlaceholder");
const cameraLiveLabel = document.getElementById("cameraLiveLabel");

let cameraStream = null;
let cameraStarting = false;

function setCameraStatus(message) {
    cameraStatus.textContent = message;
}

function openFaceMode() {

    faceModePanel.hidden = false;

    faceModeButton.setAttribute("aria-expanded", "true");

    setCameraStatus("Camera is currently off.");

}

function stopCamera() {

    if (cameraStream) {

        cameraStream.getTracks().forEach((track) => {
            track.stop();
        });

        cameraStream = null;
    }

    cameraVideo.pause();
    cameraVideo.srcObject = null;

    cameraPlaceholder.hidden = false;
    cameraLiveLabel.hidden = true;

    startCameraButton.disabled = false;
    stopCameraButton.disabled = true;

    setCameraStatus("Camera is off.");

}

async function startCamera() {

    if (cameraStarting || cameraStream) return;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {

        setCameraStatus(
            "Camera unavailable. Use HTTPS or localhost and a supported browser."
        );

        return;
    }

    cameraStarting = true;
    startCameraButton.disabled = true;

    setCameraStatus("Waiting for camera permission...");

    try {

        const stream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: { ideal: "user" },
                width: { ideal: 1280 },
                height: { ideal: 720 }
            },
            audio: false
        });

        // If the user closed Face Mode while permission was pending,
        // stop the newly returned camera stream immediately.
        if (faceModePanel.hidden) {

            stream.getTracks().forEach((track) => track.stop());
            return;
        }

        cameraStream = stream;

        cameraVideo.srcObject = cameraStream;

        await cameraVideo.play();

        cameraPlaceholder.hidden = true;
        cameraLiveLabel.hidden = false;

        stopCameraButton.disabled = false;

        setCameraStatus("Camera is live. You are in Face Mode.");

        const videoTrack = cameraStream.getVideoTracks()[0];

        if (videoTrack) {

            videoTrack.addEventListener("ended", () => {

                stopCamera();
                setCameraStatus("Camera connection ended.");

            });

        }

    } catch (error) {

        console.error("Camera error:", error);

        stopCamera();

        if (error.name === "NotAllowedError") {

            setCameraStatus(
                "Camera permission was denied. Allow camera access in your browser settings."
            );

        } else if (error.name === "NotFoundError") {

            setCameraStatus("No camera was found on this device.");

        } else {

            setCameraStatus(
                "Could not start the camera. Check your browser permission and try again."
            );

        }

    } finally {

        cameraStarting = false;

        if (!cameraStream) {
            startCameraButton.disabled = false;
        }

    }
}

function closeFaceModeWindow() {

    stopCamera();

    faceModePanel.hidden = true;

    faceModeButton.setAttribute("aria-expanded", "false");

}

faceModeButton.addEventListener("click", () => {

    if (faceModePanel.hidden) {
        openFaceMode();
    } else {
        closeFaceModeWindow();
    }

});

startCameraButton.addEventListener("click", startCamera);

stopCameraButton.addEventListener("click", stopCamera);

closeFaceMode.addEventListener("click", closeFaceModeWindow);

document.addEventListener("keydown", (event) => {

    if (event.key === "Escape" && !faceModePanel.hidden) {
        closeFaceModeWindow();
    }

});

window.addEventListener("pagehide", stopCamera);

console.log("VVN AI Service and Face Mode ready.");
