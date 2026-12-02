(function () {
  "use strict";

  var CONFIG = {
    totalDifferences: 9,
    winTarget: 9,

    // Local-preview fallback only. In Google Ads, ExitApi.exit() is used.
    storeUrl: "https://play.google.com/store/apps/details?id=com.gameshelter.spotdifference"
  };

  /*
    Normalized hotspot coordinates:
    x / y are in the 0..1 range for each individual scene.
    r is the hit radius relative to the rendered image width.

    The ninth difference is the shoes area at the lower-right.
  */
  var DIFFERENCES = [
    {
      id: "left-flowers",
      label: "Flowers on the vanity",
      r: 0.095,
      top: { x: 0.0723, y: 0.3660 },
      bottom: { x: 0.0723, y: 0.3712 }
    },
    {
      id: "left-lamp",
      label: "Lamp shade",
      r: 0.085,
      top: { x: 0.2274, y: 0.2849 },
      bottom: { x: 0.2269, y: 0.2900 }
    },
    {
      id: "robe",
      label: "Girl's robe color",
      r: 0.1750,
      top: { x: 0.3964, y: 0.5186 },
      bottom: { x: 0.3964, y: 0.5205 }
    },
    {
      id: "floor-bag",
      label: "Shopping bag on the floor",
      r: 0.100,
      top: { x: 0.1307, y: 0.8293 },
      bottom: { x: 0.1302, y: 0.8267 }
    },
    {
      id: "dog-bow",
      label: "Dog's bow",
      r: 0.065,
      top: { x: 0.5866, y: 0.6436 },
      bottom: { x: 0.5877, y: 0.6510 }
    },
    {
      id: "shelf-figurine",
      label: "Teddy bear / deer",
      r: 0.070,
      top: { x: 0.7434, y: 0.0938 },
      bottom: { x: 0.7450, y: 0.0927 }
    },
    {
      id: "shelf-flowers",
      label: "Flowers on the shelf",
      r: 0.070,
      top: { x: 0.7338, y: 0.2380 },
      bottom: { x: 0.7317, y: 0.2419 }
    },
    {
      id: "wall-picture",
      label: "Wall picture",
      r: 0.085,
      top: { x: 0.9357, y: 0.1058 },
      bottom: { x: 0.9325, y: 0.1197 }
    },
    {
      id: "shoes",
      label: "Pink shoes at the lower-right",
      r: 0.125,
      top: { x: 0.7850, y: 0.8350 },
      bottom: { x: 0.7850, y: 0.8350 }
    }
  ];

  var found = new Set();
  var counter = document.getElementById("counter");
  var progressDots = document.getElementById("progressDots");
  var winOverlay = document.getElementById("winOverlay");
  var ctaButton = document.getElementById("ctaButton");
  var bgm = document.getElementById("bgm");
  var sfxCorrect = document.getElementById("sfxCorrect");
  var sfxWrong = document.getElementById("sfxWrong");
  var sfxWin = document.getElementById("sfxWin");
  var soundToggle = document.getElementById("soundToggle");
  var audioStarted = false;
  var soundMuted = false;
  var scenes = Array.prototype.slice.call(document.querySelectorAll(".scene"));

  function safePlay(audio) {
    if (!audio || soundMuted) return;

    try {
      audio.currentTime = 0;
      var p = audio.play();
      if (p && typeof p.catch === "function") p.catch(function () {});
    } catch (e) {}
  }

  function startAudioAfterInteraction() {
    if (audioStarted) return;
    audioStarted = true;

    if (bgm && !soundMuted) {
      bgm.volume = 0.28;
      try {
        var p = bgm.play();
        if (p && typeof p.catch === "function") p.catch(function () {});
      } catch (e) {}
    }
  }

  function toggleSound() {
    soundMuted = !soundMuted;
    soundToggle.textContent = soundMuted ? "🔇" : "🔊";
    soundToggle.setAttribute("aria-label", soundMuted ? "Unmute sound" : "Mute sound");

    if (bgm) {
      bgm.muted = soundMuted;
      if (!soundMuted && audioStarted && bgm.paused) {
        try {
          var p = bgm.play();
          if (p && typeof p.catch === "function") p.catch(function () {});
        } catch (e) {}
      }
    }
  }

  function createProgressDots() {
    for (var i = 0; i < CONFIG.totalDifferences; i += 1) {
      var dot = document.createElement("span");
      dot.className = "progress-dot";
      progressDots.appendChild(dot);
    }
  }

  function updateHud() {
    counter.textContent = found.size + " / " + CONFIG.totalDifferences;

    var dots = progressDots.children;
    for (var i = 0; i < dots.length; i += 1) {
      dots[i].classList.toggle("found", i < found.size);
    }
  }

  function findHit(sceneName, normX, normY, rect) {
    var best = null;
    var bestDistance = Infinity;

    DIFFERENCES.forEach(function (difference) {
      if (found.has(difference.id)) {
        return;
      }

      var point = difference[sceneName];
      var dx = (normX - point.x) * rect.width;
      var dy = (normY - point.y) * rect.height;
      var distance = Math.sqrt(dx * dx + dy * dy);
      var radius = difference.r * rect.width;

      if (distance <= radius && distance < bestDistance) {
        best = difference;
        bestDistance = distance;
      }
    });

    return best;
  }

  function addFoundMarker(sceneName, difference) {
    var scene = document.querySelector('.scene[data-scene="' + sceneName + '"]');
    var layer = scene.querySelector(".marker-layer");
    var marker = document.createElement("div");
    var point = difference[sceneName];

    marker.className = "found-marker";
    marker.style.left = (point.x * 100) + "%";
    marker.style.top = (point.y * 100) + "%";
    marker.style.setProperty("--marker-size", (difference.r * 2 * 100) + "%");
    marker.setAttribute("data-difference", difference.id);
    layer.appendChild(marker);
  }

  function addMissMarker(scene, normX, normY) {
    var layer = scene.querySelector(".feedback-layer");
    var marker = document.createElement("div");

    marker.className = "miss-marker";
    marker.textContent = "×";
    marker.style.left = (normX * 100) + "%";
    marker.style.top = (normY * 100) + "%";

    layer.appendChild(marker);

    window.setTimeout(function () {
      if (marker.parentNode) {
        marker.parentNode.removeChild(marker);
      }
    }, 540);
  }

  function onScenePointer(event) {
    startAudioAfterInteraction();
    if (found.size >= CONFIG.winTarget) {
      return;
    }

    var scene = event.currentTarget;
    var sceneName = scene.getAttribute("data-scene");
    var image = scene.querySelector(".scene-image");
    var rect = image.getBoundingClientRect();

    var normX = (event.clientX - rect.left) / rect.width;
    var normY = (event.clientY - rect.top) / rect.height;

    if (normX < 0 || normX > 1 || normY < 0 || normY > 1) {
      return;
    }

    var hit = findHit(sceneName, normX, normY, rect);

    if (!hit) {
      safePlay(sfxWrong);
      addMissMarker(scene, normX, normY);
      return;
    }

    found.add(hit.id);
    safePlay(sfxCorrect);
    addFoundMarker("top", hit);
    addFoundMarker("bottom", hit);
    updateHud();

    if (found.size >= CONFIG.winTarget) {
      window.setTimeout(showWin, 420);
    }
  }

  function showWin() {
    if (bgm && !soundMuted) bgm.volume = 0.12;
    safePlay(sfxWin);
    winOverlay.classList.add("visible");
    winOverlay.setAttribute("aria-hidden", "false");
  }

  function exitAd() {
    // Google Ads HTML5 / Playable environment.
    if (window.ExitApi && typeof window.ExitApi.exit === "function") {
      window.ExitApi.exit();
      return;
    }

    // Optional compatibility fallback for environments that expose clickTag.
    if (typeof window.clickTag === "string" && window.clickTag) {
      window.open(window.clickTag, "_blank");
      return;
    }

    // Local browser preview fallback.
    window.open(CONFIG.storeUrl, "_blank");
  }

  function renderDebugHotspots() {
    var params = new URLSearchParams(window.location.search);
    if (params.get("debug") !== "1") {
      return;
    }

    ["top", "bottom"].forEach(function (sceneName) {
      var scene = document.querySelector('.scene[data-scene="' + sceneName + '"]');

      DIFFERENCES.forEach(function (difference) {
        var point = difference[sceneName];
        var node = document.createElement("div");
        node.className = "debug-hotspot";
        node.style.left = (point.x * 100) + "%";
        node.style.top = (point.y * 100) + "%";
        node.style.width = (difference.r * 2 * 100) + "%";
        node.style.aspectRatio = "1";
        node.title = difference.label;
        scene.appendChild(node);
      });
    });
  }

  createProgressDots();
  updateHud();

  scenes.forEach(function (scene) {
    scene.addEventListener("pointerdown", onScenePointer);
  });

  ctaButton.addEventListener("click", exitAd);
  soundToggle.addEventListener("click", function (event) {
    event.stopPropagation();
    startAudioAfterInteraction();
    toggleSound();
  });
  renderDebugHotspots();
}());
