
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

// ----------------------------------
// 1. FIREBASE CONFIGURATION
// ----------------------------------

const firebaseConfig = {
  apiKey: "PASTE_YOUR_API_KEY",
  authDomain: "PASTE_YOUR_AUTH_DOMAIN",
  projectId: "wishupon2027",
  storageBucket: "PASTE_YOUR_STORAGE_BUCKET",
  messagingSenderId: "PASTE_YOUR_MESSAGING_SENDER_ID",
  appId: "PASTE_YOUR_APP_ID",
  measurementId: "PASTE_YOUR_MEASUREMENT_ID"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Public collection: visitor names only
const visitorsRef = collection(db, "visitors");

// Private collection: actual wishes
const privateWishesRef = collection(db, "privateWishes");

const $ = (id) => document.getElementById(id);

// ----------------------------------
// 2. COUNTDOWN TO NEW YEAR 2027
// ----------------------------------

function updateCountdown() {
  const newYear = new Date("2027-01-01T00:00:00").getTime();
  const now = Date.now();
  const difference = newYear - now;

  const days = Math.max(0, Math.floor(difference / (1000 * 60 * 60 * 24)));
  const hours = Math.max(0, Math.floor((difference / (1000 * 60 * 60)) % 24));
  const minutes = Math.max(0, Math.floor((difference / (1000 * 60)) % 60));
  const seconds = Math.max(0, Math.floor((difference / 1000) % 60));

  if ($("days")) $("days").textContent = days;
  if ($("hours")) $("hours").textContent = hours;
  if ($("minutes")) $("minutes").textContent = minutes;
  if ($("seconds")) $("seconds").textContent = seconds;

  if (difference <= 0 && $("countdown")) {
    $("countdown").textContent = "Happy New Year 2027!";
  }
}

updateCountdown();
setInterval(updateCountdown, 1000);

// ----------------------------------
// 3. PERSONAL GREETING
// ----------------------------------

if ($("greetBtn")) {
  $("greetBtn").addEventListener("click", () => {
    const guestName = $("guestName")?.value.trim();

    if (!guestName) {
      $("greeting").textContent = "Please enter your name!";
      return;
    }

    $("greeting").textContent =
      `Happy New Year 2027, ${guestName}! May your year be filled with happiness, peace and success.`;
  });
}

// ----------------------------------
// 4. SUBMIT WISH PRIVATELY
// ----------------------------------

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
    const submitButton = $("wishForm").querySelector(
      'button[type="submit"]'
    );

    if (!wish) {
      if (status) status.textContent = "Please write a wish first.";
      return;
    }

    if (wish.length > 240) {
      if (status) status.textContent = "Your wish must be 240 characters or fewer.";
      return;
    }

    if (enteredName.length > 35) {
      if (status) status.textContent = "Your name must be 35 characters or fewer.";
      return;
    }

    try {
      if (status) status.textContent = "Saving your wish...";
      if (submitButton) submitButton.disabled = true;

      // Save both documents together.
      // The public document contains ONLY the display name.
      // The private document contains the actual wish.

      const batch = writeBatch(db);

      const visitorDocument = doc(visitorsRef);
      const privateWishDocument = doc(privateWishesRef);

      batch.set(visitorDocument, {
        name: displayName,
        createdAt: serverTimestamp()
      });

      batch.set(privateWishDocument, {
        name: displayName,
        wish: wish,
        anonymous: anonymous,
        createdAt: serverTimestamp()
      });

      await batch.commit();

      $("wishForm").reset();

      if (status) {
        status.textContent = "Your wish has been saved privately. Thank you!";
      }

    } catch (error) {
      console.error("Wish submission error:", error);

      if (status) {
        status.textContent = "Could not save your wish. Please try again.";
      }

    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });
}

// ----------------------------------
// 5. DISPLAY ONLY VISITOR NAMES
// ----------------------------------

const visitorsQuery = query(
  visitorsRef,
  orderBy("createdAt", "desc")
);

onSnapshot(
  visitorsQuery,
  (snapshot) => {
    const list = $("wishList");
    if (!list) return;

    list.replaceChildren();

    snapshot.forEach((visitorDoc) => {
      const data = visitorDoc.data();

      const card = document.createElement("div");
      card.className = "wish-card";

      const author = document.createElement("p");
      author.textContent = "✨ " + (data.name || "A Friend");

      card.appendChild(author);
      list.appendChild(card);
    });
  },
  (error) => {
    console.error("Visitor list error:", error);

    if ($("wishList")) {
      $("wishList").textContent = "Visitor names are temporarily unavailable.";
    }
  }
);

// ----------------------------------
// 6. SHARE WEBSITE
// ----------------------------------

if ($("shareBtn")) {
  $("shareBtn").addEventListener("click", async () => {
    const shareData = {
      title: "WishUpon2027",
      text: "Make a wish and welcome 2027 with me!",
      url: window.location.href
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareData.url);
        alert("Website link copied!");
      } else {
        alert("Copy this link: " + shareData.url);
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Sharing error:", error);
      }
    }
  });
}

// ----------------------------------
// 7. BACKGROUND MUSIC
// ----------------------------------

let audioContext = null;
let musicTimer = null;
let musicPlaying = false;

function playAmbientTone() {
  if (!audioContext || audioContext.state !== "running") return;

  const notes = [261.63, 329.63, 392.00, 523.25];
  const frequency = notes[Math.floor(Math.random() * notes.length)];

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
        alert("Your browser does not support background audio.");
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

// ----------------------------------
// 8. FIREWORKS ANIMATION
// ----------------------------------

const canvas = $("sky");
const ctx = canvas?.getContext("2d");

let fireworks = [];
let animationRunning = false;

function resizeCanvas() {
  if (!canvas) return;

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function createFirework(x, y) {
  const particleCount = 55;

  for (let i = 0; i < particleCount; i++) {
    const angle = (Math.PI * 2 * i) / particleCount;
    const speed = Math.random() * 4 + 1.5;

    fireworks.push({
      x,
      y,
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

  fireworks = fireworks.filter((particle) => particle.life > 0);

  fireworks.forEach((particle) => {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += 0.025;
    particle.life--;

    ctx.beginPath();
    ctx.arc(
      particle.x,
      particle.y,
      particle.size,
      0,
      Math.PI * 2
    );

    ctx.fillStyle =
      `hsla(${particle.hue}, 100%, 65%, ${particle.life / 80})`;

    ctx.fill();
  });

  if (fireworks.length > 0 || animationRunning) {
    requestAnimationFrame(animateFireworks);
  }
}

function launchFirework() {
  if (!canvas) return;

  const x = Math.random() * canvas.width;
  const y = Math.random() * canvas.height * 0.55 + 40;

  createFirework(x, y);

  if (!animationRunning) {
    animationRunning = true;
    animateFireworks();
  }
}

if ($("fireBtn")) {
  $("fireBtn").addEventListener("click", () => {
    launchFirework();
    setTimeout(launchFirework, 300);
    setTimeout(launchFirework, 650);
  });
}

// Optional occasional fireworks
setInterval(() => {
  if (Math.random() > 0.55) {
    launchFirework();
  }
}, 4000);
