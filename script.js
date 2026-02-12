const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const output = document.getElementById("output");

let lastGesture = "";

// MediaPipe Hands
const hands = new Hands({
    locateFile: file =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7
});

hands.onResults(results => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);

    if (results.multiHandLandmarks) {
        for (const landmarks of results.multiHandLandmarks) {
            drawConnectors(ctx, landmarks, HAND_CONNECTIONS, {
                color: "#00ffd5",
                lineWidth: 3
            });
            drawLandmarks(ctx, landmarks, {
                color: "#ff4d4d",
                lineWidth: 2
            });

            const gesture = detectGesture(landmarks);
            if (gesture && gesture !== lastGesture) {
                lastGesture = gesture;
                output.innerText = gesture;
                output.style.transform = "scale(1.1)";
                setTimeout(() => {
                    output.style.transform = "scale(1)";
                }, 200);
            }
        }
    }
});

// Camera
const camera = new Camera(video, {
    onFrame: async () => {
        await hands.send({ image: video });
    },
    width: 640,
    height: 480
});
camera.start();

// -------- Gesture Logic --------

function isExtended(tip, pip) {
    return tip.y < pip.y;
}

function detectGesture(lm) {
    const thumb = isExtended(lm[4], lm[3]);
    const index = isExtended(lm[8], lm[6]);
    const middle = isExtended(lm[12], lm[10]);
    const ring = isExtended(lm[16], lm[14]);
    const pinky = isExtended(lm[20], lm[18]);

    // HELLO – Open Palm
    if (thumb && index && middle && ring && pinky) return "HELLO";

    // OKAY – Thumbs Up
    if (thumb && !index && !middle && !ring && !pinky) return "OKAY";

    // LOVE – 🤟
    if (thumb && index && !middle && !ring && pinky) return "LOVE";

    // HELP – Fist
    if (!thumb && !index && !middle && !ring && !pinky) return "HELP";

    // THANK YOU – 🤘 (Index + Pinky)
    if (!thumb && index && !middle && !ring && pinky) return "THANK YOU";

    return "";
}
