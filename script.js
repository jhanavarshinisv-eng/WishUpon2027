
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getFirestore,
  collection,
  doc,
  writeBatch,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// ==========================================
// 1. FIREBASE CONFIGURATION
// ==========================================

const firebaseConfig = {
  apiKey: "YOUR_EXISTING_API_KEY",
  authDomain: "wishupon2027.firebaseapp.com",
  projectId: "wishupon2027",
  storageBucket: "wishupon2027.firebasestorage.app",
  messagingSenderId: "YOUR_EXISTING_MESSAGING_SENDER_ID",
  appId: "YOUR_EXISTING_APP_ID",
  measurementId: "YOUR_EXISTING_MEASUREMENT_ID"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const visitorsRef = collection(db, "visitors");
const privateWishesRef = collection(db, "privateWishes");

const $ = (id) => document.getElementById(id);

// ==========================================
// 2. NEW YEAR COUNTDOWN
// ==========================================

function updateCountdown() {
  const target = new Date("2027-01-01T00:00:00").getTime();
  const now = Date.now();
  const difference = Math.max(0, target - now);

  const days = Math.floor(difference / 86400000);
  const hours = Math.floor((difference % 86400000) / 3600000);
  const minutes = Math.floor((difference % 3600000) / 60000);
  const seconds = Math.floor((difference % 60000) / 1000);

  if ($("days")) $("days").textContent = days;
  if ($("hours")) $("hours").textContent = hours;
  if ($("minutes")) $("minutes").textContent = minutes;
  if ($("seconds")) $("seconds").textContent = seconds;
}

updateCountdown();
setInterval(updateCountdown, 1000);

// ==========================================
// 3. PERSONAL GREETING
// ==========================================

if ($("greetBtn")) {
  $("greetBtn").addEventListener("click", () => {
    const name = $("guestName")?.value.trim();

    if (!name) {
      if ($("greeting")) {
        $("greeting").textContent = "Please enter your name!";
      }
      return;
    }

    if ($("greeting")) {
      $("greeting").textContent =
        `Happy New Year 2027, ${name}! Wishing you happiness, peace, love and success! ✨`;
    }
  });
}

// ==========================================
// 4. SUBMIT WISHES PRIVATELY
// ==========================================

if ($("wishForm")) {
  $("wishForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const wish = $("wishText")?.value.trim() || "";
    const enteredName = $("wishName")?.value.trim() || "";
    const anonymous = $("anonymous")?.checked || false;

    const displayName = anonymous
      ? "Anonymous"
      : (enteredName || "A Friend");

    const status = $("formStatus");
    const button = $("wishForm").querySelector(
      'button[type="submit"]'
    );

    if (!wish) {
      if (status) status.textContent = "Please enter your wish.";
      return;
    }

    if (wish.length > 240) {
      if (status) status.textContent = "Your wish must be under 240 characters.";
      return;
    }

    if (enteredName.length > 35) {
      if (status) status.textContent = "Your name must be under 35 characters.";
      return;
    }

    try {
      if (button) button.disabled = true;
      if (status) status.textContent = "Saving your wish...";

      const batch = writeBatch(db);

      const visitorDoc = doc(visitorsRef);
      const privateWishDoc = doc(privateWishesRef);

      // PUBLIC: only the display name is stored here.
      batch.set(visitorDoc, {
        name: displayName,
        createdAt: serverTimestamp()
      });

      // PRIVATE: actual wish is stored separately.
      batch.set(privateWishDoc, {
        name: displayName,
        wish: wish,
        anonymous: anonymous,
        createdAt: serverTimestamp()
      });

      await batch.commit();

      $("wishForm").reset();

      if (status) {
        status.textContent =
          "✨ Your wish has been saved privately!";
      }

    } catch (error) {
      console.error("Wish submission error:", error);

      if (status) {
        status.textContent =
          "Unable to save your wish. Please check your connection or Firebase rules.";
      }

    } finally {
      if (button) button.disabled = false;
    }
  });
}

// ==========================================
// 5. DISPLAY VISITOR NAMES ONLY
// ==========================================

const visitorsQuery = query(
  visitorsRef,
  orderBy("createdAt", "desc")
);

onSnapshot(
  visitorsQuery,

  (snapshot) => {
    const list = $("wishList");

    if (!list) {
      console.error("HTML element wishList was not found.");
      return;
    }

    list.replaceChildren();

    if (snapshot.empty) {
      list.textContent = "Be the first to leave a name on the tree! ✨";
      return;
    }

    snapshot.forEach((visitorDoc) => {
      const data = visitorDoc.data();

      const card = document.createElement("div");
      card.className = "wish-card";

      const name = document.createElement("p");
      name.textContent = "✨ " + (data.name || "A Friend");

      card.appendChild(name);
      list.appendChild(card);
    });
  },

  (error) => {
    console.error("VISITOR LIST FIREBASE ERROR:", error);

    const list = $("wishList");

    if (list) {
      list.textContent =
        "Visitor names are temporarily unavailable.";
    }
  }
);

// ==========================================
// 6. SHARE WEBSITE
// ==========================================

if ($("shareBtn")) {
  $("shareBtn").addEventListener("click", async () => {
    const shareData = {
      title: "WishUpon2027",
      text: "Make a wish and welcome 2027 with me! ✨",
      url: window.location.href
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareData.url);
        alert("Website link copied successfully!");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Share error:", error);
      }
    }
  });
}

// ==========================================
// 7. BACKGROUND AMBIENT MUSIC
// ==========================================

let audioContext = null;
let musicTimer = null;
let musicPlaying = false;

function playAmbientTone() {
  if (!audioContext || audioContext.state !== "running") return;

  const notes = [261.63, 329.63, 392, 440, 523.25];
  const frequency = notes[
    Math.floor(Math.random() * notes.length)
  ];

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.type = "sine";
  oscillator.frequency.value = frequency;

  gain.gain.setValueAtTime(0, audioContext.currentTime);
  gain.gain.linearRampToValueAtTime(
    0.035,
    audioContext.currentTime + 0.5
  );
  gain.gain.linearRampToValueAtTime(
    0,
    audioContext.currentTime + 2
  );

  oscillator.connect(gain);
  gain.connect(audioContext.destination);

  oscillator.start();
  oscillator.stop(audioContext.currentTime + 2);
}

async function toggleMusic() {
  try {
    if (!audioContext) {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;

      if (!AudioContextClass) {
        alert("Audio is not supported in this browser.");
        return;
      }

      audioContext = new AudioContextClass();
    }

    if (musicPlaying) {
      clearInterval(musicTimer);
      musicTimer = null;
      musicPlaying = false;

      if ($("musicBtn")) {
        $("musicBtn").textContent = "Play Music";
      }

    } else {
      await audioContext.resume();

      playAmbientTone();
      musicTimer = setInterval(playAmbientTone, 1800);
      musicPlaying = true;

      if ($("musicBtn")) {
        $("musicBtn").textContent = "Pause Music";
      }
    }

  } catch (error) {
    console.error("Music error:", error);
  }
}

if ($("musicBtn")) {
  $("musicBtn").addEventListener("click", toggleMusic);
}

// ==========================================
// 8. FIREWORKS
// ==========================================

const canvas = $("sky");
const ctx = canvas ? canvas.getContext("2d") : null;

let particles = [];
let fireworksAnimationStarted = false;

function resizeCanvas() {
  if (!canvas) return;

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function createFirework(x, y) {
  const count = 55;

  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count;
    const speed = Math.random() * 4 + 1.5;

    particles.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 80,
      size: Math.random() * 3 + 1,
      hue: Math.random() * 360
    });
  }
}

function animateFireworks() {
  if (!ctx || !canvas) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  particles = particles.filter((p) => p.life > 0);

  particles.forEach((p) => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.025;
    p.life--;

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);

    ctx.fillStyle =
      `hsla(${p.hue}, 100%, 65%, ${p.life / 80})`;

    ctx.fill();
  });

  if (particles.length > 0) {
    requestAnimationFrame(animateFireworks);
  } else {
    fireworksAnimationStarted = false;
  }
}

function launchFirework() {
  if (!canvas || !ctx) return;

  const x = Math.random() * canvas.width;
  const y = Math.random() * canvas.height * 0.55 + 40;

  createFirework(x, y);

  if (!fireworksAnimationStarted) {
    fireworksAnimationStarted = true;
    requestAnimationFrame(animateFireworks);
  }
}

if ($("fireBtn")) {
  $("fireBtn").addEventListener("click", () => {
    launchFirework();
    setTimeout(launchFirework, 300);
    setTimeout(launchFirework, 650);
  });
}

// Occasional automatic fireworks
setInterval(() => {
  if (Math.random() > 0.55) {
    launchFirework();
  }
}, 4000);

