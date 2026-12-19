// =====================================================
// ECHOFORGE - LOW LATENCY VOICE ACTIVATION SYSTEM
// =====================================================


// =====================================================
// 1. HTML ELEMENT REFERENCES
// =====================================================

const listenButton = document.getElementById("listenButton");

const connectButton = document.getElementById("connectButton");

const micRing = document.getElementById("micRing");

const listeningStatus = document.getElementById("listeningStatus");

const micDescription = document.getElementById("micDescription");

const recognizedText = document.getElementById("recognizedText");

const resultBox = document.getElementById("resultBox");

const resultText = document.getElementById("resultText");

const resultIcon = document.getElementById("resultIcon");

const systemStatus = document.getElementById("systemStatus");

const bluetoothStatus = document.getElementById("bluetoothStatus");

const connectionIndicator = document.getElementById("connectionIndicator");

const activityLog = document.getElementById("activityLog");

const clearLog = document.getElementById("clearLog");


// =====================================================
// 2. BLUETOOTH CONFIGURATION
// =====================================================

const SERVICE_UUID =
    "12345678-1234-1234-1234-123456789001";

const CHARACTERISTIC_UUID =
    "12345678-1234-1234-1234-123456789002";

let bleDevice = null;

let bleServer = null;

let bleCharacteristic = null;

let isConnected = false;


// =====================================================
// 3. WAKE WORD CONFIGURATION
// =====================================================

const WAKE_WORDS = [
    "echo forge",
    "eco forge"
];


// =====================================================
// 4. APPLICATION VARIABLES
// =====================================================

let recognition = null;

let isListening = false;


// =====================================================
// 5. ACTIVITY LOG FUNCTION
// =====================================================

function addLog(message) {

    const emptyMessage =
        activityLog.querySelector(".empty-log");

    if (emptyMessage) {
        emptyMessage.remove();
    }

    const log = document.createElement("p");

    const time = new Date().toLocaleTimeString();

    log.textContent = time + " — " + message;

    activityLog.prepend(log);

    console.log(message);

}


// =====================================================
// 6. BLUETOOTH STATUS UPDATE
// =====================================================

function updateBluetoothStatus(connected) {

    isConnected = connected;

    if (connected) {

        bluetoothStatus.textContent =
            "Connected to EchoForge-ESP32";

        connectionIndicator.textContent = "ONLINE";

        connectionIndicator.style.background = "#103b32";

        connectionIndicator.style.color = "#42e6b2";

        connectButton.textContent = "CONNECTED";

        systemStatus.textContent = "ESP32 Connected";

    }

    else {

        bluetoothStatus.textContent = "Not connected";

        connectionIndicator.textContent = "OFFLINE";

        connectionIndicator.style.background = "#392a1a";

        connectionIndicator.style.color = "#f3ad56";

        connectButton.textContent = "CONNECT ESP32";

        systemStatus.textContent = "System Ready";

        bleCharacteristic = null;

    }

}


// =====================================================
// 7. BLUETOOTH DISCONNECTION HANDLER
// =====================================================

function handleDisconnection() {

    addLog("ESP32 Bluetooth disconnected.");

    updateBluetoothStatus(false);

}


// =====================================================
// 8. CONNECT ESP32 THROUGH BLE
// =====================================================

connectButton.addEventListener("click", async function () {

    if (!navigator.bluetooth) {

        alert(
            "Web Bluetooth is not supported in this browser. Please use Chrome."
        );

        return;

    }

    try {

        connectButton.disabled = true;

        connectButton.textContent = "SEARCHING...";

        addLog("Searching for EchoForge ESP32...");


        // Find ESP32

        bleDevice = await navigator.bluetooth.requestDevice({

            filters: [
                {
                    name: "EchoForge-ESP32"
                }
            ],

            optionalServices: [
                SERVICE_UUID
            ]

        });


        addLog("ESP32 found: " + bleDevice.name);


        // Monitor disconnection

        bleDevice.addEventListener(
            "gattserverdisconnected",
            handleDisconnection
        );


        // Connect to ESP32

        addLog("Connecting to ESP32...");

        bleServer = await bleDevice.gatt.connect();


        // Get BLE service

        const service =
            await bleServer.getPrimaryService(SERVICE_UUID);


        // Get BLE characteristic

        bleCharacteristic =
            await service.getCharacteristic(CHARACTERISTIC_UUID);


        // Update interface

        updateBluetoothStatus(true);

        addLog("Bluetooth connected successfully!");

        addLog("EchoForge is ready to activate the LED.");

    }

    catch (error) {

        console.error("Bluetooth connection error:", error);

        addLog("Bluetooth error: " + error.message);

        updateBluetoothStatus(false);

        bluetoothStatus.textContent =
            "Connection failed";

    }

    finally {

        connectButton.disabled = false;

    }

});


// =====================================================
// 9. SEND COMMAND TO ESP32
// =====================================================

async function sendCommandToESP32(command) {

    if (!bleCharacteristic || !bleDevice?.gatt?.connected) {

        addLog("ESP32 is not connected. LED cannot activate.");

        bluetoothStatus.textContent = "Please connect ESP32 first.";

        return false;

    }

    try {

        const encoder = new TextEncoder();

        const data = encoder.encode(command);


        // Send command using BLE

        await bleCharacteristic.writeValueWithResponse(data);


        addLog("Command sent successfully: " + command);

        return true;

    }

    catch (error) {

        console.error("BLE transmission error:", error);

        addLog("Failed to send command: " + error.message);

        return false;

    }

}


// =====================================================
// 10. SPEECH RECOGNITION SETUP
// =====================================================

const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;


if (!SpeechRecognition) {

    listeningStatus.textContent =
        "Browser Not Supported";

    micDescription.textContent =
        "Please use Google Chrome for speech recognition.";

    listenButton.disabled = true;

    addLog("Speech recognition is not supported.");

}

else {

    recognition = new SpeechRecognition();

    recognition.lang = "en-IN";

    recognition.continuous = false;

    recognition.interimResults = true;

    recognition.maxAlternatives = 5;


    // =================================================
    // 11. WHEN MICROPHONE STARTS
    // =================================================

    recognition.onstart = function () {

        isListening = true;

        micRing.classList.add("listening");

        listeningStatus.textContent = "Listening...";

        micDescription.textContent =
            "Speak your wake word clearly.";

        recognizedText.textContent =
            "Listening to your voice...";

        systemStatus.textContent =
            "Voice Recognition Active";

        listenButton.disabled = true;

        resetResult();

        addLog("Microphone activated.");

    };


    // =================================================
    // 12. WHEN SPEECH IS RECOGNIZED
    // =================================================

    recognition.onresult = async function (event) {

        let transcript = "";

        let finalResult = false;

        let alternatives = [];


        const result = event.results[event.resultIndex];


        transcript = result[0].transcript;

        finalResult = result.isFinal;


        // Collect alternative recognition results

        for (let i = 0; i < result.length; i++) {

            alternatives.push(
                result[i].transcript
            );

        }


        recognizedText.textContent = transcript;


        // Process only final speech

        if (!finalResult) return;


        const normalizedText = transcript

            .toLowerCase()

            .replace(/[.,!?]/g, "")

            .trim();


        addLog("Recognized speech: " + transcript);


        console.log("Recognized:", normalizedText);


        // Check all speech recognition alternatives

        const wakeWordDetected = alternatives.some(phrase => {

            const text = phrase

                .toLowerCase()

                .replace(/[.,!?]/g, "")

                .trim();


            return WAKE_WORDS.some(word => {

                return text.includes(word);

            });

        });


        // =============================================
        // WAKE WORD DETECTED
        // =============================================

        if (wakeWordDetected) {

            await activateWakeWord();

        }


        // =============================================
        // WAKE WORD NOT DETECTED
        // =============================================

        else {

            rejectWakeWord();

        }

    };


    // =================================================
    // 13. SPEECH RECOGNITION ERROR
    // =================================================

    recognition.onerror = function (event) {

        console.error(
            "Speech recognition error:",
            event.error
        );


        addLog("Speech error: " + event.error);


        listeningStatus.textContent =
            "Recognition Error";


        if (event.error === "not-allowed") {

            micDescription.textContent =
                "Microphone permission denied. Allow microphone access.";

        }

        else if (event.error === "no-speech") {

            micDescription.textContent =
                "No speech detected. Please try again.";

        }

        else {

            micDescription.textContent =
                "Recognition error: " + event.error;

        }

    };


    // =================================================
    // 14. WHEN MICROPHONE STOPS
    // =================================================

    recognition.onend = function () {

        isListening = false;

        micRing.classList.remove("listening");

        listenButton.disabled = false;


        if (!isConnected) {

            systemStatus.textContent = "System Ready";

        }

        else {

            systemStatus.textContent = "ESP32 Connected";

        }


        if (listeningStatus.textContent === "Listening...") {

            listeningStatus.textContent = "Ready to Listen";

            micDescription.textContent =
                "Press the microphone to try again.";

        }

    };

}


// =====================================================
// 15. WAKE WORD ACTIVATION
// =====================================================

async function activateWakeWord() {

    listeningStatus.textContent =
        "Wake Word Detected!";

    micDescription.textContent =
        "EchoForge activation successful.";

    resultBox.className =
        "result-box detected";

    resultIcon.textContent = "✓";

    resultText.textContent =
        "WAKE WORD DETECTED";


    addLog("Echo Forge detected successfully!");


    // Send command to ESP32

    if (isConnected) {

        addLog("Sending activation command to ESP32...");

        const success = await sendCommandToESP32("echo_forge");


        if (success) {

            addLog("LED activation command delivered.");

        }

    }

    else {

        addLog(
            "Wake word detected, but ESP32 is offline."
        );

        micDescription.textContent =
            "Wake word detected. Connect ESP32 to activate LED.";

    }

}


// =====================================================
// 16. REJECT NON-WAKE WORD
// =====================================================

function rejectWakeWord() {

    listeningStatus.textContent =
        "Wake Word Not Detected";

    micDescription.textContent =
        "The spoken phrase does not match the configured wake word.";

    resultBox.className =
        "result-box rejected";

    resultIcon.textContent = "✕";

    resultText.textContent =
        "WAKE WORD NOT DETECTED";


    addLog("Non-wake word rejected.");

}


// =====================================================
// 17. MICROPHONE BUTTON
// =====================================================

listenButton.addEventListener("click", function () {

    if (!recognition) {

        alert("Speech recognition is unavailable.");

        return;

    }


    if (isListening) {

        recognition.stop();

        return;

    }


    try {

        recognition.start();

    }

    catch (error) {

        console.error(
            "Unable to start recognition:",
            error
        );

        addLog("Microphone could not start.");

    }

});


// =====================================================
// 18. RESET DETECTION RESULT
// =====================================================

function resetResult() {

    resultBox.className = "result-box";

    resultIcon.textContent = "◉";

    resultText.textContent =
        "Listening for wake word...";

}


// =====================================================
// 19. CLEAR ACTIVITY LOG
// =====================================================

clearLog.addEventListener("click", function () {

    activityLog.innerHTML =

        '<p class="empty-log">Activity log cleared.</p>';

});


// =====================================================
// 20. INITIALIZE APPLICATION
// =====================================================

updateBluetoothStatus(false);

addLog("EchoForge initialized successfully.");

addLog("Voice recognition system ready.");

addLog("Waiting for ESP32 Bluetooth connection.");

console.log("=================================");

console.log("ECHOFORGE INITIALIZED");

console.log("Wake Word: Echo Forge");

console.log("Bluetooth: BLE");

console.log("=================================");