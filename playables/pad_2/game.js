(function () {
  "use strict";

  var CONFIG = {
    totalDifferences: 12,
    winTarget: 12,
    storeUrl: "https://play.google.com/store/apps/details?id=com.gameshelter.spotdifference"
  };

  // Normalized coordinates inside each 4:3 scene. r = hit radius relative to image width.
  var DIFFERENCES = [
    { id: "umbrella", label: "Beach umbrella color", r: 0.060, top: { x: 0.222, y: 0.273 }, bottom: { x: 0.222, y: 0.273 } },
    { id: "basket-towel", label: "Towel in basket", r: 0.070, top: { x: 0.155, y: 0.570 }, bottom: { x: 0.155, y: 0.570 } },
    { id: "drink", label: "Cocktail color", r: 0.055, top: { x: 0.1, y: 0.755 }, bottom: { x: 0.1, y: 0.755  }},
    { id: "swimsuit", label: "Emma swimsuit color", r: 0.045, top: { x: 0.405, y: 0.490 }, bottom: { x: 0.405, y: 0.490 } },
    { id: "coverup", label: "Emma cover-up pattern", r: 0.1, top: { x: 0.305, y: 0.620 }, bottom: { x: 0.305, y: 0.620 } },
    { id: "lover-shirt", label: "Floral shirt color", r: 0.09, top: { x: 0.5, y: 0.475 }, bottom: { x: 0.5, y: 0.475 } },
    { id: "lover-shorts", label: "Lover shorts color", r: 0.090, top: { x: 0.535, y: 0.700 }, bottom: { x: 0.535, y: 0.700 } },
    { id: "tattoo", label: "Shoulder tattoo", r: 0.050, top: { x: 0.6, y: 0.475 }, bottom: { x: 0.6, y: 0.475 } },
    { id: "boyfriend-shorts", label: "Boyfriend shorts color", r: 0.050, top: { x: 0.820, y: 0.370 }, bottom: { x: 0.820, y: 0.370 } },
    { id: "sailboat", label: "Sailboat sail color", r: 0.045, top: { x: 0.650, y: 0.280 }, bottom: { x: 0.650, y: 0.280 } },
    { id: "sandals", label: "Sandals style", r: 0.07, top: { x: 0.8, y: 0.850 }, bottom: { x: 0.8, y: 0.850 } },
    { id: "sunglasses", label: "Sunglasses missing", r: 0.055, top: { x: 0.09, y: 0.90 }, bottom: { x: 0.09, y: 0.90 } }
  ];

  var found = new Set();
  var missClicks = 0;
  var gameStarted = false;
  var audioStarted = false;
  var soundMuted = false;
  var countdownValue = 5;
  var countdownTimer = null;

  var counter = document.getElementById("counter");
  var progressDots = document.getElementById("progressDots");
  var introOverlay = document.getElementById("introOverlay");
  var startButton = document.getElementById("startButton");
  var winOverlay = document.getElementById("winOverlay");
  var rankHeadline = document.getElementById("rankHeadline");
  var missSummary = document.getElementById("missSummary");
  var ctaButton = document.getElementById("ctaButton");
  var soundToggle = document.getElementById("soundToggle");
  var bgm = document.getElementById("bgm");
  var sfxCorrect = document.getElementById("sfxCorrect");
  var sfxWrong = document.getElementById("sfxWrong");
  var sfxWin = document.getElementById("sfxWin");
  var scenes = Array.prototype.slice.call(document.querySelectorAll(".scene"));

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

  function safePlay(audio) {
    if (!audio || soundMuted) return;
    try {
      audio.currentTime = 0;
      var p = audio.play();
      if (p && typeof p.catch === "function") p.catch(function () {});
    } catch (e) {}
  }

  function unlockAudio() {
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

  function startGame(fromUser) {
    if (gameStarted) return;
    gameStarted = true;
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
    introOverlay.classList.remove("visible");
    introOverlay.setAttribute("aria-hidden", "true");
    if (fromUser) unlockAudio();
  }

  function beginCountdown() {
    startButton.textContent = "START · " + countdownValue;
    countdownTimer = setInterval(function () {
      countdownValue -= 1;
      if (countdownValue <= 0) {
        clearInterval(countdownTimer);
        countdownTimer = null;
        startGame(false);
        return;
      }
      startButton.textContent = "START · " + countdownValue;
    }, 1000);
  }

  function findHit(sceneName, normX, normY, rect) {
    var best = null;
    var bestDistance = Infinity;

    DIFFERENCES.forEach(function (difference) {
      if (found.has(difference.id)) return;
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

  function isAlreadyFoundHit(sceneName, normX, normY, rect) {
    var alreadyFound = false;
    DIFFERENCES.forEach(function (difference) {
      if (!found.has(difference.id)) return;
      var point = difference[sceneName];
      var dx = (normX - point.x) * rect.width;
      var dy = (normY - point.y) * rect.height;
      var distance = Math.sqrt(dx * dx + dy * dy);
      if (distance <= difference.r * rect.width) alreadyFound = true;
    });
    return alreadyFound;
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
    setTimeout(function () {
      if (marker.parentNode) marker.parentNode.removeChild(marker);
    }, 540);
  }

  function onScenePointer(event) {
    if (!gameStarted || found.size >= CONFIG.winTarget) return;
    unlockAudio();

    var scene = event.currentTarget;
    var sceneName = scene.getAttribute("data-scene");
    var image = scene.querySelector(".scene-image");
    var rect = image.getBoundingClientRect();
    var normX = (event.clientX - rect.left) / rect.width;
    var normY = (event.clientY - rect.top) / rect.height;

    if (normX < 0 || normX > 1 || normY < 0 || normY > 1) return;

    var hit = findHit(sceneName, normX, normY, rect);
    if (!hit) {
      if (!isAlreadyFoundHit(sceneName, normX, normY, rect)) {
        missClicks += 1;
        safePlay(sfxWrong);
        addMissMarker(scene, normX, normY);
      }
      return;
    }

    found.add(hit.id);
    safePlay(sfxCorrect);
    addFoundMarker("top", hit);
    addFoundMarker("bottom", hit);
    updateHud();

    if (found.size >= CONFIG.winTarget) {
      setTimeout(showWin, 420);
    }
  }

  // Non-linear challenge score. It is intentionally table-based, not a linear penalty.
  function percentileForMisses(misses) {
    var table = [99, 96, 92, 87, 81, 74, 66, 57, 48, 39, 31, 24, 18, 14, 11, 9, 7];
    if (misses < table.length) return table[misses];
    return 5;
  }

  function showWin() {
    var percentile = percentileForMisses(missClicks);
    rankHeadline.textContent = "You beat " + percentile + "% of players";
    missSummary.textContent = missClicks === 0
      ? "Perfect run — no empty taps."
      : (missClicks === 1 ? "Only 1 empty tap." : "Only " + missClicks + " empty taps.");

    if (bgm && !soundMuted) bgm.volume = 0.12;
    safePlay(sfxWin);
    winOverlay.classList.add("visible");
    winOverlay.setAttribute("aria-hidden", "false");
  }

  function exitAd() {
    if (window.ExitApi && typeof window.ExitApi.exit === "function") {
      window.ExitApi.exit();
      return;
    }
    if (typeof window.clickTag === "string" && window.clickTag) {
      window.open(window.clickTag, "_blank");
      return;
    }
    window.open(CONFIG.storeUrl, "_blank");
  }

  function renderDebugHotspots() {
    var params = new URLSearchParams(window.location.search);
    if (params.get("debug") !== "1") return;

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
  beginCountdown();

  startButton.addEventListener("click", function () {
    unlockAudio();
    startGame(true);
  });

  scenes.forEach(function (scene) {
    scene.addEventListener("pointerdown", onScenePointer);
  });

  soundToggle.addEventListener("click", function (event) {
    event.stopPropagation();
    unlockAudio();
    toggleSound();
  });

  ctaButton.addEventListener("click", exitAd);
  renderDebugHotspots();
}());
