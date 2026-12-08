// Home page: sphere hero. Moved from Slater (slater.app/21215/65669.js) unchanged, apart from this header.
// It uses window.gsap if present (set by lib/gsap-global.js) and loads three.js r128 from cdnjs itself.

/**
 * Sphere hero — paste this into Slater (footer, site or page).
 * It finds every [data-noa-sphere] component and runs the intro + sphere.
 * Cards are the hidden links inside the component. Edit title, subtitle,
 * link, and an optional image in Webflow. No image means a drawn placeholder.
 * A second click on an open card follows that link when it is a real URL.
 */
(function () {
  var GSAP_SRC = "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/gsap.min.js";
  var THREE_SRC = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[src="' + src + '"]');
      if (existing) {
        existing.addEventListener("load", resolve, { once: true });
        existing.addEventListener("error", reject, { once: true });
        if (existing.dataset.loaded === "true") resolve();
        return;
      }
      var script = document.createElement("script");
      script.src = src;
      script.onload = function () {
        script.dataset.loaded = "true";
        resolve();
      };
      script.onerror = function () {
        reject(new Error("Could not load " + src));
      };
      document.head.appendChild(script);
    });
  }

  function libraries() {
    var jobs = [];
    if (!window.gsap) jobs.push(loadScript(GSAP_SRC));
    if (!window.THREE) jobs.push(loadScript(THREE_SRC));
    return Promise.all(jobs);
  }

  var palettes = [
    ["#161616", "#efe8dc", "#c4552a"],
    ["#f3efe6", "#1d1d1d", "#8ea58a"],
    ["#243126", "#efe7d2", "#d7a15e"],
    ["#efe8df", "#2a2420", "#b5523a"],
    ["#1e2a44", "#f2efe8", "#d9c7a1"],
    ["#f7f1e8", "#111111", "#6e7f8d"],
    ["#3d2a28", "#f3e6d4", "#e1b07e"],
    ["#eceae4", "#1a1a1a", "#b7c4a1"],
    ["#101820", "#f4f0e6", "#c9845a"],
    ["#f2eee6", "#243028", "#d06a45"],
    ["#2c241c", "#f6f1e7", "#cbb89a"],
    ["#e7efe8", "#1c241c", "#6f8f72"],
    ["#f6f3ee", "#1a1a1a", "#a33b32"],
    ["#1a1c22", "#efeae2", "#8aa0b4"],
    ["#f3ece3", "#2b211c", "#c47b4a"],
    ["#20261f", "#f4efe4", "#d2c09a"],
    ["#f7f4ef", "#171717", "#7d6eae"],
    ["#2a2118", "#f6f0e6", "#c96b4a"]
  ];

  var params = {
    radius: 250,
    planeSize: 82,
    dragSpeed: 0.001,
    wheelSpeed: 0.0002,
    friction: 0.94,
    smoothing: 0.11,
    autoSpeed: 0.001,
    spinTilt: 23,
    expandPush: 1.8,
    expandHeight: 0.7,
    expandDuration: 0.8,
    logoOrbitRadius: 240,
    logoSize: 70,
    logoStartAngle: -90,
    logoStagger: 0.1,
    logoFadeDuration: 1,
    revealDelay: 2,
    circleSpin: 0.5,
    fastSpinDelay: 1.3,
    fastSpinMult: 7.3,
    fastSpinRampDur: 1,
    collapseDelay: 0.8,
    collapseDuration: 1.25,
    collapseStagger: 0.05,
    centerScale: 120,
    explodeDelay: 0.2,
    explodeDuration: 1,
    explodeOvershoot: 0.1,
    circleCount: 10,
    aspect: 0.75
  };

  function mount(root) {
    if (root.dataset.noaReady === "true") return;
    var stage = root.querySelector("[data-noa-stage]");
    var mark = root.querySelector("[data-noa-mark]");
    var letters = Array.prototype.slice.call(root.querySelectorAll("[data-noa-letter]"));
    var words = Array.prototype.slice.call(root.querySelectorAll("[data-noa-word]"));
    var counterEl = root.querySelector("[data-noa-counter]");
    var hint = root.querySelector("[data-noa-hint]");
    var label = root.querySelector("[data-noa-label]");
    var capTitle = root.querySelector("[data-noa-title]");
    var capSub = root.querySelector("[data-noa-sub]");
    var cardNodes = Array.prototype.slice.call(root.querySelectorAll("[data-noa-card]"));
    if (!stage || !cardNodes.length || !window.gsap || !window.THREE) return;
    root.dataset.noaReady = "true";

    var gsap = window.gsap;
    var THREE = window.THREE;
    var projects = cardNodes.map(function (el) {
      var titleEl = el.querySelector("[data-noa-card-title]");
      var subEl = el.querySelector("[data-noa-card-sub]");
      var img = el.querySelector("img");
      var href = el.getAttribute("href") || "";
      return {
        title: titleEl ? titleEl.textContent.trim() : "",
        sub: subEl ? subEl.textContent.trim() : "",
        href: href,
        img: img && (img.currentSrc || img.getAttribute("src")) ? (img.currentSrc || img.src) : ""
      };
    });

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
    camera.position.z = 12;
    var renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance"
    });
    renderer.setClearColor(0xffffff, 1);
    renderer.outputEncoding = THREE.sRGBEncoding;
    var canvas = renderer.domElement;
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;";
    stage.appendChild(canvas);

    var group = new THREE.Group();
    scene.add(group);
    var geometry = new THREE.PlaneGeometry(1, 1);
    var loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    var circleCount = Math.min(params.circleCount, projects.length);
    var origin = new THREE.Vector3();

    function prepare(texture) {
      texture.encoding = THREE.sRGBEncoding;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      return texture;
    }

    function drawCard(index, title) {
      var palette = palettes[index % palettes.length];
      var bg = palette[0];
      var ink = palette[1];
      var accent = palette[2];
      var surface = document.createElement("canvas");
      surface.width = 600;
      surface.height = 800;
      var g = surface.getContext("2d");
      g.fillStyle = bg;
      g.fillRect(0, 0, 600, 800);
      g.fillStyle = accent;
      g.strokeStyle = ink;
      g.lineWidth = 10;
      var kind = index % 10;
      if (kind === 0) {
        g.beginPath();
        g.arc(300, 340, 120, 0, Math.PI * 2);
        g.fill();
      } else if (kind === 1) {
        g.fillRect(150, 140, 180, 420);
      } else if (kind === 2) {
        g.beginPath();
        g.moveTo(110, 620);
        g.lineTo(300, 140);
        g.lineTo(490, 620);
        g.closePath();
        g.fill();
      } else if (kind === 3) {
        g.fillStyle = ink;
        g.fillRect(80, 250, 440, 22);
        g.fillStyle = accent;
        g.fillRect(80, 300, 300, 22);
      } else if (kind === 4) {
        g.beginPath();
        g.arc(210, 280, 80, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = ink;
        g.beginPath();
        g.arc(380, 430, 48, 0, Math.PI * 2);
        g.fill();
      } else if (kind === 5) {
        g.strokeRect(140, 120, 320, 460);
      } else if (kind === 6) {
        g.beginPath();
        g.moveTo(70, 640);
        g.bezierCurveTo(180, 280, 420, 280, 530, 120);
        g.stroke();
      } else if (kind === 7) {
        g.fillRect(180, 130, 240, 340);
      } else if (kind === 8) {
        g.beginPath();
        g.arc(300, 360, 150, 0, Math.PI * 2);
        g.stroke();
      } else {
        g.fillRect(70, 390, 460, 90);
      }
      g.fillStyle = ink;
      g.font = "44px Georgia, serif";
      g.fillText(title, 52, 740);
      return prepare(new THREE.CanvasTexture(surface));
    }

    function fibonacci(i, n) {
      var y = ((i + 0.5) / n) * 2 - 1;
      var ring = Math.sqrt(Math.max(0, 1 - y * y));
      var angle = Math.PI * (3 - Math.sqrt(5)) * i;
      return new THREE.Vector3(Math.cos(angle) * ring, y, Math.sin(angle) * ring);
    }

    var cards = projects.map(function (project, index) {
      var map = project.img ? prepare(loader.load(project.img)) : drawCard(index, project.title);
      var material = new THREE.MeshBasicMaterial({
        map: map,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      var mesh = new THREE.Mesh(geometry, material);
      mesh.visible = false;
      group.add(mesh);
      return {
        mesh: mesh,
        material: material,
        title: project.title,
        sub: project.sub,
        href: project.href,
        unit: fibonacci(index, projects.length),
        introScale: 0.01,
        collapse: 0,
        explode: 0,
        expand: 0,
        expStart: new THREE.Vector3(),
        s0x: 0.01,
        s0y: 0.01,
        inCircle: index < circleCount
      };
    });

    var phase = "preloader";
    var circleAngle = 0;
    var spin = { ramp: 0 };
    var dragQuat = new THREE.Quaternion();
    var spinAxis = new THREE.Vector3();
    var yawAxis = new THREE.Vector3(0, 1, 0);
    var pitchAxis = new THREE.Vector3(1, 0, 0);
    var deltaQuat = new THREE.Quaternion();
    var yawAccum = 0;
    var pitchAccum = 0;
    var shownYaw = 0;
    var shownPitch = 0;
    var velYaw = 0;
    var velPitch = 0;
    var userMoved = false;
    var openCard = null;
    var shownCaption = null;
    var pointerOver = null;
    var hoverTimer = 0;
    var prevYaw = 0;
    var prevPitch = 0;

    function stageSize() {
      return {
        width: stage.clientWidth || root.clientWidth || window.innerWidth,
        height: stage.clientHeight || root.clientHeight || window.innerHeight
      };
    }

    function fit() {
      var size = stageSize();
      return Math.min(1, Math.min(size.width, size.height) / 820);
    }

    function world(pixels) {
      var height = canvas.clientHeight || stageSize().height;
      var visible = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      return pixels * fit() * (visible / height);
    }

    function portrait(size) {
      return { x: size * params.aspect, y: size };
    }

    function resize() {
      var size = stageSize();
      camera.aspect = size.width / Math.max(1, size.height);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(size.width, size.height, false);
    }

    function sizedPlane() {
      return stageSize().width <= 640 ? 60 : params.planeSize;
    }

    function sizedRadius() {
      var width = stageSize().width;
      var mid = width >= 1025 && width <= 1440 ? 0.8 : 1;
      return params.radius * mid;
    }

    var circleTemp = new THREE.Vector3();
    var baseTemp = new THREE.Vector3();
    var fromTemp = new THREE.Vector3();

    function circlePoint(index, target) {
      var radius = world(params.logoOrbitRadius);
      var angle = THREE.MathUtils.degToRad(params.logoStartAngle + 36 * index) + circleAngle;
      target.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
      return target;
    }

    function applyCirclePose(card, index) {
      var logo = portrait(world(params.logoSize));
      circlePoint(index, card.mesh.position);
      card.mesh.scale.set(logo.x * card.introScale, logo.y * card.introScale, 1);
      card.mesh.quaternion.identity();
      card.mesh.visible = true;
    }

    function applyCollapsePose(card, index) {
      circlePoint(index, circleTemp);
      var n = card.collapse;
      var center = portrait(world(params.centerScale));
      card.mesh.position.set(circleTemp.x * (1 - n), circleTemp.y * (1 - n), world(1.5) * index * n);
      card.mesh.scale.set(card.s0x + (center.x - card.s0x) * n, card.s0y + (center.y - card.s0y) * n, 1);
      card.mesh.quaternion.identity();
    }

    function applyExplodePose(card) {
      var radius = world(sizedRadius());
      baseTemp.copy(card.unit).multiplyScalar(radius);
      var t = card.explode;
      var over = 1 + params.explodeOvershoot * Math.sin(Math.PI * t);
      card.mesh.position.copy(card.expStart).lerp(baseTemp, t).multiplyScalar(over);
      var finalSize = portrait(world(sizedPlane()));
      card.mesh.scale.set(card.s0x + (finalSize.x - card.s0x) * t, card.s0y + (finalSize.y - card.s0y) * t, 1);
      card.mesh.quaternion.identity();
      card.mesh.visible = true;
    }

    function applyLivePose(card, openAmount) {
      var radius = world(sizedRadius());
      var pushed = card === openCard ? 1 : 1 + (params.expandPush - 1) * openAmount;
      fromTemp.copy(card.unit).multiplyScalar(radius);
      baseTemp.copy(card.unit).multiplyScalar(radius * pushed);
      var t = card.expand;
      if (card === openCard) card.mesh.position.copy(fromTemp).lerp(origin, t);
      else card.mesh.position.copy(baseTemp);
      var base = portrait(world(sizedPlane()));
      var big = portrait(world(stageSize().height * params.expandHeight));
      card.mesh.scale.set(base.x + (big.x - base.x) * t, base.y + (big.y - base.y) * t, 1);
      card.mesh.quaternion.copy(group.quaternion).invert();
      card.mesh.visible = true;
      card.material.opacity = card === openCard ? 1 : 1 - openAmount;
      card.mesh.renderOrder = t > 0.001 ? 5 : 0;
    }

    function updateTiltAxis() {
      var tilt = THREE.MathUtils.degToRad(params.spinTilt);
      spinAxis.set(Math.sin(tilt), Math.cos(tilt), 0).normalize();
    }

    function integrateDrag() {
      if (!userMoved) {
        deltaQuat.setFromAxisAngle(spinAxis, params.autoSpeed);
        dragQuat.premultiply(deltaQuat);
      }
      yawAccum += velYaw;
      pitchAccum += velPitch;
      velYaw *= params.friction;
      velPitch *= params.friction;
      shownYaw += (yawAccum - shownYaw) * params.smoothing;
      shownPitch += (pitchAccum - shownPitch) * params.smoothing;
      var yawDelta = shownYaw - prevYaw;
      var pitchDelta = shownPitch - prevPitch;
      prevYaw = shownYaw;
      prevPitch = shownPitch;
      if (yawDelta) {
        deltaQuat.setFromAxisAngle(yawAxis, yawDelta);
        dragQuat.premultiply(deltaQuat);
      }
      if (pitchDelta) {
        deltaQuat.setFromAxisAngle(pitchAxis, pitchDelta);
        dragQuat.premultiply(deltaQuat);
      }
      group.quaternion.copy(dragQuat);
    }

    function frame(delta) {
      var dt = delta || 16.67;
      if (phase === "circle" || phase === "collapse") {
        var mult = 1 + (params.fastSpinMult - 1) * spin.ramp;
        circleAngle += THREE.MathUtils.degToRad(params.circleSpin * mult * (dt / 16.666));
      }
      if (phase === "live" && !openCard) integrateDrag();
      else if (phase === "live") group.quaternion.copy(dragQuat);
      else group.quaternion.identity();

      var openAmount = 0;
      cards.forEach(function (card) {
        openAmount = Math.max(openAmount, card.expand);
      });
      cards.forEach(function (card, index) {
        if (phase === "preloader") card.mesh.visible = false;
        else if (phase === "circle" && card.inCircle) applyCirclePose(card, index);
        else if (phase === "collapse" && card.inCircle) applyCollapsePose(card, index);
        else if (phase === "explode") applyExplodePose(card);
        else if (phase === "live") applyLivePose(card, openAmount);
        else card.mesh.visible = false;
      });
      renderer.render(scene, camera);
    }

    function startCircle() {
      phase = "circle";
      if (counterEl) gsap.to(counterEl, { yPercent: -120, duration: 0.7, ease: "power4.out" });
      cards.forEach(function (card, index) {
        if (!card.inCircle) return;
        card.material.opacity = 0;
        card.introScale = 0.01;
        gsap.to(card.material, {
          opacity: 1,
          duration: params.logoFadeDuration,
          delay: index * params.logoStagger,
          ease: "power3.out"
        });
        gsap.to(card, {
          introScale: 1,
          duration: params.logoFadeDuration,
          delay: index * params.logoStagger,
          ease: "back.out(1.7)"
        });
      });
    }

    function startCollapse() {
      phase = "collapse";
      if (words.length) gsap.to(words, { yPercent: -100, opacity: 0, duration: 0.75, stagger: 0.07, ease: "power4.out" });
      if (letters.length && mark) {
        gsap.to(letters, {
          yPercent: -110,
          duration: 0.75,
          stagger: 0.06,
          ease: "power4.out",
          onComplete: function () {
            mark.style.visibility = "hidden";
          }
        });
      }
      cards.forEach(function (card, index) {
        if (!card.inCircle) return;
        card.s0x = card.mesh.scale.x;
        card.s0y = card.mesh.scale.y;
        gsap.to(card, {
          collapse: 1,
          duration: params.collapseDuration,
          delay: index * params.collapseStagger,
          ease: "power2.inOut"
        });
      });
    }

    function goLive() {
      if (phase === "live") return;
      phase = "live";
      dragQuat.identity();
      group.quaternion.identity();
      cards.forEach(function (card) {
        card.material.opacity = 1;
        card.mesh.visible = true;
      });
      if (hint) gsap.to(hint, { opacity: 1, duration: 0.6, ease: "power2.out" });
      canvas.style.cursor = "grab";
    }

    function startExplode() {
      phase = "explode";
      var center = portrait(world(params.centerScale));
      cards.forEach(function (card) {
        if (card.inCircle) {
          card.expStart.copy(card.mesh.position);
          card.s0x = card.mesh.scale.x;
          card.s0y = card.mesh.scale.y;
        } else {
          card.expStart.set(0, 0, 0);
          card.s0x = center.x;
          card.s0y = center.y;
          card.material.opacity = 1;
          card.mesh.scale.set(center.x, center.y, 1);
        }
        card.explode = 0;
        card.mesh.visible = true;
      });
      gsap.to(cards, {
        explode: 1,
        duration: params.explodeDuration,
        ease: "power3.out",
        onComplete: goLive
      });
    }

    if (words.length) gsap.set(words, { yPercent: 100, opacity: 0 });
    if (letters.length) gsap.set(letters, { yPercent: 110, opacity: 0 });
    if (counterEl) gsap.set(counterEl, { yPercent: 110, opacity: 0 });
    if (label) gsap.set(label, { xPercent: -50, yPercent: -50, scale: 0.6, opacity: 0 });
    if (capTitle && capSub) gsap.set([capTitle, capSub], { yPercent: 110, opacity: 0 });

    var labelX = label ? gsap.quickTo(label, "x", { duration: 0.5, ease: "power3.out" }) : function () {};
    var labelY = label ? gsap.quickTo(label, "y", { duration: 0.5, ease: "power3.out" }) : function () {};

    if (words.length) {
      gsap.to(words, { yPercent: 0, opacity: 1, duration: 0.9, stagger: 0.07, delay: 0.5, ease: "power4.out" });
    }
    if (letters.length) {
      gsap.to(letters, { yPercent: 0, opacity: 1, duration: 0.9, stagger: 0.08, delay: 0.35, ease: "power4.out" });
    }
    if (counterEl) {
      gsap.to(counterEl, { yPercent: 0, opacity: 1, duration: 0.8, delay: 0.35, ease: "power4.out" });
      var counterProxy = { n: 1 };
      gsap.to(counterProxy, {
        n: 100,
        duration: 1.5,
        delay: 0.45,
        ease: "power1.out",
        onUpdate: function () {
          counterEl.textContent = String(Math.round(counterProxy.n)).padStart(3, "0");
        }
      });
    }

    var revealAt = params.revealDelay;
    gsap.delayedCall(revealAt, startCircle);
    gsap.delayedCall(revealAt + params.fastSpinDelay, function () {
      gsap.to(spin, { ramp: 1, duration: params.fastSpinRampDur, ease: "power2.in" });
    });
    var collapseStart = revealAt + params.fastSpinDelay + params.collapseDelay;
    gsap.delayedCall(collapseStart, startCollapse);
    var explodeAt = collapseStart + (circleCount - 1) * params.collapseStagger + params.collapseDuration + params.explodeDelay;
    gsap.delayedCall(explodeAt, startExplode);

    function showCaption(card) {
      if (!capTitle || !capSub) return;
      if (shownCaption === card) return;
      gsap.killTweensOf([capTitle, capSub]);
      if (!card) {
        gsap.to([capTitle, capSub], { yPercent: -110, opacity: 0, duration: 0.45, ease: "power3.in", stagger: 0.05 });
        shownCaption = null;
        return;
      }
      capTitle.textContent = card.title;
      capSub.textContent = card.sub;
      gsap.fromTo([capTitle, capSub], { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.8, ease: "power4.out", stagger: 0.06 });
      shownCaption = card;
    }

    function queueCaption(card) {
      clearTimeout(hoverTimer);
      if (openCard) return;
      hoverTimer = setTimeout(function () {
        showCaption(card);
      }, card ? 90 : 200);
    }

    function setLabel(visible) {
      if (!label) return;
      gsap.to(label, {
        opacity: visible ? 1 : 0,
        scale: visible ? 1 : 0.6,
        duration: 0.4,
        ease: "power3.out",
        overwrite: "auto"
      });
    }

    var raycaster = new THREE.Raycaster();
    var pointer = new THREE.Vector2();

    function setPointer(event) {
      var rect = canvas.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    }

    function hitCard(event) {
      if (phase !== "live") return null;
      setPointer(event);
      raycaster.setFromCamera(pointer, camera);
      var hits = raycaster.intersectObjects(cards.map(function (card) { return card.mesh; }), false);
      if (!hits.length) return null;
      for (var i = 0; i < cards.length; i++) {
        if (cards[i].mesh === hits[0].object) return cards[i];
      }
      return null;
    }

    function labelAt(event) {
      var rect = root.getBoundingClientRect();
      labelX(event.clientX - rect.left);
      labelY(event.clientY - rect.top);
    }

    function realLink(card) {
      if (!card || !card.href) return false;
      if (card.href === "#" || card.href.charAt(card.href.length - 1) === "#") return false;
      return true;
    }

    var dragging = false;
    var moved = 0;
    var lastX = 0;
    var lastY = 0;

    canvas.addEventListener("pointerdown", function (event) {
      if (phase !== "live" || event.button !== 0) return;
      dragging = true;
      moved = 0;
      lastX = event.clientX;
      lastY = event.clientY;
      if (!openCard) canvas.style.cursor = "grabbing";
      canvas.setPointerCapture(event.pointerId);
    });

    canvas.addEventListener("pointermove", function (event) {
      if (phase !== "live") return;
      if (openCard) {
        labelAt(event);
        var over = hitCard(event);
        if (label) label.textContent = over === openCard ? (realLink(openCard) ? "View" : "Close") : "Close";
      }
      if (!dragging) {
        var card = openCard ? null : hitCard(event);
        if (card !== pointerOver) {
          pointerOver = card;
          canvas.style.cursor = card ? "pointer" : "grab";
          queueCaption(card);
        }
        return;
      }
      var dx = event.clientX - lastX;
      var dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      moved += Math.hypot(dx, dy);
      if (openCard) return;
      userMoved = true;
      velYaw += dx * params.dragSpeed;
      velPitch += dy * params.dragSpeed;
    });

    function closeCard() {
      if (!openCard) return;
      var card = openCard;
      openCard = null;
      gsap.to(card, { expand: 0, duration: 0.7, ease: "power4.inOut", overwrite: true });
      setLabel(false);
      showCaption(null);
      canvas.style.cursor = "grab";
    }

    function openCardTo(card) {
      openCard = card;
      velYaw = 0;
      velPitch = 0;
      clearTimeout(hoverTimer);
      showCaption(card);
      gsap.to(card, { expand: 1, duration: params.expandDuration, ease: "power4.out", overwrite: true });
      setLabel(true);
      if (label) label.textContent = realLink(card) ? "View" : "Close";
      canvas.style.cursor = "pointer";
    }

    canvas.addEventListener("pointerup", function (event) {
      if (!dragging) return;
      dragging = false;
      if (phase !== "live") return;
      canvas.style.cursor = openCard ? "pointer" : "grab";
      if (moved > 8) return;
      var card = hitCard(event);
      if (openCard) {
        if (card === openCard && realLink(openCard)) window.location.href = openCard.href;
        else closeCard();
        return;
      }
      if (card) openCardTo(card);
    });

    canvas.addEventListener("wheel", function (event) {
      if (phase !== "live" || openCard) return;
      event.preventDefault();
      userMoved = true;
      velYaw += event.deltaY * params.wheelSpeed;
    }, { passive: false });

    window.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeCard();
    });

    updateTiltAxis();
    resize();
    window.addEventListener("resize", resize);
    if (typeof ResizeObserver !== "undefined") {
      var observer = new ResizeObserver(resize);
      observer.observe(stage);
    }

    var lastStamp = performance.now();
    gsap.ticker.add(function () {
      var now = performance.now();
      var delta = Math.min(48, Math.max(0, now - lastStamp));
      lastStamp = now;
      frame(delta || 16.67);
    });
    frame(16.67);
  }

  function boot() {
    var heroes = document.querySelectorAll("[data-noa-sphere]");
    for (var i = 0; i < heroes.length; i++) mount(heroes[i]);
  }

  function start() {
    libraries().then(boot).catch(function (error) {
      console.error("[sphere hero]", error);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();


