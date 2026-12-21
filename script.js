import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getFirestore, collection, addDoc, onSnapshot, query, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// Firebase web-app configuration from the WishUpon2027 project.
const firebaseConfig = {
  apiKey: "AIzaSyAn8D06TmXBpwnqSPwBkC9n0sojFsJtuYA",
  authDomain: "wishupon2027.firebaseapp.com",
  projectId: "wishupon2027",
  storageBucket: "wishupon2027.firebasestorage.app",
  messagingSenderId: "356688004800",
  appId: "1:356688004800:web:23dd21459de74d231c4f25",
  measurementId: "G-1Y4FMC8K9T"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const wishesRef = collection(db, "wishes");
const $ = (id) => document.getElementById(id);

// Countdown.
const target = new Date("2027-01-01T00:00:00");
function updateCountdown() {
  const diff = Math.max(0, target - Date.now());
  const values = [
    Math.floor(diff / 86400000),
    Math.floor(diff / 3600000) % 24,
    Math.floor(diff / 60000) % 60,
    Math.floor(diff / 1000) % 60
  ];
  ["days", "hours", "minutes", "seconds"].forEach((id, i) => {
    $(id).textContent = String(values[i]).padStart(2, "0");
  });
  if (diff === 0) document.querySelector(".eyebrow").textContent = "Happy New Year!";
}
updateCountdown();
setInterval(updateCountdown, 1000);

// Personalised greeting.
$("greetBtn").addEventListener("click", () => {
  const name = $("guestName").value.trim().slice(0, 35);
  $("greeting").textContent = name
    ? `A little wish garden made for ${name}. May your 2027 be full of golden moments, kind people and beautiful surprises.`
    : "May the coming year bring you golden moments, gentle beginnings and beautiful surprises. Leave a little wish on the tree.";
});

// Submit a wish to the shared Firestore database.
$("wishForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const wish = $("wishText").value.trim().slice(0, 240);
  const name = $("wishName").value.trim().slice(0, 35);
  const anonymous = $("anonymous").checked;
  const button = $("wishForm").querySelector('button[type="submit"]');
  if (!wish) return;

  button.disabled = true;
  try {
    await addDoc(wishesRef, {
      name: anonymous ? "Anonymous" : (name || "A Friend"),
      wish,
      anonymous,
      createdAt: serverTimestamp()
    });
    $("wishForm").reset();
    $("formStatus") && ($("formStatus").textContent = "Your wish has joined the tree! ✨");
    alert("Your wish has been added! ✨");
  } catch (error) {
    console.error("Could not save wish:", error);
    alert("Couldn't save your wish. Check your connection and Firestore rules.");
  } finally {
    button.disabled = false;
  }
});

// Show new wishes live to everyone visiting the site.
const wishesQuery = query(wishesRef, orderBy("createdAt", "desc"));
onSnapshot(wishesQuery, (snapshot) => {
  const list = $("wishList");
  list.replaceChildren();
  if (snapshot.empty) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "Your tree is waiting for its first wish ✨";
    list.append(empty);
    return;
  }
  snapshot.forEach((documentSnapshot) => {
    const data = documentSnapshot.data();
    const card = document.createElement("article");
    card.className = "wish-card";
    const message = document.createElement("p");
    message.textContent = data.wish || "";
    const author = document.createElement("small");
    author.textContent = "— " + (data.anonymous ? "Anonymous" : (data.name || "A Friend"));
    card.append(message, author);
    list.append(card);
  });
}, (error) => {
  console.error("Could not load live wishes:", error);
  $("wishList").textContent = "The wish tree could not load. Please refresh and try again.";
});

// Share the deployed website URL.
$("shareBtn").addEventListener("click", async () => {
  const shareData = {
    title: "Wish Upon 2027",
    text: "Leave a little New Year wish on my wish tree ✨",
    url: location.href
  };
  try {
    if (navigator.share) await navigator.share(shareData);
    else if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(location.href);
      alert("Website link copied!");
    } else prompt("Copy your website link:", location.href);
  } catch (error) {
    if (error.name !== "AbortError") console.error(error);
  }
});

// Gentle original ambient tones. Audio begins only after a visitor clicks.
let audioContext = null;
let musicNodes = [];
let musicOn = false;
$("musicBtn").addEventListener("click", async () => {
  const button = $("musicBtn");
  if (!musicOn) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return alert("Audio is not supported in this browser.");
    audioContext = audioContext || new AudioContextClass();
    await audioContext.resume();
    [261.63, 329.63, 392, 523.25].forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.value = 0.018 / (index + 1);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start();
      musicNodes.push({ oscillator, gain });
    });
    musicOn = true;
    button.textContent = "Ⅱ Pause music";
  } else {
    musicNodes.forEach(({ oscillator, gain }) => {
      oscillator.stop();
      gain.disconnect();
    });
    musicNodes = [];
    musicOn = false;
    button.textContent = "♫ Play music";
  }
});

// Fireworks canvas.
const canvas = $("sky");
const ctx = canvas.getContext("2d");
let width = 0, height = 0, particles = [];
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = width + "px";
  canvas.style.height = height + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function burst(x = Math.random() * width, y = Math.random() * height * 0.55) {
  for (let i = 0; i < 55; i++) {
    const angle = Math.PI * 2 * i / 55;
    const speed = 1 + Math.random() * 3;
    particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: 65 + Math.random() * 25, max: 90, hue: 38 + Math.random() * 18
    });
  }
}
function animateFireworks() {
  ctx.clearRect(0, 0, width, height);
  if (Math.random() < 0.018) burst();
  particles = particles.filter(p => p.life > 0);
  particles.forEach(p => {
    p.x += p.vx; p.y += p.vy; p.vy += 0.018; p.vx *= 0.99; p.life--;
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = `hsl(${p.hue}, 90%, 75%)`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = 1;
  requestAnimationFrame(animateFireworks);
}
animateFireworks();
$("fireBtn").addEventListener("click", () => {
  for (let i = 0; i < 5; i++) {
    setTimeout(() => burst(width * (0.18 + Math.random() * 0.64),
      height * (0.18 + Math.random() * 0.35)), i * 180);
  }
});
